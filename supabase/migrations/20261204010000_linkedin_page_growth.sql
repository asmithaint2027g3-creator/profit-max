-- LinkedIn Company Page Growth (ProfitMachines.Work)
-- Stores daily discovered B2B prospects, approval queue, manual Page invitation outcomes,
-- daily discovery run logs, and verified-only Page follower/credit snapshots.

create table if not exists public.linkedin_prospects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  designation text not null,
  company text not null,
  industry text not null,
  country text not null,
  linkedin_url text not null,
  linkedin_url_normalized text not null unique,
  relevance_score integer not null check (relevance_score >= 0 and relevance_score <= 100),
  selection_reason text not null,
  source_provider text not null,
  collection_date date not null,
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
  invitation_status text not null default 'pending_eligibility' check (invitation_status in ('pending_eligibility', 'sent_manual', 'already_following', 'not_eligible')),
  approved_by text,
  approved_at timestamptz,
  invitation_updated_by text,
  invitation_updated_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_linkedin_prospects_collection_date
  on public.linkedin_prospects (collection_date desc);

create index if not exists idx_linkedin_prospects_status
  on public.linkedin_prospects (approval_status, invitation_status);

create table if not exists public.linkedin_growth_runs (
  id uuid primary key default gen_random_uuid(),
  run_date date not null,
  timezone text not null default 'Asia/Kolkata',
  provider text not null,
  trigger_type text not null check (trigger_type in ('cron', 'manual')),
  candidates_fetched integer not null default 0,
  prospects_selected integer not null default 0,
  duplicates_skipped integer not null default 0,
  status text not null check (status in ('completed', 'provider_unconfigured', 'daily_cap_reached', 'error')),
  notes text,
  triggered_by text,
  created_at timestamptz not null default now()
);

create index if not exists idx_linkedin_growth_runs_date
  on public.linkedin_growth_runs (run_date desc, created_at desc);

create table if not exists public.linkedin_page_snapshots (
  id uuid primary key default gen_random_uuid(),
  snapshot_date date not null,
  follower_count integer check (follower_count is null or follower_count >= 0),
  available_invite_credits integer check (available_invite_credits is null or available_invite_credits >= 0),
  verification_source text not null,
  verified_by text not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_linkedin_page_snapshots_date
  on public.linkedin_page_snapshots (snapshot_date desc, created_at desc);

alter table public.linkedin_prospects enable row level security;
alter table public.linkedin_growth_runs enable row level security;
alter table public.linkedin_page_snapshots enable row level security;
