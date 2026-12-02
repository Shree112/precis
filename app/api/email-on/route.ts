import { NextResponse } from 'next/server';
import { currentUser, supabaseServer } from '@/lib/supabase/server';

/** "Turn email back on" on /me: the signed-in reader switches their own daily email back on. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL('/login', req.url), 303);
  const sb = await supabaseServer();
  const { error } = await sb.from('profiles').update({ email_opt_in: true }).eq('user_id', user.id);
  return NextResponse.redirect(new URL(error ? '/me' : '/me?emailon=1', req.url), 303);
}
