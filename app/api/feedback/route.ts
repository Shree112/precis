import { NextResponse } from 'next/server';
import { currentUser, supabaseConfigured, supabaseServer } from '@/lib/supabase/server';

export const runtime = 'nodejs';

/** Stores a Useful / Not for me tap in Supabase (linked to the reader if signed in); otherwise it lives in the browser. */
export async function POST(req: Request) {
  let body: { storyId?: string; personaId?: string; vote?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  if (!body.storyId || !['useful', 'not_for_me'].includes(body.vote ?? '')) return NextResponse.json({ ok: false }, { status: 400 });
  if (!supabaseConfigured()) return NextResponse.json({ ok: true, stored: 'browser' });
  const user = await currentUser();
  const sb = await supabaseServer();
  const { error } = await sb.from('feedback').insert({ story_id: body.storyId.slice(0, 40), persona_id: body.personaId?.slice(0, 20) ?? null, user_id: user?.id ?? null, vote: body.vote });
  return NextResponse.json({ ok: !error, stored: error ? 'browser' : 'supabase' });
}
