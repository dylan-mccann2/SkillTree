-- ============================================================
-- Goals Skill Tree - Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Users table
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Skills table (represents skill tree nodes)
-- Each skill can have a parent, forming the tree hierarchy.
-- Root nodes have parent_id = null.
create table skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  parent_id uuid references skills(id) on delete cascade,
  title text not null,
  description text,
  tier integer not null default 0,
  color text not null default '#64ffda',
  unlocked boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Indexes
create index skills_user_id_idx on skills(user_id);
create index skills_parent_id_idx on skills(parent_id);

-- Auto-update updated_at on row change
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger users_updated_at
  before update on users
  for each row execute function update_updated_at();

create trigger skills_updated_at
  before update on skills
  for each row execute function update_updated_at();

-- Row Level Security
alter table users enable row level security;
alter table skills enable row level security;
