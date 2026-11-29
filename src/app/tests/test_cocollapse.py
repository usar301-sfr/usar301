import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 1300}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","T"); await pg.click("#siGo"); await pg.wait_for_timeout(200)
        await pg.evaluate("go('checkoff')"); await pg.wait_for_timeout(300)
        await pg.fill("#cMiles","5000")
        print("items visible collapsed:", await pg.evaluate("document.querySelectorAll('[data-count]').length"), "sections:", await pg.evaluate("document.querySelectorAll('[data-cosec]').length"))
        await pg.screenshot(path="s_co_collapsed.png")
        await pg.click('[data-cosec="Lumber racks"]'); await pg.wait_for_timeout(200)
        print("miles kept:", await pg.input_value("#cMiles"), "items:", await pg.evaluate("document.querySelectorAll('[data-count]').length"))
        await pg.click('[data-match="Lumber racks"]'); await pg.wait_for_timeout(150)
        print("prog:", await pg.inner_text('[data-prog="Lumber racks"]'))
        await pg.click('[data-cosec="Lumber racks"]'); await pg.wait_for_timeout(200)
        print("closed, counts kept:", await pg.evaluate("Object.keys(S.check.counts).length"), await pg.inner_text('[data-prog="Lumber racks"]'))
        await pg.click('#coAll'); await pg.wait_for_timeout(200); print("expand all items:", await pg.evaluate("document.querySelectorAll('[data-count]').length"))
        print("errs",errs); await b.close()
asyncio.run(main())
