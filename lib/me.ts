import type { Profile } from './topics';
import type { Brief, Persona } from './types';
import type { UserBriefRow } from './reader';

/** Lets the email and WhatsApp renderers treat a signed-in reader like a sample persona. */
export function readerAsPersona(profile: Profile): Persona {
  return {
    id: 'me', name: profile.name ?? '', role: profile.designation, company: profile.company_name ? `${profile.company_name} (${profile.company_type})` : profile.company_type,
    city: '', budgetMin: profile.budget_min, sectors: profile.sectors, watchlist: profile.watchlist, newsTypes: profile.news_types, blockedOutlets: [], phone: '',
  };
}

export function rowAsBrief(row: UserBriefRow | undefined, day: string): Brief {
  return { personaId: 'me', day, items: row?.items ?? [] };
}
