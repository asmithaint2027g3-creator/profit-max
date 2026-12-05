-- Keyword-Based LinkedIn Prospect Discovery Enhancement
-- Extends existing LinkedIn Page Growth schema without breaking existing tables.

create table if not exists public.linkedin_discovery_keywords (
  id uuid primary key default gen_random_uuid(),
  keyword text not null,
  category text not null check (category in ('designation', 'industry', 'business_role', 'target_market')),
  enabled boolean not null default true,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (keyword, category)
);

create index if not exists idx_linkedin_discovery_keywords_enabled
  on public.linkedin_discovery_keywords (enabled, category);

create table if not exists public.linkedin_discovery_filters (
  id text primary key default 'default',
  countries text[] not null default '{}',
  industries text[] not null default '{}',
  designations text[] not null default '{}',
  company_name text not null default '',
  business_keywords text[] not null default '{}',
  updated_by text,
  updated_at timestamptz not null default now()
);

alter table public.linkedin_prospects
  add column if not exists source_url text,
  add column if not exists verification_status text not null default 'unverified_public_index'
    check (verification_status in ('unverified_public_index', 'verified_manual', 'unavailable')),
  add column if not exists retrieved_at timestamptz not null default now();

alter table public.linkedin_discovery_keywords enable row level security;
alter table public.linkedin_discovery_filters enable row level security;

-- Seed initial 10 designation keywords (idempotent)
insert into public.linkedin_discovery_keywords (keyword, category, enabled, created_by)
values
  ('CEO', 'designation', true, 'system-seed'),
  ('Founder', 'designation', true, 'system-seed'),
  ('Co-Founder', 'designation', true, 'system-seed'),
  ('Managing Director', 'designation', true, 'system-seed'),
  ('Chief Revenue Officer', 'designation', true, 'system-seed'),
  ('VP of Sales', 'designation', true, 'system-seed'),
  ('Sales Director', 'designation', true, 'system-seed'),
  ('Head of Marketing', 'designation', true, 'system-seed'),
  ('Business Development Director', 'designation', true, 'system-seed'),
  ('Chief Growth Officer', 'designation', true, 'system-seed')
on conflict (keyword, category) do nothing;

insert into public.linkedin_discovery_filters (id, countries, industries, designations, company_name, business_keywords)
values ('default', '{}', '{}', '{}', '', '{}')
on conflict (id) do nothing;
