import Link from 'next/link';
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

function Linkified({ text, base }: { text: string; base: string }) {
  return <>{text.split(/(https?:\/\/\S+)/g).map((p, i) => (/^https?:\/\//.test(p) ? <a key={i} href={p.startsWith(base) ? p.slice(base.length) : p}>{p.replace(/^https?:\/\//, '')}</a> : <span key={i}>{p}</span>))}</>;
}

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
          <div className="phone" aria-label="WhatsApp message preview">
            <div className="bar"><i>P</i>Précis<span className="tiny" style={{ opacity: 0.8, marginLeft: 'auto' }}>Business account</span></div>
            <div className="chat">
              <div className="bubble"><Linkified text={msg.text} base={base} /><div className="time">7:00</div></div>
              <Link className="wabtn" href={`/me?day=${day}`}>Open full brief</Link>
            </div>
          </div>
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
