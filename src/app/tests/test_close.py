import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome"); pg=await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(1500)
        # create a training and issue a kit to a squad
        await pg.evaluate("setCtx({kind:'Training',details:'Collapse drill 11/27',incident:''})")
        kit = await pg.evaluate("S.items.find(i=>isKit(i)).id")
        await pg.evaluate(f"submit({{action:'USED', lines:[{{id:'{kit}', qty:1, note:'Issued to: Squad: Interior Shoring'}}], kind:'Training', details:'Collapse drill 11/27', incident:'', notes:''}})"); await pg.wait_for_timeout(500)
        await pg.evaluate("go('closeout')"); await pg.wait_for_timeout(300); await pg.screenshot(path="k1.png")
        await pg.click('[data-co="0"]'); await pg.wait_for_timeout(300); await pg.screenshot(path="k2.png")
        await pg.click('#cwNext'); await pg.wait_for_timeout(200)
        print("next disabled before checks:", await pg.evaluate("$('#cwNext').disabled"))
        await pg.click('#cwA1'); await pg.click('#cwA2'); await pg.fill('#cwNote','Released 1600'); await pg.screenshot(path="k3.png"); await pg.click('#cwNext'); await pg.wait_for_timeout(200)
        await pg.fill('#cwType','clos'); print("go disabled 'clos':", await pg.evaluate("$('#cwGo').disabled")); await pg.fill('#cwType','close'); await pg.screenshot(path="k4.png")
        await pg.click('#cwGo'); await pg.wait_for_timeout(600)
        print("ctx after close:", repr(await pg.evaluate("S.ctx.details")), "| active:", await pg.evaluate("activeEvents().map(e=>e.details)"), "| log0:", await pg.evaluate("S.log[0].action+' '+S.log[0].notes"))
        await pg.screenshot(path="k5.png")
        await pg.click('[data-ro="0"]'); await pg.wait_for_timeout(200); print("armed:", await pg.inner_text('[data-ro="0"]')); await pg.click('[data-ro="0"]'); await pg.wait_for_timeout(500)
        print("after reopen active:", await pg.evaluate("activeEvents().map(e=>e.details)"))
        await pg.evaluate("go('history')"); await pg.wait_for_timeout(800); await pg.click('[data-htab="Training"]'); await pg.wait_for_timeout(300); print("hist tag:", (await pg.inner_text('.hcard'))[:60].replace('\n',' '))
        print("errors:",errs); await b.close()
asyncio.run(main())
