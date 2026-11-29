import type { Brief, Persona, Story } from './types';
import { days, formatDay, seenBefore } from './data';

/** WhatsApp business-initiated template body limit. */
export const WHATSAPP_BODY_LIMIT = 1024;

export interface WhatsAppMessage {
  text: string;
  chars: number;
  storiesShown: number;
  fits: boolean;
}

/**
 * Builds the single 7:00 template message: six stories, each with a trust label,
 * a one-line why-you note and its own short link. If the brief would exceed the
 * 1,024-character limit, the lowest-ranked stories are dropped (never truncated mid-line).
 */
export function buildWhatsApp(persona: Persona, brief: Brief, getStory: (id: string) => Story | undefined, base: string, opts: { seen?: (s: Story) => Story | undefined; link?: (s: Story, i: number) => string } = {}): WhatsAppMessage {
  const first = persona.name.split(' ')[0];
  const header = `Précis · ${formatDay(brief.day)} 7:00 · ${first ? `${first}, your` : 'Your'} ${persona.budgetMin}-min brief`;
  const footer = 'Full brief: button below · Reply STOP to pause';
  const blocks = brief.items.map((item, i) => {
    const s = getStory(item.storyId);
    if (!s) return '';
    const update = (opts.seen ? opts.seen(s) : seenBefore(persona.id, s)) ? 'Update: ' : '';
    return `${i + 1}) ${update}${s.headline} · ${s.trust}\n${item.why} ${opts.link ? opts.link(s, i) : shortLink(persona, brief.day, i, base)}`;
  }).filter(Boolean);

  let shown = blocks.length;
  const compose = (n: number) => [header, ...blocks.slice(0, n), footer].join('\n\n');
  let text = compose(shown);
  while (text.length > WHATSAPP_BODY_LIMIT && shown > 1) {
    shown -= 1;
    text = compose(shown);
  }
  return { text, chars: text.length, storiesShown: shown, fits: text.length <= WHATSAPP_BODY_LIMIT };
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
