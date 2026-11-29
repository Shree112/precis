'use client';

import Link from 'next/link';
import { useState } from 'react';

export interface SampleReader {
  id: string;
  name: string;
  role: string;
  company: string;
  city: string;
  watchlist: string[];
  budget: number;
  stories: { id: string; headline: string; why: string; trust: string; tag: string }[];
}

/** Persona switcher on the landing page: profile on the left, that reader's real top stories on the right. */
export function Samples({ readers, day }: { readers: SampleReader[]; day: string }) {
  const [i, setI] = useState(0);
  const r = readers[i];
  if (!r) return null;
  return (
    <div>
      <div className="ptabs">
        <nav className="seg" aria-label="Sample reader">
          {readers.map((x, k) => <button key={x.id} type="button" className={k === i ? 'on' : ''} onClick={() => setI(k)}>{x.name}</button>)}
        </nav>
      </div>
      <div className="pgrid">
        <div className="card stack" style={{ gap: 18 }}>
          <div>
            <span className="eyebrow">Sample reader</span>
            <h3 style={{ marginTop: 10 }}>{r.name}</h3>
            <p className="muted small" style={{ marginTop: 4 }}>{r.role} · {r.company} · {r.city}</p>
          </div>
          <hr className="rule" />
          <div>
            <span className="eyebrow">Watching</span>
            <div className="row" style={{ marginTop: 10, gap: 6 }}>{r.watchlist.slice(0, 8).map((w) => <span key={w} className="chip">{w}</span>)}</div>
          </div>
          <div>
            <span className="eyebrow">Reading time</span>
            <p className="ink" style={{ marginTop: 6 }}>{r.budget} minutes, at 7:00</p>
          </div>
          <div className="row" style={{ marginTop: 'auto' }}>
            <Link className="btn primary" href={`/brief/${r.id}?day=${day}`}>Open the full brief</Link>
            <Link className="btn ghost" href={`/email/${r.id}?day=${day}`}>Email</Link>
            <Link className="btn ghost" href={`/whatsapp/${r.id}?day=${day}`}>WhatsApp</Link>
          </div>
        </div>
        <div className="card">
          {r.stories.slice(0, 4).map((s, k) => (
            <Link key={s.id} href={`/s/${s.id}?u=${r.id}`} className="mini">
              <span className="num">{k + 1}</span>
              <div className="stack" style={{ gap: 6 }}>
                <div className="row" style={{ gap: 6 }}><span className={`chip ${s.trust}`}>{s.trust}</span><span className="chip tag">{s.tag}</span></div>
                <h3>{s.headline}</h3>
                <p className="why small"><span className="spark">✦</span> {s.why}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
