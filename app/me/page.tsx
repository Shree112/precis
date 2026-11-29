import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Feedback } from '@/components/client';
import { Footer, SampleBanner, TrustChip } from '@/components/ui';
import { days, formatDay, getStory, independentOutlets, meta, pickDay } from '@/lib/data';
import { ensureUserBriefs, loadProfile, seenInRows } from '@/lib/reader';
import { supabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function MyBrief({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  if (!supabaseConfigured()) redirect('/login');
  const me = await loadProfile();
  if (!me) redirect('/login');
  if (!me.profile) redirect('/onboarding');
  const profile = me.profile;
  const day = pickDay((await searchParams).day);
  const rows = await ensureUserBriefs(profile);
  const row = rows.find((r) => r.day === day);
  const items = row?.items ?? [];
  const intake = meta.intake[day];

  return (
    <>
      <header className="top">
        <div className="wrap">
          <Link href="/" className="logo"><i />Précis</Link>
          <div className="row">
            <nav className="seg" aria-label="Day">
              {days.map((d) => <Link key={d} href={`/me?day=${d}`} className={d === day ? 'on' : ''}>{formatDay(d)}</Link>)}
            </nav>
            <Link className="btn ghost" href="/onboarding">Edit profile</Link>
            <form action="/auth/signout" method="post"><button className="btn ghost">Sign out</button></form>
          </div>
        </div>
      </header>
      <main className="wrap stack" style={{ paddingTop: 18 }}>
        <SampleBanner />
        <div className="stack" style={{ gap: 6 }}>
          <p className="small muted">{formatDay(day)} · 7:00 · {profile.designation}, {profile.company_name ? `${profile.company_name}, ` : ''}{profile.company_type}</p>
          <h1>Your {profile.budget_min}-minute brief</h1>
          {intake && (
            <p className="small muted">From <b className="ink">{intake.articles.toLocaleString('en-IN')}</b> articles → {intake.stories} stories → {intake.checked ?? intake.stories} written and fact-checked → your {items.length}.</p>
          )}
          <p className="small muted">Picked for: {[...profile.sectors, ...profile.watchlist].slice(0, 10).join(' · ')}{row?.editor_model ? ` · Editor: ${row.editor_model}` : ''}</p>
        </div>

        {day !== days[0] && items.some((it) => { const s = getStory(it.storyId); return s && seenInRows(rows, s); }) && (
          <p className="small"><span className="chip update">Update</span> = a story from your earlier brief; you only get what’s new.</p>
        )}

        {items.map((item, i) => {
          const s = getStory(item.storyId);
          if (!s) return null;
          const seen = seenInRows(rows, s);
          return (
            <div key={s.id} className="card stack" style={{ gap: 10 }}>
              <Link href={`/s/${s.id}?me=1`} className="stack" style={{ gap: 10, textDecoration: 'none' }}>
                <div className="row">
                  <span className="num">{i + 1}</span>
                  <TrustChip trust={s.trust} count={independentOutlets(s)} />
                  <span className="chip tag">{item.tag}</span>
                  {seen && <span className="chip update">Update · in your {formatDay(seen.day)} brief</span>}
                </div>
                <h2>{s.headline}</h2>
                <p className="why">{item.why}</p>
                {seen ? (
                  <p className="changed"><b>New since {formatDay(seen.day)}:</b> {s.whatChanged ?? s.summary[0]?.text}</p>
                ) : (
                  <>
                    {s.whatChanged && <p className="changed"><b>What changed:</b> {s.whatChanged}</p>}
                    <p>{s.summary.map((x) => x.text).join(' ')}</p>
                  </>
                )}
                <p className="small" style={{ color: 'var(--red)', fontWeight: 600 }}>Sources, backstory and Ask →</p>
              </Link>
              <Feedback storyId={s.id} />
            </div>
          );
        })}
        {!items.length && <p className="card">Nothing in today’s replay matched your profile closely. Try adding sectors or companies in <Link href="/onboarding">your profile</Link>.</p>}
        {items.length > 0 && items.length < (profile.budget_min <= 2 ? 3 : profile.budget_min >= 10 ? 10 : 6) && (
          <p className="small muted">Only {items.length} stories were worth your time today. On slow days the brief is shorter rather than padded.</p>
        )}
      </main>
      <Footer />
    </>
  );
}
