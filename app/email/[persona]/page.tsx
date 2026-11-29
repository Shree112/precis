import { notFound } from 'next/navigation';
import { SendBrief } from '@/components/client';
import { Footer, SampleBanner, TopBar } from '@/components/ui';
import { getBrief, getPersona, getStory, personas, pickDay, siteUrl } from '@/lib/data';
import { renderEmail } from '@/lib/email';

export function generateStaticParams() {
  return personas.map((p) => ({ persona: p.id }));
}

export default async function EmailPage({ params, searchParams }: { params: Promise<{ persona: string }>; searchParams: Promise<{ day?: string }> }) {
  const { persona: pid } = await params;
  const persona = getPersona(pid);
  if (!persona) notFound();
  const day = pickDay((await searchParams).day);
  const brief = getBrief(persona.id, day);
  if (!brief) notFound();
  const { subject, html } = renderEmail(persona, brief, getStory, siteUrl());

  return (
    <>
      <TopBar persona={persona.id} day={day} path={(p, d) => `/email/${p}?day=${d}`} />
      <main className="wrap stack" style={{ paddingTop: 18 }}>
        <SampleBanner />
        <div className="card stack" style={{ gap: 4 }}>
          <p className="small muted">From: Précis &lt;brief@precis&gt; · To: {persona.name} · 7:00</p>
          <p className="ink" style={{ fontWeight: 600 }}>Subject: {subject}</p>
        </div>
        <div className="card stack" style={{ gap: 8 }}>
          <h3>See it in a real inbox</h3>
          <SendBrief personaId={persona.id} day={day} />
        </div>
        <iframe title="Email preview" srcDoc={html} style={{ width: '100%', height: 2300, border: '1px solid var(--line2)', borderRadius: 18, background: '#e8e4f2' }} />
      </main>
      <Footer />
    </>
  );
}
