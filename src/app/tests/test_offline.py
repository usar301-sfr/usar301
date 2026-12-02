import asyncio, json, os, sys, threading, http.server, functools, copy
from playwright.async_api import async_playwright
# Offline mode, live build, against a FAKE Apps Script (never the real one).
# Serves the GitHub build at http://127.0.0.1:<port>/usar301/ (build output for the pages + sw, repo root for config/fog/icons).
APP = os.getcwd()                       # src/app
ROOT = os.path.abspath(os.path.join(APP, '..', '..'))
GH = os.path.join(APP, 'github')
ONLY = sys.argv[1:]                     # optional: run only these sections (cache, queue, sw)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?', 1)[0].split('#', 1)[0]
        if not p.startswith('/usar301/'): return '/nonexistent'
        rel = p[len('/usar301/'):] or 'index.html'
        if rel.endswith('/'): rel += 'index.html'
        for base in (GH, ROOT):
            f = os.path.join(base, rel)
            if os.path.isfile(f): return f
        return '/nonexistent'
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    # test switches: SLOW = seconds to delay app pages; NEWBUILD = pretend a newer version is published (rewrites the build stamp)
    SLOW = 0; NEWBUILD = ''
    def do_GET(self):
        p = self.path.split('?', 1)[0]
        is_page = p.endswith('/usar301/') or p.endswith('/usar301/index.html')
        if is_page and H.SLOW: __import__('time').sleep(H.SLOW)
        if is_page and H.NEWBUILD:
            body = open(self.translate_path(self.path), 'rb').read().decode()
            import re as _re
            body = _re.sub(r'USAR301_BUILD="\d+"', 'USAR301_BUILD="%s"' % H.NEWBUILD, body).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body); return
        return super().do_GET()

def serve():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

class FakeGAS:
    """Minimal Apps Script: getData / logEntry (uid de-dupe like Code.gs) / ping / signEvent."""
    def __init__(self, api=7):
        seed = json.load(open(os.path.join(APP, 'seed.json')))
        self.items = [dict(id='I%03d' % (i+1), loc=s['loc'], cat=s['cat'], item=s['item'], unit=s['unit'], full=s['full'], onHand=s['full'],
                           spec=s.get('spec',''), src=s.get('src',''), price=s.get('price'), notes=s.get('notes',''), kit=s.get('kit',[])) for i, s in enumerate(seed)]
        self.log, self.uids, self.api = [], set(), api
        self.offline = False; self.drop_reply_once = False; self.received = []; self.fail_ids = set()
        self.getdata_offline = False; self.delay = 0; self.calls = []
    def data(self):
        return dict(items=copy.deepcopy(self.items), log=copy.deepcopy(self.log), crew=[], admins=['Chris Savage','Chad Lobo'], assign=[], ticketsOpen=0, apiVersion=self.api)
    def call(self, fn, args):
        if fn == 'getData': return self.data()
        if fn in ('ping', 'signEvent'): return {'ok': True}
        if fn == 'logEntry':
            e = args[0]; self.received.append(e)
            if self.api >= 7 and e.get('uid') and e['uid'] in self.uids: return self.data()
            for l in e.get('lines', []):
                if l['id'] in self.fail_ids: raise ValueError('Item not found')
            sign = {'USED':-1,'RETURNED':1,'REPLACE':-1,'RESTOCKED':1,'TRANSFER':0}.get(e['action'], 0)
            for l in e.get('lines', []):
                it = next((x for x in self.items if x['id'] == l['id']), None)
                if not it or l.get('piece'): continue
                q = int(l.get('qty') or 0)
                it['onHand'] = q if e['action'] == 'COUNT' else max(0, it['onHand'] + sign*q)
                self.log.insert(0, dict(ts='2026-12-01T12:00:00Z', action=e['action'], id=it['id'], item=it['item'], qty=q, after=it['onHand'],
                                        incident=e.get('incident',''), name=e['name'], unit=e.get('unit',''), notes=l.get('note') or e.get('notes',''),
                                        kind=e.get('kind',''), details=e.get('details',''), uid=e.get('uid','')))
            if e.get('uid'): self.uids.add(e['uid'])
            return self.data()
        raise ValueError('Unknown function ' + fn)
    async def route(self, route):
        if self.offline: return await route.abort('internetdisconnected')
        body = json.loads(route.request.post_data or '{}'); self.calls.append(body.get('fn'))
        if self.getdata_offline and body.get('fn') == 'getData': return await route.abort('internetdisconnected')
        if self.delay and body.get('fn') == 'logEntry': await asyncio.sleep(self.delay)
        try:
            res = {'result': self.call(body.get('fn'), body.get('args', []))}
        except ValueError as ex:
            res = {'error': str(ex)}
        if self.drop_reply_once and body.get('fn') == 'logEntry':
            self.drop_reply_once = False; return await route.abort('connectionreset')   # written to the Sheet, reply lost
        await route.fulfill(status=200, content_type='application/json', body=json.dumps(res))

