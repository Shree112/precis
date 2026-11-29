import { log, sleep } from './util.mjs';

/**
 * Model client for the replay pipeline. Gemini free tier first, Groq as fallback.
 * Calls are spaced out (LLM_DELAY_MS) to stay inside free-tier rate limits.
 */
const MODELS = {
  fast: process.env.GEMINI_FAST_MODEL || 'gemini-2.5-flash-lite',
  smart: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  groq: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
};
const DELAY = Number(process.env.LLM_DELAY_MS || 4500);
export const used = new Set();
let last = 0;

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

async function groq(prompt) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({ model: MODELS.groq, temperature: 0.2, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }),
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
  const attempts = [];
  if (process.env.GEMINI_API_KEY) attempts.push(['gemini', MODELS[tier]], ['gemini', MODELS[tier]]);
  if (process.env.GROQ_API_KEY) attempts.push(['groq', MODELS.groq], ['groq', MODELS.groq]);
  if (!attempts.length) throw new Error('Set GEMINI_API_KEY or GROQ_API_KEY');
  let err;
  for (const [provider, model] of attempts) {
    const wait = last + DELAY - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    try {
      const text = provider === 'gemini' ? await gemini(model, prompt) : await groq(prompt);
      const out = parse(text);
      used.add(model);
      return out;
    } catch (e) {
      err = e;
      log(`  ${label} ${provider}/${model} failed: ${String(e.message).slice(0, 140)}`);
      if (/429|RESOURCE_EXHAUSTED/.test(String(e.message))) await sleep(20000);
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
