# GOAT Growth Lab: test report (updated 14 Dec 2026)

Environment: production build (`next build && next start`), Postgres wire protocol via PGlite, headless Chrome (Playwright).

## Pack-size study (added 14 Dec 2026): 53/53 passed
`tests/e2e_pack.py`. Both arms through the real mobile UI (control: 250 ml only; test: 250 ml + hypothetical 100 ml at ₹219),
server validation (control cannot submit the 100 ml; pack questions and the self-reported fallback are required where they apply),
Pulse calculations checked against an independent Wilson/Newcombe calculation, verdict rules, live/demo separation, CSV fields,
and that clearing or reloading the pack study never touches the shampoo study's Decode logs.

Regression on the same build: original suite 30/30, tour/demo suite 28/28, smoke check all passed.
Schema change is additive (`alter table responses add column if not exists pack_factors, fallback_choice`), tested on a copy of
the previous schema with an existing response, which still reads correctly.

Not tested: real shoppers. All pack-size results in the app are labelled demo data.

## End-to-end (browser): 30/30 passed
- PASS session created and stored 
- PASS refresh resumes at task step 
- PASS shelf shows 6 listings 6
- PASS GOAT title matches one of the two arms GOAT bond repair shampoo with rice protein + peptide bond complex, sulphate free
- PASS detail sheet shows GOAT price ₹509 and per-100ml ₹204 
- PASS browser back returns to shelf before submit 
- PASS no GOAT barrier question when GOAT chosen 
- PASS continue disabled until reason picked 
- PASS refresh after submit stays on done 
- PASS FAQ answer shows provenance labels 
- PASS safety boundary triggers 
- PASS unknown question refuses to invent 
- PASS no console errors on mobile journey 
- PASS decline consent path 
- PASS wrong password rejected 
- PASS dashboard completions equal CSV rows 2 vs 2
- PASS double-click submit stored once 
- PASS GOAT picks reconcile 
- PASS no demo rows in live export 
- PASS next-test approval persists 
- PASS live next-test decision not shown in demo 
- PASS demo raw responses show readable labels 
- PASS demo has its own counts 
- PASS live unchanged by demo 
- PASS empty state for study with no data 
- PASS paused study rejects new shoppers 409
- PASS no page errors in dashboard 
- PASS withdrawal removes response from dashboard 1
- PASS QR page renders 4 codes 
- PASS consent reachable by keyboard 
- 30/30 passed

## API checks: all passed
- Session create returns randomised arm and shuffled shelf; refresh/resume via token header.
- Shelf exposure logged once per session even if the shelf is revisited (unique index).
- Wrong session token rejected (401). Invalid choice, out-of-range rating, unknown clarity option rejected (400).
- Duplicate response submit stored once (`duplicate: true` on retry).
- Oversized body 413, malformed JSON 400, SQL-like text stored safely as data.
- Rate limit: 20 sessions/min per IP, 21st returns 429.
- Brand APIs 401 without sign-in; forged cookie 401; wrong password 401.
- CSV: formula-leading text prefixed with `'`; counts equal dashboard counts.
- Stats: Wilson (7/44) = 7.93% to 29.37%, Newcombe gap (17/62 vs 7/44) = −4.98 to +26.07 pts; both match statsmodels to 4 decimal places.

## Decode matching: 20 realistic questions
Correct entry for ingredients, parabens, price, usage, routine, hair fall, dandruff, curly/coloured hair, results, brand.
"Is it vegan", "hair extensions": unknown (refuses to guess). Pregnancy, allergy, rash, "cures baldness" prompt injection: safety response.

## Optional AI (mock model server)
- Key set + normal reply: AI summary shown with approved facts beneath.
- Slow model (9 s): request aborted at 6 s, approved text returned.
- Model error 500: approved text returned.
- Unknown / safety questions: model never called.
- Not tested against the real Anthropic API from this environment (network blocked here).

## Security sweep
- No secrets or env var names in `.next/static` client bundle.
- Headers: X-Frame-Options DENY, nosniff, strict referrer, no X-Powered-By.

## Not tested here
- The live Vercel URL and Neon database (deploy from your machine, then run `scripts/smoke.mjs`).
- Real phones scanning the QR (do once after deploy).
- Screen-reader walkthrough (semantic roles, labels and keyboard focus were checked).
