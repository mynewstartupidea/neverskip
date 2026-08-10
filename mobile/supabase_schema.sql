-- ─── Neverskip / Showed Up schema ─────────────────────────────────────────────
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- All tables prefixed ns_ to avoid collision with other projects in this account

-- ── Profiles ──────────────────────────────────────────────────────────────────
create table if not exists ns_profiles (
  id              uuid references auth.users on delete cascade primary key,
  display_name    text,
  avatar_url      text,
  gym_location    jsonb,
  settings        jsonb default '{"gymTime":"06:30","daysPerWeek":4,"tone":"savage"}'::jsonb,
  skip_pass_count int  default 1,
  skip_pass_used_date text,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

alter table ns_profiles enable row level security;

create policy "Users can read own profile"
  on ns_profiles for select using (auth.uid() = id);

create policy "Users can insert own profile"
  on ns_profiles for insert with check (auth.uid() = id);

create policy "Users can update own profile"
  on ns_profiles for update using (auth.uid() = id);

-- ── Check-ins ─────────────────────────────────────────────────────────────────
create table if not exists ns_check_ins (
  id              uuid default gen_random_uuid() primary key,
  user_id         uuid references auth.users on delete cascade not null,
  checked_in_date date not null,
  duration_min    int,
  verified        boolean default false,
  gym_photo_url   text,
  created_at      timestamptz default now(),
  unique (user_id, checked_in_date)
);

alter table ns_check_ins enable row level security;

create policy "Users can read own check-ins"
  on ns_check_ins for select using (auth.uid() = user_id);

create policy "Users can insert own check-ins"
  on ns_check_ins for insert with check (auth.uid() = user_id);

create policy "Users can update own check-ins"
  on ns_check_ins for update using (auth.uid() = user_id);

-- ── Workout sessions ──────────────────────────────────────────────────────────
create table if not exists ns_workout_sessions (
  id           text primary key,
  user_id      uuid references auth.users on delete cascade not null,
  session_date bigint not null,
  duration_min int    not null,
  exercises    jsonb  not null default '[]'::jsonb,
  created_at   timestamptz default now()
);

alter table ns_workout_sessions enable row level security;

create policy "Users can read own workouts"
  on ns_workout_sessions for select using (auth.uid() = user_id);

create policy "Users can insert own workouts"
  on ns_workout_sessions for insert with check (auth.uid() = user_id);

create policy "Users can delete own workouts"
  on ns_workout_sessions for delete using (auth.uid() = user_id);

-- ── Circles (Phase 2 — create now, use later) ─────────────────────────────────
create table if not exists ns_circles (
  id               uuid default gen_random_uuid() primary key,
  name             text not null,
  invite_code      text not null unique,
  stakes_text      text,
  owner_id         uuid references auth.users on delete cascade not null,
  week_start_day   int default 1,
  min_sessions_per_week int default 4,
  created_at       timestamptz default now()
);

alter table ns_circles enable row level security;

create table if not exists ns_circle_members (
  circle_id  uuid references ns_circles on delete cascade,
  user_id    uuid references auth.users on delete cascade,
  joined_at  timestamptz default now(),
  primary key (circle_id, user_id)
);

alter table ns_circle_members enable row level security;

-- Circle members can see their circle
create policy "Members can read their circles"
  on ns_circles for select
  using (
    auth.uid() = owner_id or
    exists (select 1 from ns_circle_members where circle_id = ns_circles.id and user_id = auth.uid())
  );

create policy "Members can read circle membership"
  on ns_circle_members for select
  using (
    exists (select 1 from ns_circle_members m where m.circle_id = circle_id and m.user_id = auth.uid())
  );

-- ── Auto-update updated_at on profiles ────────────────────────────────────────
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger ns_profiles_updated_at
  before update on ns_profiles
  for each row execute function update_updated_at();
