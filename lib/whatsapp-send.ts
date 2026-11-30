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

/** What the sender needs: the template variables and which template, plus the plain text for the no-template fallback. */
export interface BriefForWhatsApp { params: string[]; short: boolean; text: string }

export async function sendWhatsApp(to: string, brief: BriefForWhatsApp): Promise<{ ok: true; id: string; mode: 'template' | 'text' } | { ok: false; error: string }> {
  const url = `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`;
  const template = process.env.WHATSAPP_TEMPLATE;
  // 2-minute readers use the 3-story template (WHATSAPP_TEMPLATE_SHORT, default "<template>_short").
  const name = template && brief.short ? (process.env.WHATSAPP_TEMPLATE_SHORT || `${template}_short`) : template;
  const body = template
    ? {
        messaging_product: 'whatsapp', to, type: 'template',
        template: {
          name, language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
          components: [{ type: 'body', parameters: brief.params.map((t) => ({ type: 'text', text: t })) }],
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
