"""End-to-end checks for the pack-size study (shampoo-pack-v1): shopper flow in both arms, server validation,
Pulse calculations, demo/live separation and shared-Decode safety. Usage: python3 tests/e2e_pack.py [base_url] [brand_password]"""
import json, sys, math
from playwright.sync_api import sync_playwright

B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3100'
PW = sys.argv[2] if len(sys.argv) > 2 else 'goat-demo-pass'
SH = '/home/claude/shots/'
ST = 'shampoo-pack-v1'
log = []
def ok(n, c, d=''):
    log.append(('PASS' if c else 'FAIL', n, d)); print(('PASS' if c else 'FAIL'), n, d)

def call(pg, path, body=None):
    js = f"""fetch({json.dumps(path)}, {{method: {json.dumps('POST' if body is not None else 'GET')}, headers: {{'content-type':'application/json'}},
            body: {json.dumps(json.dumps(body)) if body is not None else 'undefined'}}}).then(async r => ({{s: r.status, j: await r.json().catch(() => null)}}))"""
    return pg.evaluate(js)

def wilson(x, n, z=1.96):
    p = x / n; d = 1 + z * z / n; c = p + z * z / (2 * n); m = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (c - m) / d, (c + m) / d

def newcombe(xa, na, xb, nb):
    la, ha = wilson(xa, na); lb, hb = wilson(xb, nb); pa, pb = xa / na, xb / nb; d = pb - pa
    return d - math.sqrt((pb - lb) ** 2 + (ha - pa) ** 2), d + math.sqrt((hb - pb) ** 2 + (pa - la) ** 2)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    errs = []

    # ---------- Shopper flow, both arms, through the real UI ----------
    seen = {}
    for attempt in range(10):
        if {'A', 'B'} <= set(seen): break
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        q = ctx.new_page()
        q.on('pageerror', lambda e: errs.append(str(e)))
        q.on('console', lambda m: errs.append(m.text) if m.type == 'error' and '401' not in m.text else None)
        q.goto(f'{B}/s/{ST}?demo=1'); q.click('text=I agree'); q.click('text=New to me'); q.click('button:has-text("Continue")')
        q.click('text=Open the app'); q.wait_for_selector('.shelf')
        tiles = q.locator('.tile').all_inner_texts()
        goat = [t for t in tiles if 'GOAT bond repair' in t]
        arm = 'B' if len(goat) == 2 else 'A'
        if arm in seen: ctx.close(); continue
        seen[arm] = True
        ok(f'arm {arm}: shelf has {"7" if arm == "A" else "8"} listings', len(tiles) == (7 if arm == 'A' else 8), str(len(tiles)))
        ok(f'arm {arm}: GOAT packs shown {"250 only" if arm == "A" else "250 + 100"}', (len(goat) == 1 and '250 ml' in goat[0]) if arm == 'A' else (any('100 ml' in g and '₹219' in g for g in goat) and any('250 ml' in g and '₹509' in g for g in goat)), ' | '.join(g.replace('\n', ' ') for g in goat))
        ok(f'arm {arm}: rival 100 ml (stMi1) present', any('stMi1' in t and '100 ml' in t for t in tiles))
        ok(f'arm {arm}: no hypothesis or study purpose shown to shopper', q.locator('text=hypothetical').count() == 0 and q.locator('text=test version').count() == 0)
        if arm == 'B':
            idx = [i for i, t in enumerate(tiles) if 'GOAT bond repair' in t and '100 ml' in t][0]
            q.locator('.tile').nth(idx).locator('.addbtn').click(); q.wait_for_selector('text=Why that one?')
            ok('B: fallback question shown to 100 ml picker', q.locator('#q-fallback').count() == 1)
            cont = q.locator('button:has-text("Continue")')
            q.click('text=Right pack size'); ok('B: continue blocked until factors and fallback answered', cont.is_disabled())
            q.click('text=The total price to pay'); ok('B: still blocked without fallback', cont.is_disabled())
            q.click('text=The GOAT 250 ml'); ok('B: continue enabled once answered', cont.is_enabled())
            q.click('text=None of these'); ok('B: "None of these" clears other factors', q.locator('button.choice[aria-pressed="true"]').count() == 2)
            q.click('text=The total price to pay')
        else:
            idx = [i for i, t in enumerate(tiles) if 'stMi1' in t and '100 ml' in t][0]
            q.locator('.tile').nth(idx).locator('.addbtn').click(); q.wait_for_selector('text=Why that one?')
            ok('A: no fallback question for non-GOAT pick', q.locator('#q-fallback').count() == 0)
            ok('A: GOAT barrier question shows one GOAT pack', q.locator('text=There was also a GOAT product').count() == 1)
            q.click('text=Right pack size'); q.click("text=Haven't heard of GOAT"); q.click('text=The pack size')
        q.click('button:has-text("Continue")'); q.wait_for_selector('text=About the GOAT listing')
        ok(f'arm {arm}: price question is about the 250 ml at ₹509', q.locator('#q-value').inner_text().find('₹509 for 250 ml') >= 0)
        q.click('text=Good value'); q.click('text=Damaged or weak hair'); q.click('button:has-text("Continue")')
        q.fill('#fb', f'pack test arm {arm}'); q.click('text=Submit answers'); q.wait_for_selector('text=Your answers are in')
        ok(f'arm {arm}: response submitted', True)
        q.screenshot(path=SH + f'pack_done_{arm}.png')
        ctx.close()
    ok('both arms reached through the UI', {'A', 'B'} <= set(seen), str(seen))

    # ---------- Server-side validation ----------
    v = br.new_context().new_page(); v.goto(B + '/privacy')
    def session():
        r = call(v, '/api/session', {'studyId': ST, 'consent': True, 'consentVersion': 'v1-2026-12-13', 'demo': True, 'familiarity': 'heard'})
        return r['j'], ('B' if sum(1 for l in r['j']['shelf'] if l['isGoat']) == 2 else 'A')
    base = {'choiceReasons': ['value'], 'valueRating': 3, 'clarity': 'damage'}
    sA = sB = None
    for _ in range(12):
        j, arm = session()
        if arm == 'A' and not sA: sA = j
        if arm == 'B' and not sB: sB = j
        if sA and sB: break
    r = call(v, '/api/response', {**base, 'sessionId': sA['sessionId'], 'token': sA['token'], 'choice': 'goat-bond-shampoo-100', 'packFactors': ['pack_size'], 'fallback': 'goat_250'})
    ok('control arm cannot submit the 100 ml', r['s'] == 400, str(r))
    r = call(v, '/api/response', {**base, 'sessionId': sB['sessionId'], 'token': sB['token'], 'choice': 'goat-bond-shampoo-100'})
    ok('pack factors required', r['s'] == 400)
    r = call(v, '/api/response', {**base, 'sessionId': sB['sessionId'], 'token': sB['token'], 'choice': 'goat-bond-shampoo-100', 'packFactors': ['pack_size']})
    ok('fallback required for 100 ml picker', r['s'] == 400)
    r = call(v, '/api/response', {**base, 'sessionId': sB['sessionId'], 'token': sB['token'], 'choice': 'goat-bond-shampoo-100', 'packFactors': ['none', 'pack_size'], 'fallback': 'nothing'})
    ok('"none" cannot combine with other factors', r['s'] == 400)
    r = call(v, '/api/response', {**base, 'sessionId': sB['sessionId'], 'token': sB['token'], 'choice': 'goat-bond-shampoo-100', 'packFactors': ['bogus'], 'fallback': 'nothing'})
    ok('unknown factor rejected', r['s'] == 400)
    r = call(v, '/api/response', {**base, 'sessionId': sB['sessionId'], 'token': sB['token'], 'choice': 'goat-bond-shampoo-100', 'packFactors': ['total_price'], 'fallback': 'nothing'})
    ok('valid 100 ml response accepted', r['s'] == 200, str(r))
    r = call(v, '/api/response', {**base, 'sessionId': sA['sessionId'], 'token': sA['token'], 'choice': 'goat-bond-shampoo', 'packFactors': ['familiar']})
    ok('valid 250 ml response accepted in control', r['s'] == 200, str(r))

    # ---------- Public demo Pulse: calculations ----------
    d = br.new_context(viewport={'width': 1366, 'height': 900}).new_page(); derr = []
    d.on('pageerror', lambda e: derr.append(str(e)))
    d.goto(B + '/privacy')
    data = call(d, f'/api/pulse/data?study={ST}&mode=demo')['j']
    pk = data['pack']
    ok('pack analysis present', pk is not None)
    nA, nB = data['arms']['A']['completions'], data['arms']['B']['completions']
    picks = {x['id']: x for x in data['picks']}
    goatA = picks['goat-bond-shampoo']['A'] + picks['goat-bond-shampoo-100']['A']
    goatB = picks['goat-bond-shampoo']['B'] + picks['goat-bond-shampoo-100']['B']
    ok('total GOAT counts reconcile with shelf picks', pk['total']['A']['count'] == goatA and pk['total']['B']['count'] == goatB, f"{goatA},{goatB}")
    ok('100 ml never picked in control', picks['goat-bond-shampoo-100']['A'] == 0)
    ok('250 ml counts reconcile', pk['large']['A']['count'] == picks['goat-bond-shampoo']['A'] and pk['large']['B']['count'] == picks['goat-bond-shampoo']['B'])
    lo, hi = newcombe(goatA, nA, goatB, nB)
    ok('gap range matches independent Newcombe calc', abs(lo - pk['total']['diff']['lo']) < 1e-9 and abs(hi - pk['total']['diff']['hi']) < 1e-9, f"{lo:.4f},{hi:.4f}")
    exp = 'early' if min(nA, nB) < 30 else 'adds' if lo > 0 else 'fewer' if hi < 0 else ('shifts' if pk['large']['diff']['hi'] < 0 else 'unclear')
    ok('verdict follows the stated rules', pk['verdict'] == exp, f"{pk['verdict']} (n {nA}/{nB}, gap {lo:.3f} to {hi:.3f})")
    ok('fallback base equals 100 ml pickers in B', pk['fallbackBase'] == picks['goat-bond-shampoo-100']['B'])
    ok('self-report labelled as not observed', 'self-reported, not observed' in pk['selfReport'])
    ok('costing caveat always shown', 'packaging cost, margin, platform terms' in pk['caveat'])
    ok('money test: 43 shifted sales per 100 minis', '₹21,900' in pk['economics'] and '43' in pk['economics'])
    ok('demo confidence says not evidence', pk['confidence'].startswith('Demo data'))
    d.goto(f'{B}/pulse/demo?study={ST}'); d.wait_for_selector('text=Pack-size result')
    ok('dashboard shows pack section', d.locator('text=Does the 100 ml add GOAT buyers, or move them?').count() == 1)
    ok('dashboard shows the money test', d.locator('text=The money test:').count() == 1)
    ok('study picker has 3 labelled studies', d.locator('.seg[aria-label="Study"] button').count() == 3 and d.locator('text=Shampoo pack size').count() >= 1)
    ok('arm labels show the hypothetical price', d.locator('text=+ 100 ml at ₹219').count() == 1 and d.locator('text=Not an approved launch').count() >= 1)
    d.screenshot(path=SH + 'pack_pulse_demo.png', full_page=True)
    for sid in ('shampoo-copy-v1', 'conditioner-price-v1'):
        x = call(d, f'/api/pulse/data?study={sid}&mode=demo')['j']
        ok(f'{sid}: no pack section, picker unaffected', x['pack'] is None and x['study']['kind'] is None)

    # ---------- Brand workspace: live data and shared Decode safety ----------
    b = br.new_context(viewport={'width': 1366, 'height': 900}).new_page()
    b.goto(B + '/pulse'); b.fill('#pw', PW); b.click('button:has-text("Sign in")'); b.wait_for_selector('text=Consumer Pulse')
    call(b, '/api/decode/open', {'product': 'bond-repair-shampoo', 'source': 'qr'})
    before = call(b, '/api/pulse/data?study=shampoo-copy-v1&mode=live')['j']['decode']['opens']
    j = call(b, '/api/session', {'studyId': ST, 'consent': True, 'consentVersion': 'v1-2026-12-13', 'familiarity': 'new'})['j']
    call(b, '/api/response', {**base, 'sessionId': j['sessionId'], 'token': j['token'], 'choice': 'none', 'goatBarriers': ['price'], 'choiceReasons': [], 'packFactors': ['total_price']})
    live = call(b, f'/api/pulse/data?study={ST}&mode=live')['j']
    ok('live pack response counted in live only', live['totals']['completions'] == 1 and live['pack']['newcomers']['A']['n'] + live['pack']['newcomers']['B']['n'] == 1, str(live['totals']))
    ok('live verdict is "too early" with one shopper', live['pack']['verdict'] == 'early')
    exp_csv = b.evaluate(f"fetch('/api/pulse/export?study={ST}&mode=live').then(r=>r.text())")
    ok('CSV export includes pack fields', 'pack_factors' in exp_csv.splitlines()[0] and 'total_price' in exp_csv)
    r = call(b, '/api/pulse/reset', {'study': ST, 'confirm': 'DELETE'})
    after = call(b, '/api/pulse/data?study=shampoo-copy-v1&mode=live')['j']['decode']['opens']
    ok('clearing pack study keeps shampoo Decode logs', r['j']['deleted']['decode'] == 0 and after == before, f"{before}->{after}")
    ok('pack live data cleared', call(b, f'/api/pulse/data?study={ST}&mode=live')['j']['totals']['completions'] == 0)
    # demo reload for pack study must not touch shampoo decode demo logs
    dd0 = call(b, '/api/pulse/data?study=shampoo-copy-v1&mode=demo')['j']['decode']['opens']
    call(b, '/api/pulse/demo', {'study': ST, 'action': 'load'})
    dd1 = call(b, '/api/pulse/data?study=shampoo-copy-v1&mode=demo')['j']['decode']['opens']
    ok('reloading pack demo keeps shampoo demo Decode data', dd0 == dd1, f"{dd0}->{dd1}")

    # ---------- Tour, home, QR ----------
    t = br.new_context().new_page()
    t.goto(B + '/'); ok('home no longer says "Running now"', t.locator('text=Running now').count() == 0 and t.locator('text=demo data, not real shoppers').count() == 1)
    t.goto(B + '/demo?step=3'); ok('tour step 3 links the pack test', t.locator('a[href="/s/shampoo-pack-v1?demo=1"]').count() == 1)
    t.goto(B + '/demo?step=6'); ok('tour step 6 has the trial-pack decision', t.locator('text=100 ml trial pack').count() == 1)
    t.goto(B + '/demo?step=1'); ok('tour step 1 names the conditional 100 ml pilot', t.locator('text=Pilot a 100 ml on Zepkit, if it pays').count() == 1)
    t.goto(B + '/demo?step=2'); ok('tour uses corrected conditioner figure (43%)', t.locator('text=about 43% above').count() == 1 and t.locator('text=38%').count() == 0)
    ok('no page errors', not errs and not derr, str(errs + derr)[:300])
    br.close()

print(f"\n{sum(1 for x in log if x[0] == 'PASS')}/{len(log)} passed")
