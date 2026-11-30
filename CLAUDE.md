# Précis: handoff and project context

Read this first. It records everything built so far for Shree's **Media.net APM case study** (Topic 2: "Summarize 1,000+ daily news articles for executives using GPT; define summarization logic, filters and delivery format"), where everything lives, and what is left.

Last updated: Mon 30 Nov 2026, 01:30 IST.

---

## 1. The two deliverables

| Deliverable | Status | Where |
|---|---|---|
| **Case deck**: cover + 7 content slides (5–7 page limit) | Final apart from the prototype URL | Claude artifact "Précis — Media.net APM Case Deck" (Slides type), https://claude.ai/artifact/Nb64DBoCCQo4f5JzF5E83X. Shree can re-upload or share it into the new account. |
| **Hosted prototype** | Live | **https://precis-brief.vercel.app** |

Deck (30 Nov, peer review): plain single-line titles, no subheadings (submission has no speaker notes), solutions rated H/M/L on Reach, Impact, Effort; Overall = R × I ÷ E (H=3, M=2, L=1): 4+ = MVP, 2–3.9 = Phase 2, under 2 = Phase 3; pain points show Scope + Severity columns with a 1–5 scale; mock-ups are live prototype screenshots in matching phone frames, big-event opt-in section on slide 03, prototype URL filled in.

### Deck structure (for reference)
- Cover: logo, Précis, tagline, case topic, name lines, prototype URL placeholder
- 01 Problem & users: market KPIs; personas Meera Iyer (COO, EV parts maker, Bengaluru) and James Tan (PM, Asia equities fund, Singapore) are MVP; Camila Souza and Oliver Hughes come later
- 02 Pain points & MVP: severity × scope chart, pain table, RICE table S1–S15. MVP = S1–S7
- 03 How it works: nightly shared pipeline (Ingest → Triage → Storyline → Writer → Critic → ~150 stories), per-user Editor at 7:00, Catch me up; summarization logic (5 rules), 3 filter layers, delivery (email primary, WhatsApp opt-in)
- 04 Mock-ups & cost: 3 phone mock-ups, system architecture, cost per brief ≈ ₹3.0 / $0.05 base, ₹7.6 / $0.13 high (licensed feed for all users; India rates + global $ columns)
- 05 Metrics: North Star = number of executives who open 4+ briefs and act on 1+ story in a week (40 in beta by W8 → 400 at launch +3 months); negative metrics panel; contextual ads box moved to slide 03
- 06 Evals: golden set, error codes
- 07 Rollout: 12-week Gantt, gates, A/B tests, **8-row risk table** (copyright → paid licensed API, feed limits, invented numbers, wire copies, story moves after 7:00, WhatsApp 1,024-character cap, wrong ranking, run fails/time zones), prototype panel

### Solutions and phases (deck slide 02)
| # | Solution | Phase |
|---|---|---|
| S1 | Reading budget (2/5/10 min) | MVP |
| S2 | Story clustering: one story, not 20 | MVP |
| S3 | Onboarding: just company + role | MVP |
| S4 | Ranked for you, reason on each | MVP |
| S5 | Every line cited + trust label | MVP |
| S6 | "What changed" + backstory on tap | MVP |
| S7 | WhatsApp: 6 stories + why-you line, tap for detail | MVP |
| S8 | One-tap forward + source link | Phase 2 (built as preview) |
| S9 | Outlet controls | Phase 2 |
| S10 | Sponsored card | Phase 2 |
| S11 | Ask Précis | Phase 2 (built as preview) |
| S12–S15 | Urgent alerts, audio, premium sources, regional language | Phase 3 |

---

## 2. Where everything is set up

| Piece | Where | Notes |
|---|---|---|
| Code | **GitHub `Shree112/precis`** (public) | Branch `main` |
| Local copy | `C:\Users\ahuja\Desktop\precis` on Shree's laptop | Pushes are done from here in PowerShell (`git push`); Shree's Windows git has the GitHub login |
| Hosting | **Vercel**, team "Optima" (Hobby), project `precis-brief` | Auto-deploys on every push to `main`. Function region: **syd1** (next to the DB) |
| Database + auth | **Supabase**, org "Shree112's Org", project `precis` (ref `tmknuklhcifzrcuvbstf`, region ap-southeast-2 Sydney) | URL `https://tmknuklhcifzrcuvbstf.supabase.co`. Schema in `supabase/schema.sql` already run. **Email confirmation is OFF** so sign-up is instant |
| News pipeline | GitHub Actions workflow **"Build replay"** (`.github/workflows/replay.yml`), run by hand | Pulls news, runs the agents, commits `data/replay/*.json`, which redeploys Vercel. About 15–17 min |
| Email sender | New Gmail created for Précis (address and app password in Vercel env) | Used by "Send to my inbox" |

