import { NextResponse } from 'next/server';
import { currentUser, supabaseServer } from '@/lib/supabase/server';
import { NEWS_TYPES, SECTORS, TOPICS } from '@/lib/topics';
import { canonicalZone, validTime } from '@/lib/zones';

function validZone(z: unknown): string {
  const s = canonicalZone(String(z ?? '').slice(0, 60));
  try { new Intl.DateTimeFormat('en', { timeZone: s }); return s || 'Asia/Kolkata'; } catch { return 'Asia/Kolkata'; }
}

export const runtime = 'nodejs';

const clip = (xs: unknown, allowed?: readonly string[], max = 12) =>
  (Array.isArray(xs) ? xs : []).map((x) => String(x).trim().slice(0, 60)).filter((x) => x && (!allowed || allowed.includes(x))).slice(0, max);

/** Saves the reader's confirmed profile and clears their briefs so the Editor rebuilds them. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const designation = String(b.designation ?? '').trim().slice(0, 60);
  const companyType = String(b.companyType ?? '').trim().slice(0, 80);
  if (!designation || !companyType) return NextResponse.json({ error: 'Designation and company type are needed.' }, { status: 400 });
  const sectors = clip(b.sectors, [...SECTORS, ...TOPICS]);
  if (!sectors.length) return NextResponse.json({ error: 'Keep at least one sector.' }, { status: 400 });
  const budget = [2, 5, 10].includes(Number(b.budgetMin)) ? Number(b.budgetMin) : 5;

  const sb = await supabaseServer();
  const { error } = await sb.from('profiles').upsert({
    user_id: user.id,
    name: String(b.name ?? '').trim().slice(0, 60) || null,
    designation, company_type: companyType,
    company_name: String(b.companyName ?? '').trim().slice(0, 80) || null,
    sectors, watchlist: clip(b.watchlist, undefined, 15), news_types: clip(b.newsTypes, NEWS_TYPES),
    budget_min: budget, whatsapp_opt_in: Boolean(b.whatsappOptIn),
    whatsapp_number: String(b.whatsappNumber ?? '').replace(/[^\d+ ]/g, '').trim().slice(0, 20) || null,
    agent_note: String(b.agentNote ?? '').slice(0, 160) || null,
    location: String(b.location ?? '').trim().slice(0, 80) || null,
    country: String(b.country ?? '').trim().slice(0, 60) || null,
    coverage: ['home', 'asia', 'global'].includes(String(b.coverage)) ? String(b.coverage) : 'home',
    delivery_time: validTime(b.deliveryTime) ?? '07:00',
    timezone: validZone(b.timezone),
    updated_at: new Date().toISOString(),
  });
  if (error) return NextResponse.json({ error: 'Could not save your profile. Try again.' }, { status: 500 });
  await sb.from('user_briefs').delete().eq('user_id', user.id);
  return NextResponse.json({ ok: true });
}
