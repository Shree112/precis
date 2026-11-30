import type { Brief, Persona, Story } from './types';
import { days, formatDay, seenBefore } from './data';

/** WhatsApp business-initiated template body limit. */
export const WHATSAPP_BODY_LIMIT = 1024;

export interface WhatsAppMessage {
  /** Exactly what the reader receives: the approved template with its slots filled. */
  text: string;
  chars: number;
  storiesShown: number;
  fits: boolean;
  /** Which approved template carries it: six stories (5-min and 10-min readers) or three (2-min readers). */
  short: boolean;
  /** Template variables in order: first name, date, then one line per story. */
  params: string[];
}

const TEMPLATE_HEAD = (count: string) => `Good morning {{1}}, here is your Précis brief for {{2}}. These are the ${count} stories our editor picked for your role and watchlist today.`;
const TEMPLATE_FOOT = 'Each story links to its sources. You can read the full brief, change your topics or delivery time, or stop these messages at precis-brief.vercel.app/me';

/** Body of the approved template: precis_brief (6 slots) or precis_brief_short (3 slots). */
export function templateBody(short: boolean): string {
  const n = short ? 3 : 6;
  return [TEMPLATE_HEAD(short ? 'three' : 'six'), ...Array.from({ length: n }, (_, i) => `{{${i + 3}}}`), TEMPLATE_FOOT].join('\n\n');
}

/** Stories on WhatsApp by reading budget: 2-min readers get 3 longer lines, everyone else 6. There is no 10-story WhatsApp. */
export function whatsappStoryCount(budgetMin: number): 3 | 6 {
  return budgetMin <= 2 ? 3 : 6;
}

/**
 * One story as one line: "1) Headline (Confirmed). Why it matters to you. link". When it would
 * not fit its share of the 1,024 characters, the why-you line goes first, then the headline is shortened.
 */
export function storyLine(n: number, headline: string, trust: string, why: string, link: string, max: number): string {
  const url = link.replace(/^https?:\/\//, '');
  const full = `${n}) ${headline} (${trust}). ${why} ${url}`.replace(/\s+/g, ' ').trim();
  if (full.length <= max) return full;
  const tail = ` (${trust}) ${url}`;
  const room = max - `${n}) `.length - tail.length;
  const h = headline.length <= room ? headline : `${headline.slice(0, Math.max(10, room - 3)).trimEnd()}...`;
  return `${n}) ${h}${tail}`;
}

/**
 * Builds the WhatsApp brief exactly as it is sent. One template message, no tap needed to read:
 * 6 stories for 5- and 10-minute readers (about 110 characters each), 3 fuller stories for 2-minute
 * readers (about 230 each, with the why-you line). Always under WhatsApp's 1,024-character cap.
 */
export function buildWhatsApp(persona: Persona, brief: Brief, getStory: (id: string) => Story | undefined, base: string, opts: { seen?: (s: Story) => Story | undefined; link?: (s: Story, i: number) => string } = {}): WhatsAppMessage {
  const clean = (t: string) => t.replace(/\s+/g, ' ').trim();
  const name = clean(persona.name.split(' ')[0] || 'there').slice(0, 30);
  const date = clean(formatDay(brief.day)).slice(0, 20);
  const available = brief.items.filter((item) => getStory(item.storyId)).length;
  // A short day (3 stories or fewer) also uses the 3-story template, so no empty slots go out.
  const count = available <= 3 ? 3 : whatsappStoryCount(persona.budgetMin);
  const short = count === 3;
  const fixed = templateBody(short).replace(/\{\{\d+\}\}/g, '').length;
  const max = Math.floor((WHATSAPP_BODY_LIMIT - fixed - name.length - date.length - 4) / count);
  const stories = brief.items.map((item, i) => ({ item, s: getStory(item.storyId), i })).filter((x): x is { item: typeof x.item; s: Story; i: number } => Boolean(x.s)).slice(0, count);
  const lines = stories.map(({ item, s, i }, k) => {
    const update = (opts.seen ? opts.seen(s) : seenBefore(persona.id, s)) ? 'Update: ' : '';
    return storyLine(k + 1, `${update}${s.headline}`, s.trust, item.why, opts.link ? opts.link(s, i) : shortLink(persona, brief.day, i, base), max);
  });
  while (lines.length < count) lines.push('No further story today.');
  const params = [name, date, ...lines];
  const text = templateBody(short).replace(/\{\{(\d+)\}\}/g, (_, n) => params[Number(n) - 1] ?? '');
  return { text, chars: text.length, storiesShown: stories.length, fits: text.length <= WHATSAPP_BODY_LIMIT, short, params };
}

/** /w/m21 → Meera, day 2, story 1 (see app/w/[code]). */
export function shortLink(persona: Persona, day: string, index: number, base: string): string {
  return `${base}/w/${persona.id[0]}${days.indexOf(day) + 1}${index + 1}`;
}

/** wa.me share link: opens WhatsApp with the text ready; the user picks who to send it to. */
export function shareLink(story: Story, base: string): string {
  const text = `${story.headline} (${story.trust})\n\n${story.summary.slice(0, 2).map((s) => s.text).join(' ')}\n\nSources and details: ${base}/s/${story.id}\n— via Précis`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