### Secrets (names only; values are never stored in files or chat)
- **GitHub Actions secrets:** `NEWSAPI_AI_KEY`, `WORLDNEWS_API_KEY`, `GUARDIAN_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`
- **Vercel env (Production):** `NEXT_PUBLIC_SITE_URL` (= https://precis-brief.vercel.app), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the publishable key, set as Config), `GEMINI_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`. Optional, not yet added: `GROQ_API_KEY` (fallback for Ask and onboarding)

---

## 3. Architecture

**Stack:** Next.js 16 (App Router, TypeScript, plain CSS) on Vercel · Supabase (Auth + Postgres with RLS) · Gemini free tier with Groq fallback · GitHub Actions for the nightly-style pipeline.

**Data is a hard-coded two-day replay**, not a live nightly run. Brief dates are **Thu 26 Nov and Fri 27 Nov 2026**; a brief dated D covers news published on D-1. Interview line: *"Free developer API tiers only allow a replay; production runs the same pipeline nightly on a paid licensed feed."*

### News sources (free developer tiers)
- **NewsAPI.ai (Event Registry)**: main source, full text plus event clusters; India business, Singapore business, EV/auto parts queries. One-time 2,000 free tokens; a run uses about 18
- **World News API**: 300+ Indian sources, full text; 50 points/day (1 point + 0.01 per article)
- **Guardian Open Platform**: global business, full text
- RBI / SEBI press-release RSS (primary sources; often returns 0)
- Full text is used only inside the run. The repo stores **our summaries plus each source's headline, ~220-character snippet and link**. Raw articles and model answers sit in the repo's private Actions cache (7 days) so reruns are cheap.

### Pipeline (`scripts/pull.mjs` → `scripts/build-replay.mjs`)
1. **Ingest (code):** dedupe; a code filter drops sport, entertainment and galleries plus paid market-research press releases ("X market to reach $Y by 2032")
2. **Pre-cluster (code):** same event id, or near-identical headline
3. **Triage agent** (Gemini Flash-Lite): keep or drop, topics, entities, importance
4. **Storyline agent:** merges clusters into stories across both days (threads, which enable "What changed")
5. **Shared pool (code):** about 45 biggest stories per day + 15 best matches per sample reader + earlier-day thread partners ≈ 60/day (production would write ~150)
6. **Writer agent** (newest Gemini Flash), 6 stories per call: facts with source ids → summary sentences citing fact ids → headline, backstory, developing flag, whatChanged
7. **Critic agent** (Groq, a different model family): checks every fact. **Code** drops any sentence whose numbers aren't in its cited sources. **Trust label in code:** Confirmed = 2+ independent sources (wire copies count once), Reported = 1, Developing = flagged
8. **Editor agent** per sample reader: code scores the pool, the Editor reranks the top 20, picks 6 with a why-you line and tag; storylines the reader already saw with nothing new are skipped
- Each role is pinned to one model where possible. Every story records `models: {writer, critic}`, and `meta.json` holds eval counts (facts, facts rejected, sentences dropped by critic and by number check, stories dropped) plus model usage by role.
- Models are discovered at runtime (lists from the Gemini and Groq APIs). Free-tier reality (Nov 2026): Pro models have no free quota; Flash models allow ~5 RPM / 20 RPD; Flash-Lite ~15 RPM / 500 RPD; Groq free has low tokens-per-minute, so the Critic spreads across Groq models (recorded per story).

**Latest run (#6, 29 Nov):** ~930 articles/day read, 535 dropped by the code filter, ~124–147 stories/day, 103 written, 403 of 415 facts confirmed. The 535 drops are **openpr.com press releases**: the cached raw pull was made when NewsAPI.ai was still asked for `dataType: ['news','pr']`. The old "433 stories" count was inflated by that spam, so the filter is right. `pull.mjs` now asks for news only, but the cache still holds the old pull. **Fix:** run "Build replay" with the new `refetch` input set to `newsapi`, which pulls NewsAPI.ai again (news only, ~18 tokens) and should give ~800 real articles/day.

### Design (29 Nov)
- DM Sans + Media.net palette (darkest #0f0f10, purple #4225a6 / #9b7eff, razzmatazz #d51254, titan white, magnolia), used sparingly.
- **Paper** (light) is the default; **Midnight** (dark) via the moon/sun toggle in every header (`components/theme-toggle.tsx`, remembered in localStorage; `?theme=dark|paper` also works). Both are CSS variable sets in `app/globals.css`.
- Email (`lib/email.ts`) is a light consultancy-briefing layout: dark masthead, "Good morning", short intro, Editor's choice, Also today, sign-off.
- Signed-out landing `/`: hero + Continue with Google, live funnel, 30-second self-playing walkthrough (`components/walkthrough.tsx`), sample readers (`components/samples.tsx`), real email + WhatsApp previews, six agents, CTA. `/privacy` page.

### 29 Nov late: onboarding, geography, USPs
- Onboarding asks only designation + company; the agent infers company type (`/api/draft-profile` returns `companyType`). Location is detected from Vercel IP headers (`x-vercel-ip-country/city`) and shown on the review step with **News from: {country} first / Across Asia / Global** (`lib/geo.ts`). Profiles have `location`, `country`, `coverage` (columns added in Supabase).
- Ranking: `geoScore` (story markets from text + outlet domains) and `SECTOR_WORDS` keyword matching so new sectors (Advertising, Media, Internet, AI, Startups, Retail, Real estate, Aviation) work before the pipeline re-tags. The pipeline's Triage topic list was extended too.
- Google sign-in no longer saves stale onboarding drafts (`/auth/finish?save=1` only from "Save my brief"); new users without a profile go to onboarding with a "Welcome, {first name}".
- Landing: "Why Précis" grid of S1–S7 + S11/S8 previews, Ask Précis showcase, "Never read the same story twice" (real James update), walkthrough now 7 chapters incl. Ask and next-morning update.
- Logo: `components/logo.tsx` (lines narrowing to a pink dot), `app/icon.svg`, `app/apple-icon.png`, `public/mark-96.png` (email). WhatsApp: realistic iPhone mock-up `components/whatsapp-phone.tsx`.
- Model names are no longer shown to users (kept in data and the deck).

### 30 Nov: speed, Ask agent, trial brief, WhatsApp sending
- **Loading screens** on every route (`app/loading.tsx`, `app/me/loading.tsx`, `app/try/loading.tsx`, brief and story) so a click never lands on a blank page. LLM calls are capped (`complete(..., { timeoutMs, budgetMs })`; Editor 7s/10s) and fall back to code ranking. `currentUser` is cached per request. The Editor now stores 10 picks so 2/5/10 views all work.
- **Ask Précis is an agent with RAG** (`app/api/ask/route.ts`, `lib/retrieve.ts`): plan (LLM writes 2-3 search queries + decides if general background is needed) → BM25 retrieval over every story and source in the replay + this story's sources + earlier storyline → cited JSON answer with follow-ups. Streams NDJSON steps; the UI shows the steps, clickable [n] citations, a sources list and follow-up chips, and keeps a short conversation.
- **Trial brief without sign-in** (`/try`, `lib/guest.ts`): onboarding's "show my brief now" stores the profile in a `precis_guest` cookie + localStorage only; briefs are built and cached in memory; "Save with Google / Use email" saves it via `/auth/finish?save=1`.
- **WhatsApp sending** (`lib/whatsapp-send.ts`, `/api/send-whatsapp`, button on `/me/whatsapp`): WhatsApp Cloud API. Env `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, optional `WHATSAPP_TEMPLATE` (+`WHATSAPP_TEMPLATE_LANG`). Profiles have `whatsapp_number` (column added). Needs Meta setup (see §5).
- **Daily 7:00 IST delivery** (`app/api/cron/daily`, `vercel.json` cron `30 1 * * *`): emails every reader and WhatsApps opted-in readers with a number. Needs Vercel env `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` (service client in `lib/supabase/admin.ts`, used only by the job). Replays the latest day.
- Meta: Shree's own Facebook account has a 5-year-old advertising restriction (can't create a business portfolio), so WhatsApp is being set up on a second, unrestricted account.
- Landing: plain feature names (no S-numbers), nav highlights the section you're in and flashes the one you jump to, back-to-top button; primary button no longer turns white on hover/press in Paper.

### Google sign-in (29 Nov)
- Code: `components/google.tsx` (Supabase `signInWithOAuth`), `app/auth/callback/route.ts` (code → session), `app/auth/finish/page.tsx` (saves an onboarding draft, then /me).
- Google Cloud project **Precis** (`precis-516217`, Shree's Google account): Web OAuth client with redirect URI `https://tmknuklhcifzrcuvbstf.supabase.co/auth/v1/callback`; consent screen External, **In production**; home page, /privacy and authorized domains set.
- Supabase: Google provider on (client ID + secret), Site URL `https://precis-brief.vercel.app`, redirect allow list `https://precis-brief.vercel.app/**`.
- Google's chooser says "continue to tmknuklhcifzrcuvbstf.supabase.co"; showing "Précis" there needs a Supabase custom domain (paid).

### App features (live)
- **Home:** funnel numbers (articles → stories → written and fact-checked → 6), "Six agents, one brief" strip, CTA to AI-assisted setup, sample readers
- **Sample readers** `/brief/meera`, `/brief/james`: day switch, 2/5/10 budget, cards with trust label, tag, ✦ why-you, What changed / incremental updates, Useful / Not for me
- **Story page** `/s/[id]`: cited summary [1][2], "What changed" / "New since you read it", "What you already read", backstory, sources (primary, wire copy, may need subscription), Read original, Forward on WhatsApp (Phase 2 preview, wa.me link), **Ask Précis AI** (Phase 2 preview; live Gemini, answers only from sources)
- **WhatsApp view:** one 7:00 template message, 6 stories + trust + why-you + short link, live count against the **1,024-character** limit; sending is mocked
- **Email view:** real HTML; "Send to my inbox" via Gmail SMTP (3 per address, 40 per day)
- **AI-assisted onboarding** `/onboarding`, **open without sign-up**: example roles, live agent steps, the agent drafts sectors (from a fixed topic list), watchlist, news types and budget with a note; the user toggles; "create my account" saves the draft through sign-up
- **Login** `/login`: email + password (Supabase)
- **My brief** `/me`: Editor builds the reader's brief **day by day** from the real pool, with incremental updates against their own Thursday brief; budget switch; **learning from taps** ("From your taps: more X, less Y", "Re-pick with my feedback"); own email view and send, own WhatsApp view; Profile; Sign out
- **About** `/about`: real vs mocked table, quality-check numbers from the run, edge cases
- Short WhatsApp links `/w/m21` (Meera, day 2, story 1)

### Database (Supabase, RLS: own rows only)
- `profiles` (designation, company_type, company_name, sectors[], watchlist[], news_types[], budget_min, whatsapp_opt_in, agent_note)
- `user_briefs` (user_id, day, items jsonb, editor_model)
- `feedback` (story_id, persona_id, user_id, vote)

---

## 4. How to work on it

- **Change code:** edit, `npm run build` to check, commit, push to `main` → Vercel deploys.
  - Claude's cloud session couldn't push to this repo directly. Code went to the laptop as a git bundle and Shree ran `git push`.
  - Installing the Claude GitHub app on `Shree112/precis` (https://github.com/apps/claude/installations/select_target → Only select repositories) would let Claude push directly.
- **Refresh the news:** GitHub → Actions → "Build replay" → Run workflow (default days `2026-11-26,2026-11-27`). It commits `data/replay/*.json` (Vercel redeploys). The run refuses to overwrite with an empty or broken result. **If you run it, the bot commit lands on `main`, so pull before pushing other work.**
- **Offline pipeline test:** `MOCK_LLM=1 node scripts/build-replay.mjs` (needs `.cache/raw`).
- Personas for the real pipeline: `scripts/personas.json`. Sample (made-up) data is gone; `data/replay` now holds real news.

---

## 5. What's left (in order)

1. Done: MVP-gap work and filter pushed; run #6 succeeded (29 Nov).
2. **Push the `refetch` commit**, then run "Build replay" with `refetch = newsapi` to replace the press-release-heavy cached pull with real news. Check `data/replay/meta.json` (articles per feed, filteredByCode should be small, stories/day). Run after 13:30 IST if possible, when Gemini's daily quota resets.
3. **End-to-end test on the live site as a real user** (now also via Continue with Google): /onboarding → draft → adjust → create account → /me Thu → tap Useful / Not for me → /me Fri (updates + "From your taps") → story page Ask → /me/email "Send to my inbox" → /me/whatsapp.
4. Put **https://precis-brief.vercel.app** into the deck's two `[prototype URL]` placeholders.
5. **WhatsApp Cloud API setup (Meta):** developer app with WhatsApp, test number, add Shree's number as a recipient, token + phone number ID into Vercel env, optional approved template `precis_brief` (body: {{1}} name, {{2}} date, {{3}}-{{8}} one line per story).
6. Optional: add `GROQ_API_KEY` to Vercel (Ask and onboarding fallback when Gemini is busy).
6. Optional polish: geography filter in onboarding; North Star event logging (opens, forwards, asks) to show the metric; outlet block (S9, Phase 2).

### Interview talking points already prepared
- Free tiers → replay; production = paid feed, same pipeline, about 10–15 min a night, then about 5–10 s per reader for the Editor
- 1,000 articles → ~800 groups → ~430 business → ~350 stories → ~150 written (60 in the prototype because Flash allows 20 calls a day) → 6 per reader
- One model per role per run + model recorded on every story = clean evals; the Critic is a different model family; code checks numbers
- WhatsApp: one template message (1,024-character cap) with 6 stories + why-you lines; no tap needed; the full brief is on the web
- Value before sign-up: AI drafts your profile before you create an account (reduces friction)
- Incremental updates: a storyline already in your brief shows only what's new; unchanged ones aren't repeated
