/** Tiny model client: Gemini first (free tier), Groq as fallback. Server-only. */

export interface LlmResult { text: string; model: string }

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

async function gemini(prompt: string, json: boolean): Promise<LlmResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('no gemini key');
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
  });
  if (!r.ok) throw new Error(`gemini ${r.status}`);
  const j = await r.json();
  const text = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  if (!text) throw new Error('gemini empty');
  return { text, model: GEMINI_MODEL };
}

async function groq(prompt: string, json: boolean): Promise<LlmResult> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('no groq key');
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: GROQ_MODEL, temperature: 0.2, messages: [{ role: 'user', content: prompt }], ...(json ? { response_format: { type: 'json_object' } } : {}) }),
  });
  if (!r.ok) throw new Error(`groq ${r.status}`);
  const j = await r.json();
  const text = j?.choices?.[0]?.message?.content ?? '';
  if (!text) throw new Error('groq empty');
  return { text, model: GROQ_MODEL };
}

export function llmConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY);
}

export async function complete(prompt: string, opts: { json?: boolean } = {}): Promise<LlmResult> {
  const json = Boolean(opts.json);
  try {
    return await gemini(prompt, json);
  } catch (e) {
    try {
      return await groq(prompt, json);
    } catch {
      throw e;
    }
  }
}
