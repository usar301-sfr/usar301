import asyncio
from playwright.async_api import async_playwright
F=lambda s: s.replace("\n"," | ")[:300]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.fill("#siUnit","Eng. 301 · A Shift"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("S.ctx.kind='Incident'; S.ctx.details='Bldg collapse Main St'; S.ctx.incident='2026-0301'")
        await pg.evaluate("go('inventory')"); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        cs = await pg.evaluate("S.items.find(x=>/Chainsaw, M18/.test(x.item)).id")
        # issue 2 chainsaws to squad Exterior Shoring
        await pg.click(f'[data-item="{cs}"]'); await pg.wait_for_timeout(300)
        await pg.click('#sInc'); await pg.click('[data-sqfill="Exterior Shoring"]'); await pg.wait_for_timeout(200)
        print("btn:", await pg.inner_text('#sSave'), "qty", await pg.input_value('#sQty'))
        await pg.screenshot(path="s_issue_item.png")
        await pg.click('#sSave'); await pg.wait_for_timeout(500)
        # kit issue to squad
        ak = await pg.evaluate("S.items.find(x=>x.item==='Airbag Kit').id")
        await pg.click(f'[data-item="{ak}"]'); await pg.wait_for_timeout(300)
        await pg.click('#kMore'); await pg.click('.kitmore [data-sa="USED"]'); await pg.wait_for_timeout(200)   # whole-kit Issue is under More
        await pg.click('[data-isq="Interior Shoring"]'); await pg.wait_for_timeout(200)
        await pg.click('#issSave'); await pg.wait_for_timeout(500)
        print("row:", F(await pg.inner_text(f'[data-item="{cs}"]')))
        await pg.evaluate("go('squads')"); await pg.wait_for_timeout(200)
        await pg.screenshot(path="s_squads.png")
        print("board:", F(await pg.inner_text('#view')))
        # move 1 chainsaw to Interior Shoring
        await pg.click(f'[data-mv="Squad: Exterior Shoring"][data-mvi="{cs}"]'); await pg.wait_for_timeout(200)
        await pg.click('#mvDec'); await pg.click('[data-sqfill="Interior Shoring"]'); await pg.wait_for_timeout(200)
        print("mv btn:", await pg.inner_text('#mvGo')); await pg.click('#mvGo'); await pg.wait_for_timeout(500)
        print("holders:", await pg.evaluate(f"kitHolders('{cs}')"), "onHand", await pg.evaluate(f"S.items.find(x=>x.id==='{cs}').onHand"))
        # check in chainsaw from Interior Shoring (no ctx)
        await pg.evaluate("S.ctx.kind=''; S.ctx.details=''"); await pg.evaluate("render()")
        await pg.click(f'[data-ci="Squad: Interior Shoring"][data-cii="{cs}"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path="s_checkin_item.png")
        await pg.click('[data-hret="Squad: Interior Shoring"]'); await pg.wait_for_timeout(500)
        print("after ci holders:", await pg.evaluate(f"kitHolders('{cs}')"), "onHand", await pg.evaluate(f"S.items.find(x=>x.id==='{cs}').onHand"), "last", await pg.evaluate("[S.log[0].action,S.log[0].notes,S.log[0].kind,S.log[0].details]"))
        print("events:", await pg.evaluate("repEvents(S.log).map(e=>e.kind+':'+e.details)"))
        print("errors:", errs); await b.close()
asyncio.run(main())
