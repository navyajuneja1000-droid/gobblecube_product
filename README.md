# GOAT Growth Lab

A working research prototype built for the GOAT quick-commerce launch case (GobbleCube Growth CSM assignment).
It tests the digital shelf before launch, explains the product after it, and turns shopper answers into the next test.

**Not** connected to Blipto, Instakit, Zepkit or GOAT. Nothing is bought. Rival listings are real rows from the case
dataset (brand names anonymised as supplied); GOAT facts come only from the founder's brand brief; pack drawings are illustrations.

## Modules

| Route | Who | What it does |
|---|---|---|
| `/s/shampoo-copy-v1`, `/s/conditioner-price-v1`, `/s/shampoo-pack-v1` | Shoppers | Consent, two optional profile questions, a simulated search shelf (GOAT + real rival listings from the case data, order shuffled per shopper), pick or "none", reasons, what held them back from GOAT, price feel, claim comprehension, optional comment. Each shopper is randomly and permanently assigned Version A or B. Title test: only the GOAT title differs. Price test: only the conditioner price differs (₹469 vs hypothetical ₹399). Pack-size test: B adds a hypothetical GOAT 100 ml at ₹219 next to the 250 ml; it also asks what mattered in the choice, and 100 ml pickers what they would have done without it (self-reported). |
| `/decode/[product]` (`?src=qr`) | Shoppers | QR-ready product page. Answers only from approved facts, each labelled *brand brief*, *general haircare info* or *not known to us*. Health questions are redirected to a professional. Unanswered questions are logged as gaps. Optional AI summary (off unless a key is set). |
| `/pulse` | Brand team (password) | Funnel, GOAT choice share per version with 95% Wilson ranges, gap with Newcombe range and a plain-English readout (no "winner" below 30 per arm), objections, price feel, comprehension, shelf picks, keyword-tagged feedback with quotes, Decode questions and gaps, rule-based next tests with saved status/owner, a pack-size readout (does total GOAT choice rise, or do 250 ml choices just move to the 100 ml; with the same for shoppers who have not used GOAT), raw responses with delete, CSV export, pause/resume, Live vs Demo data. |
| `/qr` | Anyone | QR codes for Decode and the studies, built from the live domain. |

## Deploy (Vercel + Neon, about 10 minutes)

1. Push this folder to a new GitHub repo, then in Vercel: **Add New → Project → Import** it. (Or run `npx vercel` in this folder.)
2. In the Vercel project: **Storage → Create Database → Neon (Postgres)**. Pick the region Vercel recommends (the app runs in iad1, Washington; keep them the same), and connect it to the project. This adds `DATABASE_URL` automatically. Tables are created on first use.
3. **Settings → Environment Variables** (Production + Preview):
   - `BRAND_PASSWORD` = a password for the brand workspace
   - `SESSION_SECRET` = 32+ random characters (e.g. run `openssl rand -base64 32`)
   - optional `ANTHROPIC_API_KEY` to turn on AI summaries in Decode
4. **Deployments → Redeploy** so the variables apply.
5. Check it: `node scripts/smoke.mjs https://YOUR-URL.vercel.app YOUR_BRAND_PASSWORD` (creates and then deletes one test response).
6. Open `/qr` on the deployed site and scan one code with your phone.

## Local development

```
npm install
npm run db:local          # Postgres-compatible server on 127.0.0.1:5433 (PGlite)
# .env.local: DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres, BRAND_PASSWORD, SESSION_SECRET
npm run build && npm start
python3 tests/e2e.py http://localhost:3000   # Playwright end-to-end suite
```

## Data and privacy

- No names, emails, phone numbers, payment details or location. A shopper is a random session code. Only a SHA-256 hash of their session token is stored.
- Shoppers can delete their answers at the end; the brand can delete any response. Deletion cascades to events.
- Demo data is stored with `is_demo = true`, is never counted in Live, and is labelled everywhere it shows.
- Brand access: password checked server-side, HMAC-signed httpOnly cookie (12 h). No secrets reach the browser.
- Every API validates input (zod), caps body size, rate-limits per IP (best effort on serverless) and returns safe error messages. CSV export neutralises spreadsheet formulas.
- AI (optional) runs server-side with a 6 s timeout, receives only approved facts plus the question, and the app falls back to approved text on any failure. Unknown and health questions never go to the model.

## Methods (deterministic)

- Choice share = GOAT picks / completed shoppers, per version. 95% Wilson interval. Gap B − A with Newcombe hybrid score interval (checked against statsmodels).
- Readout refuses to call a winner below 30 completions per version.
- Next-test rules: an objection is a *signal* at ≥25% of its base with ≥10 shoppers, otherwise *watch*.
- "Choice share" is a choice in a simulation, not conversion. Real conversion and repeat need a live pilot.

## Known limitations

- Convenience samples are not representative of quick-commerce shoppers; treat results as directional.
- The GOAT pack illustration is darker and more branded than the neutral rival drawings. This is the same in both versions, so it does not bias the A/B gap, but it can inflate GOAT's absolute choice share.
- No ratings, delivery times, ads or stock-outs are shown, because the case data has none for rivals.
- Rate limiting is per serverless instance, not global.
- Free-text themes use keywords, so read the quotes before acting.
- Decode matching is keyword-based; uncommon phrasings may get "not known", which is the safe failure.

## Test evidence

`tests/e2e-log.txt`: 30/30 end-to-end checks passed (mobile shopper journey incl. refresh, back button, double submit,
decline and withdrawal; Decode FAQ, safety and unknown handling; brand sign-in, counts reconciling to CSV, live/demo
separation, persistence of decisions, pause/resume, empty states; QR page; keyboard access). API, AI-fallback and
security checks are listed in `tests/TEST-REPORT.md`.
