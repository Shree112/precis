import storiesJson from '@/data/replay/stories.json';
import briefsJson from '@/data/replay/briefs.json';
import personasJson from '@/data/replay/personas.json';
import metaJson from '@/data/replay/meta.json';
import type { Brief, Persona, ReplayMeta, Story } from './types';

// Writer output sometimes leaves fact ids ("f4", "(f1, f2)") in the prose; citations are shown separately.
const stripIds = (t: string) => t.replace(/\s*\[(?:f\d+(?:,\s*)?)+\]/g, '').replace(/\s*\((?:f\d+(?:,\s*)?)+\)/g, '').replace(/\s+f\d+(?:,\s*f\d+)*(?=[.,;]?\s*$|[.,;])/g, '').replace(/\s+([.,;])/g, '$1').trim();
export const stories = (storiesJson as Story[]).map((s) => ({ ...s, summary: s.summary.map((x) => ({ ...x, text: stripIds(x.text) })) }));
export const briefs = briefsJson as Brief[];
export const personas = personasJson as Persona[];
export const meta = metaJson as ReplayMeta;

export const days = meta.days;
export const latestDay = days[days.length - 1];

export function getPersona(id: string | undefined): Persona | undefined {
  return personas.find((p) => p.id === id);
}

export function getStory(id: string): Story | undefined {
  return stories.find((s) => s.id === id);
}

export function getBrief(personaId: string, day: string): Brief | undefined {
  return briefs.find((b) => b.personaId === personaId && b.day === day);
}

export function pickDay(day: string | undefined, fallback: string = latestDay): string {
  return day && days.includes(day) ? day : fallback;
}
/** Brief pages open on the first replay day, so a reader sees Thursday, then Friday's "what changed". */
export const firstDay = days[0];

/** Earlier story in the same storyline, if the reader saw it on a previous day. */
export function previousInThread(story: Story): Story | undefined {
  if (!story.thread) return undefined;
  return stories
    .filter((s) => s.thread === story.thread && s.day < story.day)
    .sort((a, b) => b.day.localeCompare(a.day))[0];
}

/** Budget decides how many stories a brief shows (fewer on slow days). */
export function storiesForBudget(budget: number, available: number): number {
  const target = budget <= 2 ? 3 : budget >= 10 ? 10 : 6;
  return Math.min(target, available);
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://precis.vercel.app').replace(/\/$/, '');
}

export function formatDay(day: string): string {
  const d = new Date(day + 'T00:00:00+05:30');
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
}

/** Outlets that report the story independently: wire copies count once. */
export function independentOutlets(story: Story): number {
  const keys = new Set(story.sources.filter((s) => !s.primary).map((s) => s.wire ?? s.outlet));
  const primary = story.sources.some((s) => s.primary) ? 1 : 0;
  return keys.size + primary;
}

/** The source a brief card credits: the first outlet with a byline (not a filing), and how many other outlets covered it. */
export function byline(story: Story): { outlet: string; author?: string; title: string; url: string; more: number } | null {
  const s = story.sources.find((x) => x.author && !x.primary) ?? story.sources.find((x) => !x.primary) ?? story.sources[0];
  if (!s) return null;
  return { outlet: s.outlet, author: s.author, title: s.title, url: s.url, more: Math.max(0, independentOutlets(story) - 1) };
}

/**
 * Incremental updates. A story is an UPDATE for a reader when the same storyline was in that
 * reader's brief on an earlier day: they already have the gist, so we lead with what is new.
 * (In production "seen" also counts opens and email clicks; the replay uses "was in your brief".)
 */
export function seenBefore(personaId: string | undefined, story: Story): Story | undefined {
  if (!personaId || !story.thread) return undefined;
  const earlier = briefs
    .filter((b) => b.personaId === personaId && b.day < story.day)
    .sort((a, b) => b.day.localeCompare(a.day));
  for (const b of earlier) {
    for (const it of b.items) {
      const s = getStory(it.storyId);
      if (s && s.thread === story.thread) return s;
    }
  }
  return undefined;
}
