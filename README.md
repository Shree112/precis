# Précis — prototype

A morning brief for executives: ~1,000 news articles a day become ~150 checked stories, and each reader gets the six that matter to their company and watchlist, by email and WhatsApp at 7:00.

This prototype **replays two real days** so the whole morning can be seen end to end, including how a story changes from one day to the next. See `/about` in the app for what is real and what is mocked.

## Pages

| Path | What it shows |
|---|---|
| `/` | Pick a reader (Meera, COO of an EV parts maker; James, Asia equities PM) |
| `/brief/meera?day=…&budget=5` | The brief: 6 stories, trust labels, why-you line, What changed, 2/5/10-minute budget |
| `/s/<story>?u=meera` | Story page: cited summary, backstory, sources, Read original, Forward on WhatsApp, Ask Précis |
| `/whatsapp/meera` | The single 7:00 WhatsApp message, checked against the 1,024-character template limit |
| `/email/meera` | The 7:00 email (real HTML) |
| `/onboarding` | Company + role → an agent drafts the profile |
| `/about` | Real vs mocked |
| `/w/m21` | Short link used inside WhatsApp (Meera, day 2, story 1) |

## Building the replay

The replay is built once by a GitHub Action, not on Vercel:

1. Add repository secrets (Settings → Secrets and variables → Actions):
   `NEWSAPI_AI_KEY`, `WORLDNEWS_API_KEY`, `GUARDIAN_API_KEY`, `GEMINI_API_KEY`, and optionally `GROQ_API_KEY`.
2. Actions → **Build replay** → Run workflow (choose the two brief dates).
3. The action commits `data/replay/*.json`; Vercel redeploys on its own.

Pipeline (`scripts/`): `pull.mjs` (NewsAPI.ai, World News API, Guardian, RBI and SEBI press releases) → `build-replay.mjs`
(code filter + pre-cluster → Triage → Storyline across both days → shared pool of ~60 stories a day → Writer, 6 stories per call → Critic on a different model family + code number check → trust labels in code → Editor reranks each reader's top 20 and picks 6).
Each role is pinned to one model per run, and every story records which model wrote and checked it; `meta.json` keeps the run's eval counts.
Pulled articles and model answers are kept in the repo's private Actions cache (expires after 7 days), so a re-run reuses them.
Full article text is only used inside the run. The repo stores our summaries plus each source's headline, snippet and link.

Until the action runs, `data/replay` holds clearly labelled **sample data** with made-up companies.

## Vercel environment variables

- `GEMINI_API_KEY` (and optionally `GROQ_API_KEY`): live Ask Précis and onboarding drafts. Without them, both fall back to stored text.
- `NEXT_PUBLIC_SITE_URL`: the deployed address, used in WhatsApp links.
- `GMAIL_USER`, `GMAIL_APP_PASSWORD`: “Send to my inbox” on the email page (same Gmail app password as IPO Copilot).
- `SUPABASE_URL`, `SUPABASE_ANON_KEY` (optional): store Useful / Not for me taps. Schema in `supabase/schema.sql`.

## Local

```
npm install
npm run dev
MOCK_LLM=1 node scripts/build-replay.mjs   # offline plumbing test, needs .cache/raw
```
