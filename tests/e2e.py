import json, sys, time, csv, io, urllib.request
from playwright.sync_api import sync_playwright, expect
B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3100'
SH = '/home/claude/shots/'
log = []
def ok(name, cond, detail=''):
    log.append(('PASS' if cond else 'FAIL', name, detail)); print(('PASS' if cond else 'FAIL'), name, detail)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # ---------- Mobile shopper journey ----------
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B + '/'); pg.screenshot(path=SH + 'm_home.png', full_page=True)
    pg.goto(B + '/s/shampoo-copy-v1'); pg.wait_for_selector('text=Help a haircare brand')
    pg.screenshot(path=SH + 'm_consent.png')
    pg.click('text=I agree'); pg.click('role=radio[name="Damage or breakage"]'); pg.click('role=radio[name="New to me"]')
    pg.screenshot(path=SH + 'm_about.png')
    pg.click('button:has-text("Continue")'); pg.wait_for_selector('text=Your situation')
    sess = json.loads(pg.evaluate("localStorage.getItem('goat-study:shampoo-copy-v1')"))
    ok('session created and stored', bool(sess.get('sessionId')))
    pg.reload(); pg.wait_for_selector('text=Your situation'); ok('refresh resumes at task step', True)
    pg.click('text=Open the app'); pg.wait_for_selector('.shelf .tile')
    tiles = pg.locator('.shelf .tile').count(); ok('shelf shows 6 listings', tiles == 6, str(tiles))
    goat_title = pg.locator('.tile .t', has_text='GOAT').inner_text()
    ok('GOAT title matches one of the two arms', ('rice protein' in goat_title) or ('for damaged hair' in goat_title), goat_title)
    pg.screenshot(path=SH + 'm_shelf.png', full_page=True)
    pg.locator('.tile', has_text='GOAT').locator('button').first.click(); pg.wait_for_selector('.sheet')
    pg.screenshot(path=SH + 'm_sheet.png')
    ok('detail sheet shows GOAT price ₹509 and per-100ml ₹204', pg.locator('.sheet').inner_text().count('509') >= 1 and '204' in pg.locator('.sheet').inner_text())
    pg.keyboard.press('Escape') if False else pg.click('text=Back to results')
    # choose a rival, then back-button to shelf and change to GOAT
    pg.locator('.tile', has_text='stMi1').locator('.addbtn').click(); pg.wait_for_selector('text=Why that one?')
    pg.go_back(); pg.wait_for_selector('.shelf .tile'); ok('browser back returns to shelf before submit', True)
    pg.locator('.tile', has_text='GOAT').locator('.addbtn').click(); pg.wait_for_selector('text=Why that one?')
    ok('no GOAT barrier question when GOAT chosen', pg.locator('text=What held you back').count() == 0)
    btn = pg.locator('button:has-text("Continue")'); ok('continue disabled until reason picked', btn.is_disabled())
    pg.click('text=Clearly says it fixes my problem'); btn.click()
    pg.wait_for_selector('text=About the GOAT listing'); pg.screenshot(path=SH + 'm_goatq.png', full_page=True)
    pg.click('role=radio[name="3 About right"]'); pg.click('role=radio[name="Damaged or weak hair"]'); pg.click('button:has-text("Continue")')
    pg.fill('#fb', 'Liked that it is sulphate free but the price feels high for a new brand')
    # double-click submit -> must not double count
    pg.locator('button:has-text("Submit answers")').dblclick()
    pg.wait_for_selector('text=Your answers are in'); pg.screenshot(path=SH + 'm_done.png')
    pg.reload(); pg.wait_for_selector('text=Your answers are in'); ok('refresh after submit stays on done', True)
    sid1 = sess['sessionId']
    # Decode from study link
    pg.click('text=Open GOAT Decode'); pg.wait_for_selector('text=What brings you here?')
    pg.click('summary:has-text("See all")'); pg.click('.chips >> text=What does "bond repair" mean?'); pg.wait_for_selector('article')
    ok('FAQ answer shows provenance labels', pg.locator('.fact .src').count() >= 2)
    pg.fill('#q', 'Is it safe during pregnancy?'); pg.click('button[aria-label=Ask]'); pg.wait_for_selector('text=This needs a professional')
    ok('safety boundary triggers', True)
    pg.fill('#q', 'does it contain argan oil from morocco'); pg.click('button[aria-label=Ask]'); pg.wait_for_timeout(600)
    pg.fill('#q', 'can I use it on hair extensions'); pg.click('button[aria-label=Ask]'); pg.wait_for_selector("text=won't guess")
    ok('unknown question refuses to invent', True)
    pg.locator('article').last.locator('button:has-text("Yes")').click() if pg.locator('article').last.locator('button:has-text("Yes")').count() else None
    pg.screenshot(path=SH + 'm_decode.png', full_page=True)
    ok('no console errors on mobile journey', not errs, '; '.join(errs[:3]))

    # second shopper: choose none, then withdraw
    ctx2 = br.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True)
    q = ctx2.new_page()
    q.goto(B + '/s/shampoo-copy-v1'); q.click('text=I agree'); q.click('button:has-text("Continue")'); q.click('text=Open the app')
    q.click('text=I would not buy any of these'); q.wait_for_selector('text=What stopped you?')
    q.click("text=Haven't heard of GOAT"); q.click('button:has-text("Continue")')
    q.click('role=radio[name="2 A bit high"]'); q.click('role=radio[name="Not sure"]'); q.click('button:has-text("Continue")')
    q.click('button:has-text("Submit answers")'); q.wait_for_selector('text=Your answers are in')
    sid2 = json.loads(q.evaluate("localStorage.getItem('goat-study:shampoo-copy-v1')"))['sessionId']

    # third shopper declines consent
    q3 = ctx2.new_page(); q3.goto(B + '/s/conditioner-price-v1'); q3.click('text=No thanks'); q3.wait_for_selector('text=Nothing was saved')
    ok('decline consent path', True)

    # ---------- Brand workspace (desktop) ----------
    d = br.new_context(viewport={'width': 1366, 'height': 900}).new_page(); derr = []
    d.on('pageerror', lambda e: derr.append(str(e)))
    d.goto(B + '/pulse'); d.fill('#pw', 'wrong'); d.click('button:has-text("Sign in")'); d.wait_for_selector('text=not right')
    ok('wrong password rejected', True)
    d.fill('#pw', 'goat-demo-pass'); d.click('button:has-text("Sign in")'); d.wait_for_selector('text=How often shoppers picked GOAT')
    d.wait_for_timeout(500); d.screenshot(path=SH + 'd_pulse_live.png', full_page=True)
    data = d.evaluate("fetch('/api/pulse/data?study=shampoo-copy-v1&mode=live').then(r=>r.json())")
    comp = data['totals']['completions']
    exp = d.evaluate("fetch('/api/pulse/export?study=shampoo-copy-v1&mode=live').then(r=>r.text())")
    rows = list(csv.DictReader(io.StringIO(exp.lstrip('﻿'))))
    ok('dashboard completions equal CSV rows', comp == len(rows), f'{comp} vs {len(rows)}')
    ok('double-click submit stored once', sum(1 for r in rows if r['session_id'] == sid1) == 1)
    goat_rows = sum(1 for r in rows if r['chose_goat'] == 'true')
    ok('GOAT picks reconcile', goat_rows == data['arms']['A']['goat']['count'] + data['arms']['B']['goat']['count'])
    ok('no demo rows in live export', all(r['is_demo'] == 'false' for r in rows))
    # approve a next test and confirm it persists after reload
    d.select_option('#st-price', 'approved'); d.fill('#ow-price', 'Navya (CSM)')
    d.locator('#st-price').locator('xpath=..').locator('button:has-text("Save")').click(); d.wait_for_selector('text=Saved')
    d.reload(); d.wait_for_selector('#st-price')
    ok('next-test approval persists', d.input_value('#st-price') == 'approved' and d.input_value('#ow-price') == 'Navya (CSM)')
    # demo toggle
    d.click('button:has-text("Demo")'); d.click('button:has-text("Load demo data")'); d.wait_for_selector('text=Demo data loaded'); d.wait_for_timeout(800)
    d.screenshot(path=SH + 'd_pulse_demo.png', full_page=True)
    dd = d.evaluate("fetch('/api/pulse/data?study=shampoo-copy-v1&mode=demo').then(r=>r.json())")
    ok('live next-test decision not shown in demo', all(t['status'] == 'proposed' for t in dd['nextTests']))
    ok('demo raw responses show readable labels', all('_' not in ' '.join(r['barriers']) for r in dd['recent']))
    ok('demo has its own counts', dd['totals']['completions'] > 50)
    d.click('button:has-text("Live")'); d.wait_for_timeout(600)
    live2 = d.evaluate("fetch('/api/pulse/data?study=shampoo-copy-v1&mode=live').then(r=>r.json())")
    ok('live unchanged by demo', live2['totals']['completions'] == comp)
    # conditioner empty state
    d.click('button:has-text("Conditioner")'); d.wait_for_selector('text=No shopper responses yet'); ok('empty state for study with no data', True)
    d.screenshot(path=SH + 'd_pulse_empty.png')
    # pause study blocks new sessions
    d.click('button:has-text("Pause study")'); d.wait_for_selector('text=Study paused')
    r = d.evaluate("""fetch('/api/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({studyId:'conditioner-price-v1',consent:true,consentVersion:'v1-2026-12-13'})}).then(r=>r.status)""")
    ok('paused study rejects new shoppers', r == 409, str(r))
    d.click('button:has-text("Resume study")'); d.wait_for_selector('text=Study resumed')
    ok('no page errors in dashboard', not derr, '; '.join(derr[:3]))

    # withdraw shopper 2
    q.click('text=Delete my answers') if False else None
    q.on('dialog', lambda dlg: dlg.accept()); q.click('button:has-text("Delete my answers")'); q.wait_for_selector('text=Your answers were deleted')
    live3 = d.evaluate("fetch('/api/pulse/data?study=shampoo-copy-v1&mode=live').then(r=>r.json())")
    ok('withdrawal removes response from dashboard', live3['totals']['completions'] == comp - 1, f"{live3['totals']['completions']}")

    # QR page
    qr = br.new_context(viewport={'width': 1200, 'height': 800}).new_page(); qr.goto(B + '/qr')
    ok('QR page renders 5 codes (2 Decode + 3 studies)', qr.locator('svg[viewBox]').count() >= 5, str(qr.locator('svg[viewBox]').count()))
    qr.screenshot(path=SH + 'd_qr.png')
    # keyboard: tab to first button on consent
    k = br.new_context(viewport={'width': 390, 'height': 844}).new_page(); k.goto(B + '/s/conditioner-price-v1'); k.wait_for_selector('text=Help a haircare brand')
    for _ in range(6):
        k.keyboard.press('Tab')
        if 'agree' in (k.evaluate('document.activeElement.innerText') or ''): break
    k.keyboard.press('Enter'); k.wait_for_selector('text=Two quick questions'); ok('consent reachable by keyboard', True)
    br.close()

fails = [l for l in log if l[0] == 'FAIL']
print(f'\n{len(log)-len(fails)}/{len(log)} passed')
json.dump(log, open('/home/claude/goat-growth-lab/tests/e2e-result.json', 'w'), indent=1)
