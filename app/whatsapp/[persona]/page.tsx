import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CopyText } from '@/components/client';
import { Footer, SampleBanner, TopBar } from '@/components/ui';
import { getBrief, getPersona, getStory, personas, pickDay, siteUrl } from '@/lib/data';
import { buildWhatsApp, WHATSAPP_BODY_LIMIT } from '@/lib/whatsapp';

export function generateStaticParams() {
  return personas.map((p) => ({ persona: p.id }));
}

/** Turns the message's absolute links into in-app links so the preview works on any deployment. */
function Linkified({ text, base }: { text: string; base: string }) {
  const parts = text.split(/(https?:\/\/\S+)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (!/^https?:\/\//.test(p)) return <span key={i}>{p}</span>;
        const local = p.startsWith(base) ? p.slice(base.length) : p;
        return <a key={i} href={local}>{p.replace(/^https?:\/\//, '')}</a>;
      })}
    </>
  );
}

export default async function WhatsAppPage({ params, searchParams }: { params: Promise<{ persona: string }>; searchParams: Promise<{ day?: string }> }) {
  const { persona: pid } = await params;
  const persona = getPersona(pid);
  if (!persona) notFound();
  const day = pickDay((await searchParams).day);
  const brief = getBrief(persona.id, day);
  if (!brief) notFound();
  const base = siteUrl();
  const msg = buildWhatsApp(persona, brief, getStory, base);

  return (
    <>
      <TopBar persona={persona.id} day={day} path={(p, d) => `/whatsapp/${p}?day=${d}`} />
      <main className="wrap wide stack" style={{ paddingTop: 18 }}>
        <SampleBanner />
        <div className="grid2" style={{ alignItems: 'start' }}>
          <div className="phone" aria-label="WhatsApp message preview">
            <div className="bar"><i>P</i>Précis<span className="tiny" style={{ opacity: 0.8, marginLeft: 'auto' }}>Business account</span></div>
            <div className="chat">
              <div className="bubble">
                <Linkified text={msg.text} base={base} />
                <div className="time">7:00</div>
              </div>
              <Link className="wabtn" href={`/brief/${persona.id}?day=${day}`}>Open full brief</Link>
            </div>
          </div>

          <div className="stack">
            <h1>The 7:00 WhatsApp message</h1>
            <p>One message, no tap needed to read it: all {msg.storiesShown} stories, each with its trust label, one line on why it matters to {persona.name.split(' ')[0]}, and a link to its story page.</p>
            <div className="card stack" style={{ gap: 8 }}>
              <div className="spread"><span className="small muted">Template body</span><span className={msg.fits ? 'ok' : 'err'}>{msg.chars.toLocaleString('en-IN')} / {WHATSAPP_BODY_LIMIT.toLocaleString('en-IN')} characters</span></div>
              <p className="small">WhatsApp caps a business-initiated template at 1,024 characters, so each story gets one line here and the full summary stays on the web. If a brief ever runs long, the lowest-ranked story is dropped, never cut mid-line.</p>
            </div>
            <div className="card stack" style={{ gap: 8 }}>
              <p className="small"><span className="mock">Mocked:</span> sending. The real version goes through the WhatsApp Cloud API with an approved template, only to users who opted in.</p>
              <p className="small"><span className="ok">Real:</span> the message text is built from today’s brief, and every link opens the real story page.</p>
            </div>
            <div className="row">
              <CopyText text={msg.text} label="Copy message text" />
              <Link className="btn" href={`/brief/${persona.id}?day=${day}`}>Open full brief</Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
