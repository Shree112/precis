import nodemailer from 'nodemailer';
import { MARK_CID } from './email';
import { MARK_PNG_BASE64 } from './mark';

export function mailConfigured(): boolean {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

/**
 * Sends one brief. Things that keep it out of spam and make it render:
 * - a real plain-text part alongside the HTML (HTML-only mail scores worse)
 * - the logo attached inline (cid), so it shows even when Gmail blocks remote images
 * - List-Unsubscribe headers and a Reply-To, as Gmail expects from senders of daily mail
 */
export async function sendMail(to: string, subject: string, html: string, text?: string, unsub?: string) {
  const user = process.env.GMAIL_USER!;
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '');
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://precis-brief.vercel.app';
  const transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  const inlineHtml = html.replace(/src="[^"]*\/mark-96\.png" data-mark="1"/g, `src="cid:${MARK_CID}"`);
  await transport.sendMail({
    from: { name: 'Précis', address: user },
    replyTo: user,
    to,
    subject,
    html: inlineHtml,
    text: text ?? `${subject}\n\nOpen your brief: ${site}/me`,
    attachments: [{ filename: 'precis.png', content: Buffer.from(MARK_PNG_BASE64, 'base64'), contentType: 'image/png', cid: MARK_CID, contentDisposition: 'inline' }],
    headers: {
      // A reader's own brief carries their personal link, so Gmail's Unsubscribe button really turns email off (one-click, RFC 8058).
      ...(unsub
        ? { 'List-Unsubscribe': `<${unsub.replace('/unsubscribe?', '/api/unsubscribe?')}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
        : { 'List-Unsubscribe': `<mailto:${user}?subject=unsubscribe>, <${site}/me>` }),
      'X-Entity-Ref-ID': `precis-${Date.now()}`, // stops Gmail threading every morning's brief into one conversation
    },
  });
}
