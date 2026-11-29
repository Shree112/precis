import type { Story } from './types';

/** Where a reader wants news from: their home market first, Asia, or global. */
export type Coverage = 'home' | 'asia' | 'global';
export const COVERAGES: Coverage[] = ['home', 'asia', 'global'];

// Words and outlet domains that place a story in a market. Kept short and specific on purpose.
const MARKETS: Record<string, { words: string[]; domains: string[] }> = {
  India: { words: ['india', 'indian', 'rbi', 'sebi', 'nse', 'bse', 'sensex', 'nifty', 'rupee', '₹', 'crore', 'lakh', 'mumbai', 'delhi', 'bengaluru', 'bangalore', 'chennai', 'hyderabad', 'pune', 'gujarat', 'maharashtra', 'tamil nadu', 'karnataka'], domains: ['.in/', 'indiatimes', 'livemint', 'moneycontrol', 'ndtv', 'hindustantimes', 'thehindu', 'business-standard', 'financialexpress', 'cnbctv18', 'tribuneindia', 'indiatoday', 'deccanherald', 'news18'] },
  Singapore: { words: ['singapore', 'sgx', 'monetary authority of singapore', 'temasek', 'gic', 'dbs', 'ocbc', 'uob', 'singtel', 'straits times index', 'sti '], domains: ['.sg/', 'straitstimes', 'channelnewsasia', 'businesstimes.com.sg', 'theedgesingapore', 'sg.news.yahoo'] },
  China: { words: ['china', 'chinese', 'beijing', 'shanghai', 'shenzhen', 'yuan', 'renminbi', 'pboc'], domains: ['scmp', 'caixin', 'chinadaily'] },
  'Hong Kong': { words: ['hong kong', 'hang seng', 'hkex'], domains: ['.hk/'] },
  Japan: { words: ['japan', 'japanese', 'tokyo', 'nikkei', 'yen', 'bank of japan'], domains: ['japantimes', 'nikkei'] },
  Indonesia: { words: ['indonesia', 'jakarta', 'rupiah'], domains: ['.id/', 'jakartaglobe'] },
  Malaysia: { words: ['malaysia', 'kuala lumpur', 'ringgit', 'bursa malaysia'], domains: ['.my/', 'theedgemalaysia', 'thestar.com.my'] },
  'South Korea': { words: ['korea', 'korean', 'seoul', 'kospi', 'samsung', 'won '], domains: ['koreaherald', 'koreatimes'] },
  'United Arab Emirates': { words: ['uae', 'dubai', 'abu dhabi', 'dirham'], domains: ['.ae/', 'gulfnews', 'thenationalnews'] },
  'United States': { words: ['united states', 'u.s.', 'us ', 'federal reserve', 'the fed', 'wall street', 'nasdaq', 'dow jones', 's&p 500', 'washington', 'trump'], domains: ['reuters.com/world/us', 'wsj', 'cnbc.com', 'bloomberg.com/news/articles'] },
  'United Kingdom': { words: ['uk ', 'britain', 'british', 'london', 'ftse', 'bank of england', 'sterling'], domains: ['theguardian.com/business', '.co.uk/', 'bbc'] },
};
const ASIA = new Set(['India', 'Singapore', 'China', 'Hong Kong', 'Japan', 'Indonesia', 'Malaysia', 'South Korea', 'United Arab Emirates']);

/** Markets a story is about, from its text and its outlets. */
export function storyMarkets(story: Story): Set<string> {
  const text = ` ${story.headline} ${story.entities.join(' ')} ${story.summary.map((x) => x.text).join(' ')} `.toLowerCase();
  const urls = story.sources.map((s) => `${s.url} ${s.outlet}`.toLowerCase()).join(' ');
  const out = new Set<string>();
  for (const [name, m] of Object.entries(MARKETS)) {
    if (m.words.some((w) => text.includes(w)) || m.domains.some((d) => urls.includes(d))) out.add(name);
  }
  return out;
}

/** Ranking boost for where the reader is and how wide they want to look. */
export function geoScore(story: Story, country: string | null | undefined, coverage: Coverage | null | undefined): number {
  const markets = storyMarkets(story);
  const home = country && MARKETS[country] ? country : null;
  if (coverage === 'global') return markets.size === 0 || (home && !markets.has(home)) ? 1 : 0.5;
  if (coverage === 'asia') return [...markets].some((m) => ASIA.has(m)) ? 2 : 0;
  if (!home) return 0;
  return markets.has(home) ? 4 : [...markets].some((m) => ASIA.has(m)) ? 0 : -1;
}

/** "Bengaluru, India" -> "India"; "Singapore" -> "Singapore". */
export function countryOf(place: string): string {
  const last = place.split(',').map((x) => x.trim()).filter(Boolean).pop() ?? '';
  const hit = Object.keys(MARKETS).find((k) => k.toLowerCase() === last.toLowerCase());
  if (hit) return hit;
  if (/^(usa|us|america)$/i.test(last)) return 'United States';
  if (/^(uk|england)$/i.test(last)) return 'United Kingdom';
  if (/^(uae|dubai)$/i.test(last)) return 'United Arab Emirates';
  return last;
}

export function coverageLabel(c: Coverage, country: string): string {
  return c === 'home' ? `${country || 'My market'} first` : c === 'asia' ? 'Across Asia' : 'Global';
}
