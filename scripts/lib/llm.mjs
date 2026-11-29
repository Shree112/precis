import crypto from 'node:crypto';
import path from 'node:path';
import { CACHE, log, readJson, sleep, writeJson } from './util.mjs';

/**
 * Model client for the replay pipeline.
 *
 * Free tier (Nov 2026, from AI Studio): Pro models have no free quota; each Gemini Flash model
 * allows ~5 requests/min and 20/day; Flash-Lite ~15/min and 500/day; Groq has its own limits.
 * So each ROLE is pinned to one model for a whole run (clean evals), and we only move to
 * another model if that one fails:
 *   triage, storyline -> newest Gemini Flash-Lite     (bulk, cheap)
 *   writer            -> newest Gemini Flash          (quality matters most)
 *   editor            -> second-newest Gemini Flash   (keeps the writer's daily quota free)
 *   critic            -> Groq (different model family, so the checker isn't grading itself)
 * Every answer is cached by prompt hash in .cache/llm, so a re-run after a fix costs nothing.
 * Override with GEMINI_MODEL / GEMINI_EDITOR_MODEL / GEMINI_FAST_MODEL / GROQ_MODEL.
 */
const DELAY = { gemini: Number(process.env.GEMINI_DELAY_MS || 4000), groq: Number(process.env.GROQ_DELAY_MS || 2500) };
const lastCall = { gemini: 0, groq: 0 };
const queue = { gemini: Promise.resolve(), groq: Promise.resolve() };
export const usage = {}; // role -> { model -> calls }
export const cacheStats = { hits: 0, misses: 0 };
const dead = new Set();
const busyUntil = new Map();
let catalog;

const verOf = (id) => Number((/(\d+(?:\.\d+)?)/.exec(id) || [0, 0])[1]);
const ok = (id) => id && !dead.has(id) && (busyUntil.get(id) ?? 0) < Date.now();

async function discover() {
  if (catalog) return catalog;
  catalog = { gemini: [], groq: [] };
  if (process.env.GEMINI_API_KEY) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY }, signal: AbortSignal.timeout(20000) });
      const j = await r.json();
      catalog.gemini = (j.models ?? []).filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent')).map((m) => m.name.replace(/^models\//, ''))
        .filter((id) => /^gemini/.test(id) && !/image|tts|audio|live|embedding|robotics|computer|native|exp|learnlm|latest$/.test(id));
    } catch (e) { log('could not list Gemini models:', e.message); }
  }
  if (process.env.GROQ_API_KEY) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` }, signal: AbortSignal.timeout(20000) });
      const j = await r.json();
      catalog.groq = (j.data ?? []).filter((m) => m.active !== false).map((m) => m.id).filter((id) => !/whisper|tts|guard|embed|vision|compound|playai|orpheus/.test(id));
    } catch (e) { log('could not list Groq models:', e.message); }
  }
  log('models available:', JSON.stringify(catalog));
  return catalog;
}

const newestFirst = (ids) => [...ids].sort((a, b) => verOf(b) - verOf(a) || Number(/preview/.test(a)) - Number(/preview/.test(b)));

function geminiFor(role) {
  const env = { writer: process.env.GEMINI_MODEL, editor: process.env.GEMINI_EDITOR_MODEL, fast: process.env.GEMINI_FAST_MODEL }[role];
  if (ok(env)) return env;
  const all = catalog.gemini;
  const lite = newestFirst(all.filter((id) => /flash-lite/.test(id)));
  const flash = newestFirst(all.filter((id) => /flash/.test(id) && !/lite/.test(id)));
  let order;
  if (role === 'fast' || role === 'critic') order = [...lite, ...flash];
  else if (role === 'editor') order = [...flash.slice(1), ...flash.slice(0, 1), ...lite];
  else order = [...flash, ...lite];
  return order.find(ok);
}

function groqFor() {
  if (ok(process.env.GROQ_MODEL)) return process.env.GROQ_MODEL;
  for (const re of [/gpt-oss-120b/, /llama-4-maverick/, /kimi-k2/, /qwen3/, /llama.*70b/, /gpt-oss-20b/, /llama/]) {
    const hit = catalog.groq.find((id) => re.test(id) && ok(id));
    if (hit) return hit;
  }
  return catalog.groq.find(ok);
}

const noThinkCfg = new Set();
function thinking(model) {
  if (noThinkCfg.has(model)) return {};
  if (/^gemini-2\.5/.test(model)) return { thinkingConfig: { thinkingBudget: 0 } };
  if (/^gemini-[3-9]/.test(model) && !/lite/.test(model)) return { thinkingConfig: { thinkingLevel: 'low' } };
  return {};
}

async function gemini(model, prompt) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    signal: AbortSignal.timeout(90000),
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json', ...thinking(model) } }),
  });
  if (!r.ok) {
    const body = (await r.text()).slice(0, 400);
    if (r.status === 400 && /thinking/i.test(body) && !noThinkCfg.has(model)) { noThinkCfg.add(model); return gemini(model, prompt); }
    throw new Error(`gemini ${model} ${r.status}: ${body}`);
  }
  const j = await r.json();
  return j?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
}

async function groq(model, prompt) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(60000),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({ model, temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }),
  });
  if (!r.ok) throw new Error(`groq ${model} ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  return j?.choices?.[0]?.message?.content ?? '';
}

