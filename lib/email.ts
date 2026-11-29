import type { Brief, Persona, Story } from './types';
import { formatDay, independentOutlets, seenBefore } from './data';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const trustStyle: Record<string, string> = {
  Confirmed: 'background:#1f2329;color:#ffffff',
  Reported: 'background:#e9edf3;color:#2d4466',
  Developing: 'background:#fff4e0;color:#9a5b00',
};

/** Email HTML with inline styles only, so it renders in Gmail and Outlook. */
export interface RenderOpts { seen?: (s: Story) => Story | undefined; link?: (s: Story) => string; openUrl?: string }

export function renderEmail(persona: Persona, brief: Brief, getStory: (id: string) => Story | undefined, base: string, opts: RenderOpts = {}) {
  const first = persona.name.split(' ')[0];
  const subject = `Your ${persona.budgetMin}-min brief · ${formatDay(brief.day)} · ${brief.items.length} stories`;
  const cards = brief.items.map((item, i) => {
    const s = getStory(item.storyId);
    if (!s) return '';
    const n = independentOutlets(s);
    const seen = opts.seen ? opts.seen(s) : seenBefore(persona.id, s);
    const url = opts.link ? opts.link(s) : `${base}/s/${s.id}?u=${persona.id}`;
    return `
<tr><td style="padding:0 0 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e6e1e1;border-radius:12px">
<tr><td style="padding:16px 18px;font-family:Inter,Arial,sans-serif;color:#3a3f47;font-size:15px;line-height:1.5">
<div style="margin-bottom:8px"><span style="font-weight:700;color:#d2010d;margin-right:8px">${i + 1}</span><span style="${trustStyle[s.trust]};border-radius:999px;padding:2px 9px;font-size:12px">${s.trust}${s.trust === 'Confirmed' ? ` · ${n}` : ''}</span> <span style="background:#fbecec;color:#d2010d;border-radius:999px;padding:2px 9px;font-size:12px">${esc(item.tag)}</span>${seen ? ` <span style="background:#eef1ef;color:#1f6b4f;border-radius:999px;padding:2px 9px;font-size:12px">Update</span>` : ''}</div>
<a href="${url}" style="color:#1f2329;text-decoration:none;font-family:Poppins,Arial,sans-serif;font-size:18px;font-weight:600;line-height:1.25">${esc(s.headline)}</a>
<div style="color:#d2010d;font-weight:500;margin:6px 0">${esc(item.why)}</div>
${s.whatChanged ? `<div style="background:#fbecec;border-radius:8px;padding:8px 10px;margin:0 0 8px;color:#1f2329"><b style="color:#d2010d">${seen ? `New since ${formatDay(seen.day)}:` : 'What changed:'}</b> ${esc(s.whatChanged)}</div>` : ''}
${seen ? '<div style="color:#6b717b;font-size:13px">You already have the background; tap for the full picture.</div>' : `<div>${esc(s.summary.map((x) => x.text).join(' '))}</div>`}
<div style="margin-top:10px"><a href="${url}" style="color:#d2010d;font-weight:600;text-decoration:none">Sources and details →</a></div>
</td></tr></table>
</td></tr>`;
  }).join('');

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#faf8f8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf8f8"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 0 18px;font-family:Poppins,Arial,sans-serif">
<div style="font-size:20px;font-weight:700;color:#1f2329"><span style="display:inline-block;width:10px;height:10px;background:#d2010d;border-radius:3px;margin-right:8px"></span>Précis</div>
<div style="font-family:Inter,Arial,sans-serif;color:#6b717b;font-size:13px;margin-top:10px">${formatDay(brief.day)} · 7:00 · for ${persona.name ? `${esc(persona.name)}, ` : ''}${esc(persona.role)}, ${esc(persona.company)}</div>
<div style="font-size:22px;font-weight:600;color:#1f2329;margin-top:4px">Good morning${first ? `, ${esc(first)}` : ''}. Your ${brief.items.length} stories.</div>
</td></tr>
${cards}
<tr><td style="font-family:Inter,Arial,sans-serif;color:#6b717b;font-size:12px;padding-top:6px">Confirmed = 2+ independent sources · Reported = one source · Developing = may change.<br>Every line links to its sources. <a href="${opts.openUrl ?? `${base}/brief/${persona.id}?day=${brief.day}`}" style="color:#6b717b">Open in browser</a> · Change topics or time · Unsubscribe</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html };
}