errs = []
def check(label, got, want):
    print(label, json.dumps(got, ensure_ascii=False))
    if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")

async def open_app(b, base, fake, path=''):
    ctx = await b.new_context(viewport={"width":390,"height":844})
    await ctx.route("**/macros/s/**", fake.route)          # the real Apps Script URL from config.js → fake
    await ctx.route("https://script.google.com/**", fake.route)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(base + path); await pg.wait_for_timeout(1200)
    return ctx, pg

async def signin(pg, name='Brett Medlock'):
    if await pg.is_visible('#siManual'):
        await pg.click("#siManual"); await pg.fill("#siName", name); await pg.click("#siGo"); await pg.wait_for_timeout(800)

async def section_cache(b, base):
    fake = FakeGAS()
    ctx, pg = await open_app(b, base, fake); await signin(pg)
    check("cache: live mode:", await pg.evaluate("LIVE"), True)
    check("cache: last data saved on the phone:", await pg.evaluate("!!(JSON.parse(localStorage.getItem('usar301_data_cache')||'null')||{}).items"), True)
    fake.offline = True
    await pg.reload(); await pg.wait_for_timeout(1500)
    check("cache: offline start shows the saved inventory:", await pg.evaluate("S.items.length"), len(fake.items))
    check("cache: status says Offline:", 'Offline' in await pg.inner_text('#status'), True)
    await ctx.close()

TOAST = "📶 No signal – saved on this phone. It'll send automatically."
async def sub(pg, iid, qty, action='USED', note=''):
    n = json.dumps(note)
    await pg.evaluate(f"window.__r=undefined; submit({{action:'{action}', lines:[{{id:'{iid}', qty:{qty}, note:{n}}}], kind:'Training', details:'Off test', incident:'', notes:''}}).then(v=>window.__r=v); 0")
    await pg.wait_for_timeout(700); return await pg.evaluate("window.__r")

