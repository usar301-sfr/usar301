import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 1500})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","T"); await pg.click("#siGo"); await pg.wait_for_timeout(200)
        await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(300)
        print("collapsed items shown:", await pg.evaluate("document.querySelectorAll('[data-item]').length"), "sections:", await pg.evaluate("document.querySelectorAll('[data-sec]').length"))
        await pg.screenshot(path="s_sections.png")
        await pg.click('[data-sec="Work Bench Upper"]'); await pg.wait_for_timeout(200)
        print("after open WBU:", await pg.evaluate("document.querySelectorAll('[data-item]').length"))
        await pg.fill("#invQ","chainsaw"); await pg.wait_for_timeout(300)
        print("search chainsaw items:", await pg.evaluate("[...document.querySelectorAll('[data-item] .nm')].map(x=>x.textContent)"))
        await pg.fill("#invQ",""); await pg.wait_for_timeout(200)
        await pg.click("#secAll"); await pg.wait_for_timeout(200)
        print("expand all:", await pg.evaluate("document.querySelectorAll('[data-item]').length"), await pg.inner_text("#secAll"))
        await pg.reload(); await pg.wait_for_timeout(800); await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(300)
        print("remembered after reload:", await pg.evaluate("document.querySelectorAll('[data-item]').length"))
        print("errs",errs); await b.close()
asyncio.run(main())
