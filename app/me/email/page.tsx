import { redirect } from 'next/navigation';
import { SendBrief } from '@/components/client';
import { MeNav } from '@/components/me-nav';
import { Footer } from '@/components/ui';
import { getStory, pickDay, siteUrl, firstDay } from '@/lib/data';
import { renderEmail } from '@/lib/email';
import { readerAsPersona, rowAsBrief } from '@/lib/me';
import { ensureUserBriefs, loadProfile, seenInRows } from '@/lib/reader';
import { timeLabel } from '@/lib/zones';
import { supabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function MyEmail({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  if (!supabaseConfigured()) redirect('/login');
  const me = await loadProfile();
  if (!me) redirect('/login');
  if (!me.profile) redirect('/onboarding');
  const day = pickDay((await searchParams).day, firstDay);
  const rows = await ensureUserBriefs(me.profile, day);
  const base = siteUrl();
  const { subject, html } = renderEmail(readerAsPersona(me.profile), rowAsBrief(rows.find((r) => r.day === day), day), getStory, base, {
    seen: (s) => seenInRows(rows, s), link: (s) => `${base}/s/${s.id}?me=1`, openUrl: `${base}/me?day=${day}`, time: timeLabel(me.profile.delivery_time),
  });
  return (
    <>
      <MeNav day={day} view="email" />
      <main className="wrap stack" style={{ paddingTop: 18 }}>
        <div className="card stack" style={{ gap: 4 }}>
          <p className="small muted">From: Précis · To: {me.email} · 7:00 (email is the primary channel)</p>
          <p className="ink" style={{ fontWeight: 600 }}>Subject: {subject}</p>
        </div>
        <div className="card stack" style={{ gap: 8 }}>
          <h3>Get this in your real inbox</h3>
          <SendBrief day={day} myEmail={me.email ?? undefined} />
        </div>
        <iframe title="Email preview" srcDoc={html} style={{ width: '100%', height: 2300, border: '1px solid var(--line2)', borderRadius: 18, background: '#e8e4f2' }} />
      </main>
      <Footer />
    </>
  );
}
