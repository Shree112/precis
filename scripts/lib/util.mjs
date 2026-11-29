import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
export const CACHE = path.join(ROOT, '.cache');
export const DATA = path.join(ROOT, 'data', 'replay');

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function args() {
  const out = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) out[a[i].slice(2)] = a[i + 1]?.startsWith('--') || a[i + 1] === undefined ? true : a[++i];
  return out;
}

export function dayRange(from, to) {
  const days = [];
  for (let d = new Date(from + 'T00:00:00Z'); d <= new Date(to + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
  return days;
}

export function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 1));
}

export function clean(text = '') {
  return String(text).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '’').replace(/\s+/g, ' ').trim();
}

export function snippet(text = '', max = 220) {
  const t = clean(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

export function hostname(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

/** Outlets that commonly put business stories behind a subscription. Shown as "May need subscription". */
const PAYWALL = ['livemint.com', 'business-standard.com', 'ft.com', 'wsj.com', 'bloomberg.com', 'theinformation.com', 'thehindubusinessline.com', 'the-ken.com', 'morningcontext.com', 'nikkei.com', 'businesstimes.com.sg', 'straitstimes.com'];
export function maybePaywalled(url) {
  const h = hostname(url);
  return url.includes('/prime/') || PAYWALL.some((d) => h === d || h.endsWith('.' + d));
}

const WIRES = [['PTI', /\(PTI\)|\bPTI\b\s*[:–-]|Press Trust of India/], ['Reuters', /\(Reuters\)|Reuters\s*[:–-]/], ['ANI', /\(ANI\)|\bANI\b\s*[:–-]/], ['IANS', /\(IANS\)|\bIANS\b\s*[:–-]/], ['AP', /\(AP\)\s*[—–-]/], ['AFP', /\(AFP\)|\bAFP\b\s*[:–-]/], ['Bloomberg', /\(Bloomberg\)\s*[—–-]/]];
/** Detects a wire-service copy from the first 300 characters (dateline), so ten copies count as one source. */
export function wireOf(body = '') {
  const head = body.slice(0, 300);
  for (const [name, re] of WIRES) if (re.test(head)) return name;
  return undefined;
}

export function tokens(s) {
  return new Set(clean(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((w) => w.length > 2));
}
export function jaccard(a, b) {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n / (a.size + b.size - n || 1);
}

export function log(...m) { console.log(new Date().toISOString().slice(11, 19), ...m); }
