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
  log('models available:', JSON.stringify({ gemini: catalog.gemini.slice(0, 12), groq: catalog.groq.slice(0, 12) }));
  return catalog;
}

function pickGemini(list, tier) {
  const want = tier === 'fast' ? process.env.GEMINI_FAST_MODEL : process.env.GEMINI_MODEL;
  if (want && !dead.has(want)) return want;
  const live = list.filter((id) => !dead.has(id));
  const alias = tier === 'fast' ? ['gemini-flash-lite-latest', 'gemini-flash-latest'] : ['gemini-flash-latest'];
  for (const a of alias) if (live.includes(a)) return a;
  const isLite = (id) => /flash-lite/.test(id);
  const isFlash = (id) => /flash/.test(id) && !isLite(id);
  const stable = (ids) => [...ids.filter((id) => !/preview/.test(id)), ...ids.filter((id) => /preview/.test(id))];
  const byVer = (ids) => [...ids].sort((x, y) => verOf(y) - verOf(x));
  const order = tier === 'fast' ? [...stable(byVer(live.filter(isLite))), ...stable(byVer(live.filter(isFlash)))] : [...stable(byVer(live.filter(isFlash))), ...stable(byVer(live.filter(isLite)))];
  return order[0];
}
function pickGroq(list) {
  const want = process.env.GROQ_MODEL;
  if (want && !dead.has(want)) return want;
  const live = list.filter((id) => !dead.has(id));
  const prefs = [/gpt-oss-120b/, /llama-4-maverick/, /kimi-k2/, /qwen3-32b/, /llama.*70b/, /gpt-oss-20b/, /llama-4-scout/, /llama/];
  for (const re of prefs) { const hit = live.find((id) => re.test(id)); if (hit) return hit; }
  return live[0];
}

async function gemini(model, prompt) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }),
  });
  if (!r.ok) throw new Error(`gemini ${model} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return j?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
}

async function groq(model, prompt) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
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
  for (let i = 0; i < 6; i++) {
    const g = process.env.GEMINI_API_KEY ? pickGemini(cat.gemini, tier) : undefined;
    const q = process.env.GROQ_API_KEY ? pickGroq(cat.groq) : undefined;
    const [provider, model] = i < 3 && g ? ['gemini', g] : q ? ['groq', q] : g ? ['gemini', g] : [];
    if (!model) break;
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
      if (/ 404|not found|no longer avail|does not exist|decommissioned/i.test(msg)) dead.add(model);
      else if (/429|RESOURCE_EXHAUSTED|rate/i.test(msg)) await sleep(20000);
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
