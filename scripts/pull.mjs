#!/usr/bin/env node
/**
 * Step 1 of the replay: pull real articles for the replay days from free developer APIs
 * and primary sources. Raw text goes to .cache/raw (never committed); only our summaries,
 * headlines, snippets and links end up in data/replay.
 *
 *   node scripts/pull.mjs --days 2026-11-26,2026-11-27
 *
 * A brief dated D covers news published on D-1 (the day before the 7:00 send).
 * Needs any of: NEWSAPI_AI_KEY, WORLDNEWS_API_KEY, GUARDIAN_API_KEY.
 */
import path from 'node:path';
import { CACHE, args, clean, hostname, log, readJson, sleep, writeJson } from './lib/util.mjs';

const a = args();
const DAYS = String(a.days || '2026-11-26,2026-11-27').split(',').map((s) => s.trim());
const NEWSAPI_PAGES = Number(a['newsapi-pages'] || process.env.NEWSAPI_PAGES || 5);
const WNA_PAGES = Number(a['wna-pages'] || process.env.WNA_PAGES || 6);
const GUARDIAN_PAGES = Number(a['guardian-pages'] || 2);

export function newsDate(day) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

const OUTLET_NAMES = {
  'economictimes.indiatimes.com': 'Economic Times', 'timesofindia.indiatimes.com': 'Times of India', 'hindustantimes.com': 'Hindustan Times',
  'livemint.com': 'Mint', 'business-standard.com': 'Business Standard', 'moneycontrol.com': 'Moneycontrol', 'thehindu.com': 'The Hindu',
  'thehindubusinessline.com': 'BusinessLine', 'financialexpress.com': 'Financial Express', 'indianexpress.com': 'Indian Express', 'ndtvprofit.com': 'NDTV Profit',
  'reuters.com': 'Reuters', 'theguardian.com': 'The Guardian', 'cnbctv18.com': 'CNBC-TV18', 'businesstoday.in': 'Business Today', 'autocarpro.in': 'Autocar Professional',
  'straitstimes.com': 'The Straits Times', 'businesstimes.com.sg': 'The Business Times', 'channelnewsasia.com': 'CNA', 'scmp.com': 'SCMP', 'rbi.org.in': 'RBI', 'sebi.gov.in': 'SEBI',
};
const outletFor = (url, fallback) => OUTLET_NAMES[hostname(url)] || fallback || hostname(url);

/** Byline from whatever a feed gives (array of names or objects, or a string); drops emails, links and junk. Max two names. */
export function authorOf(raw) {
  const list = (Array.isArray(raw) ? raw : [raw]).flatMap((a) => (typeof a === 'string' ? a.split(/\s*(?:,|;|\band\b|&)\s*/i) : [a?.name ?? ''])).map((s) => clean(String(s)).replace(/^by\s+/i, '').trim());
  const ok = [...new Set(list.filter((s) => s.length >= 3 && s.length <= 40 && !/@|https?:|www\.|\.com|\d{3}/i.test(s) && /[a-z]/i.test(s)))];
  return ok.length ? ok.slice(0, 2).join(' and ') : undefined;
}

// ---------- NewsAPI.ai (Event Registry): full text + event clusters ----------
const NEWSAPI_QUERIES = [
  { name: 'India business', body: { categoryUri: 'news/Business', sourceLocationUri: 'http://en.wikipedia.org/wiki/India', lang: 'eng' }, pages: NEWSAPI_PAGES },
  { name: 'Asia markets', body: { categoryUri: 'news/Business', sourceLocationUri: 'http://en.wikipedia.org/wiki/Singapore', lang: 'eng' }, pages: 2 },
  { name: 'EV and auto parts', body: { keyword: ['electric vehicle', 'auto components', 'EV battery'], keywordOper: 'or', lang: 'eng', sourceLocationUri: 'http://en.wikipedia.org/wiki/India' }, pages: 2 },
];
async function newsapiAi(day) {
  const key = process.env.NEWSAPI_AI_KEY;
  if (!key) return [];
  const date = newsDate(day);
  const out = [];
  for (const q of NEWSAPI_QUERIES) {
    for (let page = 1; page <= q.pages; page++) {
      const body = { ...q.body, dateStart: date, dateEnd: date, articlesCount: 100, articlesPage: page, articleBodyLen: -1, articlesSortBy: 'sourceImportance', dataType: ['news'], resultType: 'articles', isDuplicateFilter: 'keepAll', apiKey: key };
      const r = await fetch('https://eventregistry.org/api/v1/article/getArticles', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) { log(`newsapi.ai ${q.name} p${page}: HTTP ${r.status}`); break; }
      const j = await r.json();
      const res = j?.articles?.results ?? [];
      for (const x of res) out.push({ feed: 'NewsAPI.ai', outlet: outletFor(x.url, x.source?.title), title: clean(x.title), url: x.url, body: clean(x.body), publishedAt: x.dateTime, isDuplicate: Boolean(x.isDuplicate), eventUri: x.eventUri || undefined, author: authorOf(x.authors) });
      log(`newsapi.ai ${q.name} ${date} p${page}: ${res.length}`);
      if (page >= (j?.articles?.pages ?? 1)) break;
      await sleep(400);
    }
  }
  return out;
}

