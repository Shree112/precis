import Link from 'next/link';
import { GoogleButton } from '@/components/google';
import { WhatsAppPhone } from '@/components/whatsapp-phone';
import { BackToTop } from '@/components/landing-nav';
import { Samples, type SampleReader } from '@/components/samples';
import { Footer, TopBar } from '@/components/ui';
import { Walkthrough } from '@/components/walkthrough';
import { days, formatDay, getBrief, getStory, independentOutlets, latestDay, meta, personas, previousInThread, siteUrl } from '@/lib/data';
import { renderEmail } from '@/lib/email';
import { currentUser } from '@/lib/supabase/server';
import { buildWhatsApp } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

const FEATURES = [
  { id: 'S1', title: 'Your reading time, respected', text: 'Pick 2, 5 or 10 minutes. The brief is 3, 6 or 10 stories, and shorter on slow days instead of padded.' },
  { id: 'S2', title: 'One story, not twenty', text: 'Twenty articles on one event become one story, with every outlet that covered it underneath.', ai: true },
  { id: 'S3', title: 'Set up in thirty seconds', text: 'Your role and company. The onboarding agent drafts sectors, watchlist and market; you just adjust.', ai: true },
  { id: 'S4', title: 'Ranked for you, with a reason', text: 'An Editor agent picks your six in order and says in one line why each matters to you.', ai: true },
  { id: 'S5', title: 'Every line cited, every number checked', text: 'Each sentence links to its sources. A second model checks every fact and code rejects any number not in a source.', ai: true },
  { id: 'S6', title: 'What changed, and the backstory', text: 'Storylines carry over: you see what moved since yesterday, and the background is one tap away.', ai: true },
  { id: 'S7', title: 'All six on WhatsApp at 7:00', text: 'One message with every story, its trust label and your why-line. Readable without a tap.' },
  { id: 'S11', title: 'Ask Précis AI', text: 'Ask anything about a story; the agent answers from its sources with citations.', ai: true, preview: true },
  { id: 'S8', title: 'Forward in one tap', text: 'Send a story to your team on WhatsApp with its headline, two lines and the source link.', preview: true },
];

const AGENTS = [
  ['Triage', 'Reads every headline overnight, keeps business news, tags topics and companies.'],
  ['Storyline', 'Folds twenty articles on one event into one story, and links it to earlier days.'],
  ['Writer', 'Summarises from the sources only. Every sentence cites the facts behind it.'],
  ['Critic', 'A different model checks each fact. Code rejects any number not in a source.'],
  ['Editor', 'Picks your six, in order, with one line on why each matters to you.'],
  ['Ask Précis', 'Answers follow-up questions on a story, from its sources alone.'],
];

