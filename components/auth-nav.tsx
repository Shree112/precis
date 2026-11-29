import Link from 'next/link';
import { currentUser, supabaseConfigured } from '@/lib/supabase/server';

/** Sign in / Get started, or My brief when signed in. */
export async function AuthNav() {
  if (!supabaseConfigured()) return null;
  const user = await currentUser();
  return user ? (
    <Link className="btn primary" href="/me">My brief</Link>
  ) : (
    <>
      <Link className="btn ghost" href="/login?mode=signin">Sign in</Link>
      <Link className="btn primary" href="/login">Get started</Link>
    </>
  );
}
