/** Same topic list the pipeline's Triage agent tags stories with, so profiles and stories line up. */
export const TOPICS = ['EV', 'Auto', 'Auto parts', 'Batteries', 'Policy', 'Commodities', 'Energy', 'Markets', 'Banks', 'Rates', 'Macro', 'Semiconductors', 'Tech', 'IPO', 'Deals', 'Earnings', 'Logistics', 'Jobs', 'Telecom', 'Pharma', 'Consumer', 'Infrastructure'] as const;
export const NEWS_TYPES = ['Deals', 'Policy', 'Prices', 'Earnings', 'Rates', 'Filings', 'Leadership', 'Funding', 'Regulation'] as const;

export interface Profile {
  user_id: string;
  name: string | null;
  designation: string;
  company_type: string;
  company_name: string | null;
  sectors: string[];
  watchlist: string[];
  news_types: string[];
  budget_min: 2 | 5 | 10;
  whatsapp_opt_in: boolean;
  agent_note: string | null;
}
