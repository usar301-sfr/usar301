import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(600)
        await pg.click("#siManual"); await pg.fill("#siName","Test"); await pg.click("#siGo")
        await pg.evaluate("go('inventory'); S.items.forEach(i=>secState[i.loc]=true); render()"); await pg.evaluate("S.inv.cat='All'; S.inv.q='strut'; render()")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path="s_struts.png", full_page=True)
        print(errs)
        await b.close()
asyncio.run(main())
