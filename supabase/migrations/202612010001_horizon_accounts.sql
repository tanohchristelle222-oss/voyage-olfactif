begin;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object')
);

create table if not exists public.project_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (
    jsonb_typeof(state) = 'object'
    and state ? 'draft' and jsonb_typeof(state->'draft') = 'object'
    and state ? 'projects' and jsonb_typeof(state->'projects') = 'array'
  ),
  revision integer not null check (revision > 0),
  write_id uuid not null
);

alter table public.profiles enable row level security;
alter table public.project_workspaces enable row level security;

revoke all on public.profiles, public.project_workspaces from public, anon, authenticated;
grant select, insert, update on public.profiles, public.project_workspaces to authenticated;

drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Create own profile" on public.profiles;
create policy "Create own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Read own workspace" on public.project_workspaces;
create policy "Read own workspace" on public.project_workspaces
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Create own workspace" on public.project_workspaces;
create policy "Create own workspace" on public.project_workspaces
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Update own workspace" on public.project_workspaces;
create policy "Update own workspace" on public.project_workspaces
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
