create table public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.skills(id) on delete set null,
  title text not null,
  description text,
  tier integer not null default 0,
  color text not null default '#64ffda',
  unlocked boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index skills_user_id_idx on public.skills(user_id);
create index skills_parent_id_idx on public.skills(parent_id);
