import Link from 'next/link';
import { currentUser, supabaseConfigured } from '@/lib/supabase/server';

/** Sign in / My brief link in the header. */
export async function AuthNav() {
  if (!supabaseConfigured()) return null;
  const user = await currentUser();
  return user ? <Link className="btn primary" href="/me">My brief</Link> : <Link className="btn primary" href="/login">Sign in</Link>;
}
