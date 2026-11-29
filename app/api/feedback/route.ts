import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

/** Stores a Useful / Not for me tap in Supabase when configured; otherwise it only lives in the browser. */
export async function POST(req: Request) {
  let body: { storyId?: string; personaId?: string; vote?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  if (!body.storyId || !['useful', 'not_for_me'].includes(body.vote ?? '')) return NextResponse.json({ ok: false }, { status: 400 });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ ok: true, stored: 'browser' });
  const r = await fetch(`${url}/rest/v1/feedback`, {
    method: 'POST',
    headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json', prefer: 'return=minimal' },
    body: JSON.stringify({ story_id: body.storyId, persona_id: body.personaId ?? null, vote: body.vote }),
  }).catch(() => null);
  return NextResponse.json({ ok: Boolean(r?.ok), stored: r?.ok ? 'supabase' : 'browser' });
}
