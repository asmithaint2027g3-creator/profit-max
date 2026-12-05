-- Central Authentication & Four-Application Entitlements Migration
-- Backfill Policy:
--   * SUPER_ADMIN & ADMIN: admin_access = true
--   * tools_access: preserved ONLY where explicitly authorized in user_application_access
--   * analytics_access: preserved ONLY where explicitly authorized in user_application_access
--   * New public registrations default to (false, false, false)

alter table public.platform_users
  add column if not exists admin_access boolean not null default false,
  add column if not exists tools_access boolean not null default false,
  add column if not exists analytics_access boolean not null default false;

-- Grant admin_access = true automatically ONLY to SUPER_ADMIN;
-- ADMIN, OPERATIONS_MANAGER, SALES_MANAGER, CONTENT_MANAGER, ANALYST, and USER
-- require explicit admin_access authorization.
update public.platform_users
set admin_access = true
where upper(role) = 'SUPER_ADMIN';

-- Preserve explicitly authorized Tools access from user_application_access (if present)
update public.platform_users pu
set tools_access = true
where exists (
  select 1
  from public.user_application_access uaa
  join public.applications app on app.id = uaa.application_id
  where uaa.user_id = pu.id
    and uaa.status = 'Active'
    and lower(app.slug) like '%tool%'
);

-- Preserve explicitly authorized Analytics access from user_application_access (if present)
update public.platform_users pu
set analytics_access = true
where exists (
  select 1
  from public.user_application_access uaa
  join public.applications app on app.id = uaa.application_id
  where uaa.user_id = pu.id
    and uaa.status = 'Active'
    and lower(app.slug) like '%analytic%'
);

-- Dedicated application_permissions table for fine-grained entitlement tracking & auditability
create table if not exists public.application_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique,
  admin_access boolean not null default false,
  tools_access boolean not null default false,
  analytics_access boolean not null default false,
  granted_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_application_permissions_user_id
  on public.application_permissions (user_id);

-- Backfill application_permissions preserving the exact flags above
insert into public.application_permissions (user_id, admin_access, tools_access, analytics_access, granted_by)
select
  user_id,
  admin_access,
  tools_access,
  analytics_access,
  'system-migration'
from public.platform_users
on conflict (user_id) do nothing;

-- Short-lived PKCE authorization codes fallback store (primary is Redis)
create table if not exists public.oauth_auth_codes (
  code text primary key,
  user_id text not null,
  session_id text not null,
  client_id text not null check (client_id in ('digital_presence', 'admin', 'tools', 'analytics')),
  redirect_uri text not null,
  code_challenge text not null,
  code_challenge_method text not null default 'S256',
  used boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_oauth_auth_codes_expires
  on public.oauth_auth_codes (expires_at);

alter table public.application_permissions enable row level security;
alter table public.oauth_auth_codes enable row level security;

-- Least-privilege service_role grants (no DELETE or sequence privileges required)
grant select, insert, update on table public.application_permissions to service_role;
grant select, insert, update on table public.oauth_auth_codes to service_role;
