import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AiBadge } from '@/components/ai';
import { Feedback } from '@/components/client';
import { MeNav } from '@/components/me-nav';
import { Footer, SampleBanner, TrustChip, Byline, DaySwitch } from '@/components/ui';
import { days, formatDay, getStory, independentOutlets, meta, pickDay } from '@/lib/data';
import { ensureUserBriefs, learnedNote, loadLearned, loadProfile, seenInRows } from '@/lib/reader';
import { gmtLabel, timeLabel } from '@/lib/zones';
import { supabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const BUDGETS = [2, 5, 10] as const;

export default async function MyBrief({ searchParams }: { searchParams: Promise<{ day?: string; budget?: string; repicked?: string; fresh?: string; emailon?: string }> }) {
  if (!supabaseConfigured()) redirect('/login');
  const me = await loadProfile();
  if (!me) redirect('/login');
  if (!me.profile) redirect('/onboarding');
  const profile = me.profile;
  const sp = await searchParams;
  const day = pickDay(sp.day, days[0]);
  const rows = await ensureUserBriefs(profile, day);
  const row = rows.find((r) => r.day === day);
  const all = row?.items ?? [];
  const budget = BUDGETS.find((b) => String(b) === sp.budget) ?? profile.budget_min;
  const want = budget <= 2 ? 3 : budget >= 10 ? 10 : 6;
  const items = all.slice(0, want);
  const intake = meta.intake[day];
  const learned = learnedNote(await loadLearned(profile.user_id));
  const isLater = day !== days[0];

  return (
    <>
      <MeNav day={day} view="brief" />
      <main className="wrap stack" style={{ paddingTop: 18 }}>
        <SampleBanner />
        {sp.fresh && <div className="note"><span className="ic" aria-hidden="true">✓</span><p><b>Your brief is ready.</b> Précis AI picked these from today’s checked stories using the profile you just confirmed. Tap Useful or Not for me, and Friday’s brief will learn from it.</p></div>}
        {(profile as { email_opt_in?: boolean | null }).email_opt_in === false && <div className="note" style={{ alignItems: 'center' }}><span className="ic" aria-hidden="true">✉</span><p style={{ flex: 1 }}><b>Your daily email is off.</b> You can still read your brief here.</p><form method="post" action="/api/email-on"><button type="submit" className="btn">Turn email back on</button></form></div>}
        {sp.emailon && <div className="note"><span className="ic" aria-hidden="true">✓</span><p><b>Email is back on.</b> Your next brief arrives at {timeLabel(profile.delivery_time)}.</p></div>}
        <div className="stack" style={{ gap: 6 }}>
          <p className="small muted">{formatDay(day)} · {timeLabel(profile.delivery_time)} {gmtLabel(profile.timezone || 'Asia/Kolkata')} · {profile.designation}, {profile.company_name ? `${profile.company_name}, ` : ''}{profile.company_type}</p>
          <div className="spread" style={{ alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
            <h1>Your {budget}-minute brief</h1>
            <Link className="btn ghost" href="/onboarding">Edit my brief settings</Link>
          </div>
          {intake && (
            <p className="small muted">From <b className="ink">{intake.articles.toLocaleString('en-IN')}</b> articles → {intake.stories} stories → {intake.checked ?? intake.stories} written and fact-checked → your {items.length}.</p>
          )}
          <div className="row" style={{ gap: 8 }}>
            <AiBadge label="Picked by Précis AI Editor" />
            <span className="small muted">for {[...profile.sectors, ...profile.watchlist].slice(0, 6).join(' · ')}</span>
          </div>
          {learned && (
            <p className="small"><AiBadge label="Learning" /> From your taps: {learned}. {sp.repicked ? 'This brief was re-picked with that.' : 'Applied to briefs built after your taps.'}</p>
          )}
        </div>

        <DaySwitch day={day} href={(d) => `/me?day=${d}${sp.budget ? `&budget=${sp.budget}` : ''}`} />
        <div className="spread">
          <nav className="seg" aria-label="Reading budget">
            {BUDGETS.map((b) => <Link key={b} href={`/me?day=${day}&budget=${b}`} className={b === budget ? 'on' : ''}>{b} min</Link>)}
          </nav>
          {learned && (
            <form action="/api/rebuild" method="post"><input type="hidden" name="day" value={day} /><button className="btn">Re-pick with my feedback</button></form>
          )}
        </div>

        {isLater && items.some((it) => { const s = getStory(it.storyId); return s && seenInRows(rows, s); }) && (
          <p className="small"><span className="chip update">Update</span> = a story from your earlier brief; you only get what’s new.</p>
        )}

        {items.map((item, i) => {
          const s = getStory(item.storyId);
          if (!s) return null;
          const seen = seenInRows(rows, s);
          return (
            <div key={s.id} className="card story stack" style={{ gap: 12 }}>
              <Link href={`/s/${s.id}?me=1`} className="stack" style={{ gap: 10, textDecoration: 'none' }}>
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
                  <p className="changed"><b>New since {formatDay(seen.day)}</b> {s.whatChanged ?? s.summary[0]?.text}</p>
                ) : (
                  <>
                    {s.whatChanged && <p className="changed"><b>What changed</b> {s.whatChanged}</p>}
                    <p>{s.summary.map((x) => x.text).join(' ')}</p>
                  </>
                )}
                <span className="more">Sources, backstory and Ask Précis AI</span>
              </Link>
              <Feedback storyId={s.id} />
            </div>
          );
        })}
        {!items.length && <p className="card">Nothing in today’s replay matched your profile closely. Try adding sectors or companies in <Link href="/onboarding">your profile</Link>.</p>}
        {items.length > 0 && all.length < want && (
          <p className="small muted">Only {all.length} stories were worth your time today. On slow days the brief is shorter rather than padded.</p>
        )}
        {isLater ? null : <p className="small muted">Next: open <Link href={`/me?day=${days[days.length - 1]}`}>{formatDay(days[days.length - 1])}</Link> to see updates on these stories and what your taps changed.</p>}
      </main>
      <Footer />
    </>
  );
}
