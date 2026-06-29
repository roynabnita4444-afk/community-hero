-- Run this in Supabase SQL Editor.

-- ============================================================
-- EXTENSIONS
-- ============================================================
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

-- 1. profiles
create table if not exists public.profiles (
  id              uuid        not null references auth.users(id) on delete cascade,
  username        text        not null unique,
  avatar_url      text,
  points          int         not null default 0,
  reports_count   int         not null default 0,
  verified_count  int         not null default 0,
  created_at      timestamptz not null default now(),

  constraint profiles_pkey                         primary key (id),
  constraint profiles_points_non_negative          check (points >= 0),
  constraint profiles_reports_count_non_negative   check (reports_count >= 0),
  constraint profiles_verified_count_non_negative  check (verified_count >= 0)
);

-- 2. issues
create table if not exists public.issues (
  id          uuid             not null default gen_random_uuid(),
  user_id     uuid             not null references public.profiles(id) on delete cascade,
  title       text             not null,
  description text,
  category    text             not null,
  severity    text             not null,
  status      text             not null default 'open',
  lat         double precision not null,
  lng         double precision not null,
  address     text,
  image_url   text,
  ai_analysis jsonb,
  upvotes     int              not null default 0,
  created_at  timestamptz      not null default now(),
  updated_at  timestamptz      not null default now(),

  constraint issues_pkey              primary key (id),
  constraint issues_title_length      check (char_length(title) <= 120),
  constraint issues_category_enum     check (
    category in (
      'pothole',
      'water_leakage',
      'streetlight',
      'waste_management',
      'road_damage',
      'flooding',
      'other'
    )
  ),
  constraint issues_severity_enum     check (severity in ('low', 'medium', 'high', 'critical')),
  constraint issues_status_enum       check (status   in ('open', 'in_progress', 'resolved')),
  constraint issues_upvotes_non_negative check (upvotes >= 0)
);

-- 3. issue_votes
create table if not exists public.issue_votes (
  id         uuid        not null default gen_random_uuid(),
  issue_id   uuid        not null references public.issues(id)   on delete cascade,
  user_id    uuid        not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),

  constraint issue_votes_pkey        primary key (id),
  constraint issue_votes_unique_vote unique (issue_id, user_id)
);

-- 4. comments
create table if not exists public.comments (
  id         uuid        not null default gen_random_uuid(),
  issue_id   uuid        not null references public.issues(id)   on delete cascade,
  user_id    uuid        not null references public.profiles(id) on delete cascade,
  content    text        not null,
  created_at timestamptz not null default now(),

  constraint comments_pkey             primary key (id),
  constraint comments_content_nonempty check (char_length(content) > 0)
);

-- ============================================================
-- INDEXES
-- ============================================================

create index if not exists idx_issues_status     on public.issues (status);
create index if not exists idx_issues_category   on public.issues (category);
create index if not exists idx_issues_lat_lng    on public.issues (lat, lng);
create index if not exists idx_issues_created_at on public.issues (created_at desc);

-- ============================================================
-- UPDATED_AT TRIGGER HELPER
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger issues_set_updated_at
  before update on public.issues
  for each row
  execute procedure public.set_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles    enable row level security;
alter table public.issues      enable row level security;
alter table public.issue_votes enable row level security;
alter table public.comments    enable row level security;

-- ---------- profiles ----------

create policy "profiles_public_read"
  on public.profiles
  for select
  using (true);

create policy "profiles_owner_update"
  on public.profiles
  for update
  using  (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------- issues ----------

create policy "issues_public_read"
  on public.issues
  for select
  using (true);

create policy "issues_authenticated_insert"
  on public.issues
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "issues_owner_update"
  on public.issues
  for update
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- issue_votes ----------

create policy "issue_votes_public_read"
  on public.issue_votes
  for select
  using (true);

create policy "issue_votes_authenticated_insert"
  on public.issue_votes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "issue_votes_owner_delete"
  on public.issue_votes
  for delete
  using (auth.uid() = user_id);

-- ---------- comments ----------

create policy "comments_public_read"
  on public.comments
  for select
  using (true);

create policy "comments_authenticated_insert"
  on public.comments
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- ============================================================
-- POSTGRES FUNCTIONS
-- ============================================================

-- 1. handle_new_user — auto-creates a profile row when a new auth.users row is inserted.
--    Username = email prefix before '@' + first 6 chars of the uid (without dashes)
--    to avoid collisions when multiple users share the same email prefix.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
begin
  v_username := split_part(new.email, '@', 1)
                || '_'
                || substr(replace(new.id::text, '-', ''), 1, 6);

  insert into public.profiles (id, username)
  values (new.id, v_username)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 2. increment_points — security definer; increments points + reports_count for a user.
create or replace function public.increment_points(
  p_user_id uuid,
  amount    int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set
    points        = points        + amount,
    reports_count = reports_count + 1
  where id = p_user_id;
end;
$$;

-- 3. increment_issue_upvotes — security definer; increments upvotes on an issue.
create or replace function public.increment_issue_upvotes(
  p_issue_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.issues
  set upvotes = upvotes + 1
  where id = p_issue_id;
end;
$$;

-- ============================================================
-- TRIGGERS
-- ============================================================

-- after_auth_user_created → calls handle_new_user() after insert on auth.users
create or replace trigger after_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_user();

-- ============================================================
-- REALTIME
-- ============================================================

-- Add the issues table to the supabase_realtime publication so that
-- connected clients receive live INSERT / UPDATE / DELETE events.
alter publication supabase_realtime add table public.issues;
