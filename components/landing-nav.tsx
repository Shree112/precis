'use client';

import { useEffect, useState } from 'react';

const SECTIONS = [
  ['walkthrough', 'Walkthrough'],
  ['samples', 'Sample briefs'],
  ['delivery', 'Email & WhatsApp'],
  ['how', 'How it works'],
] as const;

/** Landing links that show which section you're in, and briefly mark the section you jump to. */
export function LandingNav() {
  const [active, setActive] = useState<string>('');
  useEffect(() => {
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter((x): x is HTMLElement => Boolean(x));
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.25, 0.5] });
    els.forEach((el) => io.observe(el));
    const top = () => { if (window.scrollY < 300) setActive(''); };
    window.addEventListener('scroll', top, { passive: true });
    return () => { io.disconnect(); window.removeEventListener('scroll', top); };
  }, []);
  function go(e: React.MouseEvent, id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', `#${id}`);
    el.classList.remove('flash');
    void el.offsetWidth; // restart the animation
    el.classList.add('flash');
    setActive(id);
  }
  return (
    <>
      {SECTIONS.map(([id, label]) => (
        <a key={id} className={`navlink ${active === id ? 'on' : ''}`} aria-current={active === id ? 'location' : undefined} href={`#${id}`} onClick={(e) => go(e, id)}>{label}</a>
      ))}
    </>
  );
}

/** Small "back to top" button that appears after the first couple of screens. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 1.5);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <button type="button" className={`toTop ${show ? 'on' : ''}`} aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}
