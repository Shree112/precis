'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** After any sign-in: save a draft made in onboarding before sign-up, then open the brief. */
export default function Finish() {
  const router = useRouter();
  useEffect(() => {
    (async () => {
      let draft: string | null = null;
      try { draft = localStorage.getItem('precis:draft'); } catch { /* storage unavailable */ }
      if (draft) {
        const r = await fetch('/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: draft });
        try { localStorage.removeItem('precis:draft'); } catch { /* ignore */ }
        if (r.ok) { router.replace('/me?fresh=1'); router.refresh(); return; }
      }
      router.replace('/me'); // /me sends new users without a profile to onboarding
      router.refresh();
    })();
  }, [router]);
  return (
    <main className="wrap stack" style={{ paddingTop: 120, alignItems: 'center', textAlign: 'center' }}>
      <span className="eyebrow">Signing you in</span>
      <h1>Preparing your <em>brief</em>…</h1>
    </main>
  );
}
