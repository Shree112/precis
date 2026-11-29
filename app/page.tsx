import Link from 'next/link';
import { Footer, SampleBanner, TopBar } from '@/components/ui';
import { formatDay, latestDay, meta, personas } from '@/lib/data';

export default function Home() {
  const intake = meta.intake[latestDay];
  return (
    <>
      <TopBar />
      <main className="wrap stack" style={{ paddingTop: 28, gap: 22 }}>
        <SampleBanner />
        <div className="stack" style={{ gap: 10 }}>
          <h1 style={{ fontSize: 34 }}>Six stories before your first meeting.</h1>
          <p style={{ fontSize: 18 }}>Précis reads ~1,000 news articles overnight, groups them into stories, checks every line against its sources, and sends each executive the six that matter to their company and watchlist, by email and WhatsApp at 7:00.</p>
        </div>

        {intake && (
          <div className="card spread">
            <div><div className="kpi">{intake.articles.toLocaleString('en-IN')}</div><p className="small muted">articles read, {formatDay(latestDay)}</p></div>
            <div><div className="kpi">{intake.stories}</div><p className="small muted">distinct stories</p></div>
            <div><div className="kpi">{intake.checked ?? intake.stories}</div><p className="small muted">written and fact-checked</p></div>
            <div><div className="kpi">6</div><p className="small muted">per executive</p></div>
          </div>
        )}

        <div className="card stack" style={{ background: 'var(--ink)', borderColor: 'var(--ink)', gap: 10 }}>
          <h2 style={{ color: '#fff' }}>Get your own brief</h2>
          <p style={{ color: '#d9dbe0' }}>Sign up, enter your designation and type of company, and an agent drafts your sectors and watchlist. Fix anything that’s off, and your brief is built from the same real news.</p>
          <div><Link className="btn primary" href="/login">Create my brief</Link></div>
        </div>

        <h2>Or open a sample reader’s morning</h2>
        <div className="grid2">
          {personas.map((p) => (
            <div key={p.id} className="card stack" style={{ gap: 10 }}>
              <div>
                <h3>{p.name}</h3>
                <p className="small muted">{p.role} · {p.company} · {p.city}</p>
              </div>
              <p className="small">Watchlist: {p.watchlist.join(', ')}</p>
              <div className="row">
                <Link className="btn primary" href={`/brief/${p.id}`}>Brief</Link>
                <Link className="btn" href={`/whatsapp/${p.id}`}>WhatsApp</Link>
                <Link className="btn" href={`/email/${p.id}`}>Email</Link>
              </div>
            </div>
          ))}
        </div>

        <div className="grid2">
          <Link href="/login" className="card link stack" style={{ gap: 6 }}>
            <h3>Try onboarding</h3>
            <p className="small">Two fields: your designation and type of company. An agent drafts the rest for you to confirm.</p>
          </Link>
          <Link href="/about" className="card link stack" style={{ gap: 6 }}>
            <h3>What’s real, what’s mocked</h3>
            <p className="small">Sources, pipeline, and the parts that would need paid services in production.</p>
          </Link>
        </div>
        <p className="small muted">This is a replay of {meta.days.map(formatDay).join(' and ')}: switch days at the top of a brief to see “What changed”.</p>
      </main>
      <Footer />
    </>
  );
}
