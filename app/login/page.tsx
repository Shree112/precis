'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    if (password.length < 8) { setError('Use at least 8 characters for the password.'); return; }
    setBusy(true); setError(null);
    const sb = supabaseBrowser();
    const res = mode === 'signup'
      ? await sb.auth.signUp({ email: email.trim(), password })
      : await sb.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (res.error) {
      setError(/already registered|exists/i.test(res.error.message) ? 'That email already has an account. Sign in instead.' : /invalid login/i.test(res.error.message) ? 'Email or password is wrong.' : res.error.message);
      return;
    }
    if (!res.data.session) { setError('Check your inbox to confirm your email, then sign in.'); return; }
    // If they set up their brief before signing up, save that draft now.
    let draft: string | null = null;
    try { draft = localStorage.getItem('precis:draft'); } catch { /* storage unavailable */ }
    if (draft) {
      setBusy(true);
      const r = await fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: draft });
      try { localStorage.removeItem('precis:draft'); } catch { /* ignore */ }
      setBusy(false);
      if (r.ok) { router.push('/me?fresh=1'); router.refresh(); return; }
    }
    router.push(mode === 'signup' ? '/onboarding' : '/me');
    router.refresh();
  }

  return (
    <>
      <header className="top"><div className="wrap"><Link href="/" className="logo"><i />Précis</Link></div></header>
      <main className="wrap stack" style={{ paddingTop: 28, maxWidth: 460 }}>
        <h1>{mode === 'signup' ? 'Save your brief' : 'Welcome back'}</h1>
        <p className="muted">{mode === 'signup' ? 'One email and password, so your profile, briefs and feedback are kept.' : 'Sign in to see your brief.'}</p>
        {!configured ? (
          <p className="banner">Sign-in isn’t switched on for this deployment yet. You can still open Meera’s or James’s brief from the home page.</p>
        ) : (
          <form className="card stack" onSubmit={submit}>
            <label className="stack" style={{ gap: 4 }}><span className="small muted">Work email</span>
              <input className="field" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} placeholder="you@company.com" />
            </label>
            <label className="stack" style={{ gap: 4 }}><span className="small muted">Password</span>
              <input className="field" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} placeholder="At least 8 characters" />
            </label>
            {error && <p className="err">{error}</p>}
            <button className="btn primary" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
            <p className="small muted">
              {mode === 'signup' ? 'Already have an account? ' : 'New here? '}
              <button type="button" className="linkbtn" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(null); }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button>
            </p>
          </form>
        )}
        <p className="small">New here? <Link href="/onboarding">Try the AI-assisted setup first</Link>; no account needed until you save.</p>
        <p className="tiny muted">Prototype: your profile and briefs are stored in Supabase and used only to build your brief.</p>
      </main>
    </>
  );
}
