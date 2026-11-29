import { OnboardingForm } from '@/components/onboarding';
import { loadProfile } from '@/lib/reader';
import { supabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Open to everyone: try the AI-assisted setup first, create an account only to save it. */
export default async function OnboardingPage() {
  const me = supabaseConfigured() ? await loadProfile() : null;
  return <OnboardingForm existing={me?.profile ?? null} signedIn={Boolean(me)} canSave={supabaseConfigured()} />;
}