async def section_queue(b, base):
    fake = FakeGAS()
    ctx, pg = await open_app(b, base, fake); await signin(pg)
    pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    check("queue: server is apiVersion 7:", await pg.evaluate("S.apiv"), 7)
    A, B = [x['id'] for x in fake.items if not x['kit'] and int(x['full']) >= 6][:2]
    full = next(x for x in fake.items if x['id'] == A)['full']
    oh = lambda: pg.evaluate(f"S.items.find(i=>i.id==='{A}').onHand")
    fake_oh = lambda i=A: next(x for x in fake.items if x['id'] == i)['onHand']
    toast = lambda: pg.evaluate("(document.querySelector('#toast')||{}).textContent||''")

    # 1) no signal: entry saved on the phone, counts update, banner, Log marks it
    fake.offline = True
    check("queue: offline save succeeds:", await sub(pg, A, 2), True)
    check("queue: toast:", (await toast()).strip(), TOAST)
    check("queue: On Hand updated on the phone:", await oh(), full - 2)
    check("queue: banner shows 1 waiting:", '1 entry waiting to send' in (await pg.inner_text('#obBanner')), True)
    await pg.evaluate("go('log')"); await pg.wait_for_timeout(300)
    check("queue: Log row says waiting to send:", 'waiting to send' in (await pg.inner_text('.logrow')).lower(), True)
    check("queue: nothing reached Google yet:", fake_oh(), full)
    # 2) second entry, same item
    await sub(pg, A, 1)
    check("queue: second entry – On Hand on phone:", await oh(), full - 3)
    check("queue: banner shows 2 waiting:", '2 entries waiting to send' in (await pg.inner_text('#obBanner')), True)
    # a refresh tick while offline keeps the waiting entries applied
    await pg.evaluate("refresh(true)"); await pg.wait_for_timeout(500)
    check("queue: still applied after a failed refresh:", await oh(), full - 3)
    # 3) signal back → Send now → both sent in order, once each
    fake.offline = False
    await pg.click('#obSend'); await pg.wait_for_timeout(2000)
    sent = [e for e in fake.received if e['action'] == 'USED']
    check("queue: both sent, in order:", [e['lines'][0]['qty'] for e in sent], [2, 1])
    check("queue: each has its own uid:", len({e['uid'] for e in sent}) == 2 and all(e['uid'] for e in sent), True)
    check("queue: Google's count:", fake_oh(), full - 3)
    check("queue: phone matches Google:", await oh(), full - 3)
    check("queue: list empty:", await pg.evaluate("JSON.parse(localStorage.getItem('usar301_outbox')||'[]').length"), 0)
    check("queue: banner gone:", await pg.locator('#obBanner').count(), 0)

    # 4) reply lost after Google wrote it → resend is ignored by Google (no double count)
    fake.drop_reply_once = True
    await sub(pg, A, 1)
    check("lost reply: Google already applied it once:", fake_oh(), full - 4)
    check("lost reply: kept on the phone to resend:", await pg.evaluate("JSON.parse(localStorage.getItem('usar301_outbox')||'[]').length"), 1)
    await pg.click('#obSend'); await pg.wait_for_timeout(1500)
    check("lost reply: resend not double-counted:", fake_oh(), full - 4)
    check("lost reply: phone matches Google:", await oh(), full - 4)

    # 5) Google rejects one entry → kept as couldn't send; the next one still goes
    fake.offline = True
    await sub(pg, B, 1); await sub(pg, A, 1)
    fake.offline = False; fake.fail_ids = {B}
    await pg.click('#obSend'); await pg.wait_for_timeout(2000)
    check("reject: later entry still sent:", fake_oh(), full - 5)
    check("reject: banner says couldn't send:", "couldn't send" in (await pg.inner_text('#obBanner')).lower(), True)
    await pg.click('#obReview'); await pg.wait_for_timeout(300)
    rv = await pg.inner_text('#sheet')
    check("reject: review shows the reason:", 'Item not found' in rv, True)
    await pg.screenshot(path="s_offline_review.png")
    await pg.click('[data-obrm]'); await pg.wait_for_timeout(600)
    check("reject: removed after confirm:", await pg.evaluate("JSON.parse(localStorage.getItem('usar301_outbox')||'[]').length"), 0)
    await ctx.close()

    # 6) backend not updated yet (apiVersion 6) → exactly as before: Not saved, nothing kept
    fake6 = FakeGAS(api=6)
    ctx, pg = await open_app(b, base, fake6); await signin(pg)
    fake6.offline = True
    check("api 6: offline save not kept:", await sub(pg, A, 1), False)
    check("api 6: status Not saved:", 'Not saved' in await pg.inner_text('#status'), True)
    check("api 6: list empty:", await pg.evaluate("JSON.parse(localStorage.getItem('usar301_outbox')||'[]').length"), 0)
    await ctx.close()

