-- FindIt AI — Production PostgreSQL + Supabase Auth + RLS Schema
-- Run via Supabase CLI or SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Campuses
create table if not exists public.campuses (
  id text primary key,
  name text not null,
  domain text,
  created_at timestamptz not null default now()
);

insert into public.campuses (id, name, domain) values
  ('campus-north', 'North University Campus', 'university.edu'),
  ('campus-metro', 'Downtown Innovation Campus', 'metro.edu')
on conflict (id) do nothing;

-- 2. User Profiles (linked to Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'staff')),
  campus_id text not null references public.campuses(id),
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Public-safe Item Reports (NO private evidence or secrets stored here)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  campus_id text not null references public.campuses(id),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('lost', 'found')),
  title text not null check (char_length(title) between 3 and 160),
  category text not null,
  description text not null check (char_length(description) between 5 and 2000),
  location text not null,
  occurred_at timestamptz not null,
  image_url text,
  color_signature int[] default '{128,128,128}',
  status text not null default 'open' check (status in ('open', 'matched', 'recovered', 'closed')),
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_campus_type_status
  on public.reports (campus_id, type, status, created_at desc);
create index if not exists idx_reports_owner
  on public.reports (owner_id, created_at desc);

-- 4. Private Evidence (Strictly isolated — never readable by non-staff/non-owner via RLS)
create table if not exists public.private_evidence (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.reports(id) on delete cascade,
  campus_id text not null references public.campuses(id),
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  secret_clues jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 5. Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  campus_id text not null references public.campuses(id),
  lost_report_id uuid not null references public.reports(id) on delete cascade,
  found_report_id uuid not null references public.reports(id) on delete cascade,
  match_score int not null check (match_score between 0 and 100),
  engine text not null check (engine in ('rule-based', 'ai-assisted')),
  model_version text not null default 'rule-v2',
  breakdown jsonb not null default '{}'::jsonb,
  reasons text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (lost_report_id, found_report_id)
);

create index if not exists idx_matches_campus_status
  on public.matches (campus_id, status, match_score desc);

-- 6. Claims
create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  campus_id text not null references public.campuses(id),
  match_id uuid not null references public.matches(id) on delete cascade,
  lost_report_id uuid not null references public.reports(id) on delete cascade,
  found_report_id uuid not null references public.reports(id) on delete cascade,
  claimant_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'under_review'
    check (status in ('under_review', 'insufficient_evidence', 'approved', 'handoff_scheduled', 'recovered', 'rejected')),
  attempt_count int not null default 1 check (attempt_count between 1 and 5),
  submitted_answers jsonb not null default '[]'::jsonb,
  evidence_summary text,
  reviewed_by uuid references public.profiles(id),
  review_note text,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_claims_campus_status
  on public.claims (campus_id, status, created_at desc);

-- 7. Staff Custody Records
create table if not exists public.custody_records (
  id uuid primary key default gen_random_uuid(),
  campus_id text not null references public.campuses(id),
  found_report_id uuid not null unique references public.reports(id) on delete cascade,
  staff_id uuid not null references public.profiles(id),
  storage_location text not null,
  confirmed_at timestamptz not null default now()
);

-- 8. Cryptographic Handover Tokens (only SHA-256 hash stored, never plaintext)
create table if not exists public.handover_tokens (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null unique references public.claims(id) on delete cascade,
  campus_id text not null references public.campuses(id),
  token_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  max_attempts int not null default 5,
  consumed_at timestamptz,
  issued_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 9. Handover Receipts
create table if not exists public.handover_receipts (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null unique references public.claims(id) on delete cascade,
  campus_id text not null references public.campuses(id),
  staff_id uuid not null references public.profiles(id),
  claimant_id uuid not null references public.profiles(id),
  idempotency_key text unique,
  completed_at timestamptz not null default now()
);

-- 10. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  campus_id text not null references public.campuses(id),
  dedup_key text unique,
  category text not null,
  title text not null,
  message text not null,
  match_id uuid references public.matches(id) on delete set null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_read
  on public.notifications (user_id, read, created_at desc);

-- 11. Audit Events
create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  campus_id text not null references public.campuses(id),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.private_evidence enable row level security;
alter table public.matches enable row level security;
alter table public.claims enable row level security;
alter table public.custody_records enable row level security;
alter table public.handover_tokens enable row level security;
alter table public.handover_receipts enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_events enable row level security;

-- Helper functions
create or replace function public.current_user_campus()
returns text language sql stable security definer as $$
  select campus_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_campus_staff(target_campus text)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'staff' and campus_id = target_campus
  );
$$;

-- Profiles: users read own profile; staff read campus profiles; students CANNOT escalate role
create policy "profiles_select_own_or_staff" on public.profiles
  for select using (id = auth.uid() or public.is_campus_staff(campus_id));

create policy "profiles_update_self_no_role_change" on public.profiles
  for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select role from public.profiles where id = auth.uid())
    and campus_id = (select campus_id from public.profiles where id = auth.uid())
  );

-- Reports: authenticated campus members can view public reports in their campus
create policy "reports_select_campus" on public.reports
  for select using (auth.uid() is not null and campus_id = public.current_user_campus());

create policy "reports_insert_own" on public.reports
  for insert with check (auth.uid() = owner_id and campus_id = public.current_user_campus());

