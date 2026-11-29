import type { SupabaseClient } from '@supabase/supabase-js';
import { buildUserBrief, emptyLearned, type Learned } from './editor';
import { days, getStory } from './data';
import { currentUser, supabaseServer } from './supabase/server';
import type { Profile } from './topics';
import type { BriefItem, Story } from './types';

export interface UserBriefRow { day: string; items: BriefItem[]; editor_model: string | null }

export async function loadProfile(): Promise<{ userId: string; email: string | null; profile: Profile | null } | null> {
  const user = await currentUser();
  if (!user) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
  return { userId: user.id, email: user.email ?? null, profile: (data as Profile) ?? null };
}

/** Turns the reader's Useful / Not for me taps into topic weights the Editor uses for later briefs. */
export async function loadLearned(userId: string, client?: SupabaseClient): Promise<Learned> {
  const sb = client ?? await supabaseServer();
  const { data } = await sb.from('feedback').select('story_id, vote, created_at').eq('user_id', userId).order('created_at', { ascending: true });
  const learned = emptyLearned();
  const last = new Map<string, string>();
  for (const r of data ?? []) last.set(String(r.story_id), String(r.vote));
  for (const [id, vote] of last) {
    const s = getStory(id);
    if (!s) continue;
    const bucket = vote === 'useful' ? learned.up : learned.down;
    for (const t of s.topics) bucket.set(t, (bucket.get(t) ?? 0) + 1);
    (vote === 'useful' ? learned.upHeadlines : learned.downHeadlines).push(s.headline);
  }
  return learned;
}

/**
 * Returns the reader's briefs up to `uptoDay`, building missing ones in order. Building lazily, day by
 * day, means feedback given on Thursday's brief shapes Friday's, and "seen yesterday" uses the reader's
 * own earlier brief (incremental updates).
 */
export async function ensureUserBriefs(profile: Profile, uptoDay: string = days[days.length - 1], client?: SupabaseClient): Promise<UserBriefRow[]> {
  const sb = client ?? await supabaseServer();
  const { data } = await sb.from('user_briefs').select('day, items, editor_model').eq('user_id', profile.user_id);
  const rows = new Map<string, UserBriefRow>((data ?? []).map((r) => [String(r.day), r as UserBriefRow]));
  const out: UserBriefRow[] = [];
  const seenThreads = new Set<string>();
  let learned: Learned | null = null;
  for (const day of days) {
    if (day > uptoDay) {
      const existing = rows.get(day);
      if (existing) out.push(existing);
      continue;
    }
    let row = rows.get(day);
    if (!row) {
      learned ??= await loadLearned(profile.user_id, client);
      const b = await buildUserBrief(profile, day, seenThreads, learned);
      row = { day, items: b.items, editor_model: b.model };
      await sb.from('user_briefs').upsert({ user_id: profile.user_id, day, items: b.items, editor_model: b.model });
    }
    out.push(row);
    for (const it of row.items) {
      const t = getStory(it.storyId)?.thread;
      if (t) seenThreads.add(t);
    }
  }
  return out;
}

/** Drops this day's brief and every later one, so the Editor re-picks them with the latest feedback. */
export async function rebuildFrom(userId: string, day: string) {
  const sb = await supabaseServer();
  await sb.from('user_briefs').delete().eq('user_id', userId).gte('day', day);
}

/** The earlier story in the same storyline that was in this reader's own brief, if any. */
export function seenInRows(rows: UserBriefRow[], story: Story): Story | undefined {
  if (!story.thread) return undefined;
  for (const r of [...rows].filter((r) => r.day < story.day).sort((a, b) => b.day.localeCompare(a.day))) {
    for (const it of r.items) {
      const s = getStory(it.storyId);
      if (s?.thread === story.thread) return s;
    }
  }
  return undefined;
}

/** Plain-English summary of what the taps changed, shown on the brief. */
export function learnedNote(l: Learned): string | null {
  const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => t);
  const down = top(l.down);
  const up = top(l.up).filter((t) => !down.includes(t));
  if (!down.length && !up.length) return null;
  return [up.length ? `more ${up.join(' and ')}` : '', down.length ? `less ${down.join(' and ')}` : ''].filter(Boolean).join(', ');
}
