'use client';

import Link from 'next/link';
import { Logo } from '@/components/logo';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AiBadge } from '@/components/ai';
import { ThemeToggle } from '@/components/theme-toggle';
import { countryOf, coverageLabel, type Coverage } from '@/lib/geo';
import { NEWS_TYPES, SECTORS, type Profile } from '@/lib/topics';
import { canonicalZone, timeLabel, zoneLabel, zoneOptions } from '@/lib/zones';

interface Draft { companyType: string; sectors: string[]; watchlist: string[]; newsTypes: string[]; budgetMin: number; note: string; model: string }

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return <button type="button" className={`chip pick ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>{on ? '✓ ' : ''}{label}</button>;
}

const EXAMPLES = [
  { designation: 'COO', companyType: 'Auto components maker', companyName: '', location: 'Bengaluru, India' },
  { designation: 'Portfolio Manager', companyType: 'Asia equities fund', companyName: '', location: 'Singapore' },
  { designation: 'CFO', companyType: 'Consumer goods company', companyName: '', location: 'Mumbai, India' },
  { designation: 'Head of Strategy', companyType: 'Fintech company', companyName: '', location: 'Bengaluru, India' },
  { designation: 'CEO', companyType: 'Logistics startup', companyName: '', location: 'Delhi, India' },
  { designation: 'Product Manager', companyType: '', companyName: 'Media.net', location: 'Mumbai, India' },
];
const isSector = (s: string) => (SECTORS as readonly string[]).includes(s);
const QUICK_TIMES = ['06:00', '07:00', '08:00', '09:00'];
const AGENT_STEPS = ['Looking up your company and role', 'Choosing sectors that move your business', 'Finding companies, rivals and regulators in your market', 'Setting how much you have time to read'];

export const DRAFT_KEY = 'precis:draft';

export function OnboardingForm({ existing, signedIn, canSave, detected, firstName }: { existing: Profile | null; signedIn: boolean; canSave: boolean; detected?: string; firstName?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<'who' | 'review'>(existing ? 'review' : 'who');
  const [designation, setDesignation] = useState(existing?.designation ?? '');
  const [companyType, setCompanyType] = useState(existing?.company_type ?? '');
  const [companyName, setCompanyName] = useState(existing?.company_name ?? '');
  const [location, setLocation] = useState(existing?.location ?? detected ?? '');
  const [coverage, setCoverage] = useState<Coverage>(existing?.coverage ?? 'home');
  const country = countryOf(location);
  const [sectors, setSectors] = useState<string[]>((existing?.sectors ?? []).filter(isSector));
  const [watchlist, setWatchlist] = useState<string[]>(existing?.watchlist ?? []);
  const [newsTypes, setNewsTypes] = useState<string[]>(existing?.news_types ?? []);
  const [budget, setBudget] = useState<number>(existing?.budget_min ?? 5);
  const [whatsapp, setWhatsapp] = useState(existing?.whatsapp_opt_in ?? false);
  const [phone, setPhone] = useState(existing?.whatsapp_number ?? '');
  const [deliveryTime, setDeliveryTime] = useState<string>(existing?.delivery_time ?? '07:00');
  const [zone, setZone] = useState<string>(canonicalZone(existing?.timezone) || 'Asia/Kolkata');
  const [deviceZone, setDeviceZone] = useState<string>('');
  useEffect(() => {
    let z = '';
    try { z = canonicalZone(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { /* unknown */ }
    setDeviceZone(z);
    if (!existing?.timezone && z) setZone(z);
  }, [existing?.timezone]);
  const [note, setNote] = useState<string>(existing?.agent_note ?? '');
  const [drafted, setDrafted] = useState<{ sectors: string[]; watchlist: string[]; newsTypes: string[] } | null>(existing ? { sectors: existing.sectors, watchlist: existing.watchlist, newsTypes: existing.news_types } : null);
  const [newCo, setNewCo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [stepNow, setStepNow] = useState(0);
  const [model, setModel] = useState<string>('');

  // A visitor coming back from a trial brief gets their trial profile back, ready to adjust.
  useEffect(() => {
    if (existing || signedIn) return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!Array.isArray(d.sectors) || !d.sectors.length) return;
      setDesignation(d.designation ?? ''); setCompanyType(d.companyType ?? ''); setCompanyName(d.companyName ?? '');
      if (d.location) setLocation(d.location);
      if (d.coverage) setCoverage(d.coverage);
      setSectors((d.sectors ?? []).filter(isSector)); setWatchlist(d.watchlist ?? []); setNewsTypes(d.newsTypes ?? []); setBudget(d.budgetMin ?? 5);
      setDrafted({ sectors: d.sectors, watchlist: d.watchlist ?? [], newsTypes: d.newsTypes ?? [] });
      setStep('review');
    } catch { /* ignore a broken draft */ }
  }, [existing, signedIn]);

  // Animate the agent's steps while it drafts, so the reader sees what it is doing.
  useEffect(() => {
    if (!busy || step !== 'who') return;
    setStepNow(0);
    const t = setInterval(() => setStepNow((n) => Math.min(n + 1, AGENT_STEPS.length - 1)), 900);
    return () => clearInterval(t);
  }, [busy, step]);

  const flip = (list: string[], set: (x: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function draft(e: React.FormEvent) {
    e.preventDefault();
    if (!designation.trim() || !(companyName.trim() || companyType.trim())) { setError('Enter your designation and your company.'); return; }
    setBusy(true); setError(null);
    try {
      const r = await fetch('/api/draft-profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ designation, companyType, companyName, location, country, coverage }) });
      const d = (await r.json()) as Draft & { error?: string };
      if (!r.ok) throw new Error(d.error || 'Something went wrong');
      if (d.companyType) setCompanyType(d.companyType); setSectors(d.sectors); setWatchlist(d.watchlist); setNewsTypes(d.newsTypes); setBudget(d.budgetMin); setNote(d.note); setModel(d.model);
      setDrafted({ sectors: d.sectors, watchlist: d.watchlist, newsTypes: d.newsTypes });
      setStep('review');
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); } finally { setBusy(false); }
  }

  async function save() {
    if (!sectors.length) { setError('Keep at least one sector.'); return; }
    const payload = { name: firstName ?? '', designation, companyType, companyName, location, country, coverage, sectors, watchlist, newsTypes, budgetMin: budget, whatsappOptIn: whatsapp, whatsappNumber: phone, agentNote: note, deliveryTime, timezone: zone };
    if (whatsapp && phone.replace(/\D/g, '').length < 10) { setError('Add the WhatsApp number to send the brief to, or turn WhatsApp off.'); return; }
    if (!signedIn) {
      if (!canSave) { setError('Saving isn’t switched on for this deployment yet.'); return; }
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(payload)); } catch { /* storage unavailable */ }
      router.push('/login?next=save');
      return;
    }
    setBusy(true); setError(null);
    try {
      const r = await fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Something went wrong');
      router.push('/me?fresh=1');
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); setBusy(false); }
  }

  /** Try it without an account: keep the profile in this browser only and open a trial brief. */
  function tryNow() {
    if (!sectors.length) { setError('Keep at least one sector.'); return; }
    const payload = { designation, companyType, companyName, location, country, coverage, sectors, watchlist, newsTypes, budgetMin: budget };
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...payload, name: firstName ?? '', whatsappOptIn: whatsapp, agentNote: note })); } catch { /* storage unavailable */ }
    document.cookie = `precis_guest=${encodeURIComponent(JSON.stringify(payload))}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
    setBusy(true);
    router.push('/try');
  }

  function addCompany(e: React.FormEvent) {
    e.preventDefault();
    const v = newCo.trim();
    if (!v) return;
    if (!watchlist.some((w) => w.toLowerCase() === v.toLowerCase())) setWatchlist([...watchlist, v]);
    setNewCo('');
  }

  const sectorOptions = Array.from(new Set([...(drafted?.sectors ?? []).filter(isSector), ...SECTORS]));

  return (
    <>
      <header className="top"><div className="wrap wide"><Link href="/" className="logo"><Logo /></Link><div className="row"><ThemeToggle />{existing ? <Link className="btn ghost" href="/me">Back to my brief</Link> : !signedIn && canSave ? <Link className="btn ghost" href="/login?mode=signin">Sign in</Link> : null}</div></div></header>
      <main className="wrap stack" style={{ paddingTop: 24, maxWidth: 640 }}>
        <p className="small muted">Step {step === 'who' ? 1 : 2} of 2</p>
        {step === 'who' ? (
          <>
            <div className="row"><AiBadge label="AI-assisted setup" /><span className="small muted">about 30 seconds · no sign-up needed to try</span></div>
            <h1>{firstName ? `Welcome, ${firstName}. ` : ''}Your role and company. <em>Précis AI</em> does the rest.</h1>
            <p className="muted">Most news apps make you tick 40 boxes. Here an agent looks up your company, then drafts your sectors, watchlist, market and reading time. You just fix what’s off.</p>
            <div className="stack" style={{ gap: 6 }}>
              <span className="small muted">Try an example:</span>
              <div className="row">{EXAMPLES.map((ex) => (
                <button type="button" key={ex.designation + ex.companyType} className="chip pick" onClick={() => { setDesignation(ex.designation); setCompanyType(ex.companyType); setCompanyName(ex.companyName); setLocation(ex.location); setError(null); }}>
                  {ex.designation} · {ex.companyName || ex.companyType}
                </button>
              ))}</div>
            </div>
            <form className="card stack" onSubmit={draft}>
              <label className="stack" style={{ gap: 4 }}><span className="small muted">Your designation</span>
                <input className="field" value={designation} onChange={(e) => { setDesignation(e.target.value); setError(null); }} placeholder="e.g. COO, Head of Strategy, Portfolio Manager" />
              </label>
              <label className="stack" style={{ gap: 4 }}><span className="small muted">Company</span>
                <input className="field" value={companyName} onChange={(e) => { setCompanyName(e.target.value); setError(null); }} placeholder="e.g. Media.net, Sona BLW, or your fund’s name" />
              </label>
              <label className="stack" style={{ gap: 4 }}><span className="small muted">What it does <span className="tiny">(optional: Précis AI works this out)</span></span>
                <input className="field" value={companyType} onChange={(e) => { setCompanyType(e.target.value); setError(null); }} placeholder="e.g. Ad tech company, EV components maker" />
              </label>
              {error && <p className="err">{error}</p>}
              <button className="btn primary" disabled={busy}>{busy ? 'Précis AI is drafting…' : '✦ Draft my brief with Précis AI'}</button>
            </form>
            {busy && (
              <div className="agentbox stack" style={{ gap: 10 }} aria-live="polite">
                <AiBadge label="Onboarding agent at work" />
                <ul className="steps">
                  {AGENT_STEPS.map((t, i) => <li key={t} className={i < stepNow ? 'done' : i === stepNow ? 'now' : ''}><span className="dot">{i < stepNow ? '✓' : ''}</span>{t}</li>)}
                </ul>
              </div>
            )}
          </>
        ) : (
          <>
            {existing ? (
              <>
                <h1>Your brief settings</h1>
                <p className="small muted">Change your sectors, companies, news types, reading time or delivery time. Your next brief is rebuilt with them.</p>
              </>
            ) : (
              <>
                <div className="row"><AiBadge label="Drafted by Précis AI" /></div>
                <h1>Here’s what Précis AI drafted</h1>
                <p className="small muted">Everything is pre-ticked. Tap to remove, add what’s missing, and you’re done.</p>
              </>
            )}
            <p className="muted">{designation} · {companyName ? `${companyName}, ` : ''}{companyType} · <button type="button" className="linkbtn" onClick={() => setStep('who')}>change</button></p>
            {note && <p className="changed"><b>✦ Précis AI</b>{note}</p>}

            <section className="card stack" style={{ gap: 12 }}>
              <h3>Your news map</h3>
              <label className="stack" style={{ gap: 4 }}><span className="small muted">Based in{detected && location === detected ? ' · detected from your connection' : ''}</span>
                <input className="field" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Singapore, or Bengaluru, India" />
              </label>
              <div className="seg" role="radiogroup" aria-label="News from">
                {(['home', 'asia', 'global'] as Coverage[]).map((c) => <button type="button" key={c} role="radio" aria-checked={coverage === c} className={coverage === c ? 'on' : ''} onClick={() => setCoverage(c)}>{coverageLabel(c, country)}</button>)}
              </div>
              <p className="small muted">{coverage === 'home' ? `Stories about ${country || 'your market'} rank first; big regional and global news still gets in.` : coverage === 'asia' ? 'Stories from across Asia rank first.' : 'No home bias: the biggest stories for your sectors, wherever they happen.'}</p>
            </section>

            <section className="card stack" style={{ gap: 10 }}>
              <h3>Sectors <span className="small muted">(tap to add or remove)</span></h3>
              <div className="row">{sectorOptions.map((t) => <Toggle key={t} label={t} on={sectors.includes(t)} onClick={() => flip(sectors, setSectors, t)} />)}</div>
            </section>

            <section className="card stack" style={{ gap: 10 }}>
              <h3>Watchlist <span className="small muted">(companies, rivals, regulators)</span></h3>
              <div className="row">
                {watchlist.map((w) => <button type="button" key={w} className="chip pick on" onClick={() => setWatchlist(watchlist.filter((x) => x !== w))}>{w} ×</button>)}
                {!watchlist.length && <span className="small muted">Nothing yet: add the companies you track.</span>}
              </div>
              <form className="ask" onSubmit={addCompany}>
                <input value={newCo} onChange={(e) => setNewCo(e.target.value)} placeholder="Add a company…" aria-label="Add a company to your watchlist" />
                <button className="btn">Add</button>
              </form>
            </section>

            <section className="card stack" style={{ gap: 10 }}>
              <h3>News types <span className="small muted">(what kind of news, in any sector)</span></h3>
              <div className="row">{NEWS_TYPES.map((t) => <Toggle key={t} label={t} on={newsTypes.includes(t)} onClick={() => flip(newsTypes, setNewsTypes, t)} />)}</div>
            </section>

            <section className="card stack" style={{ gap: 10, opacity: 0.6 }} aria-disabled="true">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h3>Off the clock <span className="small muted" style={{ fontWeight: 400 }}>(optional)</span></h3>
                <span className="chip phase">Phase 2 · coming soon</span>
              </div>
              <p className="small muted">One story a day on something you enjoy, after your work stories. Nothing is picked for you.</p>
              <div className="row">
                {['Cricket', 'Football', 'Golf', 'F1', 'Tennis', 'Travel', 'Food & wine', 'Books', 'Movies', 'Fitness', 'Other…'].map((h) => (
                  <span key={h} className="chip pick" style={{ cursor: 'not-allowed' }}>{h}</span>
                ))}
              </div>
            </section>

            <section className="card stack" style={{ gap: 10 }}>
              <h3>Reading time each morning</h3>
              <div className="seg" role="radiogroup" aria-label="Reading budget">
                {[2, 5, 10].map((b) => <button type="button" key={b} role="radio" aria-checked={budget === b} className={budget === b ? 'on' : ''} onClick={() => setBudget(b)}>{b} min</button>)}
              </div>
              <p className="small muted">{budget === 2 ? 3 : budget === 5 ? 6 : 10} stories each morning</p>
            </section>

            <section className="card stack" style={{ gap: 10 }}>
              <h3>Delivery time</h3>
              <div className="deliver">
                <label className="stack" style={{ gap: 4 }}><span className="small muted">Time zone</span>
                  <select className="field" value={zone} onChange={(e) => setZone(e.target.value)} aria-label="Time zone">
                    {zoneOptions(zone, deviceZone).map((o) => <option key={o.value} value={o.value}>{o.label}{o.value === deviceZone ? ' (this device)' : ''}</option>)}
                  </select>
                </label>
                <label className="stack" style={{ gap: 4 }}><span className="small muted">Time</span>
                  <input className="field" type="time" step={300} value={deliveryTime} onChange={(e) => e.target.value && setDeliveryTime(e.target.value)} aria-label="Delivery time" />
                </label>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {QUICK_TIMES.map((q) => <button type="button" key={q} className={`chip pick ${deliveryTime === q ? 'on' : ''}`} aria-pressed={deliveryTime === q} onClick={() => setDeliveryTime(q)}>{timeLabel(q)}</button>)}
              </div>
              <p className="small muted">Arrives at <b className="ink">{timeLabel(deliveryTime)}</b>, {zoneLabel(zone)}, every day{zone === deviceZone ? '. Time zone detected from this device' : ''}.</p>
              <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} /> Also send my brief on WhatsApp</label>
              {whatsapp && <input className="field" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setError(null); }} placeholder="WhatsApp number, e.g. +91 98765 43210" aria-label="WhatsApp number" />}
              <p className="small muted">Email is always on.</p>
            </section>

            {error && <p className="err">{error}</p>}
            {signedIn ? (
              <button className="btn primary" onClick={save} disabled={busy}>{busy ? 'Précis AI is building your brief…' : existing ? 'Save and rebuild my brief' : 'Looks right: build my brief'}</button>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                <button className="btn primary lg" onClick={tryNow} disabled={busy}>{busy ? 'Précis AI is building your brief…' : 'Looks right: show my brief now'}</button>
                <button className="btn" onClick={save} disabled={busy}>Save it and get it daily by email and WhatsApp</button>
                <p className="small muted">No account needed to look. Sign in only when you want it saved and delivered every morning.</p>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
