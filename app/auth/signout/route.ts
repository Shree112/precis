import { NextResponse } from 'next/server';
import { supabaseConfigured, supabaseServer } from '@/lib/supabase/server';

export async function POST(req: Request) {
  if (supabaseConfigured()) {
    const sb = await supabaseServer();
    await sb.auth.signOut();
  }
  return NextResponse.redirect(new URL('/', req.url), 303);
}
