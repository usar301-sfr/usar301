import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        ids = await pg.evaluate("S.items.filter(x=>x.loc===S.items[1].loc).slice(0,6).map(x=>[x.id,x.item,x.full,x.onHand])"); print(ids)
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:'{ids[0][0]}',qty:2}},{{id:'{ids[1][0]}',qty:{ids[1][2]}}}],kind:'Training',details:'tone test'}})"); await pg.wait_for_timeout(500)
        await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(200)
        await pg.evaluate("secState={}; secState[S.items[1].loc]=true; render(); setTimeout(()=>document.querySelectorAll(".lochd")[1].scrollIntoView(),0)"); await pg.wait_for_timeout(200)
        await pg.screenshot(path="s_tone.png")
        print("errors:", errs); await b.close()
asyncio.run(main())
