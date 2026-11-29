/**
 * Tiny model client: Gemini first (free tier), Groq as fallback. Server-only.
 * Model names change often, so we ask each provider which models this key can use
 * (cached per server instance). Override with GEMINI_MODEL / GROQ_MODEL.
 */

export interface LlmResult { text: string; model: string }

let catalog: { gemini: string[]; groq: string[]; at: number } | null = null;
const dead = new Set<string>();
const ver = (id: string) => Number((/(\d+(?:\.\d+)?)/.exec(id) ?? [0, 0])[1]);

async function discover() {
  if (catalog && Date.now() - catalog.at < 6 * 3600_000) return catalog;
  const next = { gemini: [] as string[], groq: [] as string[], at: Date.now() };
  if (process.env.GEMINI_API_KEY) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY } });
      const j = await r.json();
      next.gemini = (j.models ?? [])
        .filter((m: { supportedGenerationMethods?: string[] }) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
        .map((m: { name: string }) => m.name.replace(/^models\//, ''))
        .filter((id: string) => /^gemini/.test(id) && !/image|tts|audio|live|embedding|robotics|computer|native|exp|learnlm/.test(id));
    } catch { /* fall back to defaults */ }
  }
  if (process.env.GROQ_API_KEY) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` } });
      const j = await r.json();
      next.groq = (j.data ?? []).map((m: { id: string }) => m.id).filter((id: string) => !/whisper|tts|guard|embed|vision|compound|playai|orpheus/.test(id));
    } catch { /* fall back to defaults */ }
  }
  catalog = next;
  return next;
}

function pickGemini(list: string[]): string | undefined {
  if (process.env.GEMINI_MODEL && !dead.has(process.env.GEMINI_MODEL)) return process.env.GEMINI_MODEL;
  const live = list.filter((id) => !dead.has(id) && !/latest$/.test(id));
  const flash = live.filter((id) => /flash/.test(id) && !/lite/.test(id)).sort((a, b) => ver(b) - ver(a) || Number(/preview/.test(a)) - Number(/preview/.test(b)));
  const lite = live.filter((id) => /flash-lite/.test(id)).sort((a, b) => ver(b) - ver(a));
  return flash[0] ?? lite[0] ?? live[0];
}

function pickGroq(list: string[]): string | undefined {
  if (process.env.GROQ_MODEL && !dead.has(process.env.GROQ_MODEL)) return process.env.GROQ_MODEL;
  const live = list.filter((id) => !dead.has(id));
  for (const re of [/gpt-oss-120b/, /llama-4-maverick/, /kimi-k2/, /qwen3-32b/, /llama.*70b/, /gpt-oss-20b/, /llama/]) {
    const hit = live.find((id) => re.test(id));
    if (hit) return hit;
  }
  return live[0];
}

async function gemini(model: string, prompt: string, json: boolean, ms = 20000): Promise<string> {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    signal: AbortSignal.timeout(ms),
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
  });
  if (!r.ok) throw new Error(`gemini ${model} ${r.status}`);
  const j = await r.json();
  const text = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  if (!text) throw new Error('gemini empty');
  return text;
}

async function groq(model: string, prompt: string, json: boolean, ms = 20000): Promise<string> {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(ms),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({ model, temperature: 0.2, messages: [{ role: 'user', content: prompt }], ...(json ? { response_format: { type: 'json_object' } } : {}) }),
  });
  if (!r.ok) throw new Error(`groq ${model} ${r.status}`);
  const j = await r.json();
  const text = j?.choices?.[0]?.message?.content ?? '';
  if (!text) throw new Error('groq empty');
  return text;
}

export function llmConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY);
}

/**
 * One answer from the first model that responds. `timeoutMs` caps each call and `budgetMs` caps
 * the whole attempt, so a busy free tier can't leave a page waiting: callers fall back instead.
 */
export async function complete(prompt: string, opts: { json?: boolean; timeoutMs?: number; budgetMs?: number } = {}): Promise<LlmResult> {
  const json = Boolean(opts.json);
  const deadline = Date.now() + (opts.budgetMs ?? 30000);
  const cat = await discover();
  let err: unknown = new Error('No model key configured');
  for (let i = 0; i < 3; i++) {
    const g = process.env.GEMINI_API_KEY ? pickGemini(cat.gemini) ?? 'gemini-flash-latest' : undefined;
    const q = process.env.GROQ_API_KEY ? pickGroq(cat.groq) : undefined;
    const tries: [string, string | undefined][] = [['gemini', g], ['groq', q]];
    for (const [provider, model] of tries) {
      if (!model) continue;
      const left = deadline - Date.now();
      if (left < 1500) throw err;
      const ms = Math.min(opts.timeoutMs ?? 20000, left);
      try {
        const text = provider === 'gemini' ? await gemini(model, prompt, json, ms) : await groq(model, prompt, json, ms);
        return { text, model };
      } catch (e) {
        err = e;
        if (/ 404| 429/.test(String((e as Error).message))) dead.add(model);
      }
    }
  }
  throw err;
}
