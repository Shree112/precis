import { redirect } from 'next/navigation';
import { OnboardingForm } from '@/components/onboarding';
import { loadProfile } from '@/lib/reader';
import { supabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  if (!supabaseConfigured()) redirect('/login');
  const me = await loadProfile();
  if (!me) redirect('/login');
  return <OnboardingForm existing={me.profile} />;
}
