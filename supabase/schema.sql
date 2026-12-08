-- Firefighter Fitness Tracker – Supabase schema
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Every table has Row Level Security so each user can only see and change their own rows.

-- 1. Profiles: one row per signed-in user ---------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 2. Goals: one target per user per exercise -------------------------------
create table if not exists public.goals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade default auth.uid(),
  exercise     text not null check (exercise in ('run_2mi', 'pushups_2min', 'pullups', 'plank')),
  target_value numeric not null check (target_value > 0),
  unit         text not null check (unit in ('seconds', 'reps')),
  updated_at   timestamptz not null default now(),
  unique (user_id, exercise)
);

-- 3. Results: dated fitness results ----------------------------------------
-- exercise = 'other' is a workout the user names themselves (custom_name).
-- Its amount is optional (unit 'none' means no amount was recorded).
create table if not exists public.results (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  exercise    text not null check (exercise in ('run_2mi', 'pushups_2min', 'pullups', 'plank', 'other')),
  custom_name text check (custom_name is null or char_length(custom_name) between 1 and 60),
  result_date date not null check (result_date <= current_date + 1),
  value       numeric check (value is null or value > 0),
  unit        text not null check (unit in ('seconds', 'reps', 'miles', 'none')),
  notes       text check (notes is null or char_length(notes) <= 200),
  created_at  timestamptz not null default now(),
  -- The four tracked exercises always need a score; "other" needs a name,
  -- and has a value exactly when a unit was chosen.
  constraint results_shape check (
    (exercise <> 'other' and value is not null and unit in ('seconds', 'reps') and custom_name is null)
    or (exercise = 'other' and custom_name is not null and ((unit = 'none') = (value is null)))
  )
);

create index if not exists results_user_exercise_date_idx
  on public.results (user_id, exercise, result_date);

-- Table access for signed-in users (newer Supabase projects don't grant this automatically).
-- Row Level Security below still limits each user to their own rows. Signed-out visitors get nothing.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.goals, public.results to authenticated;

-- Row Level Security ---------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.goals    enable row level security;
alter table public.results  enable row level security;

drop policy if exists "profiles: own rows" on public.profiles;
create policy "profiles: own rows" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "goals: own rows" on public.goals;
create policy "goals: own rows" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "results: own rows" on public.results;
create policy "results: own rows" on public.results
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