create policy "reports_update_own_or_staff" on public.reports
  for update using (owner_id = auth.uid() or public.is_campus_staff(campus_id));

-- Private Evidence: ONLY submitter or same-campus staff (never other students or anonymous)
create policy "private_evidence_select_restricted" on public.private_evidence
  for select using (submitted_by = auth.uid() or public.is_campus_staff(campus_id));

create policy "private_evidence_insert_own" on public.private_evidence
  for insert with check (submitted_by = auth.uid() and campus_id = public.current_user_campus());

-- Matches: campus-scoped for authenticated users
create policy "matches_select_campus" on public.matches
  for select using (auth.uid() is not null and campus_id = public.current_user_campus());

-- Claims: claimant or same-campus staff
create policy "claims_select_own_or_staff" on public.claims
  for select using (claimant_id = auth.uid() or public.is_campus_staff(campus_id));

create policy "claims_insert_own" on public.claims
  for insert with check (claimant_id = auth.uid() and campus_id = public.current_user_campus());

-- Custody Records: same-campus staff only
create policy "custody_staff_only" on public.custody_records
  for all using (public.is_campus_staff(campus_id));

-- Handover Tokens: NEVER directly readable by clients (managed via SECURITY DEFINER RPC / server)
create policy "handover_tokens_no_direct_access" on public.handover_tokens
  for select using (false);

-- Handover Receipts: claimant or same-campus staff
create policy "receipts_select_own_or_staff" on public.handover_receipts
  for select using (claimant_id = auth.uid() or public.is_campus_staff(campus_id));

-- Notifications: strictly owner-only
create policy "notifications_select_own" on public.notifications
  for select using (user_id = auth.uid());

create policy "notifications_update_own" on public.notifications
  for update using (user_id = auth.uid());

-- Audit Events: same-campus staff only
create policy "audit_staff_only" on public.audit_events
  for select using (public.is_campus_staff(campus_id));

-- ==========================================
-- ATOMIC HANDOVER TRANSACTION (RPC)
-- ==========================================
create or replace function public.complete_handover_tx(
  p_claim_id uuid,
  p_staff_id uuid,
  p_token_hash text,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_claim public.claims%rowtype;
  v_token public.handover_tokens%rowtype;
  v_custody public.custody_records%rowtype;
begin
  -- Idempotency check
  if exists (select 1 from public.handover_receipts where idempotency_key = p_idempotency_key) then
    return jsonb_build_object('ok', true, 'idempotent', true);
  end if;

  select * into v_claim from public.claims where id = p_claim_id for update;
  if not found then
    raise exception 'CLAIM_NOT_FOUND';
  end if;

  if not public.is_campus_staff(v_claim.campus_id) then
    raise exception 'FORBIDDEN_STAFF_ONLY';
  end if;

  if v_claim.claimant_id = p_staff_id then
    raise exception 'FORBIDDEN_SELF_HANDOVER';
  end if;

  if v_claim.status not in ('approved', 'handoff_scheduled') then
    raise exception 'INVALID_CLAIM_STATE';
  end if;

  select * into v_custody from public.custody_records where found_report_id = v_claim.found_report_id;
  if not found then
    raise exception 'CUSTODY_NOT_CONFIRMED';
  end if;

  select * into v_token from public.handover_tokens where claim_id = p_claim_id for update;
  if not found or v_token.consumed_at is not null then
    raise exception 'TOKEN_INVALID_OR_CONSUMED';
  end if;

  if v_token.expires_at < now() then
    raise exception 'TOKEN_EXPIRED';
  end if;

  if v_token.attempts >= v_token.max_attempts then
    raise exception 'TOKEN_MAX_ATTEMPTS_EXCEEDED';
  end if;

  if v_token.token_hash <> p_token_hash then
    update public.handover_tokens set attempts = attempts + 1 where id = v_token.id;
    raise exception 'TOKEN_MISMATCH';
  end if;

  -- Consume token atomically
  update public.handover_tokens
    set consumed_at = now(), attempts = attempts + 1
    where id = v_token.id;

  -- Close claim & linked reports
  update public.claims set status = 'recovered', updated_at = now() where id = p_claim_id;
  update public.reports set status = 'recovered', updated_at = now()
    where id in (v_claim.lost_report_id, v_claim.found_report_id);
  update public.matches set status = 'resolved'
    where lost_report_id = v_claim.lost_report_id or found_report_id = v_claim.found_report_id;

  -- Reject competing active claims on the same found item
  update public.claims
    set status = 'rejected', review_note = 'Resolved in favour of verified handover.', updated_at = now()
    where found_report_id = v_claim.found_report_id
      and id <> p_claim_id
      and status in ('under_review', 'insufficient_evidence', 'approved', 'handoff_scheduled');

  -- Receipt & Audit
  insert into public.handover_receipts (claim_id, campus_id, staff_id, claimant_id, idempotency_key)
    values (p_claim_id, v_claim.campus_id, p_staff_id, v_claim.claimant_id, p_idempotency_key);

  insert into public.audit_events (campus_id, actor_id, action, entity_type, entity_id, metadata)
    values (v_claim.campus_id, p_staff_id, 'HANDOVER_COMPLETED', 'claim', p_claim_id, jsonb_build_object('found_report_id', v_claim.found_report_id));

  return jsonb_build_object('ok', true, 'claimId', p_claim_id, 'status', 'recovered');
end;
$$;
