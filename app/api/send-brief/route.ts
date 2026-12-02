import { NextResponse } from 'next/server';
import { sendMail } from '@/lib/mailer';
import { getBrief, getPersona, getStory, pickDay, siteUrl } from '@/lib/data';
import { renderEmail } from '@/lib/email';
import { unsubUrl } from '@/lib/unsub';
import { readerAsPersona, rowAsBrief } from '@/lib/me';
import { nowIn, timeLabel } from '@/lib/zones';
import { ensureUserBriefs, loadProfile, seenInRows } from '@/lib/reader';

export const runtime = 'nodejs';

// Simple abuse limits for a public demo: per address and per server instance, per day.
const sent = new Map<string, number>();
let total = 0;
let day = new Date().toISOString().slice(0, 10);
const PER_ADDRESS = 3;
const PER_DAY = Number(process.env.EMAIL_DAILY_CAP || 40);

export async function POST(req: Request) {
  let body: { personaId?: string; day?: string; to?: string; website?: string; mode?: string; tz?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  if (body.website) return NextResponse.json({ ok: true }); // honeypot field: bots fill it, people don't

  // A signed-in reader emailing their own brief to their own address.
  let mine: { subject: string; html: string; text: string; to: string; unsub: string } | null = null;
  if (body.mode === 'me') {
    const me = await loadProfile();
    if (!me?.profile || !me.email) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
    const d = pickDay(body.day);
    const rows = await ensureUserBriefs(me.profile, d);
    const r = renderEmail(readerAsPersona(me.profile), rowAsBrief(rows.find((x) => x.day === d), d), getStory, siteUrl(), {
      seen: (s) => seenInRows(rows, s), link: (s) => `${siteUrl()}/s/${s.id}?me=1`, openUrl: `${siteUrl()}/me?day=${d}`, time: timeLabel(nowIn(me.profile.timezone || body.tz || 'Asia/Kolkata')), // a manual send shows when it was actually sent
      unsubUrl: unsubUrl(siteUrl(), me.userId),
    });
    mine = { ...r, to: me.email.toLowerCase(), unsub: unsubUrl(siteUrl(), me.userId) };
  }
  const to = mine ? mine.to : (body.to ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to) || to.length > 120) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  const persona = mine ? null : getPersona(body.personaId);
  if (!mine && !persona) return NextResponse.json({ error: 'Pick a reader first.' }, { status: 400 });
  const d = pickDay(body.day);
  const brief = persona ? getBrief(persona.id, d) : null;
  if (!mine && !brief) return NextResponse.json({ error: 'No brief for that day.' }, { status: 404 });

  const user = process.env.GMAIL_USER;
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '');
  if (!user || !pass) return NextResponse.json({ error: 'Email sending isn’t switched on for this deployment yet.' }, { status: 503 });

  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; total = 0; sent.clear(); }
  if (total >= PER_DAY || (sent.get(to) ?? 0) >= PER_ADDRESS) return NextResponse.json({ error: 'Daily sending limit reached for this demo. Try again tomorrow.' }, { status: 429 });

  const { subject, html, text } = mine ?? renderEmail(persona!, brief!, getStory, siteUrl(), { time: timeLabel(nowIn(body.tz || 'Asia/Kolkata')) });
  try {
    await sendMail(to, mine ? subject : `${subject} (sample reader: ${persona!.name.split(' ')[0]})`, html, text, mine?.unsub);
    sent.set(to, (sent.get(to) ?? 0) + 1);
    total += 1;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Couldn’t send right now. Try again in a minute.' }, { status: 502 });
  }
}
