'use client';

import Link from 'next/link';
import { useState } from 'react';

interface Draft { sectors: string[]; rivals: string[]; newsTypes: string[]; budgetMin: number; closest: 'meera' | 'james'; note?: string }

export default function Onboarding() {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!company.trim() || !role.trim()) { setError('Enter both your company and your role.'); return; }
    setBusy(true); setError(null); setDraft(null); setConfirmed(false);
    try {
      const r = await fetch('/api/draft-profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ company, role }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Something went wrong');
      setDraft(j);
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); } finally { setBusy(false); }
  }

  const remove = (k: 'sectors' | 'rivals' | 'newsTypes', v: string) => draft && setDraft({ ...draft, [k]: draft[k].filter((x) => x !== v) });

  return (
    <>
      <header className="top"><div className="wrap"><Link href="/" className="logo"><i />Précis</Link></div></header>
      <main className="wrap stack" style={{ paddingTop: 24, maxWidth: 560 }}>
        <h1>Quick setup</h1>
        <p className="muted">Two fields. An agent drafts the rest; you fix anything that’s off.</p>
        <form className="card stack" onSubmit={submit}>
          <label className="stack" style={{ gap: 4 }}><span className="small muted">Company</span>
            <input style={{ padding: '11px 14px', borderRadius: 10, border: '1px solid var(--line)', font: 'inherit' }} value={company} onChange={(e) => { setCompany(e.target.value); setError(null); }} placeholder="e.g. Acme EV Parts" />
          </label>
          <label className="stack" style={{ gap: 4 }}><span className="small muted">Role</span>
            <input style={{ padding: '11px 14px', borderRadius: 10, border: '1px solid var(--line)', font: 'inherit' }} value={role} onChange={(e) => { setRole(e.target.value); setError(null); }} placeholder="e.g. COO" />
          </label>
          {error && <p className="err">{error}</p>}
          <button className="btn primary" disabled={busy}>{busy ? 'Drafting…' : 'Draft my brief'}</button>
        </form>

        {draft && (
          <section className="card stack">
            <h2 style={{ color: 'var(--red)' }}>Drafted for you</h2>
            {(['sectors', 'rivals', 'newsTypes'] as const).map((k) => (
              <div key={k} className="stack" style={{ gap: 6 }}>
                <span className="small muted">{k === 'sectors' ? 'Sectors' : k === 'rivals' ? 'Watchlist' : 'News types'} (tap to remove)</span>
                <div className="row">{draft[k].map((v) => <button key={v} className="chip" style={{ border: 0 }} onClick={() => remove(k, v)}>{v} ×</button>)}</div>
              </div>
            ))}
            <p className="small">Reading budget: <b className="ink">{draft.budgetMin} minutes</b> · delivery 7:00 by email; WhatsApp if you opt in.</p>
            {draft.note && <p className="tiny muted">{draft.note}</p>}
            {!confirmed ? (
              <button className="btn primary" onClick={() => setConfirmed(true)}>Looks right</button>
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                <p className="small">Saved. Your first brief would arrive tomorrow at 7:00. This prototype replays two past days, so here is the closest reader’s brief:</p>
                <Link className="btn primary" href={`/brief/${draft.closest}`}>See {draft.closest === 'meera' ? 'Meera’s' : 'James’s'} brief</Link>
              </div>
            )}
          </section>
        )}
      </main>
    </>
  );
}
