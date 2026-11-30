'use client';

import { useEffect, useRef, useState } from 'react';

export interface FilmStory { headline: string; why: string; trust: string; tag: string }
export interface FilmProps {
  designation: string;
  companyType: string;
  first: string;
  sectors: string[];
  watchlist: string[];
  stories: FilmStory[];
  whatsapp: string;
  update?: { prev: string; headline: string; changed: string; why: string };
  ask?: { headline: string; q: string; a: string };
}

const CHAPTERS = [
  { label: 'Role + company', ms: 6000 },
  { label: 'AI drafts', ms: 7000 },
  { label: 'You adjust', ms: 5000 },
  { label: '7:00 brief', ms: 7000 },
  { label: 'Ask Précis', ms: 7500 },
  { label: 'Only what’s new', ms: 6500 },
  { label: 'Delivered', ms: 6000 },
];
const TOTAL = CHAPTERS.reduce((a, c) => a + c.ms, 0);
const STEPS = ['Reading your role and company', 'Choosing sectors that move your business', 'Finding companies, rivals and regulators to watch', 'Setting how long you have to read'];

function typed(text: string, p: number) {
  return text.slice(0, Math.round(text.length * Math.min(1, p)));
}

/** A 30-second, self-playing walkthrough of onboarding → brief → delivery, built from real data. */
export function Walkthrough(f: FilmProps) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Start when it scrolls into view; pause when it leaves.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setPlaying(true); setSeen(true); } else setPlaying(false);
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => (x + 100) % TOTAL), 100);
    return () => clearInterval(id);
  }, [playing]);

  let acc = 0;
  let scene = 0;
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (t < acc + CHAPTERS[i].ms) { scene = i; break; }
    acc += CHAPTERS[i].ms;
  }
  const local = (t - acc) / CHAPTERS[scene].ms; // 0..1 within the scene
  const jump = (i: number) => { setT(CHAPTERS.slice(0, i).reduce((a, c) => a + c.ms, 0)); setPlaying(true); };

  const p0 = scene === 0 ? local : 1;
  const desig = typed(f.designation, p0 * 2.2);
  const co = typed(f.companyType, Math.max(0, p0 * 2.2 - 0.9));
  const stepsDone = scene === 1 ? Math.floor(local * 1.6 * STEPS.length) : STEPS.length;
  const showChips = scene > 1 || (scene === 1 && local > 0.62);
  const dropped = scene >= 2 && (scene > 2 || local > 0.45) ? f.sectors[f.sectors.length - 1] : '';
  const added = scene >= 2 && (scene > 2 || local > 0.7) ? 'Reliance' : '';

  return (
    <div className="film" ref={ref} aria-label="Walkthrough: setting up Précis">
      <div className="chrome"><i /><i /><i /><span className="url">precis-brief.vercel.app/{scene < 3 ? 'onboarding' : scene === 4 ? 's/story' : 'me'}</span></div>
      <div className="stage">
        {/* 1 · Two answers */}
        <div className={`scene ${scene === 0 ? 'on' : ''}`}>
          <div className="stack" style={{ gap: 18, maxWidth: 520 }}>
            <span className="eyebrow accent">Step 1 · Just your role and company</span>
            <h2>Who are you reading for?</h2>
            <div className="stack" style={{ gap: 10 }}>
              <div className="field"><span className="muted tiny" style={{ display: 'block' }}>Designation</span><span className={`ink ${p0 < 0.45 ? 'typed' : ''}`}>{desig}</span></div>
              <div className="field"><span className="muted tiny" style={{ display: 'block' }}>Company</span><span className={`ink ${p0 >= 0.45 && p0 < 0.95 ? 'typed' : ''}`}>{co}</span></div>
            </div>
            <div><span className={`btn ${p0 > 0.85 ? 'primary' : ''}`}>✦ Draft my brief</span></div>
          </div>
        </div>

        {/* 2 · AI drafts */}
        <div className={`scene ${scene === 1 ? 'on' : ''}`}>
          <div className="stack" style={{ gap: 18 }}>
            <span className="eyebrow accent">Step 2 · Précis AI drafts your profile</span>
            {!showChips ? (
              <div className="agentbox"><ul className="steps">
                {STEPS.map((s, i) => <li key={s} className={i < stepsDone ? 'done' : i === stepsDone ? 'now' : ''}><span className="dot">{i < stepsDone ? '✓' : ''}</span>{s}</li>)}
              </ul></div>
            ) : (
              <div className="stack" style={{ gap: 14 }}>
                <div><span className="eyebrow">Sectors</span><div className="row" style={{ marginTop: 8 }}>{f.sectors.map((s, i) => <span key={s} className="chip pick on pop" style={{ animationDelay: `${i * 0.08}s` }}>✓ {s}</span>)}</div></div>
                <div><span className="eyebrow">Watchlist</span><div className="row" style={{ marginTop: 8 }}>{f.watchlist.map((s, i) => <span key={s} className="chip pick on pop" style={{ animationDelay: `${0.3 + i * 0.07}s` }}>✓ {s}</span>)}</div></div>
                <p className="small muted pop" style={{ animationDelay: '0.8s' }}>Reading time: <b>5 minutes</b> · a {f.designation} needs operations, suppliers and policy first.</p>
              </div>
            )}
          </div>
        </div>

        {/* 3 · You adjust */}
        <div className={`scene ${scene === 2 ? 'on' : ''}`}>
          <div className="stack" style={{ gap: 14 }}>
            <span className="eyebrow accent">Step 3 · You stay in charge</span>
            <h2>Tap to keep or drop anything.</h2>
            <div><span className="eyebrow">Sectors</span><div className="row" style={{ marginTop: 8 }}>{f.sectors.map((s) => <span key={s} className={`chip pick ${s === dropped ? '' : 'on'}`}>{s === dropped ? '' : '✓ '}{s}</span>)}</div></div>
            <div><span className="eyebrow">Watchlist</span><div className="row" style={{ marginTop: 8 }}>{f.watchlist.map((s) => <span key={s} className="chip pick on">✓ {s}</span>)}{added && <span className="chip pick on pop">✓ {added}</span>}<span className="chip pick">+ Add a company</span></div></div>
          </div>
        </div>

        {/* 4 · Brief */}
        <div className={`scene ${scene === 3 ? 'on' : ''}`}>
          <div className="stack" style={{ gap: 10 }}>
            <span className="eyebrow accent">Step 4 · Tomorrow, 7:00</span>
            <h2 style={{ marginBottom: 2 }}>Good morning, {f.first}.</h2>
            {f.stories.slice(0, 3).map((s, i) => (
              <div key={s.headline} className="card pop" style={{ padding: '10px 14px', animationDelay: `${0.2 + i * 0.35}s` }}>
                <div className="row" style={{ gap: 8, flexWrap: 'nowrap', alignItems: 'flex-start' }}><span className="num">{i + 1}</span><span className="ink" style={{ fontWeight: 500, letterSpacing: '-0.01em', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', minWidth: 0, flex: 1 }}>{s.headline}</span><span className={`chip ${s.trust}`} style={{ flexShrink: 0 }}>{s.trust}</span></div>
                <p className="why small" style={{ marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}><span className="spark">✦</span> {s.why} <span className="muted">· {s.tag}</span></p>
              </div>
            ))}
          </div>
        </div>

        {/* 5 · Ask Précis */}
        <div className={`scene ${scene === 4 ? 'on' : ''}`}>
          <div className="stack" style={{ gap: 12 }}>
            <span className="eyebrow accent">Step 5 · Ask Précis AI on any story</span>
            <h2>An analyst on every story.</h2>
            {f.ask && (
              <div className="chatmock" style={{ maxWidth: 640 }}>
                <div className="cm-story"><span className="eyebrow">Story</span><p className="ink">{f.ask.headline}</p></div>
                {scene === 4 && <div className="cm-q pop" style={{ animationDelay: '0.3s' }}>{typed(f.ask.q, local * 3)}</div>}
                {scene === 4 && local > 0.4 && <div className="cm-a pop"><span className="ai"><span aria-hidden="true">✦</span> Précis AI</span><p>{typed(f.ask.a, (local - 0.4) * 2.4)} <span className="cite">[1]</span></p></div>}
              </div>
            )}
          </div>
        </div>

        {/* 6 · Only what's new */}
        <div className={`scene ${scene === 5 ? 'on' : ''}`}>
          <div className="stack" style={{ gap: 12 }}>
            <span className="eyebrow accent">Step 6 · Next morning</span>
            <h2>Only what’s new. Never the same story twice.</h2>
            {f.update && (
              <div className="upd" style={{ maxWidth: 640 }}>
                <div className="updcard faded"><span className="eyebrow">Yesterday</span><p className="ink">{f.update.prev}</p></div>
                <div className="updline" aria-hidden="true" />
                {scene === 5 && local > 0.25 && <div className="updcard pop"><div className="row" style={{ gap: 6 }}><span className="chip update">Update</span><span className="eyebrow">Today</span></div><p className="ink">{f.update.headline}</p><div className="changed"><b>New since yesterday</b>{f.update.changed}</div></div>}
              </div>
            )}
          </div>
        </div>

        {/* 7 · Delivered */}
        <div className={`scene ${scene === 6 ? 'on' : ''}`}>
          <div className="grid2" style={{ alignItems: 'start', gap: 22 }}>
            <div className="stack" style={{ gap: 12 }}>
              <span className="eyebrow accent">Step 7 · Wherever you read</span>
              <h2>In your inbox and on WhatsApp.</h2>
              <p className="muted">One editorial email and one WhatsApp message at 7:00. Every story links to its sources, and the brief learns from what you mark useful.</p>
            </div>
            <div className="wa-bubble pop wt-wa" style={{ fontSize: 12.5, overflow: 'hidden', animationDelay: '0.3s', marginLeft: 8 }}>{f.whatsapp}<span className="wa-time">7:00 am</span></div>
          </div>
        </div>
      </div>
      <div className="controls">
        <button type="button" className="play" onClick={() => { setPlaying(!playing); setSeen(true); }} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
        <div className="chapters">
          {CHAPTERS.map((c, i) => (
            <button key={c.label} type="button" className={i === scene ? 'on' : ''} onClick={() => jump(i)}>
              <span className="track"><b style={{ width: i < scene ? '100%' : i === scene ? `${local * 100}%` : '0%' }} /></span>{c.label}
            </button>
          ))}
        </div>
        {!seen && <span className="tiny muted">45 s</span>}
      </div>
    </div>
  );
}
