import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(200)
        await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(200); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        tb = await pg.evaluate("S.items.find(x=>x.item==='Tool Belt').id")
        await pg.click(f'[data-item="{tb}"]'); await pg.wait_for_timeout(300)
        await pg.click('.kitmore [data-sa="KCHK"]'); await pg.wait_for_timeout(200)   # kit contents check now lives under More
        for x in [0,1,3]: await pg.click(f'[data-kc="{x}"]')
        await pg.click('[data-kx="2"]'); await pg.click('[data-kp="2"]')
        print("disabled at 4/6:", await pg.evaluate("$('#kSave').disabled"), await pg.inner_text("#kSave"))
        await pg.click('[data-kx="4"]'); await pg.click('[data-kc="5"]')
        await pg.screenshot(path="s_kitcheck.png")
        print(await pg.inner_text("#kSave")); await pg.click("#kSave"); await pg.wait_for_timeout(400)
        print("log0:", await pg.evaluate("S.log[0].notes"), await pg.evaluate(f"kitMissing(S.items.find(x=>x.id==='{tb}'))"))
        await pg.click(f'[data-item="{tb}"]'); await pg.wait_for_timeout(300)
        await pg.click('.kitmore [data-sa="KCHK"]'); await pg.wait_for_timeout(200)
        for x in range(6): await pg.click(f'[data-kc="{x}"]')
        print(await pg.inner_text("#kSave")); await pg.click("#kSave"); await pg.wait_for_timeout(400)
        print("log0:", await pg.evaluate("S.log[0].notes"), await pg.evaluate(f"kitMissing(S.items.find(x=>x.id==='{tb}'))"))
        print("errs",errs); await b.close()
asyncio.run(main())
