import { NextResponse } from 'next/server';
import { supabaseConfigured, supabaseServer } from '@/lib/supabase/server';

/** Google (OAuth) lands here with ?code=…; swap it for a session cookie, then continue. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const raw = url.searchParams.get('next') || '/auth/finish';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/auth/finish';
  if (code && supabaseConfigured()) {
    const sb = await supabaseServer();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL('/login?error=google', url.origin));
}