async def section_fixes(b, base):
    fake = FakeGAS()
    ctx, pg = await open_app(b, base, fake); await signin(pg)
    A = [x['id'] for x in fake.items if not x['kit'] and int(x['full']) >= 6][0]
    oh = lambda: pg.evaluate(f"S.items.find(i=>i.id==='{A}').onHand")
    fake_oh = lambda: next(x for x in fake.items if x['id'] == A)['onHand']
    obn = lambda: pg.evaluate("JSON.parse(localStorage.getItem('usar301_outbox')||'[]').length")
    # F1: reply lost, then a refresh gets Google's data (which already has it) before the resend → not counted twice on the phone
    fake.drop_reply_once = True
    await sub(pg, A, 1)
    await pg.evaluate("refresh(true)"); await pg.wait_for_timeout(600)
    check("F1 lost reply + refresh: phone matches Google:", await oh(), fake_oh())
    check("F1 entry Google already has is dropped from the list:", await obn(), 0)
    # F2: send works but loading data fails → use what the send returned (no stale waiting rows, saved copy updated)
    fake.offline = True; await sub(pg, A, 1); fake.offline = False; fake.getdata_offline = True
    await pg.click('#obSend'); await pg.wait_for_timeout(1500)
    check("F2 sent:", await obn(), 0)
    await pg.evaluate("go('log')"); await pg.wait_for_timeout(300)
    check("F2 no stale waiting rows:", await pg.locator('.logrow.pend').count(), 0)
    check("F2 saved copy has Google's count:", await pg.evaluate(f"JSON.parse(localStorage.getItem('usar301_data_cache')).items.find(i=>i.id==='{A}').onHand"), fake_oh())
    fake.getdata_offline = False
    # F3: Log Items with no signal → the 'saved on this phone' message is what the crew sees
    fake.offline = True
    await pg.evaluate("S.quick=null; go('quick')"); await pg.wait_for_timeout(300)
    if await pg.locator('[data-kind="Training"][data-p="q"]').count():
        await pg.click('[data-kind="Training"][data-p="q"]'); await pg.wait_for_timeout(100)
        if await pg.locator('#qDet').count(): await pg.fill('#qDet', 'Off test')
    await pg.fill(f'[data-qty="{A}"]', '1'); await pg.dispatch_event(f'[data-qty="{A}"]', 'input')
    await pg.click('#qSave'); await pg.wait_for_timeout(400)
    check("F3 Log Items toast says saved on this phone:", (await pg.evaluate("document.querySelector('#toast').textContent")).strip(), TOAST)
    # F7: sending in the background while someone is typing a count keeps their place (no re-render)
    await pg.evaluate("S.quick=null; go('quick')"); await pg.wait_for_timeout(300)
    await pg.focus(f'[data-qty="{A}"]'); fake.offline = False
    await pg.evaluate("flushOutbox()"); await pg.wait_for_timeout(1500)
    check("F7 sent while typing:", await obn(), 0)
    check("F7 cursor still in the box:", await pg.evaluate("document.activeElement && document.activeElement.dataset.qty"), A)
    await pg.evaluate("document.activeElement.blur(); go('home')")
    # F5: the phone can't store the entry (storage full) → honest Not saved, nothing pretended
    await pg.evaluate("window.__si=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(k==='usar301_outbox') throw new Error('QuotaExceededError'); return window.__si.call(this,k,v); }; 0")
    fake.offline = True; before = await oh()
    check("F5 storage full: save not kept:", await sub(pg, A, 1), False)
    check("F5 storage full: status Not saved:", 'Not saved' in await pg.inner_text('#status'), True)
    check("F5 storage full: count unchanged:", await oh(), before)
    await pg.evaluate("Storage.prototype.setItem=window.__si; 0"); fake.offline = False
    await ctx.close()
    # F4: before the Code.gs paste (apiVersion 6) a slow save still succeeds – no new timeout
    fake6 = FakeGAS(api=6); fake6.delay = 27
    ctx, pg = await open_app(b, base, fake6); await signin(pg)
    await pg.evaluate(f"window.__r=undefined; submit({{action:'USED', lines:[{{id:'{A}', qty:1}}], kind:'Training', details:'Slow', incident:'', notes:''}}).then(v=>window.__r=v); 0")
    await pg.wait_for_timeout(30000)
    check("F4 api 6 slow save succeeds:", await pg.evaluate("window.__r"), True)
    await ctx.close()

