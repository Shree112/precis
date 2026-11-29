import { NextResponse } from 'next/server';
import { complete, llmConfigured } from '@/lib/llm';

export const runtime = 'nodejs';

export interface Draft { sectors: string[]; rivals: string[]; newsTypes: string[]; budgetMin: 2 | 5 | 10; closest: 'meera' | 'james'; note?: string }

function fallback(company: string, role: string): Draft {
  const c = `${company} ${role}`.toLowerCase();
  const investor = /fund|capital|invest|portfolio|analyst|asset|equit|pm\b/.test(c);
  if (investor) return { sectors: ['Markets', 'Banks', 'Semiconductors'], rivals: ['Top holdings (add yours)'], newsTypes: ['Earnings', 'Rates', 'Filings'], budgetMin: 5, closest: 'james' };
  return { sectors: ['Your industry', 'Suppliers', 'Policy'], rivals: ['Top 3 competitors (add yours)'], newsTypes: ['Deals', 'Policy', 'Prices'], budgetMin: 5, closest: 'meera' };
}

export async function POST(req: Request) {
  let body: { company?: string; role?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const company = (body.company ?? '').trim().slice(0, 80);
  const role = (body.role ?? '').trim().slice(0, 60);
  if (!company || !role) return NextResponse.json({ error: 'Enter both your company and your role.' }, { status: 400 });
  if (!llmConfigured()) return NextResponse.json({ ...fallback(company, role), note: 'Drafted by simple rules; a model key on the server gives a sharper draft.' });

  const prompt = `Draft a news-brief profile for an executive. Company: "${company}". Role: "${role}".
Return JSON only: {"sectors": [3 short sector names], "rivals": [up to 5 real competitor or watchlist company names you are confident about, else generic placeholders], "newsTypes": [3 of Deals, Policy, Prices, Earnings, Rates, Filings, Leadership, Funding], "budgetMin": 5, "closest": "meera" if an operating company or "james" if an investor}.
If you do not recognise the company, keep names generic rather than guessing.`;
  try {
    const r = await complete(prompt, { json: true });
    const d = JSON.parse(r.text) as Draft;
    if (!Array.isArray(d.sectors) || !Array.isArray(d.rivals)) throw new Error('shape');
    return NextResponse.json({ ...d, budgetMin: [2, 5, 10].includes(d.budgetMin) ? d.budgetMin : 5, closest: d.closest === 'james' ? 'james' : 'meera', note: `Drafted by ${r.model}. Check it before you confirm.` });
  } catch {
    return NextResponse.json({ ...fallback(company, role), note: 'The model is busy; drafted by simple rules instead.' });
  }
}
