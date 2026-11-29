'use client';

import { useEffect, useState } from 'react';

type Vote = 'useful' | 'not_for_me';

export function Feedback({ storyId, personaId }: { storyId: string; personaId?: string }) {
  const key = `precis:fb:${personaId ?? 'anon'}:${storyId}`;
  const [vote, setVote] = useState<Vote | null>(null);
  useEffect(() => {
    try { setVote((localStorage.getItem(key) as Vote) || null); } catch { /* storage unavailable */ }
  }, [key]);
  const send = (v: Vote) => {
    setVote(v);
    try { localStorage.setItem(key, v); } catch { /* storage unavailable */ }
    fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ storyId, personaId, vote: v }) }).catch(() => {});
  };
  return (
    <div className="row">
      <button className={`btn ${vote === 'useful' ? 'on' : ''}`} onClick={() => send('useful')}>Useful</button>
      <button className={`btn ${vote === 'not_for_me' ? 'on' : ''}`} onClick={() => send('not_for_me')}>Not for me</button>
      {vote && <span className="small muted">{vote === 'useful' ? 'Noted: more like this tomorrow.' : 'Noted: less of this topic tomorrow.'}</span>}
    </div>
  );
}

const SUGGESTED = ['Catch me up: how did we get here?', 'What does this mean for me?', 'What should I watch next?'];

export function Ask({ storyId, personaId }: { storyId: string; personaId?: string }) {
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function ask(question: string) {
    const text = question.trim();
    if (!text) { setError('Type a question first.'); return; }
    setError(null); setBusy(true); setAnswer(null); setNote(null);
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ storyId, personaId, question: text }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Something went wrong');
      setAnswer(j.answer); setNote(j.note ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally { setBusy(false); }
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row">
        {SUGGESTED.map((s) => (
          <button key={s} className="chip" style={{ border: 0, padding: '6px 12px' }} onClick={() => { setQ(s); ask(s); }}>{s}</button>
        ))}
      </div>
      <form className="ask" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => { setQ(e.target.value); setError(null); }} placeholder="Ask about this story…" aria-label="Question about this story" />
        <button className="btn primary" disabled={busy}>{busy ? 'Thinking…' : 'Ask'}</button>
      </form>
      {error && <p className="err">{error}</p>}
      {answer && <div className="answer">{answer}</div>}
      {note && <p className="tiny muted">{note}</p>}
    </div>
  );
}

export function CopyText({ text, label = 'Copy text' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button className="btn" onClick={() => { navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }); }}>
      {done ? 'Copied' : label}
    </button>
  );
}

export function SendBrief({ personaId, day, myEmail }: { personaId?: string; day: string; myEmail?: string }) {
  const [to, setTo] = useState('');
  const [hp, setHp] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!myEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to.trim())) { setError('Enter a valid email address.'); return; }
    setState('busy'); setError(null);
    try {
      const r = await fetch('/api/send-brief', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(myEmail ? { mode: 'me', day, website: hp } : { personaId, day, to, website: hp }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Something went wrong');
      setState('done');
    } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); setState('idle'); }
  }
  if (state === 'done') return <p className="ok">Sent. Check your inbox (and Promotions or Spam) in a minute.</p>;
  return (
    <form className="stack" style={{ gap: 8 }} onSubmit={send}>
      <div className="ask">
        {myEmail ? <span className="small" style={{ alignSelf: 'center', flex: 1 }}>To: <b className="ink">{myEmail}</b></span> : <input type="email" value={to} onChange={(e) => { setTo(e.target.value); setError(null); }} placeholder="you@company.com" aria-label="Your email address" />}
        <input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} name="website" style={{ position: 'absolute', left: -9999 }} aria-hidden="true" />
        <button className="btn primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send to my inbox'}</button>
      </div>
      {error && <p className="err">{error}</p>}
      <p className="tiny muted">Sends this exact email once, so you can see it in a real inbox. We don’t store your address.</p>
    </form>
  );
}
