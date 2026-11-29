'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';

/** After any sign-in: save a draft made in onboarding before sign-up, then open the brief. */
export default function FinishPage() {
  return <Suspense><Finish /></Suspense>;
}

function Finish() {
  const router = useRouter();
  const save = useSearchParams().get('save') === '1';
  useEffect(() => {
    (async () => {
      // Save a draft only when this sign-in came from "Save my brief" in onboarding; an old draft
      // left from an earlier try must not skip the AI-assisted setup for a new account.
      let draft: string | null = null;
      try { draft = localStorage.getItem('precis:draft'); if (!save) localStorage.removeItem('precis:draft'); } catch { /* storage unavailable */ }
      if (save && draft) {
        const r = await fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: draft });
        try { localStorage.removeItem('precis:draft'); } catch { /* ignore */ }
        if (r.ok) { router.replace('/me?fresh=1'); router.refresh(); return; }
      }
      router.replace('/me'); // /me sends new users without a profile to onboarding
      router.refresh();
    })();
  }, [router, save]);
  return (
    <main className="wrap stack" style={{ paddingTop: 120, alignItems: 'center', textAlign: 'center' }}>
      <span className="eyebrow">Signing you in</span>
      <h1>Preparing your <em>brief</em>…</h1>
    </main>
  );
}
