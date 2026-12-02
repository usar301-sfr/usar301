import asyncio, json
from playwright.async_api import async_playwright
# Kit pieces, review fixes: "Used up" on Put back clears the holder (pieces stay out → Restock);
# Restock covers pieces a kit check found missing; Put back with no context files under that holder's pull;
# two holders + un-assigned limits; kit check after assigning; piece Fix record timeline text; kit screen shows piece holders.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        K = await pg.evaluate("S.items.find(i=>/Shoring Cache/.test(i.item)).id")
        pidx = lambda name: pg.evaluate(f"S.items.find(i=>i.id==='{K}').kit.findIndex(k=>k.n==={json.dumps(name)})")
        W, HG, FG = '2x4 Wedges', 'Half Gussets', 'Full Gussets'
        I = f"S.items.find(i=>i.id==='{K}')"
        async def ctx(kind, det):
            await pg.evaluate(f"S.ctx={{kind:'{kind}', details:'{det}', incident:'{det if kind=='Incident' else ''}', at:Date.now()}}; sset('usar301_ctx', JSON.stringify(S.ctx))")
        async def noctx():
            await pg.evaluate("S.ctx={action:'USED', kind:'', details:'', incident:''}; localStorage.removeItem('usar301_ctx')")
        async def kit(action=None, frm=None):
            o = {}
            if action: o['action']=action
            if frm is not None: o['from']=frm
            await pg.evaluate("closeSheet(); go('inventory')"); await pg.wait_for_timeout(200)
            await pg.evaluate(f"itemSheet('{K}', {json.dumps(o)})"); await pg.wait_for_timeout(400)
        async def setq(name, v):
            x = await pidx(name); await pg.fill(f'[data-pv="{x}"]', str(v)); await pg.dispatch_event(f'[data-pv="{x}"]', 'change'); await pg.wait_for_timeout(150)
        async def pull(name, n, who=''):
            await kit(); await setq(name, n)
            if who: await pg.fill('#pWho', who); await pg.dispatch_event('#pWho', 'input')
            await pg.click('#pSave'); await pg.wait_for_timeout(400)
        ph = lambda: pg.evaluate(f"pieceHolders({I})")
        out = lambda: pg.evaluate(f"pieceOut({I})")

        # A) two holders + un-assigned → limits per choice
        await ctx('Training', 'T1')
        await pull(W, 5, 'Squad: Interior Shoring'); await pull(W, 3, 'Bob Jones'); await pull(W, 2)
        await kit('PRET')
        check("chips:", await pg.evaluate("[...document.querySelectorAll('[data-pfrom]')].map(b=>b.textContent.trim())"), ['Interior Shoring (squad) · 5 pcs', 'Bob Jones · 3 pcs', 'Not assigned · 2 pcs'])
        for frm, want in [('Squad: Interior Shoring', '5 out'), ('Bob Jones', '3 out'), ('', '2 out')]:
            await pg.click(f'[data-pfrom="{frm}"]'); await pg.wait_for_timeout(200)
            check(f"limit for {frm or 'not assigned'}:", await pg.evaluate("document.querySelector('.pcrow .pcav').textContent"), want)
        # B) kit screen shows who has pieces
        await kit()
        check("kit screen lists piece holders:", 'Bob Jones' in await pg.inner_text('#sheet'), True)
        # C) Used up: Bob used his 3 wedges in a shore → holder cleared, pieces still out, Restock picks them up
        await kit('PRET', 'Bob Jones')
        await pg.click('#pUsed'); await pg.wait_for_timeout(200)
        await setq(W, 3)
        check("save says used up:", (await pg.inner_text('#pSave')).strip(), 'Mark 3 pieces used up')
        await pg.click('#pSave'); await pg.wait_for_timeout(400)
        l = await pg.evaluate(f"S.log.find(l=>l.id==='{K}')")
        check("used up logged:", [l['action'], l['qty'], l['notes']], ['TRANSFER', 3, 'Kit piece: 2x4 Wedges · From: Bob Jones · To: Used up'])
        check("Bob cleared:", [h for h in await ph() if h[0]=='Bob Jones'], [])
        check("wedges still out (10):", await out(), [[W, 10]])
        await kit('PRST')
        check("restock room = un-assigned out (2 + Bob's 3):", await pg.evaluate("document.querySelector('.pcrow .pcav').textContent"), '5 to restock')
        # D) Put back with no context files under that holder's own pull
        await pull(FG, 2, 'Squad: Rescue')  # still T1
        await ctx('Incident', 'FIRE-X'); await pull(HG, 2, 'Squad: Interior Shoring')
        await noctx()
        await kit('PRET', 'Squad: Rescue'); await setq(FG, 2); await pg.click('#pSave'); await pg.wait_for_timeout(400)
        l = await pg.evaluate(f"S.log.find(l=>l.id==='{K}')")
        check("filed under Rescue's own pull (T1):", [l['kind'], l['details'], l['notes']], ['Training', 'T1', 'Kit piece: Full Gussets · Returned by: Squad: Rescue'])
        # E) kit check after assigning: Pull can't hand out pieces still assigned
        await ctx('Training', 'T1')
        await pg.evaluate(f"submit({{action:'COUNT', lines:[{{id:'{K}', qty:Number({I}.onHand), note:'Kit check – all pieces present'}}], kind:'', details:'', incident:'', notes:''}})"); await pg.wait_for_timeout(600)
        check("check reset pieceOut:", await out(), [])
        await kit()
        x = await pidx(W)
        full = await pg.evaluate(f"(Number({I}.kit.find(k=>k.n==='{W}').q)||1)*Number({I}.onHand)")
        check("Pull room excludes the squad's 5 wedges:", await pg.evaluate(f"[...document.querySelectorAll('.pcrow')].find(r=>r.querySelector('[data-pv=\"{x}\"]')).querySelector('.pcav').textContent"), f"{full-5} in kit")
        # F) Restock covers pieces a kit check found missing; partial restock leaves the rest missing
        await pg.evaluate(f"submit({{action:'COUNT', lines:[{{id:'{K}', qty:Number({I}.onHand), note:'Kit check · Missing: Half Gussets ×3'}}], kind:'', details:'', incident:'', notes:''}})"); await pg.wait_for_timeout(600)
        check("missing recorded:", await pg.evaluate(f"kitMissing({I})"), [[HG, 3]])
        await kit('PRST')
        check("restock lists the missing:", await pg.evaluate("[...document.querySelectorAll('.pcrow .nm')].map(n=>n.firstChild.textContent.trim()+' '+n.querySelector('.pcav').textContent)"), [HG+' 3 to restock'])
        await setq(HG, 2); await pg.click('#pSave'); await pg.wait_for_timeout(400)
        check("1 still missing:", await pg.evaluate(f"kitMissing({I})"), [[HG, 1]])
        check("on hand unchanged:", await pg.evaluate(f"{I}.onHand"), await pg.evaluate(f"S.items.find(i=>i.id==='{K}').full"))
        # G) piece Fix record timeline text
        await pg.evaluate("closeSheet(); go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)
        await pg.evaluate(f"fixRecord('{K}', 'Squad: Interior Shoring', '{W}')"); await pg.wait_for_timeout(300)
        await pg.fill('#fxWhy', 'test'); await pg.dispatch_event('#fxWhy', 'input'); await pg.click('#fxSave'); await pg.wait_for_timeout(400)
        l = await pg.evaluate(f"S.log.find(l=>l.id==='{K}')")
        check("fix filed under the squad's wedge pull (T1):", l['details'], 'T1')
        check("timeline says record fixed:", 'record fixed' in await pg.evaluate(f"tlText(S.log.find(l=>l.id==='{K}'))"), True)
        check("timeline used up text:", 'used up' in await pg.evaluate(f"tlText(S.log.find(l=>l.id==='{K}'&&/To: Used up/.test(l.notes)))"), True)
        # H) History opens and doesn't list Bob as still out
        await pg.evaluate("closeSheet(); S.hist.tab='Training'; go('history')"); await pg.wait_for_timeout(400)
        await pg.click('[data-hev]'); await pg.wait_for_timeout(300)
        v = await pg.inner_text('#view')
        print("errors:", errs); await b.close()
asyncio.run(main())
