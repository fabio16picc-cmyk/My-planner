-- Esegui tutto questo script in Supabase > SQL Editor.
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  date date not null,
  time time,
  category text default 'Personale',
  done boolean not null default false,
  reminder_minutes integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Nota senza titolo',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tasks enable row level security;
alter table public.notes enable row level security;

create policy "Users can view their own tasks" on public.tasks
for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert their own tasks" on public.tasks
for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update their own tasks" on public.tasks
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own tasks" on public.tasks
for delete to authenticated using (auth.uid() = user_id);

create policy "Users can view their own notes" on public.notes
for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert their own notes" on public.notes
for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update their own notes" on public.notes
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own notes" on public.notes
for delete to authenticated using (auth.uid() = user_id);

create index if not exists tasks_user_date_idx on public.tasks(user_id, date);
create index if not exists notes_user_updated_idx on public.notes(user_id, updated_at desc);
