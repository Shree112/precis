# Précis: handoff and project context

Read this first. It records everything built so far for Shree's **Media.net APM case study** (Topic 2: "Summarize 1,000+ daily news articles for executives using GPT; define summarization logic, filters and delivery format"), where everything lives, and what is left.

Last updated: Mon 30 Nov 2026, 16:15 IST. **Start with §0 (latest session), then §5 (what's left).**

---

## 0. Latest session (30 Nov, 15:00–16:15 IST): what changed and where things stand

Everything below is committed and pushed (`4944a8b` "Sectors, any delivery time with time zone, compact Why Précis, bylines, Thursday-first brief, phone fixes") and live on Vercel. Local folder was clean after the push.

**1. More sectors (onboarding + ranking).** `lib/topics.ts` `SECTORS` now has 30 industries. Added: Metals & mining, Chemicals, Agriculture, Fintech, Insurance, Shipping & ports, Travel & hospitality, Healthcare, Defence. Each has a word list in `SECTOR_WORDS`, so they rank without changing the pipeline's Triage tags. Free-text "Other" sector was discussed and **dropped on purpose** (the replay pool is ~60 stories/day, so a niche custom sector would show a thin brief in a demo); it is a possible Phase 2 interview line only.
- Sector and news-type matching is now **whole-word** (`norm()` + `hasWord()` in `lib/topics.ts`, used by `scoreFor`/`inSector` in `lib/editor.ts`). Before, "rice" matched "price", "port" matched "report"/"exports", "LIC" matched "public". A word ending in a space or hyphen means whole word only; otherwise it matches a word start (stems like "advertis").
- `/api/profile` accepts `SECTORS ∪ TOPICS`. `/api/draft-profile` fallback rules cover the new sectors (insurance, metals/steel, chemicals, agri, defence, hotels/travel, shipping/ports).
- In the current replay, Healthcare, Chemicals, Insurance and Pharma have 0 stories; a reader who picks only those still gets a full brief from other signals.

**2. Delivery time: any time + time zone.** New `lib/zones.ts`: ~28 IANA zones labelled by GMT offset ("GMT+5:30 · India"), `canonicalZone()` (Chrome reports `Asia/Calcutta`; mapped to `Asia/Kolkata`), `timeLabel()` ("7:30 pm"), `validTime()` (HH:MM). Onboarding has its own "Delivery time" card: time zone select (left, defaults to the device zone, marked "(this device)") + native time input (any time, 5-min steps) + quick picks 6/7/8/9 am. Stacks into one column under 460 px. `DELIVERY_TIMES` was removed. `/me` header shows "7:00 am GMT+5:30"; emails show the 12-hour time.
- `/api/cron/daily` `dueNow()` now handles slots near midnight (a 23:45 slot checked at 00:15 counts as yesterday's slot, so no miss and no double send). Tested.

**3. Landing "Why Précis" redesign (option B chosen).** `FEATURES` replaced by `WHY` in `app/page.tsx`: 9 small tiles, each with a marker ("2 · 5 · 10", "20 → 1", "30 sec", "6 + why", "[1] [2]", "Δ", "7:00", "Ask", "1 tap"), title and one line; no "Précis AI" badges; S11 Ask and S8 Forward carry a small "Preview" tag. Desktop/tablet: 3 per row. **Phones (≤760 px): compact list** (marker left, title + line right, thin rules, no boxes, ~775 px for all nine). Shree tried a 2×2 + "See all 9" variant and chose the compact list instead. CSS: `.whyTiles` in `app/globals.css`. Old `.features` CSS is unused but left in.

**4. Author bylines.** `Source.author?` in `lib/types.ts`. `scripts/pull.mjs` `authorOf()` reads NewsAPI.ai `authors[]`, World News API `authors`/`author`, Guardian `fields.byline` (added `byline` to show-fields); drops emails/links/junk, max two names. `scripts/build-replay.mjs` carries `author` into each source. `byline(story)` in `lib/data.ts` picks the first non-filing source with an author and counts the other outlets. Shown as "Mint · By Priya Sharma · +3 more outlets" under each headline on brief cards (`<Byline>` in `components/ui.tsx`; sample, `/me`, `/try`), in the email (`lib/email.ts`), and "By …" next to each source on the story page. Until the replay is rebuilt, cards show outlet + count only.
- **Build replay run #7** was started from Chrome at ~16:08 IST with `refetch = newsapi,worldnews,guardian` (re-pulls with authors and replaces the openpr.com press-release-heavy NewsAPI.ai cache). About 15 min; it commits `data/replay/*.json` to `main`. **Check it:** green run, `data/replay/meta.json` intake (~800 real articles/day expected, far fewer `filteredByCode`), how many sources have `author`, and that sample briefs still have 6 stories. Then `git pull` locally before any new push. If it failed (Gemini free-tier quota), re-run with empty `refetch` the next day after 13:30 IST.

**5. Brief pages open on Thursday; day switch moved.** `pickDay(day, fallback)` + `firstDay` in `lib/data.ts`. `/me`, `/me/email`, `/me/whatsapp`, `/try`, `/brief/[persona]` default to **Thu 26 Nov** so readers see Thursday, then Friday's "what changed". The Thu/Fri switch moved out of the header into `<DaySwitch>` (`components/ui.tsx`), placed just above the 2/5/10-minute buttons, with "Then open Fri, 27 Nov: stories you've seen show only what changed." `MeNav` keeps the day switch only on the Email and WhatsApp views; `TopBar` has `dayInHeader={false}` on sample briefs. Landing links to sample briefs still pass the latest day explicitly.

**6. Phone and screen-size fixes.** Checked every page (landing, onboarding both steps, sample briefs, story pages, trial brief, email, WhatsApp, login, about, privacy) at 320, 360, 390, 414, 768, 1024, 1280, 1440 px in Paper and Midnight with a Playwright script that flags any element past the screen edge, even inside clipped containers: 0 issues. `/me` not checked (needs a login; same card styles). Fixes made:
- Hero badge ("Précis AI · for business leaders, wherever you are") was cut off on phones; now a two-line capsule under 560 px (`.ai.heroBadge`, the second line is a `<b>`).
- Gradient headline words (`h1/h2 em`) clipped their last letter ("every story" lost the y's tail); now padded.
- `.ai` badges have `max-width: 100%` and wrap under 380 px (the story page "Written and fact-checked by Précis AI" overflowed at 320).
- Sample-brief header keeps reader + theme on one line from 371 to 760 px.

**7. WhatsApp status (checked 15:20 IST in WhatsApp Manager, Précis account).** `precis_brief` and `precis_brief_short`: still **In review**. `hello_world` (Meta sample): **Active**. Idea not yet done: send `hello_world` from the Précis number to test token, phone ID, balance and delivery before the real templates are approved.

**8. Email lands in spam (diagnosed, not fixed).** Cause is sender reputation, not content: a brand-new Gmail sending via SMTP, and every link points to the shared `vercel.app` domain. Headers are already right (plain-text part, List-Unsubscribe, Reply-To, inline logo). Options put to Shree, **no decision yet**: (a) recipients mark "Not spam" / add to contacts; (b) a note after sign-up and after "Send to my inbox": "Your first brief may land in spam; mark it Not spam" (~10 min, free); (c) own domain (~₹100–800/yr) + Resend free plan with SPF/DKIM/DMARC (~1 hour; also gives the site a real address). Recommendation: (b) now; (c) only if a proper domain is wanted anyway.

**9. Working setup notes.**
- Claude in Chrome only connects when the extension is signed into the **same Claude account and organisation as the chat**. When it showed "connected" but Claude saw no browsers, that was the cause.
- How Claude worked this session: cloned the public repo in the cloud workspace, built and tested there (`next build`, Playwright screenshots), then wrote changed files into `C:\Users\ahuja\Desktop\precis` through the desktop-app folder link (`device_commit_files`); Shree pushed from PowerShell. The desktop-app Linux shell has no GitHub login, so it cannot push; git commands there that delete lock files also fail without delete permission.
- Next.js 16 `next build` writes an `AGENTS.md` into the repo root; it is not part of the project, don't commit it.

**Open decisions for Shree:** spam fix (b and/or c above); whether to drop the "Only what's new" / Delivery sections on phones to shorten the landing page (~7,600 px tall on a phone; Delivery ~1,300 px, Walkthrough ~1,200, Updates ~950).


---

## 1. The two deliverables

| Deliverable | Status | Where |
|---|---|---|
| **Case deck**: cover + 7 content slides (5–7 page limit) | Final (latest version `1796026013-bd59`) | Claude artifact "Précis — Media.net APM Case Deck" (Slides type), https://claude.ai/artifact/Nb64DBoCCQo4f5JzF5E83X. Shree can re-upload or share it into the new account. |
| **Hosted prototype** | Live | **https://precis-brief.vercel.app** |

Deck (30 Nov, peer review): plain single-line titles, no subheadings (submission has no speaker notes), solutions rated H/M/L on Reach, Impact, Effort; Overall = R × I ÷ E (H=3, M=2, L=1): 4+ = MVP, 2–3.9 = Phase 2, under 2 = Phase 3; pain points show Scope + Severity columns with a 1–5 scale; mock-ups are live prototype screenshots in matching phone frames, big-event opt-in section on slide 03, prototype URL filled in.

Deck changes on 30 Nov (voice-note peer review): 8 pain points (5 Must, 2 Should, 1 Could; regional language and audio dropped); 15 solutions; North Star stated as a count; AARRR funnel on slide 05 with negative and guardrail metrics (guardrail: "Cost: under ₹3 per brief"); ARPU discussed but only ad CTR kept for Revenue; India ₹ + global $ pricing; slide 03 flow boxes elaborated (Ingest 1,000 → ~800, Triage topic + IAB → 430 business, Storyline → ~350 unique, Writer top 150, Critic, Story pool 150 unique). **13:40:** slide 07 risk row "WhatsApp 1,024-character cap" mitigation = "6 one-liners; 3 with why-you lines at 2 min; rest on web"; slide 03 WhatsApp delivery line matches. Slide 07's prototype box still says "mocked: WhatsApp send": change it to real once a live WhatsApp send succeeds.
- Deck files are edited locally under `/mnt/user-data/outputs/artifacts/Nb64DBoCCQo4f5JzF5E83X/project/slides/*.html` (that copy only exists in the old session; in a new account read them with the artifact tools first), previewed with Playwright at 1920×1080, then published as a patch.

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
| S12 | Big-event section (opt-in) | Phase 2 |
| S13 | Off the clock: one hobby story | Phase 2 (greyed "coming soon" card in onboarding) |
| S14 | Urgent alerts, only if critical | Phase 3 |
| S15 | Premium sources via newsletters | Phase 3 |

The deck (v2, Media.net APM Case Deck PDF) is the source of truth for pain points (8) and solutions (15). The prototype follows it; do not add greyed-out features the deck does not list.

---

## 2. Where everything is set up

| Piece | Where | Notes |
|---|---|---|
| Code | **GitHub `Shree112/precis`** (public) | Branch `main` |
| Local copy | `C:\Users\ahuja\Desktop\precis` on Shree's laptop | Pushes are done from here in PowerShell (`git push`); Shree's Windows git has the GitHub login |
| Hosting | **Vercel**, team "Optima" (Hobby), project `precis-brief` | Auto-deploys on every push to `main`. Function region: **syd1** (next to the DB) |
| Database + auth | **Supabase**, org "Shree112's Org", project `precis` (ref `tmknuklhcifzrcuvbstf`, region ap-southeast-2 Sydney) | URL `https://tmknuklhcifzrcuvbstf.supabase.co`. Schema in `supabase/schema.sql` already run. **Email confirmation is OFF** so sign-up is instant |
| News pipeline | GitHub Actions workflow **"Build replay"** (`.github/workflows/replay.yml`), run by hand | Pulls news, runs the agents, commits `data/replay/*.json`, which redeploys Vercel. About 15–17 min |
| Email sender | New Gmail created for Précis (address and app password in Vercel env) | Used by "Send to my inbox" and daily delivery |
| Daily delivery | GitHub Actions workflow **"Deliver briefs"** (`.github/workflows/deliver.yml`, created by Shree on GitHub), every 30 min | Calls `/api/cron/daily` with `Bearer CRON_SECRET`; sends to readers whose chosen time has come. Vercel's daily cron (`vercel.json`) is a backstop |
| WhatsApp | **Meta** business portfolio "Précis" (business id `985827487557509`), set up on a second Facebook account (Shree's own has an old ad restriction). App **"Precis Brief"** (app id `2131146574648979`). WhatsApp Business Account **"Précis"** (WABA id `1697414345365326`), sender **+91 94511 96890**, phone number ID **`1383091664898726`**. Templates (Utility, English `en`): `precis_brief` (6 stories) and `precis_brief_short` (3 stories), both submitted 30 Nov, **in review**. ₹50 prepaid balance added. System user **precis-bot** (id `61596792252799`) has full access to the app and the Précis WABA; its 60-day token (generated 30 Nov, so expires ~29 Jan 2027) is in Vercel `WHATSAPP_TOKEN` | Old "Test Messaging Account" (test number +1 555-155-7398) still exists; not used |

### Secrets (names only; values are never stored in files or chat)
- **GitHub Actions secrets:** `NEWSAPI_AI_KEY`, `WORLDNEWS_API_KEY`, `GUARDIAN_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `CRON_SECRET` (same value as Vercel; used by deliver.yml)
- **Vercel env (Production):** `NEXT_PUBLIC_SITE_URL` (= https://precis-brief.vercel.app), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the publishable key, set as Config), `GEMINI_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `WHATSAPP_TOKEN` (precis-bot system-user token), `WHATSAPP_PHONE_ID` (= 1383091664898726), `WHATSAPP_TEMPLATE` (= precis_brief), `WHATSAPP_TEMPLATE_LANG` (= en). The short template name defaults to `<WHATSAPP_TEMPLATE>_short`; override with `WHATSAPP_TEMPLATE_SHORT`. Optional, not yet added: `GROQ_API_KEY` (fallback for Ask and onboarding). Vercel asks for an emailed code before editing a variable, so Shree does env edits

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
- Meta: Shree's own Facebook account has a 5-year-old advertising restriction (can't create a business portfolio), so WhatsApp is set up on a second, unrestricted account (see §2).

### 30 Nov afternoon: profile choices, delivery time, email and WhatsApp fixes
- **Sectors vs news types** (`lib/topics.ts`): `SECTORS` are industries only (EV, Auto, Auto parts, Batteries, Energy, Commodities, Banks, Semiconductors, Tech, AI, Internet, Advertising, Media, Logistics, Aviation, Telecom, Pharma, Consumer, Retail, Real estate, Infrastructure). Markets/Deals/Earnings moved to `NEWS_TYPES` (Deals, Earnings, Market moves, Economy, Policy, Regulation, Rates, Prices, IPOs, Funding, Filings, Leadership), matched in `lib/editor.ts` via `NEWS_TYPE_MATCH` (topics or words). `TOPICS` is unchanged for the pipeline. The draft agent (`/api/draft-profile`) picks 3–6 sectors and pre-ticks 4–6 news types by role; fallback rules per role.
- **Onboarding** (`components/onboarding.tsx`): examples without company names (COO · Auto components maker, Portfolio Manager · Asia equities fund, CFO · Consumer goods company, Head of Strategy · Fintech company, CEO · Logistics startup, Product Manager · Media.net); "Send it at [time] your time (zone)" picker (`DELIVERY_TIMES` 5:00–10:00, browser time zone); budget buttons "{n} min" + "N stories each morning" (fixed phone overflow); hobbies/entertainment "Off the clock" card greyed as Phase 2; existing users see "Your brief settings" + "Save and rebuild my brief". `/me` has an **"Edit my brief settings"** button and shows the reader's delivery time.
- **Per-user delivery time:** profiles have `delivery_time` (default '07:00'), `timezone` (default 'Asia/Kolkata'), `last_sent_on` (columns added in Supabase 30 Nov). `/api/cron/daily` sends when local time is 0–90 min past `delivery_time` and not yet sent today; `?force=1` sends to everyone (test: `curl -H "Authorization: Bearer $CRON_SECRET" "https://precis-brief.vercel.app/api/cron/daily?force=1"`).
- **Email** (`lib/email.ts`, `lib/mailer.ts`, `lib/mark.ts`): subject "Your Précis brief for {day}: {headline} and N more" (no em dashes anywhere); logo attached inline (cid) so it shows when Gmail blocks images; real plain-text part; `List-Unsubscribe` + Reply-To headers; working footer links; header shows the reader's delivery time. Both `/api/send-brief` and the cron use `sendMail`. Mail from a new Gmail can still land in spam at first: mark "Not spam" / add to contacts; production fix is an own domain with SPF/DKIM via a sending service.
- **WhatsApp fitted to the 1,024-character cap and the reading budget** (`lib/whatsapp.ts`): `buildWhatsApp` builds exactly the sent template text and its params. 5- and 10-min readers get **6 one-line stories** (~110 chars each: "1) Headline (Trust) link", why-you line only if it fits; ~935 chars total) via `precis_brief`; 2-min readers, or days with 3 stories or fewer, get **3 fuller stories with why-you lines** (~230 chars each; ~795 total) via `precis_brief_short`. No 10-story WhatsApp. `lib/whatsapp-send.ts` sends `{params, short, text}`; friendly error while a template is in review. Template bodies (fixed text 290 chars):
  - `precis_brief`: "Good morning {{1}}, here is your Précis brief for {{2}}. These are the six stories our editor picked for your role and watchlist today." + {{3}}…{{8}} each on its own paragraph + "Each story links to its sources. You can read the full brief, change your topics or delivery time, or stop these messages at precis-brief.vercel.app/me"
  - `precis_brief_short`: same with "three" and {{3}}…{{5}}.
- **Walkthrough** (`components/walkthrough.tsx`): step 4 (7:00 brief) uses compact cards (headline wraps to 2 lines on phones); step 7's WhatsApp bubble is capped and fades; `.film .scene` has `overflow: hidden`. Checked: no step overflows at 1490, 1280, 1024, 820, 600, 390 px.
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
- **WhatsApp view:** the exact template message (6 one-liners, or 3 fuller stories for 2-min readers), live count against the **1,024-character** limit; real sending via the Cloud API once templates are approved
- **Email view:** real HTML; "Send to my inbox" via Gmail SMTP (3 per address, 40 per day)
- **AI-assisted onboarding** `/onboarding`, **open without sign-up**: example roles, live agent steps, the agent drafts sectors (from a fixed topic list), watchlist, news types and budget with a note; the user toggles; "create my account" saves the draft through sign-up
- **Login** `/login`: email + password (Supabase)
- **My brief** `/me`: Editor builds the reader's brief **day by day** from the real pool, with incremental updates against their own Thursday brief; budget switch; **learning from taps** ("From your taps: more X, less Y", "Re-pick with my feedback"); own email view and send, own WhatsApp view; Profile; Sign out
- **About** `/about`: real vs mocked table, quality-check numbers from the run, edge cases
- Short WhatsApp links `/w/m21` (Meera, day 2, story 1)

### Database (Supabase, RLS: own rows only)
- `profiles` (designation, company_type, company_name, sectors[], watchlist[], news_types[], budget_min, whatsapp_opt_in, whatsapp_number, agent_note, location, country, coverage, delivery_time, timezone, last_sent_on)
- `user_briefs` (user_id, day, items jsonb, editor_model)
- `feedback` (story_id, persona_id, user_id, vote)

---

## 4. How to work on it

- **Change code:** edit, `npm run build` to check, commit, push to `main` → Vercel deploys.
  - Claude's cloud session couldn't push to this repo directly. Changed files were copied into `C:\Users\ahuja\Desktop\precis` through the desktop-app folder link, and Shree ran `git add -A; git commit; git pull --rebase; git push`. Files under `.github/` can't be written that way: create those on GitHub (Add file → Create new file).
  - Installing the Claude GitHub app on `Shree112/precis` (https://github.com/apps/claude/installations/select_target → Only select repositories) would let Claude push directly.
- **Refresh the news:** GitHub → Actions → "Build replay" → Run workflow (default days `2026-11-26,2026-11-27`). It commits `data/replay/*.json` (Vercel redeploys). The run refuses to overwrite with an empty or broken result. **If you run it, the bot commit lands on `main`, so pull before pushing other work.**
- **Offline pipeline test:** `MOCK_LLM=1 node scripts/build-replay.mjs` (needs `.cache/raw`).
- Personas for the real pipeline: `scripts/personas.json`. Sample (made-up) data is gone; `data/replay` now holds real news.

---

## 5. What's left (in order)

1. **WhatsApp go-live:** (still In review at 15:20 IST 30 Nov; `hello_world` is Active and can be used to test the send path now) wait for `precis_brief` and `precis_brief_short` to show **Active** (WhatsApp Manager → Message templates, Précis account). Then on the live site: Profile → turn on WhatsApp + enter a number → `/me/whatsapp` → Send. If it errors, read the message (common: template not approved, token lacks the Précis WABA, payment). Display name "Précis" may still be under review (messages still arrive, shown from the number).
2. When a WhatsApp send works: change slide 07's prototype box from "mocked: WhatsApp send" to say WhatsApp sending is real; optionally update `/about`'s real-vs-mocked table.
3. **End-to-end test as a new user:** /onboarding (check the 30 sectors, pre-ticked news types, time zone + any-time delivery picker) → create account → /me (Edit my brief settings) → Useful / Not for me → Fri → story Ask → /me/email "Send to my inbox" (check subject, logo, spam) → /me/whatsapp. Then test the scheduled job with the `?force=1` curl above, and check the "Deliver briefs" Action runs every 30 min.
4. **Check Build replay run #7** (started 16:08 IST 30 Nov, `refetch = newsapi,worldnews,guardian`): see §0 item 4. Then `git pull` locally. Update the deck's funnel numbers (slide 03) or the landing funnel if the new intake differs a lot.
5. Renew the WhatsApp token before ~29 Jan 2027 (System users → precis-bot → Generate token: app Precis Brief, whatsapp_business_messaging + whatsapp_business_management) and update Vercel.
6. **Spam:** decide between the in-app "check spam" note and an own domain + Resend (§0 item 8).
7. **`/about` is stale:** its real-vs-mocked table still says the scheduled email send is off (it is live via the "Deliver briefs" Action) and WhatsApp sending is not connected (code is live; only template approval is pending).
8. Optional: `GROQ_API_KEY` in Vercel; landing walkthrough still uses "COO · Sona BLW" for Meera's sample (company name); geography filter; North Star event logging; outlet block (S9).

### Interview talking points already prepared
- Free tiers → replay; production = paid feed, same pipeline, about 10–15 min a night, then about 5–10 s per reader for the Editor
- 1,000 articles → ~800 groups → ~430 business → ~350 stories → ~150 written (60 in the prototype because Flash allows 20 calls a day) → 6 per reader
- One model per role per run + model recorded on every story = clean evals; the Critic is a different model family; code checks numbers
- WhatsApp: one approved template message under the 1,024-character cap, fitted to the reading budget (6 one-liners, or 3 fuller stories with why-you lines for 2-min readers); no tap needed; the full brief is on the web
- Value before sign-up: AI drafts your profile before you create an account (reduces friction)
- Incremental updates: a storyline already in your brief shows only what's new; unchanged ones aren't repeated
