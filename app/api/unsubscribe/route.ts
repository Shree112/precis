import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { unsubOk } from '@/lib/unsub';

export const runtime = 'nodejs';

/**
 * Turns a reader's daily email off (or back on). Two callers:
 * - the confirm button on /unsubscribe (form fields u, t, action), which then shows the result page
 * - Gmail's own Unsubscribe button (one-click POST to the link in the List-Unsubscribe header, u and t in the URL)
 */
export async function POST(req: Request) {
  const q = new URL(req.url).searchParams;
  let form: FormData | null = null;
  try { form = await req.formData(); } catch { form = null; }
  const u = String(form?.get('u') ?? q.get('u') ?? '');
  const t = String(form?.get('t') ?? q.get('t') ?? '');
  const on = form?.get('action') === 'resubscribe';
  const back = (state: string) => NextResponse.redirect(new URL(`/unsubscribe?u=${encodeURIComponent(u)}&t=${encodeURIComponent(t)}&done=${state}`, req.url), 303);
  if (!unsubOk(u, t)) return back('invalid');
  const sb = supabaseAdmin();
  if (!sb) return back('error');
  const { error } = await sb.from('profiles').update({ email_opt_in: on }).eq('user_id', u);
  return back(error ? 'error' : on ? 'on' : 'off');
}

/** Mail apps that open the header link in a browser get the normal confirm page. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  return NextResponse.redirect(new URL(`/unsubscribe?u=${encodeURIComponent(q.get('u') ?? '')}&t=${encodeURIComponent(q.get('t') ?? '')}`, req.url), 303);
}