export default async function Landing() {
  const user = await currentUser().catch(() => null);
  const day = latestDay;
  const intake = meta.intake[day];
  const base = siteUrl();

  const readers: SampleReader[] = personas.map((p) => ({
    id: p.id, name: p.name, role: p.role, company: p.company, city: p.city, watchlist: p.watchlist, budget: p.budgetMin,
    stories: (getBrief(p.id, day)?.items ?? []).flatMap((it) => {
      const s = getStory(it.storyId);
      return s ? [{ id: s.id, headline: s.headline, why: it.why, trust: String(s.trust), tag: String(it.tag) }] : [];
    }),
  }));
  const lead = readers[0];
  const meera = personas[0];
  const brief = meera ? getBrief(meera.id, day) : undefined;
  const email = meera && brief ? renderEmail(meera, brief, getStory, base) : null;
  const wa = meera && brief ? buildWhatsApp(meera, brief, getStory, base) : null;

  // A real storyline from the replay that a reader saw on day 1 and that moved on day 2.
  const update = (() => {
    for (const p of personas) {
      for (const it of getBrief(p.id, latestDay)?.items ?? []) {
        const s = getStory(it.storyId);
        const prev = s ? previousInThread(s) : undefined;
        if (s && prev && s.whatChanged && (getBrief(p.id, days[0])?.items ?? []).some((x) => x.storyId === prev.id)) return { reader: p, prev, s, why: it.why };
      }
    }
    return null;
  })();
  // Ask Précis example built from a real story and its own cited lines.
  const askStory = lead?.stories[0] ? getStory(lead.stories[0].id) : undefined;
  const ask = askStory && meera ? {
    headline: askStory.headline,
    q: `What does this mean for a ${meera.role.split(',')[0]}?`,
    a: [lead!.stories[0].why, ...askStory.summary.slice(0, 2).map((x) => x.text)].join(' '),
    n: Math.max(1, independentOutlets(askStory)),
  } : null;

  return (
    <>
      <TopBar landing />
      <main>
        {/* Hero */}
        <section className="hero">
          <div className="wrap wide heroGrid" style={{ paddingBottom: 0 }}>
            <div className="stack" style={{ gap: 26 }}>
              <span className="ai rise" style={{ alignSelf: 'flex-start' }}><span aria-hidden="true">✦</span> Précis AI · for business leaders, wherever you are</span>
              <h1 className="display rise d1">The morning,<br /><em>distilled.</em></h1>
              <p className="lede rise d2">Précis AI reads 1,000+ business articles overnight, checks every line against its sources, and hands you the six stories that matter most to you and your company, before your first meeting.</p>
              <div className="row rise d3" style={{ gap: 12, alignItems: 'flex-start' }}>
                {user ? <Link className="btn primary lg" href="/me">Open my brief</Link> : <GoogleButton />}
                {!user && <Link className="btn lg" href="/onboarding">Try setup first</Link>}
              </div>
              <div className="signals rise d4"><span>Free while in preview</span><span>Thirty-second setup</span><span>Email &amp; WhatsApp at 7:00</span></div>
            </div>
            {lead && (
              <div className="preview rise d2 hide-sm" aria-label={`${lead.name}'s brief`}>
                <span className="eyebrow">{formatDay(day)} · 7:00 · {lead.name}, {lead.role}</span>
                {lead.stories.slice(0, 3).map((s, i) => (
                  <div key={s.id} className="pc">
                    <div className="row" style={{ gap: 6 }}><span className="num">{i + 1}</span><span className={`chip ${s.trust}`}>{s.trust}</span><span className="chip tag">{s.tag}</span></div>
                    <h3>{s.headline}</h3>
                    <p className="why small" style={{ marginTop: 6 }}><span className="spark">✦</span> {s.why}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Funnel */}
        {intake && (
          <div className="wrap wide" style={{ paddingBottom: 0 }}>
            <div className="stats">
              <div><div className="kpi">{intake.articles.toLocaleString('en-IN')}</div><p>articles read overnight, {intake.outlets} outlets</p></div>
              <div><div className="kpi">{intake.stories}</div><p><span className="arrow">→</span> distinct stories after grouping</p></div>
              <div><div className="kpi">{intake.checked ?? intake.stories}</div><p><span className="arrow">→</span> written and fact-checked</p></div>
              <div><div className="kpi">6</div><p><span className="arrow">→</span> for you, ranked, with reasons</p></div>
            </div>
          </div>
        )}


        {/* Why Précis: the MVP, solution by solution */}
        <section className="section" id="why" style={{ borderTop: 0 }}>
          <div className="wrap wide" style={{ paddingBottom: 0 }}>
            <div className="sectionHead">
              <div className="stack" style={{ gap: 14 }}><span className="eyebrow accent">Why Précis</span><h2>Not another feed.<br />An <em>AI chief of staff</em> for the news.</h2></div>
              <p className="muted">Executives don’t lack news; they lack the 20 minutes to find the six stories that change a decision. Every part of Précis is built around that.</p>
            </div>
            <div className="features">
              {FEATURES.map((f) => (
                <div key={f.id} className="feature">
                  {(f.ai || f.preview) && <div className="row" style={{ gap: 6 }}>{f.ai && <span className="ai"><span aria-hidden="true">✦</span> Précis AI</span>}{f.preview && <span className="chip">Early preview</span>}</div>}
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              ))}
            </div>
            <p className="swipe-hint">Swipe for all nine →</p>
          </div>
        </section>

        {/* Ask Précis AI */}
        {ask && (
          <section className="section" id="ask">
            <div className="wrap wide showcase" style={{ paddingBottom: 0 }}>
              <div className="stack" style={{ gap: 16 }}>
                <span className="ai" style={{ alignSelf: 'flex-start' }}><span aria-hidden="true">✦</span> Ask Précis AI</span>
                <h2 className="big">An analyst on <em>every story</em>.</h2>
                <p className="muted">Ask what a story means for your company, who else is exposed, or what happened before. The agent answers from that story’s sources only, cites them, and knows what was already in your brief.</p>
                <div className="row hide-sm" style={{ gap: 8 }}>{['Who else is affected?', 'What happened before this?', 'What should I watch next?'].map((q) => <span key={q} className="chip">{q}</span>)}</div>
              </div>
              <div className="chatmock">
                <div className="cm-story"><span className="eyebrow">Story</span><p className="ink">{ask.headline}</p></div>
                <div className="cm-q">{ask.q}</div>
                <div className="cm-a"><span className="ai"><span aria-hidden="true">✦</span> Précis AI</span><p>{ask.a} <span className="cite">[1]</span>{ask.n > 1 && <span className="cite">[2]</span>}</p><span className="tiny muted">Answered from {ask.n} source{ask.n > 1 ? 's' : ''} on this story</span></div>
                <div className="cm-input"><span>Ask anything about this story…</span><span className="cm-send">↑</span></div>
              </div>
            </div>
          </section>
        )}

        {/* Only what's new */}
        {update && (
          <section className="section" id="updates">
            <div className="wrap wide showcase rev" style={{ paddingBottom: 0 }}>
              <div className="upd">
                <div className="updcard faded"><div className="spread"><span className="eyebrow">{formatDay(update.prev.day)} · in {update.reader.name.split(' ')[0]}’s brief</span></div><p className="ink">{update.prev.headline}</p><p className="small muted">{update.prev.summary[0]?.text}</p></div>
                <div className="updline" aria-hidden="true" />
                <div className="updcard"><div className="row" style={{ gap: 6 }}><span className="chip update">Update</span><span className="eyebrow">{formatDay(update.s.day)}</span></div><p className="ink">{update.s.headline}</p><div className="changed"><b>New since {formatDay(update.prev.day)}</b>{update.s.whatChanged}</div><p className="why small"><span className="spark">✦</span> {update.why}</p></div>
              </div>
              <div className="stack" style={{ gap: 16 }}>
                <span className="eyebrow accent">Incremental updates</span>
                <h2 className="big">Never read the <em>same story twice</em>.</h2>
                <p className="muted">Précis remembers what was in your brief. When a storyline moves, you get only what’s new, with yesterday one tap away. When nothing changed, it stays out of your brief.</p>
                <p className="small muted">Real example from the replay: {update.reader.name}, {update.reader.role}.</p>
              </div>
            </div>
          </section>
        )}

        {/* Walkthrough */}
        <section className="section" id="walkthrough" style={{ borderTop: 0 }}>
          <div className="wrap wide" style={{ paddingBottom: 0 }}>
            <div className="sectionHead">
              <div className="stack" style={{ gap: 14 }}><span className="eyebrow accent">Walkthrough · 45 seconds</span><h2>Your role and company in.<br />A brief that <em>knows your business</em> out.</h2></div>
              <p className="muted">Tell Précis your role and company. Its AI looks the company up, drafts your sectors, the companies and regulators to watch, your market and your reading time. You adjust anything; then see the brief, Ask Précis on a story, and the next morning’s update.</p>
            </div>
            {meera && lead && wa && (
              <Walkthrough designation="COO" companyType="Sona BLW" first={meera.name.split(' ')[0]} sectors={meera.sectors.slice(0, 5)} watchlist={meera.watchlist.slice(0, 5)} stories={lead.stories} whatsapp={wa.text}
                update={update ? { prev: update.prev.headline, headline: update.s.headline, changed: update.s.whatChanged ?? '', why: update.why } : undefined}
                ask={ask ? { headline: ask.headline, q: ask.q, a: ask.a } : undefined} />
            )}
            <div className="row" style={{ marginTop: 22, justifyContent: 'center', gap: 12 }}>
              <Link className="btn" href="/onboarding">✦ Try it with your own role</Link>
              <span className="small muted">No account needed until you save.</span>
            </div>
            <p className="small muted show-sm" style={{ textAlign: 'center', marginTop: 14 }}>Or open a sample brief: {personas.map((p, i) => <span key={p.id}>{i ? ' · ' : ''}<Link href={`/brief/${p.id}?day=${day}`}>{p.name}</Link></span>)}</p>
          </div>
        </section>

        {/* Samples */}
        <section className="section hide-sm" id="samples">
          <div className="wrap wide" style={{ paddingBottom: 0 }}>
            <div className="sectionHead">
              <div className="stack" style={{ gap: 14 }}><span className="eyebrow accent">Sample briefs · real news, {formatDay(day)}</span><h2>Same news.<br /><em>Different morning.</em></h2></div>
              <p className="muted">A COO at an EV parts maker in Bengaluru and a fund manager in Singapore get different stories, in a different order, with a different reason on each. Open either reader’s brief.</p>
            </div>
            <Samples readers={readers} day={day} />
          </div>
        </section>

        {/* Delivery */}
        <section className="section" id="delivery">
          <div className="wrap wide" style={{ paddingBottom: 0 }}>
            <div className="sectionHead">
              <div className="stack" style={{ gap: 14 }}><span className="eyebrow accent">Delivery · 7:00</span><h2>Read it where<br />you <em>already are</em>.</h2></div>
              <p className="muted">An editorial email with the story to read first, and a single WhatsApp message with all six and a reason on each. Both are built from the same checked brief.</p>
            </div>
            <div className="channels">
              {email && meera && (
                <div className="mailframe hide-sm">
                  <div className="mhead"><span><b>Précis</b> &lt;brief@precis&gt;</span><span>To: {meera.name} · 7:00</span><span><b>{email.subject}</b></span></div>
                  <iframe title="Email preview" srcDoc={email.html} loading="lazy" />
                </div>
              )}
              {wa && meera && <WhatsAppPhone text={wa.text} base={base} openHref={`/brief/${meera.id}?day=${day}`} compact />}
              {meera && <Link className="btn show-sm" href={`/email/${meera.id}?day=${day}`} style={{ justifySelf: 'center' }}>See the 7:00 email →</Link>}
            </div>
          </div>
        </section>

        {/* How */}
        <section className="section" id="how">
          <div className="wrap wide" style={{ paddingBottom: 0 }}>
            <div className="sectionHead">
              <div className="stack" style={{ gap: 14 }}><span className="eyebrow accent">How it works</span><h2>Six agents.<br /><em>One brief</em> you can trust.</h2></div>
              <p className="muted">Each step is a separate agent with one job, and the checks are done by a different model and by code. Stories carry a trust label: Confirmed by two or more independent sources, Reported by one, or Developing.</p>
            </div>
            <div className="agents">
              {AGENTS.map(([name, text], i) => (
                <div key={name} className="a"><span className="eyebrow">0{i + 1}</span><b>{name}</b><p>{text}</p></div>
              ))}
            </div>
            <p className="swipe-hint">Swipe through the six agents →</p>
          </div>
        </section>

        {/* CTA */}
        <section className="cta">
          <div className="wrap stack" style={{ gap: 22, alignItems: 'center', paddingBottom: 0 }}>
            <span className="eyebrow accent">Your first brief arrives tomorrow at 7:00</span>
            <h2 style={{ fontSize: 'clamp(36px, 5vw, 60px)', letterSpacing: '-0.045em' }}>Less reading.<br /><em>Better mornings.</em></h2>
            <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
              {user ? <Link className="btn primary lg" href="/me">Open my brief</Link> : <><GoogleButton /><Link className="btn lg" href="/login">Use email instead</Link></>}
            </div>
            <Link className="small muted" href="/about">What’s real in this prototype, and what’s mocked →</Link>
          </div>
        </section>
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
