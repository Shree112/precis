import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AiBadge } from '@/components/ai';
import { GoogleButton } from '@/components/google';
import { Footer, TopBar, TrustChip } from '@/components/ui';
import { days, formatDay, getStory, independentOutlets, meta, pickDay } from '@/lib/data';
import { coverageLabel } from '@/lib/geo';
import { guestBriefs, guestProfile } from '@/lib/guest';
import { currentUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const BUDGETS = [2, 5, 10] as const;

/** A trial brief for a visitor who finished the AI-assisted setup but hasn't signed in. Nothing is saved. */
export default async function TryBrief({ searchParams }: { searchParams: Promise<{ day?: string; budget?: string }> }) {
  const profile = guestProfile((await cookies()).get('precis_guest')?.value);
  if (!profile) redirect('/onboarding');
  const sp = await searchParams;
  const day = pickDay(sp.day);
  const rows = await guestBriefs(profile, day);
  const all = rows.find((r) => r.day === day)?.items ?? [];
  const budget = BUDGETS.find((b) => String(b) === sp.budget) ?? profile.budget_min;
  const want = budget <= 2 ? 3 : budget >= 10 ? 10 : 6;
  const items = all.slice(0, want);
  const earlier = rows.filter((r) => r.day < day).flatMap((r) => r.items.map((it) => ({ day: r.day, story: getStory(it.storyId) })));
  const seenOf = (thread?: string) => (thread ? earlier.find((e) => e.story?.thread === thread) : undefined);
  const intake = meta.intake[day];
  const signedIn = Boolean(await currentUser().catch(() => null));

  return (
    <>
      <TopBar />
      <main className="wrap stack" style={{ paddingTop: 18 }}>
        <div className="note">
          <span className="ic" aria-hidden="true">✦</span>
          <div className="stack" style={{ gap: 10 }}>
            <p><b>This is your trial brief.</b> It isn’t saved anywhere but this browser. Sign in to keep your profile and get it every morning at 7:00 by email and WhatsApp.</p>
            {!signedIn && <div className="row" style={{ gap: 8 }}><GoogleButton className="btn primary" label="Save with Google" next="/auth/finish?save=1" /><Link className="btn" href="/login?next=save">Use email</Link></div>}
          </div>
        </div>

        <div className="stack" style={{ gap: 6 }}>
          <p className="small muted">{formatDay(day)} · 7:00 · {profile.designation}, {profile.company_name || profile.company_type}{profile.location ? ` · ${profile.location} · ${coverageLabel(profile.coverage ?? 'home', profile.country ?? '')}` : ''}</p>
          <h1>Your {budget}-minute brief</h1>
          {intake && <p className="small muted">From <b className="ink">{intake.articles.toLocaleString('en-IN')}</b> articles → {intake.stories} stories → {intake.checked ?? intake.stories} written and fact-checked → your {items.length}.</p>}
          <div className="row" style={{ gap: 8 }}><AiBadge label="Picked by Précis AI Editor" /><span className="small muted">for {[...profile.sectors, ...profile.watchlist].slice(0, 6).join(' · ')}</span></div>
        </div>

        <div className="spread">
          <nav className="seg" aria-label="Day">
            {days.map((d) => <Link key={d} href={`/try?day=${d}&budget=${budget}`} className={d === day ? 'on' : ''}>{formatDay(d)}</Link>)}
          </nav>
          <nav className="seg" aria-label="Reading time">
            {BUDGETS.map((b) => <Link key={b} href={`/try?day=${day}&budget=${b}`} className={b === budget ? 'on' : ''}>{b} min</Link>)}
          </nav>
        </div>

        {items.map((item, i) => {
          const s = getStory(item.storyId);
          if (!s) return null;
          const seen = seenOf(s.thread);
          return (
            <Link key={s.id} href={`/s/${s.id}`} className="card story stack" style={{ gap: 10, textDecoration: 'none' }}>
              <div className="row">
                <span className="num">{i + 1}</span>
                <TrustChip trust={s.trust} count={independentOutlets(s)} />
                <span className="chip tag">{item.tag}</span>
                {seen && <span className="chip update">Update · in your {formatDay(seen.day)} brief</span>}
              </div>
              <h2>{s.headline}</h2>
              <p className="why"><span aria-hidden="true" className="spark">✦ </span>{item.why}</p>
              {seen ? <p className="changed"><b>New since {formatDay(seen.day)}</b>{s.whatChanged ?? s.summary[0]?.text}</p> : (
                <>
                  {s.whatChanged && <p className="changed"><b>What changed</b>{s.whatChanged}</p>}
                  <p>{s.summary.map((x) => x.text).join(' ')}</p>
                </>
              )}
              <span className="more">Sources, backstory and Ask Précis AI</span>
            </Link>
          );
        })}
        {!items.length && <p className="card">Nothing in today’s replay matched this profile closely. <Link href="/onboarding">Adjust it</Link> with more sectors or companies.</p>}
        {day === days[0] && <p className="small muted">Next: open <Link href={`/try?day=${days[days.length - 1]}&budget=${budget}`}>{formatDay(days[days.length - 1])}</Link> to see how Précis shows only what’s new on these stories.</p>}
        <p className="small muted"><Link href="/onboarding">Change your profile</Link></p>
      </main>
      <Footer />
    </>
  );
}