function parse(text) {
  const t = text.trim().replace(/^```(?:json)?/, '').replace(/```$/, '');
  return JSON.parse(t);
}

/** Space calls per provider, so Gemini and Groq run side by side without tripping per-minute limits. */
function throttled(provider, fn) {
  const run = queue[provider].then(async () => {
    const wait = lastCall[provider] + DELAY[provider] - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall[provider] = Date.now();
  });
  queue[provider] = run.catch(() => {});
  return run.then(fn);
}

/**
 * Ask for JSON. role: 'fast' | 'writer' | 'editor' | 'critic'.
 * Returns { json, model }; the model id is recorded with the output so evals can be split by model.
 */
export async function askJson(prompt, { role = 'writer', label = '' } = {}) {
  if (process.env.MOCK_LLM) return { json: mock(prompt, label), model: 'mock' };
  const key = crypto.createHash('sha1').update(role + '\n' + prompt).digest('hex');
  const file = path.join(CACHE, 'llm', key.slice(0, 2), key + '.json');
  const cached = readJson(file, null);
  if (cached) { cacheStats.hits++; count(role, cached.model); return cached; }
  cacheStats.misses++;
  await discover();
  let err = new Error('Set GEMINI_API_KEY or GROQ_API_KEY');
  for (let i = 0; i < 8; i++) {
    const g = process.env.GEMINI_API_KEY ? geminiFor(role) : undefined;
    const q = process.env.GROQ_API_KEY ? groqFor() : undefined;
    const preferGroq = role === 'critic';
    // Stay on the role's own provider; switch only after two failures in a row.
    const own = preferGroq ? (q ? ['groq', q] : null) : (g ? ['gemini', g] : null);
    const other = preferGroq ? (g ? ['gemini', g] : null) : (q ? ['groq', q] : null);
    const pick = (i % 3 < 2 ? own : other) ?? own ?? other;
    if (!pick) { busyUntil.clear(); await sleep(15000); continue; }
    const [provider, model] = pick;
    try {
      const text = await throttled(provider, () => (provider === 'gemini' ? gemini(model, prompt) : groq(model, prompt)));
      const out = { json: parse(text), model };
      writeJson(file, out);
      count(role, model);
      return out;
    } catch (e) {
      err = e;
      const msg = String(e.message);
      log(`  ${label} ${provider}/${model} failed: ${msg.slice(0, 160).replace(/\s+/g, ' ')}`);
      if (/ 404|not found|no longer avail|does not exist|decommissioned|PerDay|per day|daily/i.test(msg)) dead.add(model);
      else if (/ 503| 429|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|high demand|rate|timeout|aborted/i.test(msg)) busyUntil.set(model, Date.now() + 60000);
    }
  }
  throw err;
}

function count(role, model) {
  usage[role] ??= {};
  usage[role][model] = (usage[role][model] ?? 0) + 1;
}

/** Offline stand-in used only to test the pipeline's plumbing (MOCK_LLM=1). */
function mock(prompt, label) {
  if (label.startsWith('triage')) return { items: [...prompt.matchAll(/^(c\d+) \| (.+?) \|/gm)].map((m) => ({ id: m[1], keep: true, topics: /EV|auto|motor|Tata|Ola|Mahindra/i.test(m[2]) ? ['EV', 'Auto'] : ['Markets'], entities: [], importance: 3 })) };
  if (label.startsWith('storyline')) { const ids = [...prompt.matchAll(/^(c\d+) \|/gm)].map((m) => m[1]); return { groups: ids.length > 1 ? [[ids[0], ids[1]]] : [] }; }
  if (label.startsWith('editor')) return { items: [...prompt.matchAll(/^(\d-\d+) \|/gm)].slice(0, 6).map((m) => ({ storyId: m[1], why: 'Mock why line.', tag: 'Your sector' })) };
  if (label.startsWith('writer')) {
    const keys = [...prompt.matchAll(/^=== STORY (k\d+)/gm)].map((m) => m[1]);
    return { stories: keys.map((k) => ({ key: k, headline: `Mock headline ${k}`, facts: [{ id: 'f1', text: 'Mock fact.', sourceIds: ['s1'] }], summary: [{ text: 'Mock summary.', factIds: ['f1'] }], backstory: '', developing: false, whatChanged: null })) };
  }
  if (label.startsWith('critic')) return { facts: [{ id: 'f1', supported: true }], whatChangedSupported: true };
  return {};
}
