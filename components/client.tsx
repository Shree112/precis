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

interface AskStep { step: string; text: string; detail?: string; done?: boolean }
interface Cite { n: number; label: string; text: string; href?: string; external?: boolean }
interface AskTurn { q: string; a: string; citations: Cite[]; followUps: string[]; steps: AskStep[] }

/** Answer text with [n] turned into small links to the cited passage. */
function Cited({ text, citations }: { text: string; citations: Cite[] }) {
  const parts = text.split(/(\[\d+\])/g);
  return (
    <p>{parts.map((p, i) => {
      const m = p.match(/^\[(\d+)\]$/);
      if (!m) return <span key={i}>{p}</span>;
      const c = citations.find((x) => x.n === Number(m[1]));
      return c?.href ? <a key={i} className="cite" href={c.href} target={c.external ? '_blank' : undefined} rel={c.external ? 'noreferrer' : undefined} title={c.label}>[{m[1]}]</a> : <span key={i} className="cite">[{m[1]}]</span>;
    })}</p>
  );
}

/** Ask Précis AI: an agent that plans, searches every story and source, then answers with citations. */
export function Ask({ storyId, personaId }: { storyId: string; personaId?: string }) {
  const [q, setQ] = useState('');
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const [live, setLive] = useState<AskStep[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) { if (!text) setError('Type a question first.'); return; }
    setError(null); setBusy(true); setLive([]); setQ('');
    const steps: AskStep[] = [];
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ storyId, personaId, question: text, history: turns.map((t) => ({ q: t.q, a: t.a })) }) });
      if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Something went wrong'); }
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.error) throw new Error(ev.error);
          if (ev.step) {
            const i = steps.findIndex((x) => x.step === ev.step);
            if (i >= 0) steps[i] = ev; else steps.push(ev);
            setLive([...steps]);
          }
          if (ev.answer) setTurns((t) => [...t, { q: text, a: ev.answer, citations: ev.citations ?? [], followUps: ev.followUps ?? [], steps: [...steps] }]);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally { setBusy(false); setLive([]); }
  }

  const last = turns[turns.length - 1];
  const chips = last?.followUps.length ? last.followUps : SUGGESTED;
  return (
    <div className="stack askbox" style={{ gap: 12 }}>
      {turns.map((t, i) => (
        <div key={i} className="stack" style={{ gap: 8 }}>
          <div className="cm-q">{t.q}</div>
          <div className="cm-a">
            <details className="trace"><summary><span className="ai"><span aria-hidden="true">✦</span> Précis AI</span> <span className="tiny muted">{t.steps.map((s) => s.text).join(' · ')}</span></summary>
              <ul className="steps" style={{ marginTop: 8 }}>{t.steps.map((s) => <li key={s.step} className="done"><span className="dot">✓</span>{s.text}{s.detail ? <span className="tiny muted"> · {s.detail}</span> : null}</li>)}</ul>
            </details>
            <Cited text={t.a} citations={t.citations} />
            {t.citations.length > 0 && (
              <ol className="cites">{t.citations.map((c) => <li key={c.n}><span className="cite">[{c.n}]</span> {c.href ? <a href={c.href} target={c.external ? '_blank' : undefined} rel={c.external ? 'noreferrer' : undefined}>{c.label}</a> : c.label}</li>)}</ol>
            )}
          </div>
        </div>
      ))}
      {busy && (
        <div className="cm-a" aria-live="polite">
          <span className="ai" style={{ alignSelf: 'flex-start' }}><span aria-hidden="true">✦</span> Précis AI is working</span>
          <ul className="steps">
            {live.map((s) => <li key={s.step} className={s.done ? 'done' : 'now'}><span className="dot">{s.done ? '✓' : ''}</span>{s.text}{s.detail ? <span className="tiny muted"> · {s.detail}</span> : null}</li>)}
            {!live.length && <li className="now"><span className="dot" />Starting</li>}
          </ul>
        </div>
      )}
      <div className="row" style={{ gap: 6 }}>
        {chips.map((s) => (
          <button key={s} type="button" className="chip pick" onClick={() => ask(s)} disabled={busy}>{s}</button>
        ))}
      </div>
      <form className="ask" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => { setQ(e.target.value); setError(null); }} placeholder={turns.length ? 'Ask a follow-up…' : 'Ask anything about this story…'} aria-label="Question about this story" />
        <button className="btn primary" disabled={busy}>{busy ? 'Working…' : 'Ask'}</button>
      </form>
      {error && <p className="err">{error}</p>}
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
      const r = await fetch('/api/send-brief', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...(myEmail ? { mode: 'me' } : { personaId, to }), day, website: hp, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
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

/** Sends the signed-in reader's brief to their own WhatsApp through the Cloud API. */
export function SendWhatsApp({ day, enabled, hasNumber }: { day: string; enabled: boolean; hasNumber: boolean }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!enabled) return <p className="small muted">Sending to WhatsApp isn’t switched on yet; this preview is the exact message.</p>;
  if (!hasNumber) return <p className="small">Add your WhatsApp number in <a href="/onboarding">your profile</a> to receive this message.</p>;
  async function send() {
    setState('busy'); setError(null);
    try {
      const r = await fetch('/api/send-whatsapp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Something went wrong');
      setState('done'); setMsg(`Sent to ${j.to}. Check WhatsApp.`);
    } catch (e) { setState('idle'); setError(e instanceof Error ? e.message : 'Something went wrong'); }
  }
  return (
    <div className="stack" style={{ gap: 6 }}>
      <button type="button" className="btn wa" onClick={send} disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : state === 'done' ? 'Send again' : 'Send to my WhatsApp now'}</button>
      {msg && <p className="ok small">{msg}</p>}
      {error && <p className="err">{error}</p>}
    </div>
  );
}
