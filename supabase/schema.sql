-- UserVault schema
-- Idempotent: safe to re-run

-- ──────────────────────────────────────────────────────────────────────────────
-- Table
-- ──────────────────────────────────────────────────────────────────────────────
create table if not exists public.users (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,
  email      text        unique not null,
  role       text        not null default 'viewer'
               check (role in ('admin', 'editor', 'viewer')),
  status     text        not null default 'active'
               check (status in ('active', 'invited', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ──────────────────────────────────────────────────────────────────────────────
-- updated_at trigger
-- ──────────────────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_users_updated_at on public.users;

create trigger trg_users_updated_at
before update on public.users
for each row execute function public.set_updated_at();

-- ──────────────────────────────────────────────────────────────────────────────
-- Row Level Security
-- ──────────────────────────────────────────────────────────────────────────────
alter table public.users enable row level security;

-- Drop and recreate to keep the file idempotent
drop policy if exists "authenticated_full_access" on public.users;

create policy "authenticated_full_access"
on public.users
for all
to authenticated
using (true)
with check (true);

-- anon role gets no policy → no access by default

-- ──────────────────────────────────────────────────────────────────────────────
-- Sample data
-- ──────────────────────────────────────────────────────────────────────────────
insert into public.users (name, email, role, status) values
  ('Alice Admin',   'alice@example.com',   'admin',  'active'),
  ('Bob Editor',    'bob@example.com',     'editor', 'active'),
  ('Carol Viewer',  'carol@example.com',   'viewer', 'invited'),
  ('Dave Suspended','dave@example.com',    'viewer', 'suspended')
on conflict (email) do nothing;
