-- Run this once in Supabase Dashboard > SQL Editor.
-- In Authentication > Providers, enable Google OAuth and add the local
-- and production redirect URLs used by the BZBEE app.

create table if not exists public.task_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.task_data enable row level security;

drop policy if exists "Users can read their own task data" on public.task_data;
create policy "Users can read their own task data"
  on public.task_data for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own task data" on public.task_data;
create policy "Users can insert their own task data"
  on public.task_data for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own task data" on public.task_data;
create policy "Users can update their own task data"
  on public.task_data for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own task data" on public.task_data;
create policy "Users can delete their own task data"
  on public.task_data for delete
  using (auth.uid() = user_id);

-- My Hive progress is stored separately from task rows.
create table if not exists public.user_hive (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_hive enable row level security;

drop policy if exists "Users can read their own hive" on public.user_hive;
create policy "Users can read their own hive"
  on public.user_hive for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own hive" on public.user_hive;
create policy "Users can insert their own hive"
  on public.user_hive for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own hive" on public.user_hive;
create policy "Users can update their own hive"
  on public.user_hive for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own hive" on public.user_hive;
create policy "Users can delete their own hive"
  on public.user_hive for delete
  using (auth.uid() = user_id);
