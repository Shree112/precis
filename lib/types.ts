export type Trust = 'Confirmed' | 'Reported' | 'Developing';

export interface Source {
  id: string;
  outlet: string;
  title: string;
  url: string;
  snippet: string;
  publishedAt: string;
  /** Publisher usually puts this article behind a subscription. */
  paywall?: boolean;
  /** Filing, regulator or company release rather than a news outlet. */
  primary?: boolean;
  /** Wire service this copy came from (PTI, Reuters, ANI…). Copies of one wire story count once. */
  wire?: string;
  /** Which API or feed we found it through. */
  via: string;
  /** Byline, when the feed gives one ("Priya Sharma", "Larry Elliott and Graeme Wearden", "PTI"). */
  author?: string;
}

export interface Fact {
  id: string;
  text: string;
  sourceIds: string[];
}

export interface Story {
  id: string;
  day: string;
  /** Same storyline on another day (lets us show "What changed"). */
  thread?: string;
  headline: string;
  trust: Trust;
  topics: string[];
  entities: string[];
  /** 3–4 sentences; every sentence cites fact ids. */
  summary: { text: string; factIds: string[] }[];
  whatChanged?: string;
  backstory: string;
  facts: Fact[];
  sources: Source[];
  /** Which model wrote it and which one fact-checked it (replay runs only). */
  models?: { writer: string; critic: string };
}

export interface Persona {
  id: string;
  name: string;
  role: string;
  company: string;
  city: string;
  budgetMin: 2 | 5 | 10;
  sectors: string[];
  watchlist: string[];
  newsTypes: string[];
  blockedOutlets: string[];
  phone: string;
}

export interface BriefItem {
  storyId: string;
  /** One line, ≤ 60 characters: why this story is in *your* brief. */
  why: string;
  tag: 'Watchlist' | 'Your sector' | 'Your market' | 'Outside your bubble';
}

export interface Brief {
  personaId: string;
  day: string;
  items: BriefItem[];
}

export interface ReplayMeta {
  sample: boolean;
  days: string[];
  generatedAt: string;
  intake: Record<string, { articles: number; outlets: number; stories: number; byFeed: Record<string, number>; filteredByCode?: number; checked?: number }>;
  models: string[];
  note?: string;
  evals?: { storiesWritten: number; storiesDropped: number; facts: number; factsRejected: number; sentences: number; sentencesDroppedCritic: number; sentencesDroppedNumbers: number; whatChangedRejected: number };
}
