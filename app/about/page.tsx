import Link from 'next/link';
import { Footer, SampleBanner, TopBar } from '@/components/ui';
import { formatDay, meta } from '@/lib/data';

const rows: [string, string, string][] = [
  ['News articles', 'Replay', 'Real articles from two past days, pulled once from free developer APIs (NewsAPI.ai, World News API, Guardian) plus regulator and company releases. Production would run nightly on a paid feed.'],
  ['Summaries, trust labels, “What changed”', 'Real', 'Written by the same agent pipeline the deck describes (Triage → Storyline → Writer → Critic → Editor), run once on the replay days.'],
  ['Six picks per reader, why-you lines', 'Real', 'Editor agent ranks the day’s stories for Meera and James separately.'],
  ['Story page, sources, Read original', 'Real', 'Every summary line links to the sources it came from; Read original opens the publisher’s page.'],
  ['Ask Précis AI / Catch me up', 'Real (Phase 2 preview)', 'An agent with retrieval (RAG): it turns your question into searches, retrieves from every story and source in the replay plus this story’s earlier storyline, and answers with [n] citations. Gemini free tier, Groq fallback.'],
  ['Sign-in and saved profile', 'Real', 'Supabase Auth and Postgres with row-level security: each reader sees only their own profile, briefs and taps.'],
  ['AI-assisted onboarding', 'Real', 'An agent drafts sectors, watchlist, news types and reading time from designation + company type; you can try it before signing up.'],
  ['Your own brief', 'Real', 'The Editor agent picks your stories from the same checked pool, day by day, with incremental updates against your own earlier brief.'],
  ['Learning from Useful / Not for me', 'Real', 'Taps shift topic weights for briefs built afterwards, and the Editor is told what you liked and skipped.'],
  ['Forward on WhatsApp', 'Real', 'Opens WhatsApp with the text ready (wa.me link). Shown as a Phase 2 preview, matching the roadmap.'],
  ['7:00 WhatsApp message', 'Real', 'Sent every morning through the WhatsApp Cloud API with an approved Meta template, to readers who opted in and gave a number. The text is checked against the 1,024-character template limit.'],
  ['7:00 email', 'Real', 'The email shown is the real HTML; “Send to my inbox” sends it through Gmail. A scheduled job sends each reader’s brief every morning at the time they chose.'],

  ['Ads, paid plans, Slack/Teams', 'Mocked', 'Not built; Phase 2 on the roadmap.'],
];

export default function About() {
  return (
    <>
      <TopBar />
      <main className="wrap stack" style={{ paddingTop: 24 }}>
        <SampleBanner />
        <h1>About this prototype</h1>
        <p>Précis is a morning brief for executives: ~1,000 articles a day become ~150 checked stories, and each reader gets the six that matter to them. This prototype replays {meta.days.map(formatDay).join(' and ')} so you can see a full morning, including how a story changes from one day to the next.</p>

        <section className="card">
          <h2 style={{ marginBottom: 8 }}>What’s real and what’s mocked</h2>
          <table className="table">
            <thead><tr><th style={{ width: '32%' }}>Part</th><th style={{ width: '12%' }}>Status</th><th>How</th></tr></thead>
            <tbody>
              {rows.map(([a, b, c]) => (
                <tr key={a}><td className="ink">{a}</td><td className={b === 'Mocked' ? 'mock' : 'ok'}>{b}</td><td className="small">{c}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card stack">
          <h2>Why a replay, not a live feed</h2>
          <p className="small">Free news APIs either delay articles by about 12 hours, return only snippets, or allow a handful of calls a day. That is enough to build two real days, not to run every night. In production, a licensed feed (priced in the deck’s cost model) replaces the free tiers and the same pipeline runs nightly.</p>
          <p className="small">Full article text is used only while summarising. What’s stored and shown is our own summary plus each source’s headline, snippet and link, so readers go to the publisher for the full piece.</p>
        </section>

        {meta.evals && (
          <section className="card stack">
            <h2>Quality checks on this replay</h2>
            <div className="spread">
              <div><div className="kpi">{meta.evals.storiesWritten}</div><p className="small muted">stories written</p></div>
              <div><div className="kpi">{meta.evals.facts ? Math.round((100 * (meta.evals.facts - meta.evals.factsRejected)) / meta.evals.facts) : 0}%</div><p className="small muted">facts confirmed by the Critic</p></div>
              <div><div className="kpi">{meta.evals.sentencesDroppedCritic + meta.evals.sentencesDroppedNumbers}</div><p className="small muted">sentences removed before you saw them</p></div>
              <div><div className="kpi">{meta.evals.storiesDropped}</div><p className="small muted">stories dropped entirely</p></div>
            </div>
            <p className="small">The Critic runs on a different model family from the Writer, so the checker isn’t grading its own work. Separately, plain code removes any sentence whose numbers don’t appear in its cited sources ({meta.evals.sentencesDroppedNumbers} this run). Each role stays on one model for the whole run, so these numbers can be compared run to run.</p>
          </section>
        )}

        <section className="card stack">
          <h2>Edge cases handled</h2>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
            <li>One wire story republished by many outlets counts as one source, so it cannot become “Confirmed” on its own.</li>
            <li>Incremental updates: if a storyline was in your brief yesterday, today’s card leads with only what’s new, and the background is one tap away. A storyline you already have with nothing new is not repeated.</li>
            <li>Stories that move after 7:00 keep their “Developing” label, and the next day’s brief shows what changed.</li>
            <li>Paywalled sources are tagged “May need subscription” before you click.</li>
            <li>If the WhatsApp message would go over 1,024 characters, the lowest-ranked story is dropped, never cut mid-line.</li>
            <li>On a slow day the brief is shorter instead of padded.</li>
          </ul>
        </section>
        <p><Link className="btn primary" href="/">Back to the readers</Link></p>
      </main>
      <Footer />
    </>
  );
}