// ---------- World News API: 300+ Indian sources, full text ----------
async function worldNews(day) {
  const key = process.env.WORLDNEWS_API_KEY;
  if (!key) return [];
  const date = newsDate(day);
  const out = [];
  const queries = [{ country: 'in', pages: WNA_PAGES }, { country: 'sg', pages: 1 }];
  for (const q of queries) {
    for (let page = 0; page < q.pages; page++) {
      const u = new URL('https://api.worldnewsapi.com/search-news');
      u.search = new URLSearchParams({ 'source-country': q.country, language: 'en', categories: 'business,technology,politics', 'earliest-publish-date': `${date} 00:00:00`, 'latest-publish-date': `${date} 23:59:59`, number: '100', offset: String(page * 100), sort: 'publish-time', 'sort-direction': 'DESC' }).toString();
      const r = await fetch(u, { headers: { 'x-api-key': key } });
      if (!r.ok) { log(`worldnewsapi ${q.country} p${page}: HTTP ${r.status} (quota left: ${r.headers.get('x-api-quota-left')})`); break; }
      const j = await r.json();
      const res = j?.news ?? [];
      for (const x of res) out.push({ feed: 'World News API', outlet: outletFor(x.url), title: clean(x.title), url: x.url, body: clean(x.text), summary: clean(x.summary), publishedAt: x.publish_date?.replace(' ', 'T') + 'Z', author: authorOf(x.authors ?? x.author) });
      log(`worldnewsapi ${q.country} ${date} p${page}: ${res.length} (quota left: ${r.headers.get('x-api-quota-left')})`);
      if (res.length < 100) break;
      await sleep(1200);
    }
  }
  return out;
}

// ---------- Guardian Open Platform: global business, full text ----------
async function guardian(day) {
  const key = process.env.GUARDIAN_API_KEY;
  if (!key) return [];
  const date = newsDate(day);
  const out = [];
  for (const section of ['business', 'technology', 'world']) {
    for (let page = 1; page <= (section === 'business' ? GUARDIAN_PAGES : 1); page++) {
      const u = new URL('https://content.guardianapis.com/search');
      u.search = new URLSearchParams({ section, 'from-date': date, 'to-date': date, 'page-size': '50', page: String(page), 'show-fields': 'bodyText,trailText,byline', 'api-key': key, ...(section === 'world' ? { q: 'India OR Asia OR China OR Singapore' } : {}) }).toString();
      const r = await fetch(u);
      if (!r.ok) { log(`guardian ${section}: HTTP ${r.status}`); break; }
      const j = await r.json();
      const res = j?.response?.results ?? [];
      for (const x of res) out.push({ feed: 'Guardian', outlet: 'The Guardian', title: clean(x.webTitle), url: x.webUrl, body: clean(x.fields?.bodyText), summary: clean(x.fields?.trailText), publishedAt: x.webPublicationDate, author: authorOf(x.fields?.byline) });
      log(`guardian ${section} ${date} p${page}: ${res.length}`);
      if (page >= (j?.response?.pages ?? 1)) break;
      await sleep(1100);
    }
  }
  return out;
}

// ---------- Primary sources: regulator press releases (RSS) ----------
const RSS = [
  { outlet: 'RBI', url: 'https://www.rbi.org.in/pressreleases_rss.xml' },
  { outlet: 'SEBI', url: 'https://www.sebi.gov.in/sebirss.xml' },
];
async function primary(day) {
  const date = newsDate(day);
  const out = [];
  for (const f of RSS) {
    try {
      const r = await fetch(f.url, { headers: { 'user-agent': 'Mozilla/5.0 (Precis prototype)' } });
      if (!r.ok) { log(`rss ${f.outlet}: HTTP ${r.status}`); continue; }
      const xml = await r.text();
      const items = xml.split(/<item>/i).slice(1);
      for (const it of items) {
        const pick = (tag) => clean((new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i').exec(it)?.[1] ?? '').replace(/<!\[CDATA\[|\]\]>/g, ''));
        const pub = new Date(pick('pubDate'));
        if (isNaN(pub) || pub.toISOString().slice(0, 10) !== date) continue;
        out.push({ feed: 'Primary (RSS)', outlet: f.outlet, title: pick('title'), url: pick('link'), body: pick('description'), publishedAt: pub.toISOString(), primary: true });
      }
      log(`rss ${f.outlet} ${date}: ${out.filter((x) => x.outlet === f.outlet).length}`);
    } catch (e) { log(`rss ${f.outlet} failed: ${e.message}`); }
  }
  return out;
}

// --refetch newsapi,worldnews: pull these feeds again even if cached (e.g. after a query change).
const REFETCH = String(a.refetch || '').split(',').map((x) => x.trim()).filter(Boolean);
const feeds = { newsapi: newsapiAi, worldnews: worldNews, guardian, primary };
for (const day of DAYS) {
  for (const [name, fn] of Object.entries(feeds)) {
    const file = path.join(CACHE, 'raw', day, `${name}.json`);
    if (readJson(file, null) && !a.force && !REFETCH.includes(name)) { log(`${day} ${name}: cached, skipping (use --force to refetch)`); continue; }
    try {
      const items = (await fn(day)).filter((x) => x.title && x.url);
      writeJson(file, items);
      log(`${day} ${name}: saved ${items.length}`);
    } catch (e) {
      log(`${day} ${name}: FAILED ${e.message}`);
    }
  }
}
log('pull done');
