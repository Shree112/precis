import Link from 'next/link';
import { GoogleButton } from '@/components/google';
import { Samples, type SampleReader } from '@/components/samples';
import { Footer, TopBar } from '@/components/ui';
import { Walkthrough } from '@/components/walkthrough';
import { formatDay, getBrief, getStory, latestDay, meta, personas, siteUrl } from '@/lib/data';
import { renderEmail } from '@/lib/email';
import { currentUser } from '@/lib/supabase/server';
import { buildWhatsApp } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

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

  return (
    <>
      <TopBar landing />
      <main>
        {/* Hero */}
        <section className="hero">
          <div className="wrap wide heroGrid" style={{ paddingBottom: 0 }}>
            <div className="stack" style={{ gap: 26 }}>
              <span className="ai rise" style={{ alignSelf: 'flex-start' }}><span aria-hidden="true">✦</span> Précis AI · for leaders in India &amp; Asia</span>
              <h1 className="display rise d1">The morning,<br /><em>distilled.</em></h1>
              <p className="lede rise d2">Précis reads 1,000+ business articles overnight, checks every line against its sources, and hands you the six stories that matter to your company, before your first meeting.</p>
              <div className="row rise d3" style={{ gap: 12, alignItems: 'flex-start' }}>
                {user ? <Link className="btn primary lg" href="/me">Open my brief</Link> : <GoogleButton />}
                {!user && <Link className="btn lg" href="/onboarding">Try setup first</Link>}
              </div>
              <div className="signals rise d4"><span>Free while in preview</span><span>Thirty-second setup</span><span>Email &amp; WhatsApp at 7:00</span></div>
            </div>
            {lead && (
              <div className="preview rise d2" aria-label={`${lead.name}'s brief`}>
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

        {/* Walkthrough */}
        <section className="section" id="walkthrough" style={{ borderTop: 0 }}>
          <div className="wrap wide" style={{ paddingBottom: 0 }}>
            <div className="sectionHead">
              <div className="stack" style={{ gap: 14 }}><span className="eyebrow accent">Walkthrough · 30 seconds</span><h2>Two answers in.<br />A brief that <em>knows your business</em> out.</h2></div>
              <p className="muted">Tell Précis your role and the kind of company you run. Its AI drafts your sectors, the companies and regulators to watch, and how long you have to read. You adjust anything, and tomorrow’s brief is built for you.</p>
            </div>
            {meera && lead && wa && (
              <Walkthrough designation="COO" companyType="EV components manufacturer" first={meera.name.split(' ')[0]} sectors={meera.sectors.slice(0, 5)} watchlist={meera.watchlist.slice(0, 5)} stories={lead.stories} whatsapp={wa.text} />
            )}
            <div className="row" style={{ marginTop: 22, justifyContent: 'center', gap: 12 }}>
              <Link className="btn" href="/onboarding">✦ Try it with your own role</Link>
              <span className="small muted">No account needed until you save.</span>
            </div>
          </div>
        </section>

        {/* Samples */}
        <section className="section" id="samples">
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
                <div className="mailframe">
                  <div className="mhead"><span><b>Précis</b> &lt;brief@precis&gt;</span><span>To: {meera.name} · 7:00</span><span><b>{email.subject}</b></span></div>
                  <iframe title="Email preview" srcDoc={email.html} loading="lazy" />
                </div>
              )}
              {wa && (
                <div className="phone" aria-label="WhatsApp message preview" style={{ margin: 0, justifySelf: 'center' }}>
                  <div className="bar"><i>P</i>Précis<span className="tiny" style={{ opacity: 0.8, marginLeft: 'auto' }}>Business</span></div>
                  <div className="chat" style={{ minHeight: 0 }}>
                    <div className="bubble" style={{ fontSize: 13.5 }}>{wa.text}<div className="time">7:00</div></div>
                    <span className="wabtn">Open full brief</span>
                  </div>
                </div>
              )}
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
    </>
  );
}
