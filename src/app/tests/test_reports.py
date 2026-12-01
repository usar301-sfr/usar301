import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName", "Chris Savage"); await pg.fill("#siUnit", "Eng. 306"); await pg.click("#siGo"); await pg.wait_for_timeout(300)
        await pg.evaluate("go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)  # prices need the admin PIN (demo 0000)
        async def answer_short():  # 'Not enough on the truck' warning: log it anyway, as a crew would when the count is off
            if await pg.locator('.ovw').count(): await pg.fill('#ovwN','test: count was off'); await pg.click('#ovwGo'); await pg.wait_for_timeout(300)
        task = asyncio.ensure_future(pg.evaluate("""(async()=>{
          await submit({action:'USED',lines:[{id:'I001',qty:12},{id:'I008',qty:2},{id:'I003',qty:3}],kind:'Incident',details:'461 Navona Dr – 11/19',incident:'2026-0268581',notes:''});
          await submit({action:'RETURNED',lines:[{id:'I001',qty:3}],kind:'Incident',details:'461 Navona Dr – 11/19',incident:'2026-0268581',notes:''});
          await submit({action:'USED',lines:[{id:'I003',qty:4}],kind:'Training',details:'Shoring drill 11/20',incident:'',notes:''});
          await submit({action:'RESTOCKED',lines:[{id:'I008',qty:2}],notes:''});
        })()"""))
        while not task.done(): await answer_short(); await asyncio.sleep(0.2)
        await task; await pg.wait_for_timeout(400)
        await pg.evaluate("go('reports')"); await pg.wait_for_timeout(400)
        await pg.screenshot(path="s_rep_range.png", full_page=True)
        print("range:", (await pg.inner_text("table.rp tr.tot")).replace("\n"," "))
        await pg.click('[data-rm="event"]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path="s_rep_event.png", full_page=True)
        print("event:", (await pg.inner_text("table.rp tr.tot")).replace("\n"," "))
        await pg.select_option("#rEv", index=0); await pg.wait_for_timeout(100)
        print("opts:", await pg.eval_on_selector_all("#rEv option","o=>o.map(x=>x.textContent)"))
        await pg.evaluate("S.rep.mode='range'; S.rep.kind='Training'; render()"); await pg.wait_for_timeout(100)
        print("training:", (await pg.inner_text("table.rp tr.tot")).replace("\n"," "))
        await pg.evaluate("S.rep.kind='All'; render()")
        await pg.click('[data-rq="last"]'); await pg.wait_for_timeout(100)
        print("last year empty:", await pg.inner_text(".empty"))
        await pg.evaluate("S.rep.mode='event'; render()")
        print(await pg.evaluate("repText()"))
        await pg.emulate_media(media="print"); await pg.screenshot(path="s_rep_print.png", full_page=True)
        print("errs", errs); await b.close()
asyncio.run(main())
