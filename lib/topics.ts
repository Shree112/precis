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
  Fintech: ['fintech', 'payments', 'payment app', 'upi ', 'digital lending', 'neobank', 'wallet', 'paytm', 'phonepe', 'razorpay', 'npci', 'bnpl', 'buy now pay later'],
  Insurance: ['insurance', 'insurer', 'irdai', 'reinsur', 'policyholder', 'lic ', 'life insurance', 'health insurance'],
  Healthcare: ['healthcare', 'health care', 'hospital', 'medical device', 'diagnostic', 'clinic', 'patients', 'medtech', 'apollo hospitals'],
  'Metals & mining': ['steel', 'aluminium', 'aluminum', 'copper', 'zinc', 'iron ore', 'mining', 'miner ', 'miners ', 'metals', 'coal india', 'hindalco', 'vedanta', 'tata steel', 'jsw steel', 'nmdc'],
  Chemicals: ['chemical', 'agrochemical', 'fertiliser', 'fertilizer', 'petrochemical', 'pigment'],
  Agriculture: ['agri', 'farm', 'crop ', 'crops ', 'kharif', 'rabi ', 'monsoon', 'msp ', 'sugar', 'rice ', 'wheat', 'foodgrain', 'food grain', 'fertiliser', 'fertilizer', 'tractor'],
  Defence: ['defence', 'defense', 'military', 'armed forces', 'missile', 'fighter jet', 'hal ', 'bharat electronics', 'drdo', 'navy', 'warship', 'arms deal'],
  'Shipping & ports': ['shipping', 'port ', 'ports ', 'container', 'vessel', 'freight rate', 'maritime', 'shipyard', 'tanker', 'adani ports', 'cargo', 'red sea'],
  'Travel & hospitality': ['hotel', 'hospitality', 'tourism', 'tourist', 'travel', 'airline', 'airfare', 'makemytrip', 'resort', 'ihcl', 'indian hotels'],
};
/** Industries a reader picks. Event kinds (deals, earnings, market moves…) live in NEWS_TYPES instead. */
export const SECTORS = ['EV', 'Auto', 'Auto parts', 'Batteries', 'Energy', 'Commodities', 'Metals & mining', 'Chemicals', 'Agriculture', 'Banks', 'Fintech', 'Insurance', 'Semiconductors', 'Tech', 'AI', 'Internet', 'Advertising', 'Media', 'Logistics', 'Shipping & ports', 'Aviation', 'Travel & hospitality', 'Telecom', 'Pharma', 'Healthcare', 'Consumer', 'Retail', 'Real estate', 'Infrastructure', 'Defence'] as const;

/** Lower-case, punctuation to spaces, padded: so words match whole ("rice" never matches "price"). */
export const norm = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
/** Does this text (already passed through norm) contain the word or word-start? A trailing space in the word means whole word only. */
export const hasWord = (hay: string, w: string) => {
  const end = /[\s\-]$/.test(w);
  const core = norm(w).trim();
  return core ? hay.includes(` ${core}${end ? ' ' : ''}`) : false;
};

/** What kind of news: these happen inside any sector. */
export const NEWS_TYPES = ['Deals', 'Earnings', 'Market moves', 'Economy', 'Policy', 'Regulation', 'Rates', 'Prices', 'IPOs', 'Funding', 'Filings', 'Leadership'] as const;

/** How a story matches a news type: the Triage topic it carries, or words in it. */
export const NEWS_TYPE_MATCH: Record<string, { topics: string[]; words: string[] }> = {
  Deals: { topics: ['Deals'], words: ['acqui', 'merger', ' deal', 'stake', 'buyout', 'takeover', 'joint venture'] },
  Earnings: { topics: ['Earnings'], words: ['earnings', 'net profit', 'quarterly', 'q1', 'q2', 'q3', 'q4', 'results', 'revenue'] },
  'Market moves': { topics: ['Markets'], words: ['sensex', 'nifty', 'shares', 'stock', 'index', 'rally', 'slump', 'market cap'] },
  Economy: { topics: ['Macro'], words: ['gdp', 'inflation', 'economy', 'growth rate', 'fiscal', 'trade deficit'] },
  Policy: { topics: ['Policy'], words: ['policy', 'government', 'ministry', 'budget', 'tariff', 'subsidy', 'scheme'] },
  Regulation: { topics: [], words: ['regulat', 'sebi', 'rbi', 'compliance', 'ban ', 'rules', 'licence', 'license'] },
  Rates: { topics: ['Rates'], words: ['repo', 'interest rate', 'yield', 'rate cut', 'rate hike', 'mpc'] },
  Prices: { topics: ['Commodities'], words: ['price', 'crude', 'oil', 'steel', 'copper', 'lithium', 'cost'] },
  IPOs: { topics: ['IPO'], words: ['ipo', 'listing', 'public offer', 'drhp'] },
  Funding: { topics: ['Startups'], words: ['funding', 'raises', 'series a', 'series b', 'investment round', 'venture'] },
  Filings: { topics: [], words: ['filing', 'disclosure', 'exchange filing', 'annual report'] },
  Leadership: { topics: ['Jobs'], words: [' ceo', 'appoint', 'resign', 'chairman', 'managing director', 'steps down'] },
};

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
  delivery_time?: string | null;
  timezone?: string | null;
  last_sent_on?: string | null;
}
