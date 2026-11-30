import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AiBadge } from '@/components/ai';
import { Feedback } from '@/components/client';
import { Footer, SampleBanner, TopBar, TrustChip, Byline, DaySwitch } from '@/components/ui';
import { formatDay, getBrief, getPersona, getStory, independentOutlets, meta, personas, pickDay, seenBefore, storiesForBudget, firstDay } from '@/lib/data';

export function generateStaticParams() {
  return personas.map((p) => ({ persona: p.id }));
}

const BUDGETS = [2, 5, 10] as const;

export default async function BriefPage({ params, searchParams }: { params: Promise<{ persona: string }>; searchParams: Promise<{ day?: string; budget?: string }> }) {
  const { persona: pid } = await params;
  const sp = await searchParams;
  const persona = getPersona(pid);
  if (!persona) notFound();
  const day = pickDay(sp.day, firstDay);
  const budget = BUDGETS.find((b) => String(b) === sp.budget) ?? persona.budgetMin;
  const brief = getBrief(persona.id, day);
  const items = brief?.items ?? [];
  const n = storiesForBudget(budget, items.length);
  const shown = items.slice(0, n);
  const intake = meta.intake[day];
  const first = persona.name.split(' ')[0];
  const href = (p: string, d: string) => `/brief/${p}?day=${d}${sp.budget ? `&budget=${sp.budget}` : ''}`;

  return (
    <>
      <TopBar persona={persona.id} day={day} path={href} dayInHeader={false} />
      <main className="wrap stack" style={{ paddingTop: 18 }}>
        <SampleBanner />
        <div className="stack" style={{ gap: 6 }}>
          <p className="small muted">{formatDay(day)} · 7:00 · {persona.role}, {persona.company}, {persona.city}</p>
          <h1>Good morning, {first}. Your {budget}-minute brief.</h1>
          {intake && (
            <p className="small muted">
              From <b className="ink">{intake.articles.toLocaleString('en-IN')}</b> articles across {intake.outlets} outlets → {intake.stories} stories → {intake.checked ?? intake.stories} written and fact-checked → your {shown.length}.
            </p>
          )}
        </div>

        <div className="row"><AiBadge label="Picked by Précis AI Editor" /><span className="small muted">for {persona.watchlist.slice(0, 5).join(' · ')}</span></div>
        <DaySwitch day={day} href={(d) => href(persona.id, d)} />
        <div className="spread">
          <nav className="seg" aria-label="Reading budget">
            {BUDGETS.map((b) => (
              <Link key={b} href={`/brief/${persona.id}?day=${day}&budget=${b}`} className={b === budget ? 'on' : ''}>{b} min</Link>
            ))}
          </nav>
          <div className="row">
            <Link className="btn" href={`/whatsapp/${persona.id}?day=${day}`}>WhatsApp view</Link>
            <Link className="btn" href={`/email/${persona.id}?day=${day}`}>Email view</Link>
          </div>
        </div>

        {shown.map((item, i) => {
          const s = getStory(item.storyId);
          if (!s) return null;
          const seen = seenBefore(persona.id, s);
          return (
            <div key={s.id} className="card story stack" style={{ gap: 12 }}>
              <Link href={`/s/${s.id}?u=${persona.id}`} className="stack" style={{ gap: 10, textDecoration: 'none' }}>
                <div className="row">
                  <span className="num">{i + 1}</span>
                  <TrustChip trust={s.trust} count={independentOutlets(s)} />
                  <span className="chip tag">{item.tag}</span>
                  {seen && <span className="chip update">Update · in your {formatDay(seen.day)} brief</span>}
                </div>
                <h2>{s.headline}</h2>
                <Byline story={s} />
                <p className="why"><span aria-hidden="true" className="spark">✦ </span>{item.why}</p>
                {seen ? (
                  <>
                    <p className="changed"><b>New since {formatDay(seen.day)}</b> {s.whatChanged ?? s.summary[0].text}</p>
                    <p className="small muted">You already have the background, so this is just what’s new.</p>
                  </>
                ) : (
                  <>
                    {s.whatChanged && <p className="changed"><b>What changed</b> {s.whatChanged}</p>}
                    <p>{s.summary.map((x) => x.text).join(' ')}</p>
                  </>
                )}
                <span className="more">Sources, backstory and Ask Précis AI</span>
              </Link>
              <Feedback storyId={s.id} personaId={persona.id} />
            </div>
          );
        })}

        {items.length < (budget >= 10 ? 10 : budget <= 2 ? 3 : 6) && (
          <p className="small muted">Only {items.length} stories cleared the bar for you today. On slow days the brief is shorter rather than padded.</p>
        )}
        {budget <= 2 && items.length > n && <p className="small muted">{items.length - n} more in your 5-minute brief.</p>}
      </main>
      <Footer />
    </>
  );
}
