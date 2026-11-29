import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(600)
        await pg.click("#siManual"); await pg.fill("#siName","Test"); await pg.click("#siGo"); await pg.wait_for_timeout(300)
        await pg.evaluate("go('inventory')"); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        # another member changes data behind the scenes – saved through the app's own store so the key can't drift
        await pg.evaluate("(()=>{const d=demo.load(); d.items[0].onHand=3; demo.save(d);})()")
        before = await pg.inner_text('[data-item="I001"] .cnt b')
        await pg.wait_for_timeout(31500)
        after = await pg.inner_text('[data-item="I001"] .cnt b')
        status = await pg.inner_text('#status')
        await pg.screenshot(path="s_refresh.png")
        if before.strip() == after.strip() or after.strip() != '3': errs.append(f"auto-refresh did not pick up the change ({before!r} -> {after!r})")
        print(before, '->', after, '|', status, '| errors:', errs)
        await b.close()
asyncio.run(main())
