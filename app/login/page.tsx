'use client';

import Link from 'next/link';
import { Logo } from '@/components/logo';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { GoogleButton } from '@/components/google';
import { ThemeToggle } from '@/components/theme-toggle';
import { supabaseBrowser } from '@/lib/supabase/browser';

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}

function Login() {
  const router = useRouter();
  const sp = useSearchParams();
  const saving = sp.get('next') === 'save';
  const [mode, setMode] = useState<'signup' | 'signin'>(sp.get('mode') === 'signin' ? 'signin' : 'signup');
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
    try { draft = localStorage.getItem('precis:draft'); if (!saving) localStorage.removeItem('precis:draft'); } catch { /* storage unavailable */ }
    if (saving && draft) {
      setBusy(true);
      const r = await fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: draft });
      try { localStorage.removeItem('precis:draft'); } catch { /* ignore */ }
      setBusy(false);
      if (r.ok) { router.push('/me?fresh=1'); router.refresh(); return; }
    }
    router.push('/me'); // /me sends anyone without a profile to the AI-assisted setup
    router.refresh();
  }

  return (
    <>
      <header className="top"><div className="wrap wide"><Link href="/" className="logo"><Logo /></Link><ThemeToggle /></div></header>
      <main className="wrap stack" style={{ paddingTop: 72, maxWidth: 440, gap: 22 }}>
        <div className="stack rise" style={{ gap: 10 }}>
          <span className="eyebrow">{saving ? 'Your draft is ready' : mode === 'signup' ? 'Get started' : 'Welcome back'}</span>
          <h1>{saving ? <>Save your <em>brief</em></> : mode === 'signup' ? <>Your morning, <em>distilled</em></> : <>Sign in to <em>Précis</em></>}</h1>
          <p className="muted">{saving ? 'Sign in once and the profile Précis AI drafted for you is saved.' : mode === 'signup' ? 'Six stories before your first meeting. Set up in thirty seconds.' : 'Your brief is waiting.'}</p>
        </div>
        {sp.get('error') === 'google' && <p className="err">Google sign-in didn’t finish. Try again, or use email.</p>}
        {!configured ? (
          <p className="banner">Sign-in isn’t switched on for this deployment yet. You can still open Meera’s or James’s brief from the home page.</p>
        ) : (
          <div className="card stack rise d1" style={{ gap: 18 }}>
            <GoogleButton className="btn primary lg" label="Continue with Google" next={saving ? '/auth/finish?save=1' : '/auth/finish'} />
            <div className="row" style={{ gap: 12 }}><hr className="rule" style={{ flex: 1 }} /><span className="eyebrow">or with email</span><hr className="rule" style={{ flex: 1 }} /></div>
            <form className="stack" style={{ gap: 12 }} onSubmit={submit}>
              <input className="field" type="email" aria-label="Work email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} placeholder="Work email" />
              <input className="field" type="password" aria-label="Password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} placeholder={mode === 'signup' ? 'Create a password (8+ characters)' : 'Password'} />
              {error && <p className="err">{error}</p>}
              <button className="btn" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
            </form>
            <p className="small muted" style={{ textAlign: 'center' }}>
              {mode === 'signup' ? 'Already have an account? ' : 'New to Précis? '}
              <button type="button" className="linkbtn" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(null); }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button>
            </p>
          </div>
        )}
        {!saving && <p className="small muted" style={{ textAlign: 'center' }}>Curious first? <Link href="/onboarding" className="linkbtn">Try the AI-assisted setup</Link>. No account needed until you save.</p>}
        <p className="tiny muted" style={{ textAlign: 'center' }}>Prototype. Your profile and briefs are stored in Supabase and used only to build your brief.</p>
      </main>
    </>
  );
}
