import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(600)
        await pg.fill("#siName","Test"); await pg.click("#siGo")
        await pg.evaluate("go('inventory')")
        # another member changes data behind the scenes
        await pg.evaluate("""(()=>{const d=JSON.parse(localStorage.getItem('usar301_demo_v10')||'null')||demo.load(); d.items[0].onHand=3; localStorage.setItem('usar301_demo_v2',JSON.stringify(d));})()""")
        before = await pg.inner_text('[data-item="I001"] .cnt b')
        await pg.wait_for_timeout(31500)
        after = await pg.inner_text('[data-item="I001"] .cnt b')
        status = await pg.inner_text('#status')
        await pg.screenshot(path="s_refresh.png")
        print(before, after, status, errs)
        await b.close()
asyncio.run(main())
