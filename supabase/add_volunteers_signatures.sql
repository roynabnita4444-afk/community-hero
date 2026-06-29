-- Run this in Supabase SQL Editor (Dashboard > SQL Editor > New query)

-- 1. Volunteers table
CREATE TABLE IF NOT EXISTS public.volunteers (
  id uuid default gen_random_uuid() primary key,
  issue_id uuid references public.issues(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  message text,
  skill text not null,
  status text default 'offered',
  created_at timestamptz default now(),
  UNIQUE(issue_id, user_id)
);

-- 2. Issue signatures (petition) table
CREATE TABLE IF NOT EXISTS public.issue_signatures (
  id uuid default gen_random_uuid() primary key,
  issue_id uuid references public.issues(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  UNIQUE(issue_id, user_id)
);

-- 3. Add new columns to issues
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS volunteer_count int default 0;
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS signatures int default 0;

-- 4. Enable RLS on both tables
ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_signatures ENABLE ROW LEVEL SECURITY;

-- 5. RLS policies for volunteers
CREATE POLICY "public read volunteers"
  ON public.volunteers FOR SELECT USING (true);

CREATE POLICY "auth insert volunteers"
  ON public.volunteers FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 6. RLS policies for signatures
CREATE POLICY "public read signatures"
  ON public.issue_signatures FOR SELECT USING (true);

CREATE POLICY "auth insert signatures"
  ON public.issue_signatures FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
