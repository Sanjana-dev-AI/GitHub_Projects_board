-- The portfolio_admins list is managed only from the Supabase SQL editor.
-- Do not add client-side INSERT/UPDATE/DELETE policies for this table.
create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.portfolio_admins enable row level security;
revoke all on public.portfolio_admins from anon, authenticated;
grant select on public.portfolio_admins to authenticated;

drop policy if exists "Users can see their own portfolio admin entry" on public.portfolio_admins;
create policy "Users can see their own portfolio admin entry"
  on public.portfolio_admins for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.portfolio_projects (
  id text primary key,
  name text not null,
  type text not null,
  category text not null,
  description text not null default '',
  repo_url text,
  board_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.portfolio_projects enable row level security;

grant select on public.portfolio_projects to anon, authenticated;
grant insert, update, delete on public.portfolio_projects to authenticated;

drop policy if exists "Anyone can view portfolio projects" on public.portfolio_projects;
create policy "Anyone can view portfolio projects"
  on public.portfolio_projects for select
  to anon, authenticated
  using (true);

drop policy if exists "Portfolio owner can add projects" on public.portfolio_projects;
create policy "Portfolio owner can add projects"
  on public.portfolio_projects for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.portfolio_admins
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "Portfolio owner can edit projects" on public.portfolio_projects;
create policy "Portfolio owner can edit projects"
  on public.portfolio_projects for update
  to authenticated
  using (
    exists (
      select 1
      from public.portfolio_admins
      where user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.portfolio_admins
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "Portfolio owner can delete projects" on public.portfolio_projects;
create policy "Portfolio owner can delete projects"
  on public.portfolio_projects for delete
  to authenticated
  using (
    exists (
      select 1
      from public.portfolio_admins
      where user_id = (select auth.uid())
    )
  );

insert into public.portfolio_projects (id, name, type, category, description, board_url)
values (
  'dsa-java',
  'DSA with Java',
  'DSA',
  'Programming',
  'A learning and practice tracker for building strong data structures and algorithms fundamentals.',
  'https://github.com/users/Sanjana-dev-AI/projects/8'
)
on conflict (id) do nothing;
