import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("S.ctx.kind='Incident'; S.ctx.details='Trench collapse 11/25'; S.ctx.incident='2026-0300001'")
        await pg.evaluate("go('inventory')"); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        sc = await pg.evaluate("S.items.find(x=>x.item==='Shoring Cache').id")
        await pg.click(f'[data-item="{sc}"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-sa="PUSE"]'); await pg.wait_for_timeout(200)
        for _ in range(6): await pg.click('[data-pp="0"]')
        for _ in range(2): await pg.click('[data-pp="2"]')
        await pg.evaluate("document.querySelector('[data-sa=PUSE]').scrollIntoView()")
        await pg.screenshot(path="s_pull.png")
        print("btn:", await pg.inner_text('#pSave'))
        await pg.click('#pSave'); await pg.wait_for_timeout(500)
        print("kit onHand:", await pg.evaluate(f"S.items.find(x=>x.id==='{sc}').onHand"), "out:", await pg.evaluate(f"pieceOut(S.items.find(x=>x.id==='{sc}'))"))
        print("log:", await pg.evaluate("S.log.slice(0,2).map(l=>[l.action,l.item,l.qty,l.notes])"))
        row = await pg.inner_text(f'[data-item="{sc}"]'); print("row:", row.replace("\n"," | "))
        await pg.evaluate(f"document.querySelector('[data-item=\"{sc}\"]').scrollIntoView({{block:'center'}})"); await pg.screenshot(path="s_pcsrow.png")
        # put back 4 wedges with no ctx
        await pg.evaluate("S.ctx.kind=''; S.ctx.details=''")
        await pg.click(f'[data-item="{sc}"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-sa="PRET"]'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelector('[data-sa=PRET]').scrollIntoView()")
        await pg.screenshot(path="s_putback.png")
        for _ in range(4): await pg.click('[data-pp="0"]')
        await pg.click('[data-pp="2"]'); await pg.click('[data-pp="2"]'); 
        await pg.click('#pSave'); await pg.wait_for_timeout(500)
        print("after return out:", await pg.evaluate(f"pieceOut(S.items.find(x=>x.id==='{sc}'))"), "last:", await pg.evaluate("[S.log[0].kind,S.log[0].details,S.log[0].incident]"))
        # report
        await pg.evaluate("go('reports')"); await pg.wait_for_timeout(800)
        print("report:", await pg.evaluate("repText()"))
        print("errors:", errs); await b.close()
asyncio.run(main())
