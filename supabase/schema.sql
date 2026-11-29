-- Précis prototype: feedback taps. Run once in the Supabase SQL editor.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  story_id text not null,
  persona_id text,
  vote text not null check (vote in ('useful', 'not_for_me')),
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

-- Anyone may add a tap; nobody can read or change taps through the public key.
create policy "insert feedback" on public.feedback for insert to anon with check (true);
