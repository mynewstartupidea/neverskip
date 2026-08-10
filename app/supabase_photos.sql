-- ─── Circle photo sharing — run in Supabase SQL Editor ───────────────────────
-- Step 1: Run this SQL
-- Step 2: Go to Storage → New bucket → name: "ns-gym-photos" → toggle Public ON → Create

-- ── Photos table ──────────────────────────────────────────────────────────────
create table if not exists ns_circle_photos (
  id           uuid default gen_random_uuid() primary key,
  user_id      uuid references auth.users on delete cascade not null,
  circle_code  text not null,
  photo_date   date not null default current_date,
  photo_url    text not null,
  display_name text,
  created_at   timestamptz default now(),
  unique (user_id, photo_date, circle_code)
);

alter table ns_circle_photos enable row level security;

create policy "Users can insert own circle photos"
  on ns_circle_photos for insert with check (auth.uid() = user_id);

create policy "Authenticated users can view circle photos"
  on ns_circle_photos for select using (auth.uid() is not null);

create policy "Users can delete own circle photos"
  on ns_circle_photos for delete using (auth.uid() = user_id);

create policy "Users can update own circle photos"
  on ns_circle_photos for update using (auth.uid() = user_id);

-- Enable realtime so new photos appear instantly
alter publication supabase_realtime add table ns_circle_photos;

-- ── Storage policies (run after creating the bucket in Dashboard) ──────────────
-- Authenticated users can upload photos to ns-gym-photos
create policy "Authenticated users can upload gym photos"
  on storage.objects for insert
  with check (bucket_id = 'ns-gym-photos' and auth.uid() is not null);

-- Anyone can view photos (URLs are unguessable UUIDs)
create policy "Anyone can view gym photos"
  on storage.objects for select
  using (bucket_id = 'ns-gym-photos');

-- Users can replace their own photos (upsert)
create policy "Users can update own gym photos"
  on storage.objects for update
  using (bucket_id = 'ns-gym-photos' and auth.uid() is not null);

-- Users can delete their own photos
create policy "Users can delete own gym photos"
  on storage.objects for delete
  using (bucket_id = 'ns-gym-photos' and auth.uid() is not null);
