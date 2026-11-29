import { days, getStory } from './data';
import { buildUserBrief, emptyLearned } from './editor';
import type { Profile } from './topics';

/** A trial profile kept only in the visitor's browser (cookie), never in the database. */
export function guestProfile(raw: string | undefined): Profile | null {
  if (!raw) return null;
  try {
    const b = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>;
    const arr = (x: unknown) => (Array.isArray(x) ? x.map(String).slice(0, 20) : []);
    const sectors = arr(b.sectors);
    if (!sectors.length) return null;
    const cov = String(b.coverage);
    return {
      user_id: 'guest',
      name: null,
      designation: String(b.designation ?? '').slice(0, 80),
      company_type: String(b.companyType ?? '').slice(0, 80),
      company_name: String(b.companyName ?? '').slice(0, 80) || null,
      sectors,
      watchlist: arr(b.watchlist),
      news_types: arr(b.newsTypes),
      budget_min: [2, 5, 10].includes(Number(b.budgetMin)) ? (Number(b.budgetMin) as 2 | 5 | 10) : 5,
      whatsapp_opt_in: false,
      agent_note: null,
      location: String(b.location ?? '').slice(0, 80) || null,
      country: String(b.country ?? '').slice(0, 60) || null,
      coverage: cov === 'asia' || cov === 'global' ? cov : 'home',
    } as Profile;
  } catch { return null; }
}

// Built briefs are kept per profile for the life of the server, so switching day or reading time is instant.
const cache = new Map<string, { day: string; items: { storyId: string; why: string; tag: string }[] }[]>();

export async function guestBriefs(profile: Profile, upto: string) {
  const key = JSON.stringify([profile.designation, profile.company_type, profile.company_name, profile.sectors, profile.watchlist, profile.news_types, profile.country, profile.coverage]);
  const rows = cache.get(key) ?? [];
  const seen = new Set<string>();
  for (const day of days) {
    if (day > upto) break;
    let row = rows.find((r) => r.day === day);
    if (!row) {
      const b = await buildUserBrief(profile, day, seen, emptyLearned());
      row = { day, items: b.items };
      rows.push(row);
    }
    for (const it of row.items) { const t = getStory(it.storyId)?.thread; if (t) seen.add(t); }
  }
  if (cache.size > 500) cache.clear();
  cache.set(key, rows);
  return rows;
}
