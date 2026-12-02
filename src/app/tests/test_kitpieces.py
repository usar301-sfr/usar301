import asyncio, json
from playwright.async_api import async_playwright
# Kit screen: Pull / Put back / Restock by piece; optional Assign on Pull; required "who" on Put back when pieces are assigned;
# assigned pieces on Squads & Issued Gear; whole-kit actions and the ✓/✗ contents check under More.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        K = await pg.evaluate("S.items.find(i=>/Shoring Cache/.test(i.item)).id")
        pidx = lambda name: pg.evaluate(f"S.items.find(i=>i.id==='{K}').kit.findIndex(k=>k.n==={json.dumps(name)})")
        W, HG, FG = '2x4 Wedges', 'Half Gussets', 'Full Gussets'
        await pg.evaluate("S.ctx={kind:'Training', details:'Kit test', incident:'', at:Date.now()}; sset('usar301_ctx', JSON.stringify(S.ctx))")
        async def kit(action=None):
            await pg.evaluate("closeSheet(); go('inventory')"); await pg.wait_for_timeout(200)
            await pg.evaluate(f"itemSheet('{K}'{', {action:%s}' % json.dumps(action) if action else ''})"); await pg.wait_for_timeout(400)
        async def setq(name, v):
            x = await pidx(name); await pg.fill(f'[data-pv="{x}"]', str(v)); await pg.dispatch_event(f'[data-pv="{x}"]', 'change'); await pg.wait_for_timeout(150)
        toast = lambda: pg.evaluate("document.querySelector('#toast').textContent")
        ph = lambda: pg.evaluate(f"pieceHolders(S.items.find(i=>i.id==='{K}'))")

        # 1) screen layout
        await kit()
        check("no ✓/✗ checklist by default:", await pg.locator('[data-kc]').count(), 0)
        check("main buttons:", await pg.evaluate("[...document.querySelectorAll('.kitacts [data-sa]')].map(b=>b.dataset.sa+':'+b.textContent.trim())"), ['PUSE:Pull pieces', 'PRET:Put back', 'PRST:Restock'])
        check("Pull is the default:", await pg.evaluate("document.querySelector('.kitacts [data-sa].on').dataset.sa"), 'PUSE')
        await pg.screenshot(path="s_kit_pull.png")
        # 2) pull 8 wedges assigned to a squad
        await setq(W, 8)
        await pg.click('[data-pwq="Interior Shoring"]'); await pg.wait_for_timeout(150)
        await pg.click('#pSave'); await pg.wait_for_timeout(400)
        l = await pg.evaluate(f"S.log.find(l=>l.id==='{K}')")
        check("pull logged with assignment:", [l['action'], l['qty'], l['notes']], ['USED', 8, 'Kit piece: 2x4 Wedges · Issued to: Squad: Interior Shoring'])
        check("not a whole-kit holder:", await pg.evaluate(f"kitHolders('{K}')"), [])
        check("piece holder:", await ph(), [['Squad: Interior Shoring', W, 8]])
        # 3) pull 4 half gussets, nobody
        await kit(); await setq(HG, 4); await pg.click('#pSave'); await pg.wait_for_timeout(400)
        # 4) Squads shows the assigned pieces
        await pg.evaluate("closeSheet(); go('squads')"); await pg.wait_for_timeout(300)
        sq = await pg.inner_text('#view')
        check("Squads lists Kit › Piece ×8:", 'Shoring Cache › 2x4 Wedges' in sq and '×8' in sq, True)
        # 5) Put back requires who
        await kit('PRET')
        chips = await pg.evaluate("[...document.querySelectorAll('[data-pfrom]')].map(b=>b.textContent.trim())")
        check("who chips:", chips, ['Interior Shoring (squad) · 8 pcs', 'Not assigned · 4 pcs'])
        await pg.screenshot(path="s_kit_putback.png")
        n0 = await pg.evaluate(f"S.log.filter(l=>l.id==='{K}').length")
        await pg.click('#pSave') if await pg.locator('#pSave').is_enabled() else None
        await pg.wait_for_timeout(200)
        check("no pick → nothing logged:", await pg.evaluate(f"S.log.filter(l=>l.id==='{K}').length"), n0)
        await pg.click('[data-pfrom="Squad: Interior Shoring"]'); await pg.wait_for_timeout(200)
        check("squad picked → only their pieces listed:", await pg.evaluate("[...document.querySelectorAll('.pcrow .nm')].map(n=>n.firstChild.textContent.trim())"), [W])
        await setq(W, 9)
        check("can't put back more than they have:", await pg.input_value(f'[data-pv="{await pidx(W)}"]'), '8')
        await pg.click('#pSave'); await pg.wait_for_timeout(400)
        check("put back logged with who:", await pg.evaluate(f"S.log.find(l=>l.id==='{K}').notes"), 'Kit piece: 2x4 Wedges · Returned by: Squad: Interior Shoring')
        check("squad cleared:", await ph(), [])
        # 6) un-assigned put back (no holders now → no picker)
        await kit('PRET')
        check("no holders → no picker:", await pg.locator('[data-pfrom]').count(), 0)
        await setq(HG, 4); await pg.click('#pSave'); await pg.wait_for_timeout(400)
        check("half gussets back:", await pg.evaluate(f"pieceOut(S.items.find(i=>i.id==='{K}'))"), [])
        # 7) Restock by count
        await kit(); await setq(FG, 6); await pg.click('#pSave'); await pg.wait_for_timeout(400)
        await kit('PRST')
        check("restock lists only what's out:", await pg.evaluate("[...document.querySelectorAll('.pcrow .nm')].map(n=>n.firstChild.textContent.trim())"), [FG])
        await setq(FG, 6); await pg.click('#pSave'); await pg.wait_for_timeout(400)
        check("restock logged:", [await pg.evaluate(f"S.log.find(l=>l.id==='{K}').action"), await pg.evaluate(f"pieceOut(S.items.find(i=>i.id==='{K}'))")], ['RESTOCKED', []])
        # 8) Squads Check in on a piece opens Put back with that person picked
        await kit(); await setq(W, 5); await pg.fill('#pWho', 'Jake Perry'); await pg.dispatch_event('#pWho', 'input'); await pg.click('#pSave'); await pg.wait_for_timeout(400)
        await pg.evaluate("closeSheet(); go('squads')"); await pg.wait_for_timeout(300)
        await pg.click('[data-cip]'); await pg.wait_for_timeout(400)
        check("Check in → Put back with Jake picked:", [await pg.evaluate("document.querySelector('.kitacts [data-sa].on').dataset.sa"), await pg.evaluate("(document.querySelector('[data-pfrom].on')||{}).dataset?.pfrom||''")], ['PRET', 'Jake Perry'])
        # 9) admin Fix record on a piece
        await pg.evaluate("closeSheet(); go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)
        await pg.evaluate("go('squads')"); await pg.wait_for_timeout(300)
        await pg.click('[data-fx][data-fxp]'); await pg.wait_for_timeout(300)
        await pg.fill('#fxWhy', 'Wedges were put back without a name'); await pg.dispatch_event('#fxWhy', 'input'); await pg.click('#fxSave'); await pg.wait_for_timeout(400)
        check("fix record clears Jake's wedges:", await ph(), [])
        # 10) More ▸ whole-kit actions and the contents check
        await kit(); await pg.click('#kMore'); await pg.wait_for_timeout(200)
        check("More shows whole-kit actions:", await pg.evaluate("[...document.querySelectorAll('.kitmore [data-sa]')].map(b=>b.dataset.sa)"), ['USED','RETURNED','REPLACE','RESTOCKED','KCHK'])
        await pg.click('.kitmore [data-sa="KCHK"]'); await pg.wait_for_timeout(200)
        check("Check kit contents shows the ✓/✗ list:", await pg.locator('[data-kc]').count() > 0, True)
        await pg.click('.kitmore [data-sa="USED"]'); await pg.wait_for_timeout(200)
        await pg.fill('[data-iss="0"]', 'Chad Lobo'); await pg.dispatch_event('[data-iss="0"]', 'input'); await pg.click('#issSave'); await pg.wait_for_timeout(400)
        check("Issue whole kit still works:", await pg.evaluate(f"kitHolders('{K}')"), [['Chad Lobo', 1]])
        # 11) History event with piece lines opens fine
        await pg.evaluate("closeSheet(); S.hist.tab='Training'; go('history')"); await pg.wait_for_timeout(400)
        await pg.click('[data-hev]'); await pg.wait_for_timeout(300)
        check("History shows pieces under the person:", 'Shoring Cache › 2x4 Wedges' in await pg.inner_text('#view'), True)
        print("errors:", errs); await b.close()
asyncio.run(main())
