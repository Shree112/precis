import { NextResponse } from 'next/server';
import { days } from '@/lib/data';
import { rebuildFrom } from '@/lib/reader';
import { currentUser } from '@/lib/supabase/server';

/** "Re-pick with my feedback": clears this day's brief (and later ones) so the Editor rebuilds them. */
export async function POST(req: Request) {
  const user = await currentUser();
  const form = await req.formData().catch(() => null);
  const day = String(form?.get('day') ?? '');
  if (!user || !days.includes(day)) return NextResponse.redirect(new URL('/me', req.url), 303);
  await rebuildFrom(user.id, day);
  return NextResponse.redirect(new URL(`/me?day=${day}&repicked=1`, req.url), 303);
}
