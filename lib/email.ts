import type { Brief, Persona, Story } from './types';
import { byline, formatDay, independentOutlets, seenBefore } from './data';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Editorial email in the style of a consultancy briefing: paper, serif headlines,
// small-caps section labels, one accent. Inline styles only, so it renders in Gmail and Outlook.
const SERIF = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif"; // headline face (Media.net uses DM Sans)
const SANS = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif";
const INK = '#111111';
const TEXT = '#3b3b3f'; // jet grey
const MUTED = '#696670'; // slate gray
const LINE = '#e4e2e9'; // titan white
const ACCENT = '#d51254'; // Media.net razzmatazz pink
const PURPLE = '#4225a6';
const trustColor: Record<string, string> = { Confirmed: '#1d7a52', Reported: '#4a5d86', Developing: '#a26a12' };

export interface RenderOpts { seen?: (s: Story) => Story | undefined; link?: (s: Story) => string; openUrl?: string; time?: string; unsubUrl?: string }

/** Inline (cid) logo id; the mailer attaches the PNG under this id. */
export const MARK_CID = 'precis-mark';

const label = (t: string) => `<div style="font-family:${SANS};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${MUTED};font-weight:600">${t}</div>`;

function meta(s: Story, tag: string, seen?: Story) {
  const n = independentOutlets(s);
  const trust = `<span style="color:${trustColor[s.trust]}">&#9679;&nbsp;${s.trust}${s.trust === 'Confirmed' ? ` · ${n} sources` : ''}</span>`;
  return `<div style="font-family:${SANS};font-size:11.5px;letter-spacing:0.4px;color:${MUTED};margin-bottom:8px">${trust}&nbsp;&nbsp;·&nbsp;&nbsp;${esc(tag)}${seen ? `&nbsp;&nbsp;·&nbsp;&nbsp;<span style="color:#1d7a52">Update</span>` : ''}</div>`;
}

