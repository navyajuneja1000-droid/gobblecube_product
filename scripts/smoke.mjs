// Post-deploy check. Usage: node scripts/smoke.mjs https://your-app.vercel.app [brand-password]
// Creates one test shopper session, answers it, confirms it, then deletes it, so live data stays clean.
const base = (process.argv[2] || '').replace(/\/$/, '');
const pw = process.argv[3];
if (!base.startsWith('http')) { console.error('Give the deployed URL, e.g. node scripts/smoke.mjs https://goat-growth-lab.vercel.app'); process.exit(1); }
let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); if (!cond) failed++; };
const post = (p, body, headers = {}) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

for (const p of ['/', '/s/shampoo-copy-v1', '/s/conditioner-price-v1', '/s/shampoo-pack-v1', '/demo', '/pulse/demo', '/decode/bond-repair-shampoo', '/decode/bond-repair-conditioner', '/qr', '/privacy', '/pulse']) {
  const r = await fetch(base + p); check(`page ${p}`, r.ok, r.status);
}
check('unknown page gives 404', (await fetch(base + '/nope')).status === 404);
const s = await post('/api/session', { studyId: 'shampoo-copy-v1', consent: true, consentVersion: 'v1-2026-12-13' });
const sj = await s.json().catch(() => ({}));
check('database connected: shopper session created', s.status === 201, s.status === 503 ? '(DATABASE_URL missing?)' : s.status);
if (s.status === 201) {
  check('shelf has 6 listings incl. GOAT', sj.shelf?.length === 6 && sj.shelf.some((l) => l.isGoat));
  const r = await post('/api/response', { sessionId: sj.sessionId, token: sj.token, choice: 'none', goatBarriers: ['other'], valueRating: 3, clarity: 'unsure', feedback: 'smoke test' });
  check('response saved', r.ok, r.status);
  const w = await post('/api/withdraw', { sessionId: sj.sessionId, token: sj.token });
  check('test response deleted again', w.ok, w.status);
}
const d = await post('/api/decode/ask', { product: 'bond-repair-shampoo', question: 'is it sulphate free?' });
const dj = await d.json().catch(() => ({}));
check('Decode answers from approved facts', d.ok && dj.kind === 'answer', dj.ai ? '(AI summary on)' : '(AI off: approved text only)');
check('brand data locked without sign-in', (await fetch(base + '/api/pulse/data?study=shampoo-copy-v1')).status === 401);
if (pw) {
  const l = await post('/api/pulse/login', { password: pw });
  check('brand sign-in works', l.ok, l.status);
  const cookie = (l.headers.get('set-cookie') || '').split(';')[0];
  const pd = await fetch(base + '/api/pulse/data?study=shampoo-copy-v1', { headers: { cookie } });
  check('dashboard data loads', pd.ok, pd.status);
}
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
