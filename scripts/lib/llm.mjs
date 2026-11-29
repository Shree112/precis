import { log, sleep } from './util.mjs';

/**
 * Model client for the replay pipeline. Gemini free tier first, Groq as fallback.
 * Model names change often, so we ask each provider which models this key can use and
 * pick the best match (override with GEMINI_MODEL / GEMINI_FAST_MODEL / GROQ_MODEL).
 * Calls are spaced out (LLM_DELAY_MS) to stay inside free-tier rate limits.
 */
const DELAY = Number(process.env.LLM_DELAY_MS || 4500);
export const used = new Set();
let last = 0;
const dead = new Set();
const busyUntil = new Map(); // model -> time it can be tried again after a 503/429
let catalog;

const verOf = (id) => Number((/(\d+(?:\.\d+)?)/.exec(id) || [0, 0])[1]);
async function discover() {
  if (catalog) return catalog;
  catalog = { gemini: [], groq: [] };
  if (process.env.GEMINI_API_KEY) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY } });
      const j = await r.json();
      catalog.gemini = (j.models ?? []).filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent')).map((m) => m.name.replace(/^models\//, ''))
        .filter((id) => /^gemini/.test(id) && !/image|tts|audio|live|embedding|robotics|computer|native|exp|learnlm/.test(id));
    } catch (e) { log('could not list Gemini models:', e.message); }
  }
  if (process.env.GROQ_API_KEY) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` } });
      const j = await r.json();
      catalog.groq = (j.data ?? []).filter((m) => m.active !== false).map((m) => m.id).filter((id) => !/whisper|tts|guard|embed|vision|compound|playai|orpheus/.test(id));
    } catch (e) { log('could not list Groq models:', e.message); }
  }
  log('models available:', JSON.stringify(catalog));
  return catalog;
}

// Free tier (Nov 2026): Pro models have no free quota; each Flash model gets ~5 RPM / 20 RPD;
// Flash-Lite models ~15 RPM / 500 RPD. So: strongest Flash models for writing and editing,
// rotating between them as each one's daily quota runs out; Flash-Lite for bulk triage.
function pickGemini(list, tier) {
  const want = tier === 'fast' ? process.env.GEMINI_FAST_MODEL : process.env.GEMINI_MODEL;
  const ok = (id) => id && !dead.has(id) && (busyUntil.get(id) ?? 0) < Date.now();
  if (ok(want)) return want;
  const live = list.filter(ok).filter((id) => !/latest$/.test(id));
  const newestFirst = (ids) => [...ids].sort((a, b) => verOf(b) - verOf(a) || Number(/preview/.test(a)) - Number(/preview/.test(b)));
  const lite = newestFirst(live.filter((id) => /flash-lite/.test(id)));
  const flash = newestFirst(live.filter((id) => /flash/.test(id) && !/lite/.test(id)));
  const order = tier === 'fast' ? [...lite, ...flash] : [...flash, ...lite];
  return order[0] ?? list.find((id) => ok(id));
}

function pickGroq(list) {
  const want = process.env.GROQ_MODEL;
  const ok = (id) => id && !dead.has(id) && (busyUntil.get(id) ?? 0) < Date.now();
  if (ok(want)) return want;
  const live = list.filter(ok);
  const prefs = [/gpt-oss-120b/, /llama-4-maverick/, /kimi-k2/, /qwen3-32b/, /llama.*70b/, /gpt-oss-20b/, /llama-4-scout/, /llama/];
  for (const re of prefs) { const hit = live.find((id) => re.test(id)); if (hit) return hit; }
  return live[0];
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
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', ...thinking(model) } }),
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
    body: JSON.stringify({ model, temperature: 0.2, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }),
  });
  if (!r.ok) throw new Error(`groq ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return j?.choices?.[0]?.message?.content ?? '';
}

function parse(text) {
  const t = text.trim().replace(/^```(?:json)?/, '').replace(/```$/, '');
  return JSON.parse(t);
}

/** Returns parsed JSON. tier: 'fast' (triage, grouping) or 'smart' (writing, checking, editing). */
export async function askJson(prompt, { tier = 'smart', label = '' } = {}) {
  if (process.env.MOCK_LLM) return mock(prompt, label);
  const cat = await discover();
  let err = new Error('Set GEMINI_API_KEY or GROQ_API_KEY');
  for (let i = 0; i < 8; i++) {
    const g = process.env.GEMINI_API_KEY ? pickGemini(cat.gemini, tier === 'critic' ? 'fast' : tier) : undefined;
    const q = process.env.GROQ_API_KEY ? pickGroq(cat.groq) : undefined;
    const groqFirst = tier === 'critic';
    const useGemini = groqFirst ? (!q || i % 4 === 3) : ((i % 4 < 3 && g) || !q);
    const [provider, model] = useGemini ? (g ? ['gemini', g] : q ? ['groq', q] : []) : ['groq', q];
    if (!model) { busyUntil.clear(); await sleep(15000); continue; }
    const wait = last + DELAY - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    try {
      const text = provider === 'gemini' ? await gemini(model, prompt) : await groq(model, prompt);
      const out = parse(text);
      used.add(model);
      return out;
    } catch (e) {
      err = e;
      const msg = String(e.message);
      log(`  ${label} ${provider}/${model} failed: ${msg.slice(0, 140)}`);
      if (/ 404|not found|no longer avail|does not exist|decommissioned|PerDay|per day|daily/i.test(msg)) dead.add(model);
      else if (/ 503| 429|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|high demand|rate|timeout|aborted/i.test(msg)) busyUntil.set(model, Date.now() + 90000);
      if (i === 7) await sleep(15000);
    }
  }
  throw err;
}

/** Offline stand-in used only to test the pipeline's plumbing (MOCK_LLM=1). */
function mock(prompt, label) {
  used.add('mock');
  if (label.startsWith('triage')) return { items: [...prompt.matchAll(/^(c\d+) \| (.+?) \|/gm)].map((m) => ({ id: m[1], keep: true, topics: /EV|auto|motor/i.test(m[2]) ? ['EV', 'Auto'] : ['Markets'], entities: [], importance: 3 })) };
  if (label.startsWith('storyline')) { const ids = [...prompt.matchAll(/^(c\d+) \|/gm)].map((m) => m[1]); return { groups: ids.length > 1 ? [[ids[0], ids[1]]] : [] }; }
  if (label.startsWith('writer')) { const h = /HEADLINE: (.+)/.exec(prompt)?.[1] ?? 'Story'; return { headline: h, facts: [{ id: 'f1', text: h, sourceIds: ['s1'] }], summary: [{ text: h + '.', factIds: ['f1'] }], backstory: '', developing: false, whatChanged: /EARLIER VERSION/.test(prompt) ? 'Mock change.' : null }; }
  if (label.startsWith('critic')) return { facts: [{ id: 'f1', supported: true }], whatChangedSupported: true };
  if (label.startsWith('editor')) return { items: [...prompt.matchAll(/^(\d-\d+) \|/gm)].slice(0, 6).map((m) => ({ storyId: m[1], why: 'Mock why line.', tag: 'Your sector' })) };
  return {};
}
