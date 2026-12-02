import { NextResponse } from 'next/server';
import { days, formatDay, getStory, siteUrl } from '@/lib/data';
import { renderEmail } from '@/lib/email';
import { mailConfigured, sendMail } from '@/lib/mailer';
import { readerAsPersona, rowAsBrief } from '@/lib/me';
import { ensureUserBriefs, seenInRows } from '@/lib/reader';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { Profile } from '@/lib/topics';
import { buildWhatsApp } from '@/lib/whatsapp';
import { normalisePhone, sendWhatsApp, whatsappConfigured } from '@/lib/whatsapp-send';
import { timeLabel } from '@/lib/zones';
import { unsubUrl } from '@/lib/unsub';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * The morning brief. A GitHub Actions schedule calls this every 30 minutes (and Vercel Cron once a day
 * as a backstop) with "Authorization: Bearer $CRON_SECRET"; each reader is sent at their own chosen
 * time in their own time zone, once a day. Add ?force=1 to send to everyone now (for testing). Every reader gets an email; readers who opted in to WhatsApp
 * and gave a number also get the WhatsApp message. The prototype replays the latest day of real news.
 */
/**
 * Is it this reader's delivery time (or up to 90 minutes after it) where they live, and not yet sent
 * for that slot? Works for any time of day, including a slot just before midnight checked just after it.
 */
function dueNow(p: Pick<Profile, 'timezone' | 'delivery_time' | 'last_sent_on'>, at = new Date()): { due: boolean; localDate: string } {
  const zone = p.timezone || 'Asia/Kolkata';
  let parts: Record<string, string> = {};
  try {
    parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(at).map((x) => [x.type, x.value]));
  } catch { return { due: false, localDate: '' }; }
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  const now = (Number(parts.hour) % 24) * 60 + Number(parts.minute);
  const [h, m] = (p.delivery_time || '07:00').split(':').map(Number);
  const target = h * 60 + (m || 0);
  // The slot we may be inside: today's if its time has passed, otherwise yesterday's (late-night slots).
  let localDate = today;
  let diff = now - target;
  if (diff < 0) {
    diff += 1440;
    const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 1);
    localDate = d.toISOString().slice(0, 10);
  }
  return { due: diff < 90 && p.last_sent_on !== localDate, localDate };
}

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  }
  const sb = supabaseAdmin();
  if (!sb) return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is not set' }, { status: 503 });

  const day = days[days.length - 1];
  const base = siteUrl();
  const { data: profiles } = await sb.from('profiles').select('*').limit(200); if (!(profiles ?? []).length) { const { error: pe } = await sb.from('profiles').select('user_id').limit(1); return NextResponse.json({ error: 'Could not read readers: SUPABASE_SERVICE_ROLE_KEY must be the secret key, not the publishable one', detail: pe?.message ?? 'no rows visible' }, { status: 500 }); }
  const { data: users } = await sb.auth.admin.listUsers({ perPage: 1000 });
  const emailOf = new Map((users?.users ?? []).map((u) => [u.id, u.email ?? '']));
  const started = Date.now();
  const report = { readers: 0, emails: 0, whatsapp: 0, errors: [] as string[], skipped: 0, notDue: 0 };

  const force = new URL(req.url).searchParams.get('force') === '1';
  for (const p of (profiles ?? []) as Profile[]) {
    if (Date.now() - started > 50_000) { report.skipped += 1; continue; } // stay inside the function time limit
    const due = dueNow(p);
    if (!force && !due.due) { report.notDue += 1; continue; }
    report.readers += 1;
    try {
      const rows = await ensureUserBriefs(p, day, sb);
      const row = rows.find((r) => r.day === day);
      if (!row?.items.length) continue;
      const persona = readerAsPersona(p);
      const seen = (s: Parameters<typeof seenInRows>[1]) => seenInRows(rows, s);
      const link = (s: { id: string }) => `${base}/s/${s.id}?me=1`;
      const email = emailOf.get(p.user_id);
      const emailOn = (p as { email_opt_in?: boolean | null }).email_opt_in !== false; // off only after Unsubscribe
      if (email && emailOn && mailConfigured()) {
        const m = renderEmail(persona, rowAsBrief(row, day), getStory, base, { seen, link, openUrl: `${base}/me?day=${day}`, time: timeLabel(p.delivery_time), unsubUrl: unsubUrl(base, p.user_id) });
        await sendMail(email, m.subject, m.html, m.text, unsubUrl(base, p.user_id));
        report.emails += 1;
      }
      const to = normalisePhone(p.whatsapp_number ?? '');
      if (p.whatsapp_opt_in && to && whatsappConfigured()) {
        const msg = buildWhatsApp(persona, rowAsBrief(row, day), getStory, base, { seen, link });
        const r = await sendWhatsApp(to, { params: msg.params, short: msg.short, text: msg.text });
        if (r.ok) report.whatsapp += 1; else report.errors.push(`whatsapp ${p.user_id.slice(0, 6)}: ${r.error}`);
      }
      await sb.from('profiles').update({ last_sent_on: due.localDate }).eq('user_id', p.user_id);
    } catch (e) {
      report.errors.push(`${p.user_id.slice(0, 6)}: ${e instanceof Error ? e.message : 'failed'}`);
    }
  }
  return NextResponse.json({ day, ...report });
}
