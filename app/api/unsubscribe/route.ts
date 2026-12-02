import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { unsubOk } from '@/lib/unsub';

export const runtime = 'nodejs';

/** The confirm button on /unsubscribe posts here. Turns the reader's daily email off (or back on). */
export async function POST(req: Request) {
  const form = await req.formData();
  const u = String(form.get('u') ?? '');
  const t = String(form.get('t') ?? '');
  const on = form.get('action') === 'resubscribe';
  const back = (state: string) => NextResponse.redirect(new URL(`/unsubscribe?u=${encodeURIComponent(u)}&t=${encodeURIComponent(t)}&done=${state}`, req.url), 303);
  if (!unsubOk(u, t)) return back('invalid');
  const sb = supabaseAdmin();
  if (!sb) return back('error');
  const { error } = await sb.from('profiles').update({ email_opt_in: on }).eq('user_id', u);
  return back(error ? 'error' : on ? 'on' : 'off');
}
