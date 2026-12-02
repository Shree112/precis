import { Footer, TopBar } from '@/components/ui';
import { unsubOk } from '@/lib/unsub';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const metadata = { title: 'Unsubscribe · Précis' };
export const dynamic = 'force-dynamic';

/** Opened from the email footer. Asks for a click first, so mail scanners that open links can't unsubscribe anyone. */
export default async function Unsubscribe({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { u = '', t = '', done } = await searchParams;
  const valid = unsubOk(u, t);
  // Opened again from an old email after unsubscribing: offer Resubscribe instead.
  let isOff = false;
  if (valid && !done) {
    const sb = supabaseAdmin();
    const { data } = sb ? await sb.from('profiles').select('email_opt_in').eq('user_id', u).maybeSingle() : { data: null };
    isOff = (data as { email_opt_in?: boolean | null } | null)?.email_opt_in === false;
  }
  const form = (action: 'unsubscribe' | 'resubscribe', label: string, primary: boolean) => (
    <form method="post" action="/api/unsubscribe">
      <input type="hidden" name="u" value={u} />
      <input type="hidden" name="t" value={t} />
      <input type="hidden" name="action" value={action} />
      <button type="submit" className={primary ? 'btn primary lg' : 'btn lg'}>{label}</button>
    </form>
  );
  let title = 'Stop the daily Précis email?';
  let body = 'You will no longer get your morning brief by email. Your account and brief stay on the website.';
  let action = form('unsubscribe', 'Unsubscribe', true);
  if (!valid || done === 'invalid') {
    title = 'This link is not valid';
    body = 'Please use the Unsubscribe link in your latest Précis email.';
    action = <></>;
  } else if (done === 'off' || isOff) {
    title = 'You are unsubscribed';
    body = 'You will not get the daily Précis email any more. Changed your mind?';
    action = form('resubscribe', 'Resubscribe', false);
  } else if (done === 'on') {
    title = 'You are subscribed again';
    body = 'Your morning brief will arrive by email at your usual time.';
    action = <></>;
  } else if (done === 'error') {
    title = 'Something went wrong';
    body = 'Please try again in a minute.';
  }
  return (
    <>
      <TopBar />
      <main className="wrap stack" style={{ paddingTop: 64, paddingBottom: 64, gap: 18, maxWidth: 560 }}>
        <span className="eyebrow">Email</span>
        <h1>{title}</h1>
        <p>{body}</p>
        {action}
      </main>
      <Footer />
    </>
  );
}