async def sw_ready(pg):
    await pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=15000)

async def section_sw(b, base):
    # live app: first visit online saves the app; then fully offline (no network at all) it still opens
    fake = FakeGAS()
    ctx, pg = await open_app(b, base, fake); await signin(pg)
    await pg.reload(); await pg.wait_for_timeout(1500); await sw_ready(pg)
    build = await pg.evaluate("window.USAR301_BUILD")
    check("sw: saved copy is named for this build:", any(build in k for k in await pg.evaluate("caches.keys()")), True)
    await ctx.set_offline(True); fake.offline = True        # no network at all – and Google unreachable too
    await pg.reload(); await pg.wait_for_timeout(2000)
    check("sw: offline cold open – app loads:", await pg.evaluate("typeof S!=='undefined' && S.items.length>0"), True)
    check("sw: offline cold open – status Offline:", 'Offline' in await pg.inner_text('#status'), True)
    await pg.goto(base + 'fog/?p=2-16,2-17&t=T-Shore'); await pg.wait_for_timeout(1500)
    check("sw: FOG pictures open offline:", await pg.evaluate("[...document.images].map(i=>i.naturalWidth>0)"), [True, True])
    await ctx.close()
    # sandbox: same saved copy, works offline, never queues
    ctx, pg = await open_app(b, base, FakeGAS(), 'sandbox/'); await signin(pg)
    await pg.reload(); await pg.wait_for_timeout(1500); await sw_ready(pg)
    await ctx.set_offline(True)
    await pg.reload(); await pg.wait_for_timeout(1500)
    check("sw: sandbox opens offline in practice mode:", await pg.evaluate("SANDBOX===true && S.items.length>0"), True)
    check("sw: sandbox never queues:", await pg.evaluate("canQueue()"), False)
    await ctx.close()

async def section_update(b, base):
    fake = FakeGAS()
    ctx, pg = await open_app(b, base, fake); await signin(pg)
    await pg.reload(); await pg.wait_for_timeout(1500); await sw_ready(pg)
    old = await pg.evaluate("window.USAR301_BUILD")
    # menu shows the version so anyone can tell which copy a phone has
    await pg.evaluate("openDrawer()"); await pg.wait_for_timeout(200)
    foot = await pg.inner_text('#drawer .mfoot')
    want = await pg.evaluate("new Date(Number(window.USAR301_BUILD)*1000).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})")
    check("menu shows version:", ('Version ' + want) in foot, True)
    await pg.evaluate("closeDrawer()")
    # a newer version is published and the connection is slow (6 s): the explicit update load waits for it
    H.NEWBUILD = str(int(old) + 100); H.SLOW = 6
    await pg.goto(base + '?v=' + H.NEWBUILD, timeout=30000); await pg.wait_for_timeout(500)
    check("slow signal: update load gets the new version:", await pg.evaluate("window.USAR301_BUILD"), H.NEWBUILD)
    # ordinary open on slow signal: the saved copy shows quickly, the new copy is saved in the background for next time
    H.NEWBUILD = str(int(old) + 200)
    await pg.goto(base, timeout=30000); await pg.wait_for_timeout(8000)      # let the background download finish
    H.SLOW = 0
    await ctx.set_offline(True); fake.offline = True
    await pg.reload(); await pg.wait_for_timeout(1500)
    check("next open (offline) has the version saved in the background:", await pg.evaluate("window.USAR301_BUILD"), H.NEWBUILD)
    H.NEWBUILD = ''
    await ctx.close()

async def main():
    srv = serve(); base = f"http://127.0.0.1:{srv.server_address[1]}/usar301/"
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        if not ONLY or 'cache' in ONLY: await section_cache(b, base)
        if not ONLY or 'queue' in ONLY: await section_queue(b, base)
        if not ONLY or 'sw' in ONLY: await section_sw(b, base)
        if not ONLY or 'fixes' in ONLY: await section_fixes(b, base)
        if not ONLY or 'update' in ONLY: await section_update(b, base)
        print("errors:", errs); await b.close()
    srv.shutdown()
asyncio.run(main())
