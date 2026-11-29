/** Same topic list the pipeline's Triage agent tags stories with, so profiles and stories line up. */
export const TOPICS = ['EV', 'Auto', 'Auto parts', 'Batteries', 'Policy', 'Commodities', 'Energy', 'Markets', 'Banks', 'Rates', 'Macro', 'Semiconductors', 'Tech', 'AI', 'Internet', 'Advertising', 'Media', 'Startups', 'IPO', 'Deals', 'Earnings', 'Logistics', 'Aviation', 'Jobs', 'Telecom', 'Pharma', 'Consumer', 'Retail', 'Real estate', 'Infrastructure'] as const;

/**
 * Words that place a story in a sector, so sectors added after a replay run (or that the Triage
 * agent tagged under a broader topic) still match. Matched against headline, entities and summary.
 */
export const SECTOR_WORDS: Record<string, string[]> = {
  Advertising: ['advertis', 'adtech', 'ad tech', 'ad spend', 'ad revenue', 'programmatic', 'marketing', 'brand campaign', 'media buying', 'agency', 'cookie', 'google ads', 'meta platforms'],
  Media: ['media', 'publisher', 'broadcast', 'streaming', 'ott', 'news outlet', 'television', 'newspaper', 'content'],
  Internet: ['internet', 'online', 'e-commerce', 'ecommerce', 'platform', 'app ', 'digital', 'search engine', 'social media'],
  AI: ['artificial intelligence', ' ai ', 'ai-', 'genai', 'generative', 'llm', 'openai', 'nvidia', 'data centre', 'data center'],
  Startups: ['startup', 'start-up', 'funding round', 'series a', 'series b', 'venture', 'unicorn', 'seed round'],
  Retail: ['retail', 'store', 'shopper', 'quick commerce', 'q-commerce', 'consumer demand'],
  'Real estate': ['real estate', 'realty', 'housing', 'property', 'reit', 'developer'],
  Aviation: ['airline', 'aviation', 'airport', 'indigo', 'air india', 'aircraft', 'flight'],
};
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
  location?: string | null;
  country?: string | null;
  coverage?: 'home' | 'asia' | 'global' | null;
  whatsapp_number?: string | null;
}
