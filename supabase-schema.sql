-- BZBEE Supabase schema.
-- Run this in Supabase Dashboard > SQL Editor.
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

-- Legacy To Do client compatibility from the existing GitHub history.
-- Keeping this table preserves the older deployed client without changing
-- the current BZBEE task_data/user_hive storage model.
create table if not exists public.todos (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  text text not null,
  done boolean default false,
  subtasks jsonb default '[]'::jsonb,
  due_date text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.todos enable row level security;

drop policy if exists "Users can view their own todos" on public.todos;
create policy "Users can view their own todos"
  on public.todos for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own todos" on public.todos;
create policy "Users can insert their own todos"
  on public.todos for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own todos" on public.todos;
create policy "Users can update their own todos"
  on public.todos for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own todos" on public.todos;
create policy "Users can delete their own todos"
  on public.todos for delete
  using (auth.uid() = user_id);

create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists update_todos_updated_at on public.todos;
create trigger update_todos_updated_at
  before update on public.todos
  for each row
  execute function public.update_updated_at_column();
