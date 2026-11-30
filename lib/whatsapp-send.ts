/**
 * Sends the 7:00 brief through the WhatsApp Cloud API (Meta).
 * Env: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, optional WHATSAPP_TEMPLATE (+ WHATSAPP_TEMPLATE_LANG, default "en").
 *
 * With an approved template, the message can be sent any time (business-initiated). Template variables
 * can't contain line breaks, so each story is one variable: {{1}} first name, {{2}} date, {{3}}..{{8}} stories.
 * Without a template, a plain text message is sent, which WhatsApp only delivers if the reader messaged
 * the business number in the last 24 hours.
 */
export function whatsappConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);
}

/** "+91 98765 43210" / "9876543210" -> "919876543210". Defaults 10-digit numbers to India. */
export function normalisePhone(raw: string): string | null {
  const d = raw.replace(/[^\d+]/g, '');
  const digits = d.replace(/^\+/, '');
  if (/^\d{10}$/.test(digits) && !d.startsWith('+')) return `91${digits}`;
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

export interface BriefForWhatsApp { firstName: string; dayLabel: string; stories: { line: string }[]; text: string }

/** Fixed characters in the approved precis_brief template body, without its {{n}} slots. */
const TEMPLATE_FIXED = 290;
const TEMPLATE_MAX = 1024;

/**
 * One story as a single template line that fits the 1,024-character cap:
 * "1) Headline (Confirmed). Why-you line precis-brief.vercel.app/s/id". The why-you line is
 * dropped, then the headline shortened, when the line would not fit.
 */
export function storyLine(n: number, headline: string, trust: string, why: string, url: string, max = 110): string {
  const link = url.replace(/^https?:\/\//, '');
  const tail = ` (${trust}) ${link}`;
  const withWhy = `${n}) ${headline} (${trust}). ${why} ${link}`.replace(/\s+/g, ' ');
  if (withWhy.length <= max) return withWhy;
  const room = max - `${n}) `.length - tail.length;
  const h = headline.length <= room ? headline : `${headline.slice(0, Math.max(10, room - 3)).trimEnd()}...`;
  return `${n}) ${h}${tail}`;
}

export async function sendWhatsApp(to: string, brief: BriefForWhatsApp): Promise<{ ok: true; id: string; mode: 'template' | 'text' } | { ok: false; error: string }> {
  const url = `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`;
  const template = process.env.WHATSAPP_TEMPLATE;
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
  const name = clean(brief.firstName || 'there').slice(0, 30);
  const date = clean(brief.dayLabel).slice(0, 20);
  const perLine = Math.floor((TEMPLATE_MAX - TEMPLATE_FIXED - name.length - date.length - 6) / 6);
  const lines = Array.from({ length: 6 }, (_, i) => clean(brief.stories[i]?.line ?? '') || 'No further story today.').map((l) => (l.length > perLine ? `${l.slice(0, perLine - 3).trimEnd()}...` : l));
  const body = template
    ? {
        messaging_product: 'whatsapp', to, type: 'template',
        template: {
          name: template, language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
          components: [{ type: 'body', parameters: [name, date, ...lines].map((t) => ({ type: 'text', text: t })) }],
        },
      }
    : { messaging_product: 'whatsapp', to, type: 'text', text: { preview_url: false, body: brief.text.slice(0, 4096) } };
  try {
    const r = await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      headers: { authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = String(j?.error?.error_user_msg || j?.error?.message || `WhatsApp returned ${r.status}`);
      const code = Number(j?.error?.code);
      if (code === 131047 || /24 hours|re-engagement/i.test(msg)) return { ok: false, error: 'WhatsApp only delivers a free-form message within 24 hours of your last message to the Précis number. Send it “hi” first, then try again.' };
      if (code === 131030 || /not in allowed list|recipient phone number not in/i.test(msg)) return { ok: false, error: 'This number isn’t on the test list for the Précis WhatsApp number yet.' };
      if (code === 132001 || /template name does not exist|not approved/i.test(msg)) return { ok: false, error: 'The Précis WhatsApp template is still being approved by Meta. Try again in a little while.' };
      return { ok: false, error: msg };
    }
    return { ok: true, id: String(j?.messages?.[0]?.id ?? ''), mode: template ? 'template' : 'text' };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not reach WhatsApp' };
  }
}
