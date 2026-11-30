import { NextResponse } from 'next/server';
import { formatDay, getStory, pickDay, siteUrl } from '@/lib/data';
import { readerAsPersona, rowAsBrief } from '@/lib/me';
import { ensureUserBriefs, loadProfile, seenInRows } from '@/lib/reader';
import { buildWhatsApp } from '@/lib/whatsapp';
import { normalisePhone, sendWhatsApp, storyLine, whatsappConfigured } from '@/lib/whatsapp-send';

export const runtime = 'nodejs';

const sent = new Map<string, number[]>(); // user id -> send times (per server instance)

/** Sends the signed-in reader's brief for a day to their own WhatsApp number. */
export async function POST(req: Request) {
  if (!whatsappConfigured()) return NextResponse.json({ error: 'WhatsApp sending isn’t switched on for this deployment yet.' }, { status: 503 });
  const me = await loadProfile();
  if (!me?.profile) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const to = normalisePhone(me.profile.whatsapp_number ?? '');
  if (!to) return NextResponse.json({ error: 'Add your WhatsApp number in your profile first.' }, { status: 400 });
  const now = Date.now();
  const recent = (sent.get(me.userId) ?? []).filter((t) => now - t < 86_400_000);
  if (recent.length >= 5) return NextResponse.json({ error: 'That’s 5 messages today; try again tomorrow.' }, { status: 429 });

  let body: { day?: string } = {};
  try { body = await req.json(); } catch { /* default day */ }
  const day = pickDay(body.day);
  const rows = await ensureUserBriefs(me.profile, day);
  const row = rows.find((r) => r.day === day);
  const base = siteUrl();
  const persona = readerAsPersona(me.profile);
  const msg = buildWhatsApp(persona, rowAsBrief(row, day), getStory, base, { seen: (s) => seenInRows(rows, s), link: (s) => `${base}/s/${s.id}?me=1` });
  const stories = (row?.items ?? []).slice(0, 6).map((it, i) => {
    const s = getStory(it.storyId);
    return { line: s ? storyLine(i + 1, s.headline, s.trust, it.why, `${base}/s/${s.id}`) : '' };
  }).filter((x) => x.line);

  const r = await sendWhatsApp(to, { firstName: persona.name.split(' ')[0], dayLabel: formatDay(day), stories, text: msg.text });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 502 });
  sent.set(me.userId, [...recent, now]);
  return NextResponse.json({ ok: true, to: `+${to.slice(0, 2)} ••••• ${to.slice(-4)}`, mode: r.mode });
}
