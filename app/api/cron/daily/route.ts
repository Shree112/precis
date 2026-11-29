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

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * The 7:00 brief. Vercel Cron calls this daily at 01:30 UTC (07:00 IST, see vercel.json) with
 * "Authorization: Bearer $CRON_SECRET". Every reader gets an email; readers who opted in to WhatsApp
 * and gave a number also get the WhatsApp message. The prototype replays the latest day of real news.
 */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  }
  const sb = supabaseAdmin();
  if (!sb) return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is not set' }, { status: 503 });

  const day = days[days.length - 1];
  const base = siteUrl();
  const { data: profiles } = await sb.from('profiles').select('*').limit(200);
  const { data: users } = await sb.auth.admin.listUsers({ perPage: 1000 });
  const emailOf = new Map((users?.users ?? []).map((u) => [u.id, u.email ?? '']));
  const started = Date.now();
  const report = { readers: 0, emails: 0, whatsapp: 0, errors: [] as string[], skipped: 0 };

  for (const p of (profiles ?? []) as Profile[]) {
    if (Date.now() - started > 50_000) { report.skipped += 1; continue; } // stay inside the function time limit
    report.readers += 1;
    try {
      const rows = await ensureUserBriefs(p, day, sb);
      const row = rows.find((r) => r.day === day);
      if (!row?.items.length) continue;
      const persona = readerAsPersona(p);
      const seen = (s: Parameters<typeof seenInRows>[1]) => seenInRows(rows, s);
      const link = (s: { id: string }) => `${base}/s/${s.id}?me=1`;
      const email = emailOf.get(p.user_id);
      if (email && mailConfigured()) {
        const m = renderEmail(persona, rowAsBrief(row, day), getStory, base, { seen, link, openUrl: `${base}/me?day=${day}` });
        await sendMail(email, m.subject, m.html);
        report.emails += 1;
      }
      const to = normalisePhone(p.whatsapp_number ?? '');
      if (p.whatsapp_opt_in && to && whatsappConfigured()) {
        const msg = buildWhatsApp(persona, rowAsBrief(row, day), getStory, base, { seen, link });
        const stories = row.items.slice(0, 6).map((it, i) => { const s = getStory(it.storyId); return { line: s ? `${i + 1}) ${s.headline} (${s.trust}). ${it.why} ${base}/s/${s.id}` : '' }; }).filter((x) => x.line);
        const r = await sendWhatsApp(to, { firstName: persona.name.split(' ')[0], dayLabel: formatDay(day), stories, text: msg.text });
        if (r.ok) report.whatsapp += 1; else report.errors.push(`whatsapp ${p.user_id.slice(0, 6)}: ${r.error}`);
      }
    } catch (e) {
      report.errors.push(`${p.user_id.slice(0, 6)}: ${e instanceof Error ? e.message : 'failed'}`);
    }
  }
  return NextResponse.json({ day, ...report });
}
