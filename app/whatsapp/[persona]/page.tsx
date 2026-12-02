import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CopyText } from '@/components/client';
import { WhatsAppPhone } from '@/components/whatsapp-phone';
import { Footer, SampleBanner, TopBar } from '@/components/ui';
import { getBrief, getPersona, getStory, personas, pickDay, siteUrl } from '@/lib/data';
import { buildWhatsApp, WHATSAPP_BODY_LIMIT } from '@/lib/whatsapp';

export function generateStaticParams() {
  return personas.map((p) => ({ persona: p.id }));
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
          <WhatsAppPhone text={msg.text} base={base} openHref={`/brief/${persona.id}?day=${day}`} />

          <div className="stack">
            <h1>The 7:00 WhatsApp message</h1>
            <p>One message, no tap needed to read it: all {msg.storiesShown} stories, each with its trust label, one line on why it matters to {persona.name.split(' ')[0]}, and a link to its story page.</p>
            <div className="card stack" style={{ gap: 8 }}>
              <div className="spread"><span className="small muted">Template body</span><span className={msg.fits ? 'ok' : 'err'}>{msg.chars.toLocaleString('en-IN')} / {WHATSAPP_BODY_LIMIT.toLocaleString('en-IN')} characters</span></div>
              <p className="small">WhatsApp caps a business-initiated template at 1,024 characters, so each story gets one line here and the full summary stays on the web. If a brief ever runs long, the lowest-ranked story is dropped, never cut mid-line.</p>
            </div>
            <div className="card stack" style={{ gap: 8 }}>
              <p className="small"><span className="ok">Real:</span> sending. Each morning the message goes out through the WhatsApp Cloud API with an approved template, only to readers who opted in.</p>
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
