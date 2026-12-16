-- Treenit: tietokanta GitHub Pages -versiota varten.
-- Aja kerran Supabasen SQL Editorissa. Jokainen käyttäjä näkee vain omat rivinsä.

create table if not exists public.workouts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  ts         bigint not null default 0,
  data       jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists workouts_user_ts on public.workouts (user_id, ts);

create table if not exists public.program (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  data       jsonb not null,
  mtime      bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.workouts enable row level security;
alter table public.program  enable row level security;

drop policy if exists "omat treenit" on public.workouts;
create policy "omat treenit" on public.workouts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "oma ohjelma" on public.program;
create policy "oma ohjelma" on public.program for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.workouts, public.program to authenticated;
revoke all on public.workouts, public.program from anon;
