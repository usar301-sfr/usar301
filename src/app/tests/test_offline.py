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
        try:
            body = json.loads(route.request.post_data or '{}')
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

async def main():
    srv = serve(); base = f"http://127.0.0.1:{srv.server_address[1]}/usar301/"
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        if not ONLY or 'cache' in ONLY: await section_cache(b, base)
        print("errors:", errs); await b.close()
    srv.shutdown()
asyncio.run(main())
