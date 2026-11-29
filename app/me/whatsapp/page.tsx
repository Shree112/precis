import Link from 'next/link';
import { WhatsAppPhone } from '@/components/whatsapp-phone';
import { redirect } from 'next/navigation';
import { CopyText } from '@/components/client';
import { MeNav } from '@/components/me-nav';
import { Footer } from '@/components/ui';
import { getStory, pickDay, siteUrl } from '@/lib/data';
import { readerAsPersona, rowAsBrief } from '@/lib/me';
import { ensureUserBriefs, loadProfile, seenInRows } from '@/lib/reader';
import { supabaseConfigured } from '@/lib/supabase/server';
import { buildWhatsApp, WHATSAPP_BODY_LIMIT } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

export default async function MyWhatsApp({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  if (!supabaseConfigured()) redirect('/login');
  const me = await loadProfile();
  if (!me) redirect('/login');
  if (!me.profile) redirect('/onboarding');
  const day = pickDay((await searchParams).day);
  const rows = await ensureUserBriefs(me.profile, day);
  const base = siteUrl();
  const msg = buildWhatsApp(readerAsPersona(me.profile), rowAsBrief(rows.find((r) => r.day === day), day), getStory, base, {
    seen: (s) => seenInRows(rows, s), link: (s) => `${base}/s/${s.id}?me=1`,
  });
  return (
    <>
      <MeNav day={day} view="whatsapp" />
      <main className="wrap wide stack" style={{ paddingTop: 18 }}>
        <div className="grid2" style={{ alignItems: 'start' }}>
          <WhatsAppPhone text={msg.text} base={base} openHref={`/me?day=${day}`} />

          <div className="stack">
            <h1>Your 7:00 WhatsApp message</h1>
            <p>{me.profile.whatsapp_opt_in ? 'You opted in, so this goes out with your email.' : 'You haven’t opted in to WhatsApp; this is what it would look like. Turn it on in your profile.'}</p>
            <div className="card stack" style={{ gap: 8 }}>
              <div className="spread"><span className="small muted">Template body</span><span className={msg.fits ? 'ok' : 'err'}>{msg.chars.toLocaleString('en-IN')} / {WHATSAPP_BODY_LIMIT.toLocaleString('en-IN')} characters</span></div>
              <p className="small">One message, readable without a tap: each story with its trust label and why it matters to you. Full summaries stay on the web.</p>
              <p className="small"><span className="mock">Mocked:</span> sending through the WhatsApp Cloud API.</p>
            </div>
            <div className="row"><CopyText text={msg.text} label="Copy message text" /></div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
