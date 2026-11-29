import { headers } from 'next/headers';
import { OnboardingForm } from '@/components/onboarding';
import { loadProfile } from '@/lib/reader';
import { currentUser, supabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** City and country from Vercel's IP geolocation headers, e.g. "Bengaluru, India". Empty locally. */
async function detectedPlace(): Promise<string> {
  const h = await headers();
  const code = h.get('x-vercel-ip-country') ?? '';
  if (!code) return '';
  let country = code;
  try { country = new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code; } catch { /* keep the code */ }
  let city = '';
  try { city = decodeURIComponent(h.get('x-vercel-ip-city') ?? ''); } catch { /* ignore */ }
  if (code === 'SG' || !city) return country;
  return `${city}, ${country}`;
}

/** Open to everyone: try the AI-assisted setup first, create an account only to save it. */
export default async function OnboardingPage() {
  const me = supabaseConfigured() ? await loadProfile() : null;
  const user = me ? await currentUser() : null;
  const full = String(user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? '');
  return <OnboardingForm existing={me?.profile ?? null} signedIn={Boolean(me)} canSave={supabaseConfigured()} detected={await detectedPlace()} firstName={full.split(' ')[0] || undefined} />;
}
