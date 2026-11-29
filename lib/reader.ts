import { buildUserBrief } from './editor';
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

/**
 * Returns the signed-in reader's briefs for every replay day, building any that are missing.
 * Days are built in order, so "seen yesterday" (incremental updates) uses the reader's own earlier brief.
 */
export async function ensureUserBriefs(profile: Profile, rebuild = false): Promise<UserBriefRow[]> {
  const sb = await supabaseServer();
  if (rebuild) await sb.from('user_briefs').delete().eq('user_id', profile.user_id);
  const { data } = await sb.from('user_briefs').select('day, items, editor_model').eq('user_id', profile.user_id);
  const rows = new Map<string, UserBriefRow>((data ?? []).map((r) => [String(r.day), r as UserBriefRow]));
  const out: UserBriefRow[] = [];
  const seenThreads = new Set<string>();
  for (const day of days) {
    let row = rows.get(day);
    if (!row) {
      const b = await buildUserBrief(profile, day, seenThreads);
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
