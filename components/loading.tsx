import { Mark } from './logo';

/** Shown the instant a page is requested, so a click never lands on a blank screen. */
export function PageLoading({ title = 'Loading', steps, note }: { title?: string; steps?: string[]; note?: string }) {
  return (
    <main className="wrap loading" aria-busy="true" aria-live="polite">
      <div className="loadMark"><Mark size={40} /></div>
      <p className="ink" style={{ fontWeight: 500 }}>{title}<span className="dots" aria-hidden="true"><i /><i /><i /></span></p>
      {note && <p className="small muted" style={{ maxWidth: 440 }}>{note}</p>}
      {steps && (
        <ul className="loadSteps">
          {steps.map((s, i) => <li key={s} style={{ animationDelay: `${i * 1.4}s` }}><span className="dot" />{s}</li>)}
        </ul>
      )}
      <div className="skeleton" aria-hidden="true">
        {[0, 1, 2].map((i) => <div key={i} className="sk-card"><span className="sk w30" /><span className="sk w90" /><span className="sk w70" /></div>)}
      </div>
    </main>
  );
}
