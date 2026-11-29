import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Ask, Feedback } from '@/components/client';
import { Footer, SampleBanner, TopBar, TrustChip } from '@/components/ui';
import { formatDay, getBrief, getPersona, getStory, independentOutlets, previousInThread, seenBefore, siteUrl, stories } from '@/lib/data';
import { shareLink } from '@/lib/whatsapp';

export function generateStaticParams() {
  return stories.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const s = getStory((await params).id);
  return { title: s ? `${s.headline} · Précis` : 'Précis', description: s?.summary.map((x) => x.text).join(' ') };
}

function time(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
}

export default async function StoryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ u?: string }> }) {
  const { id } = await params;
  const { u } = await searchParams;
  const story = getStory(id);
  if (!story) notFound();
  const persona = getPersona(u);
  const item = persona ? getBrief(persona.id, story.day)?.items.find((i) => i.storyId === story.id) : undefined;
  const prev = previousInThread(story);
  const seen = seenBefore(persona?.id, story);
  const srcIndex = new Map(story.sources.map((s, i) => [s.id, i + 1]));
  const factSources = new Map(story.facts.map((f) => [f.id, f.sourceIds]));
  const readable = story.sources.find((s) => !s.paywall && !s.primary) ?? story.sources[0];
  const independent = independentOutlets(story);

  return (
    <>
      <TopBar />
      <main className="wrap stack" style={{ paddingTop: 18 }}>
        <SampleBanner />
        {persona && <Link href={`/brief/${persona.id}?day=${story.day}`} className="small muted">← {persona.name.split(' ')[0]}’s brief, {formatDay(story.day)}</Link>}

        <article className="card stack">
          <div className="row">
            <TrustChip trust={story.trust} count={independent} />
            {item && <span className="chip tag">{item.tag}</span>}
            {seen && <span className="chip update">Update · in your {formatDay(seen.day)} brief</span>}
            <span className="small muted">{formatDay(story.day)}</span>
          </div>
          <h1>{story.headline}</h1>
          {item && persona && <p className="why">{persona.name.split(' ')[0]}: {item.why}</p>}
          {story.whatChanged && (
            <p className="changed"><b>{seen ? `New since you read it on ${formatDay(seen.day)}:` : 'What changed:'}</b> {story.whatChanged}{prev && <> · <Link href={`/s/${prev.id}${persona ? `?u=${persona.id}` : ''}`}>see {formatDay(prev.day)}</Link></>}</p>
          )}
          {seen && (
            <details>
              <summary>What you already read on {formatDay(seen.day)}</summary>
              <p style={{ marginTop: 8 }}><b className="ink">{seen.headline}.</b> {seen.summary.map((x) => x.text).join(' ')}</p>
            </details>
          )}
          {seen && <p className="small muted" style={{ marginBottom: -6 }}>The full picture today:</p>}
          <div className="stack" style={{ gap: 6 }}>
            {story.summary.map((s, i) => {
              const refs = Array.from(new Set(s.factIds.flatMap((f) => factSources.get(f) ?? []).map((sid) => srcIndex.get(sid)).filter(Boolean))) as number[];
              return (
                <p key={i} className="ink" style={{ fontSize: 17 }}>
                  {s.text}{' '}
                  {refs.map((n) => <a key={n} href={`#src-${n}`} className="tiny" style={{ color: 'var(--red)', textDecoration: 'none' }}>[{n}]</a>)}
                </p>
              );
            })}
          </div>
          <details>
            <summary>Backstory</summary>
            <p style={{ marginTop: 8 }}>{story.backstory}</p>
          </details>
          <p className="tiny muted">
            {story.trust === 'Confirmed' && `Confirmed: ${independent} independent sources agree. Copies of one wire story count once.`}
            {story.trust === 'Reported' && 'Reported: one source so far. We say so rather than guess.'}
            {story.trust === 'Developing' && 'Developing: details may change; check the latest before acting.'}
            {story.models && ` Written by ${story.models.writer}; facts checked by ${story.models.critic}.`}
          </p>
        </article>

        <section className="card stack" style={{ gap: 12 }}>
          <h2>What you can do</h2>
          <div className="row">
            <a className="btn primary" href={readable.url} target="_blank" rel="noopener noreferrer">Read original ({readable.outlet}) ↗</a>
            <a className="btn wa" href={shareLink(story, siteUrl())} target="_blank" rel="noopener noreferrer">Forward on WhatsApp</a>
            <span className="chip phase">Phase 2 preview</span>
          </div>
          {persona && <Feedback storyId={story.id} personaId={persona.id} />}
          <p className="tiny muted">Forward opens WhatsApp with the headline, two lines and a link to this page; you choose who gets it.</p>
        </section>

        <section className="card stack">
          <h2>Ask Précis</h2>
          <p className="small muted">Answers come only from this story’s sources, with citations. If the sources don’t say, Précis says so.</p>
          <Ask storyId={story.id} personaId={persona?.id} />
        </section>

        <section className="card">
          <h2 style={{ marginBottom: 6 }}>Sources ({story.sources.length})</h2>
          {story.sources.map((s, i) => (
            <div className="src" id={`src-${i + 1}`} key={s.id}>
              <span className="num">{i + 1}</span>
              <div className="stack" style={{ gap: 4, flex: 1 }}>
                <div className="row" style={{ gap: 8 }}>
                  <span className="o">{s.outlet}</span>
                  {s.primary && <span className="chip">Primary source</span>}
                  {s.wire && <span className="chip">Wire copy: {s.wire}</span>}
                  {s.paywall && <span className="chip">May need subscription</span>}
                </div>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="ink" style={{ fontWeight: 500 }}>{s.title} ↗</a>
                <p className="small muted">{s.snippet}</p>
                <p className="tiny muted">{time(s.publishedAt)} · found via {s.via}</p>
              </div>
            </div>
          ))}
        </section>

        {!persona && (
          <section className="card stack" style={{ background: 'var(--ink)', borderColor: 'var(--ink)' }}>
            <h2 style={{ color: '#fff' }}>Get your own 7:00 brief</h2>
            <p style={{ color: '#d9dbe0' }}>Six stories picked for your company and watchlist, each with sources you can check. Setup takes two fields.</p>
            <div><Link className="btn primary" href="/onboarding">Try it</Link></div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
