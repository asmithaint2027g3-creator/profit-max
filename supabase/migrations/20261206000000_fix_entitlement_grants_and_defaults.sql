-- Rectify PostgreSQL privileges, RLS policies, and least-privilege defaults
-- for application_permissions, oauth_auth_codes, and platform_users.

-- 1. Enforce least-privilege defaults (false) on new rows
alter table if exists public.platform_users
  alter column admin_access set default false,
  alter column tools_access set default false,
  alter column analytics_access set default false;

alter table if exists public.application_permissions
  alter column admin_access set default false,
  alter column tools_access set default false,
  alter column analytics_access set default false;

-- 2. Ensure service_role has schema usage and least-privilege table grants
grant usage on schema public to service_role;
grant select, insert, update on table public.application_permissions to service_role;
grant select, insert, update on table public.oauth_auth_codes to service_role;

-- 3. Ensure RLS is enabled with explicit service_role policies
alter table if exists public.application_permissions enable row level security;
alter table if exists public.oauth_auth_codes enable row level security;

drop policy if exists "service_role_all_application_permissions" on public.application_permissions;
create policy "service_role_all_application_permissions"
  on public.application_permissions
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "service_role_all_oauth_auth_codes" on public.oauth_auth_codes;
create policy "service_role_all_oauth_auth_codes"
  on public.oauth_auth_codes
  for all
  to service_role
  using (true)
  with check (true);
