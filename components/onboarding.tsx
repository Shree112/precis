'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { NEWS_TYPES, TOPICS, type Profile } from '@/lib/topics';

interface Draft { sectors: string[]; watchlist: string[]; newsTypes: string[]; budgetMin: number; note: string; model: string }

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return <button type="button" className={`chip pick ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>{on ? '✓ ' : ''}{label}</button>;
}

export function OnboardingForm({ existing }: { existing: Profile | null }) {
  const router = useRouter();
  const [step, setStep] = useState<'who' | 'review'>(existing ? 'review' : 'who');
  const [designation, setDesignation] = useState(existing?.designation ?? '');
  const [companyType, setCompanyType] = useState(existing?.company_type ?? '');
  const [companyName, setCompanyName] = useState(existing?.company_name ?? '');
  const [sectors, setSectors] = useState<string[]>(existing?.sectors ?? []);
  const [watchlist, setWatchlist] = useState<string[]>(existing?.watchlist ?? []);
  const [newsTypes, setNewsTypes] = useState<string[]>(existing?.news_types ?? []);
  const [budget, setBudget] = useState<number>(existing?.budget_min ?? 5);
  const [whatsapp, setWhatsapp] = useState(existing?.whatsapp_opt_in ?? false);
  const [note, setNote] = useState<string>(existing?.agent_note ?? '');
  const [drafted, setDrafted] = useState<{ sectors: string[]; watchlist: string[]; newsTypes: string[] } | null>(existing ? { sectors: existing.sectors, watchlist: existing.watchlist, newsTypes: existing.news_types } : null);
  const [newCo, setNewCo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const flip = (list: string[], set: (x: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function draft(e: React.FormEvent) {
    e.preventDefault();
    if (!designation.trim() || !companyType.trim()) { setError('Enter your designation and the type of company.'); return; }
    setBusy(true); setError(null);
    try {
      const r = await fetch('/api/draft-profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ designation, companyType, companyName }) });
      const d = (await r.json()) as Draft & { error?: string };
      if (!r.ok) throw new Error(d.error || 'Something went wrong');
      setSectors(d.sectors); setWatchlist(d.watchlist); setNewsTypes(d.newsTypes); setBudget(d.budgetMin); setNote(d.note);
      setDrafted({ sectors: d.sectors, watchlist: d.watchlist, newsTypes: d.newsTypes });
      setStep('review');
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); } finally { setBusy(false); }
  }

  async function save() {
    if (!sectors.length) { setError('Keep at least one sector.'); return; }
    setBusy(true); setError(null);
    try {
      const r = await fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ designation, companyType, companyName, sectors, watchlist, newsTypes, budgetMin: budget, whatsappOptIn: whatsapp, agentNote: note }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Something went wrong');
      router.push('/me?fresh=1');
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); setBusy(false); }
  }

  function addCompany(e: React.FormEvent) {
    e.preventDefault();
    const v = newCo.trim();
    if (!v) return;
    if (!watchlist.some((w) => w.toLowerCase() === v.toLowerCase())) setWatchlist([...watchlist, v]);
    setNewCo('');
  }

  const sectorOptions = Array.from(new Set([...(drafted?.sectors ?? []), ...TOPICS]));

  return (
    <>
      <header className="top"><div className="wrap"><Link href="/" className="logo"><i />Précis</Link>{existing && <Link className="btn ghost" href="/me">Back to my brief</Link>}</div></header>
      <main className="wrap stack" style={{ paddingTop: 24, maxWidth: 640 }}>
        <p className="small muted">Step {step === 'who' ? 1 : 2} of 2</p>
        {step === 'who' ? (
          <>
            <h1>Tell us two things</h1>
            <p className="muted">An agent drafts your sectors, watchlist and reading time from these. You fix anything that’s off on the next screen.</p>
            <form className="card stack" onSubmit={draft}>
              <label className="stack" style={{ gap: 4 }}><span className="small muted">Your designation</span>
                <input className="field" value={designation} onChange={(e) => { setDesignation(e.target.value); setError(null); }} placeholder="e.g. COO, Head of Strategy, Portfolio Manager" />
              </label>
              <label className="stack" style={{ gap: 4 }}><span className="small muted">Type of company</span>
                <input className="field" value={companyType} onChange={(e) => { setCompanyType(e.target.value); setError(null); }} placeholder="e.g. EV components maker, NBFC, Asia equities fund" />
              </label>
              <label className="stack" style={{ gap: 4 }}><span className="small muted">Company name (optional)</span>
                <input className="field" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Helps the agent suggest rivals" />
              </label>
              {error && <p className="err">{error}</p>}
              <button className="btn primary" disabled={busy}>{busy ? 'The agent is drafting your brief…' : 'Draft my brief'}</button>
            </form>
          </>
        ) : (
          <>
            <h1>Here’s what the agent drafted</h1>
            <p className="muted">{designation} · {companyName ? `${companyName}, ` : ''}{companyType} · <button type="button" className="linkbtn" onClick={() => setStep('who')}>change</button></p>
            {note && <p className="changed"><b>Agent:</b> {note}</p>}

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
              <h3>News types</h3>
              <div className="row">{NEWS_TYPES.map((t) => <Toggle key={t} label={t} on={newsTypes.includes(t)} onClick={() => flip(newsTypes, setNewsTypes, t)} />)}</div>
            </section>

            <section className="card stack" style={{ gap: 10 }}>
              <h3>Reading time each morning</h3>
              <div className="seg" role="radiogroup" aria-label="Reading budget">
                {[2, 5, 10].map((b) => <button type="button" key={b} role="radio" aria-checked={budget === b} className={budget === b ? 'on' : ''} onClick={() => setBudget(b)}>{b} min · {b === 2 ? 3 : b === 5 ? 6 : 10} stories</button>)}
              </div>
              <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} /> Also send the 7:00 headlines on WhatsApp (prototype: shown, not sent)</label>
              <p className="small muted">Email is always on.</p>
            </section>

            {error && <p className="err">{error}</p>}
            <button className="btn primary" onClick={save} disabled={busy}>{busy ? 'Building your brief…' : 'Looks right: build my brief'}</button>
          </>
        )}
      </main>
    </>
  );
}
