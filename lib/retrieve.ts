import { stories } from './data';
import type { Story } from './types';

/**
 * Retrieval for Ask Précis: a BM25 index over every story (headline, summary, backstory,
 * entities) and every source (title + snippet) in the replay. Small enough to build in memory
 * on the first question and keep for the life of the server.
 */
export interface Doc {
  key: string;
  kind: 'story' | 'source';
  story: Story;
  sourceId?: string;
  title: string;
  text: string;
  url?: string;
  outlet?: string;
}

const STOP = new Set('a an and are as at be by for from has have in into is it its of on or that the this to was were will with what why how who which when where does do did about after over than more less said says new not but they their them been also can could would should may might just'.split(' '));

function tokens(s: string): string[] {
  return s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}₹$%.\s-]/gu, ' ').split(/[\s-]+/).map((t) => t.replace(/^\.+|\.+$/g, '')).filter((t) => t.length > 1 && !STOP.has(t));
}

interface Index { docs: Doc[]; tf: Map<string, number>[]; len: number[]; df: Map<string, number>; avg: number }
let index: Index | null = null;

function build(): Index {
  const docs: Doc[] = [];
  for (const s of stories) {
    docs.push({ key: `story:${s.id}`, kind: 'story', story: s, title: s.headline, text: `${s.headline}. ${s.entities.join(', ')}. ${s.summary.map((x) => x.text).join(' ')} ${s.whatChanged ?? ''} ${s.backstory}` });
    for (const src of s.sources) {
      docs.push({ key: `src:${s.id}:${src.id}`, kind: 'source', story: s, sourceId: src.id, title: src.title, text: `${src.title}. ${src.snippet}`, url: src.url, outlet: src.outlet });
    }
  }
  const tf: Map<string, number>[] = [];
  const len: number[] = [];
  const df = new Map<string, number>();
  for (const d of docs) {
    const m = new Map<string, number>();
    const toks = tokens(`${d.title} ${d.title} ${d.text}`); // title counts twice
    for (const t of toks) m.set(t, (m.get(t) ?? 0) + 1);
    for (const t of m.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    tf.push(m); len.push(toks.length);
  }
  return { docs, tf, len, df, avg: len.reduce((a, b) => a + b, 0) / Math.max(1, len.length) };
}

/** Top documents for a set of queries (scores summed across queries). */
export function search(queries: string[], k = 8, opts: { day?: string } = {}): { doc: Doc; score: number }[] {
  if (!index) index = build();
  const { docs, tf, len, df, avg } = index;
  const N = docs.length;
  const scores = new Map<number, number>();
  for (const q of queries) {
    const qt = [...new Set(tokens(q))];
    for (let i = 0; i < N; i++) {
      let s = 0;
      for (const t of qt) {
        const f = tf[i].get(t);
        if (!f) continue;
        const idf = Math.log(1 + (N - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
        s += idf * ((f * 2.2) / (f + 1.2 * (1 - 0.75 + 0.75 * (len[i] / avg))));
      }
      if (s > 0) scores.set(i, (scores.get(i) ?? 0) + s);
    }
  }
  // Prefer stories over their own sources when both match, and today's news over later days.
  const ranked = [...scores.entries()]
    .map(([i, s]) => ({ doc: docs[i], score: s * (docs[i].kind === 'story' ? 1.15 : 1) * (opts.day && docs[i].story.day > opts.day ? 0.6 : 1) }))
    .sort((a, b) => b.score - a.score);
  const out: { doc: Doc; score: number }[] = [];
  const perStory = new Map<string, number>();
  for (const r of ranked) {
    const n = perStory.get(r.doc.story.id) ?? 0;
    if (n >= 2) continue; // at most a story and one of its sources
    perStory.set(r.doc.story.id, n + 1);
    out.push(r);
    if (out.length >= k) break;
  }
  return out;
}

export function corpusSize() {
  if (!index) index = build();
  return { stories: stories.length, sources: index.docs.length - stories.length };
}
