create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.personal_workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint personal_workspaces_id_owner_id_key unique (id, owner_id)
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.personal_workspaces (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null check (char_length(btrim(body)) between 1 and 20000),
  entry_type text not null default 'note' check (entry_type = 'note'),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint journal_entry_workspace_owner_fkey
    foreign key (workspace_id, owner_id)
    references public.personal_workspaces (id, owner_id)
    on delete cascade
);

create index journal_entries_owner_timeline_idx
  on public.journal_entries (owner_id, occurred_at desc, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger personal_workspaces_set_updated_at
before update on public.personal_workspaces
for each row execute function public.set_updated_at();

create trigger journal_entries_set_updated_at
before update on public.journal_entries
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.personal_workspaces enable row level security;
alter table public.journal_entries enable row level security;

create policy "Profiles are readable by their owner"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Workspaces are readable by their owner"
  on public.personal_workspaces for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Users can create their own workspace"
  on public.personal_workspaces for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Users can maintain their own workspace"
  on public.personal_workspaces for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Journal entries are readable by their owner"
  on public.journal_entries for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Users can create entries in their own workspace"
  on public.journal_entries for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1
      from public.personal_workspaces workspace
      where workspace.id = journal_entries.workspace_id
        and workspace.owner_id = (select auth.uid())
    )
  );

create policy "Users can update their own journal entries"
  on public.journal_entries for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1
      from public.personal_workspaces workspace
      where workspace.id = journal_entries.workspace_id
        and workspace.owner_id = (select auth.uid())
    )
  );

create policy "Users can delete their own journal entries"
  on public.journal_entries for delete to authenticated
  using (owner_id = (select auth.uid()));

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.personal_workspaces to authenticated;
grant select, insert, update, delete on public.journal_entries to authenticated;

comment on table public.personal_workspaces is
  'One private personal workspace per Supabase Auth user; independent of any project.';
comment on table public.journal_entries is
  'Owner-controlled personal records. Project or community sharing must be an explicit association.';