export function renderEmail(persona: Persona, brief: Brief, getStory: (id: string) => Story | undefined, base: string, opts: RenderOpts = {}) {
  const first = persona.name.split(' ')[0];
  const items = brief.items.map((item) => ({ item, s: getStory(item.storyId) })).filter((x): x is { item: typeof x.item; s: Story } => Boolean(x.s));
  const subject = items[0] ? `Your Précis brief for ${formatDay(brief.day)}: ${items[0].s.headline}${items.length > 1 ? ` and ${items.length - 1} more` : ''}` : `Your Précis brief for ${formatDay(brief.day)}`;
  const url = (s: Story) => (opts.link ? opts.link(s) : `${base}/s/${s.id}?u=${persona.id}`);
  const seenOf = (s: Story) => (opts.seen ? opts.seen(s) : seenBefore(persona.id, s));

  const by = (s: Story, size = 12.5) => {
    const b = byline(s);
    if (!b) return '';
    const parts = [`<b style="color:${INK};font-weight:600">${esc(b.outlet)}</b>`, b.author ? `By ${esc(b.author)}` : '', b.more ? `+${b.more} more outlet${b.more > 1 ? 's' : ''}` : ''].filter(Boolean);
    return `<div style="font-family:${SANS};font-size:${size}px;line-height:1.5;color:${MUTED};margin:6px 0 0">${parts.join(' &nbsp;·&nbsp; ')}</div>`;
  };
  const [lead, ...rest] = items;
  const leadSeen = lead ? seenOf(lead.s) : undefined;
  const leadHtml = lead ? `
<tr><td style="padding:34px 40px 8px">${label("Editor’s choice")}</td></tr>
<tr><td style="padding:10px 40px 30px">
${meta(lead.s, lead.item.tag, leadSeen)}
<a href="${url(lead.s)}" style="font-family:${SERIF};font-size:27px;line-height:1.18;letter-spacing:-0.6px;font-weight:600;color:${INK};text-decoration:none">${esc(lead.s.headline)}</a>
${by(lead.s, 13)}
<div style="font-family:${SANS};font-size:14.5px;line-height:1.55;color:${INK};font-weight:500;margin:12px 0 0"><span style="color:${PURPLE}">&#10022;</span>&nbsp;${esc(lead.item.why)}</div>
${lead.s.whatChanged ? `<div style="font-family:${SANS};font-size:14.5px;line-height:1.6;color:${INK};background:#f7f6fa;border:1px solid ${LINE};border-radius:8px;padding:10px 14px;margin:16px 0 0"><b>${leadSeen ? `New since ${formatDay(leadSeen.day)}.` : 'What changed.'}</b> ${esc(lead.s.whatChanged)}</div>` : ''}
${leadSeen ? '' : `<div style="font-family:${SANS};font-size:15px;line-height:1.7;color:${TEXT};margin:14px 0 0">${esc(lead.s.summary.map((x) => x.text).join(' '))}</div>`}
<div style="margin:18px 0 0"><a href="${url(lead.s)}" style="font-family:${SANS};font-size:13px;font-weight:600;letter-spacing:0.3px;color:${INK};text-decoration:none;border-bottom:1px solid ${ACCENT};padding-bottom:2px">Read with sources&nbsp;&rarr;</a></div>
</td></tr>` : '';

  const restHtml = rest.map(({ item, s }, i) => {
    const seen = seenOf(s);
    const line = seen ? (s.whatChanged ?? s.summary[0]?.text ?? '') : (s.whatChanged ?? s.summary[0]?.text ?? '');
    return `
<tr><td style="padding:0 40px"><div style="border-top:1px solid ${LINE}"></div></td></tr>
<tr><td style="padding:22px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td valign="top" width="34" style="font-family:${SERIF};font-size:15px;font-weight:600;color:${MUTED};line-height:1.6">${i + 2}</td>
<td valign="top">
${meta(s, item.tag, seen)}
<a href="${url(s)}" style="font-family:${SERIF};font-size:18px;line-height:1.3;letter-spacing:-0.3px;font-weight:600;color:${INK};text-decoration:none">${esc(s.headline)}</a>
${by(s)}
<div style="font-family:${SANS};font-size:13.5px;line-height:1.55;color:${INK};font-weight:500;margin:8px 0 0"><span style="color:${PURPLE}">&#10022;</span>&nbsp;${esc(item.why)}</div>
<div style="font-family:${SANS};font-size:14.5px;line-height:1.65;color:${TEXT};margin:8px 0 0">${seen ? `<b style="color:${INK}">New since ${formatDay(seen.day)}:</b> ` : ''}${esc(line)}</div>
<div style="margin:10px 0 0"><a href="${url(s)}" style="font-family:${SANS};font-size:12.5px;font-weight:600;color:${INK};text-decoration:none">Sources and detail&nbsp;&rarr;</a></div>
</td></tr></table>
</td></tr>`;
  }).join('');

  const also = rest.slice(0, 3).map(({ s }) => `<li style="margin:0 0 4px">${esc(s.headline)}</li>`).join('');
  const intro = lead ? `
<tr><td style="padding:0 40px">
<div style="font-family:${SANS};font-size:15px;line-height:1.7;color:${TEXT}">Overnight, Précis read the day’s business news and kept ${items.length} stories for your company and watchlist. Read the first one if you read nothing else. Also inside:</div>
<ul style="font-family:${SANS};font-size:14.5px;line-height:1.55;color:${TEXT};margin:12px 0 0;padding:0 0 0 18px">${also}</ul>
</td></tr>` : '';

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#e8e4f2">
<div style="display:none;max-height:0;overflow:hidden">${lead ? esc(lead.item.why) : ''}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e8e4f2"><tr><td align="center" style="padding:28px 12px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border:1px solid ${LINE}">
<tr><td style="background:#0f0f10;padding:22px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="font-family:${SERIF};font-size:24px;font-weight:700;letter-spacing:-1px;color:#f4f2f8;line-height:1;white-space:nowrap"><img src="${base}/mark-96.png" data-mark="1" width="28" height="28" alt="" style="vertical-align:middle;margin-right:10px;border:1px solid #2a2a2e;border-radius:7px">Précis</td>
<td align="right" style="font-family:${SANS};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9b98a3">${formatDay(brief.day)} · ${opts.time ?? '7:00'}</td>
</tr></table></td></tr>
<tr><td style="height:3px;background:#d51254;line-height:3px;font-size:0">&nbsp;</td></tr>
<tr><td style="padding:36px 40px 6px">${label(`The morning brief · for ${esc(persona.role)}, ${esc(persona.company)}`)}</td></tr>
<tr><td style="padding:8px 40px 18px;font-family:${SERIF};font-size:34px;line-height:1.08;letter-spacing:-1px;font-weight:600;color:${INK}">Good morning${first ? `, ${esc(first)}` : ''}.</td></tr>
${intro}
${leadHtml}
${rest.length ? `<tr><td style="padding:8px 40px 4px;background:#ffffff">${label('Also today')}</td></tr>` : ''}
${restHtml}
<tr><td style="padding:26px 40px 34px"><div style="border-top:1px solid ${LINE};padding-top:20px;font-family:${SERIF};font-size:14px;color:${TEXT}">Selected by the Précis AI Editor. Every line is checked against its sources.</div></td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px"><tr><td style="padding:20px 40px 0;font-family:${SANS};font-size:11.5px;line-height:1.7;color:${MUTED}">
<span style="color:${trustColor.Confirmed}">&#9679;</span> Confirmed: two or more independent sources &nbsp; <span style="color:${trustColor.Reported}">&#9679;</span> Reported: one source &nbsp; <span style="color:${trustColor.Developing}">&#9679;</span> Developing: may change<br>
<a href="${opts.openUrl ?? `${base}/brief/${persona.id}?day=${brief.day}`}" style="color:${MUTED}">Open in browser</a> &nbsp;·&nbsp; <a href="${base}/onboarding" style="color:${MUTED}">Change topics or time</a> &nbsp;·&nbsp; <a href="${opts.unsubUrl ?? `${base}/me`}" style="color:${MUTED}">Unsubscribe</a><br>
Précis · a Media.net case prototype
</td></tr></table>
</td></tr></table></body></html>`;
  const openUrl = opts.openUrl ?? `${base}/brief/${persona.id}?day=${brief.day}`;
  const text = [
    `Good morning${first ? `, ${first}` : ''}.`,
    '',
    `Your Précis brief for ${formatDay(brief.day)}: ${items.length} stories for ${persona.role}, ${persona.company}.`,
    '',
    ...items.map(({ item, s }, i) => `${i + 1}. ${s.headline} (${s.trust})\n   ${item.why}\n   ${url(s)}`),
    '',
    `Open the full brief: ${openUrl}`,
    `Change topics or time: ${base}/onboarding`,
    ...(opts.unsubUrl ? [`Unsubscribe: ${opts.unsubUrl}`] : []),
    '',
    'Précis, a Media.net case prototype',
  ].join('\n');
  return { subject, html, text };
}
