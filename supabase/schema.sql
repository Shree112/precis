-- Précis prototype schema. Run once in the Supabase SQL editor.

-- 1. Reader profiles, drafted by the onboarding agent and confirmed by the reader.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text,
  designation text not null,
  company_type text not null,
  company_name text,
  sectors text[] not null default '{}',
  watchlist text[] not null default '{}',
  news_types text[] not null default '{}',
  budget_min int not null default 5 check (budget_min in (2, 5, 10)),
  whatsapp_opt_in boolean not null default false,
  agent_note text,
  updated_at timestamptz not null default now()
);

-- 2. Each reader's brief per replay day, picked by the Editor agent (kept so "seen yesterday" works).
create table if not exists public.user_briefs (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  items jsonb not null,
  editor_model text,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- 3. Useful / Not for me taps.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  story_id text not null,
  persona_id text,
  user_id uuid references auth.users (id) on delete cascade,
  vote text not null check (vote in ('useful', 'not_for_me')),
  created_at timestamptz not null default now()
);
alter table public.feedback add column if not exists user_id uuid references auth.users (id) on delete cascade;

-- 4. Where the reader is and how wide they want to look (added 29 Nov).
alter table public.profiles add column if not exists location text;
alter table public.profiles add column if not exists country text;
alter table public.profiles add column if not exists coverage text not null default 'home';
alter table public.profiles add column if not exists whatsapp_number text;

alter table public.profiles enable row level security;
alter table public.user_briefs enable row level security;
alter table public.feedback enable row level security;

-- Readers see and change only their own rows.
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own briefs" on public.user_briefs;
create policy "own briefs" on public.user_briefs for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "insert feedback" on public.feedback;
create policy "insert feedback" on public.feedback for insert to anon, authenticated with check (user_id is null or auth.uid() = user_id);

-- Data API access (this project does not grant it to new tables automatically). RLS above still limits rows.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.user_briefs to authenticated;
grant insert on public.feedback to anon, authenticated;

-- 30 Nov: reader-chosen delivery time
alter table profiles add column if not exists delivery_time text default '07:00';
alter table profiles add column if not exists timezone text default 'Asia/Kolkata';
alter table profiles add column if not exists last_sent_on date;
