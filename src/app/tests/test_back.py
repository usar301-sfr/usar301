import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        st=lambda: pg.evaluate("[S.route, S.hist.ev?'ev':'', $('#backBtn').hidden]")
        print("home:", await st())
        await pg.click('[data-go="inventory"]'); print("inv:", await st())
        await pg.evaluate("go('squads')"); print("squads:", await st())
        await pg.screenshot(path="s_back.png", clip={"x":0,"y":0,"width":390,"height":120})
        await pg.click('#backBtn'); await pg.wait_for_timeout(200); print("back→", await st())
        # sheet open: back closes sheet first
        await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        await pg.click('[data-item]'); await pg.wait_for_timeout(200)
        await pg.go_back(); await pg.wait_for_timeout(300); print("phone-back with sheet open → closes sheet, stays:", await st(), await pg.evaluate("$('#sheet').classList.contains('open')"))
        await pg.go_back(); await pg.wait_for_timeout(300); print("browser back→", await st())
        # history detail
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:S.items[0].id,qty:1}}],kind:'Incident',details:'Test call'}})"); await pg.wait_for_timeout(300)
        await pg.evaluate("go('history')"); await pg.wait_for_timeout(800); await pg.click('[data-hev]'); await pg.wait_for_timeout(200); print("detail:", await st())
        await pg.click('#backBtn'); await pg.wait_for_timeout(200); print("back→", await st())
        await pg.click('#backBtn'); await pg.wait_for_timeout(200); print("back→", await st())
        print("errors:", errs); await b.close()
asyncio.run(main())
