import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 1100}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Christian Woods"); await pg.click("#siGo"); await pg.wait_for_timeout(200)
        await pg.evaluate("go('checkoff')"); await pg.wait_for_timeout(300)
        print("disabled at start:", await pg.evaluate("$('#cSave').disabled"), await pg.inner_text('#cSave'))
        await pg.fill("#cMiles","12,345a"); 
        for k in ['ext','fluids','engine','mobile','runlights','emlights','horns','liftgate','tires']: await pg.click(f'[data-tck="{k}"][data-v="ok"]')
        print("3 of 4:", await pg.evaluate("$('#cSave').disabled"))
        await pg.click('[data-tck="port"][data-v="x"]')
        await pg.screenshot(path="s_truckcheck.png")
        print("needs note:", await pg.evaluate("$('#cSave').disabled"), await pg.inner_text('#cSave'))
        await pg.fill("#cTNotes","Portable #2 battery dead")
        await pg.screenshot(path="s_truckcheck.png")
        print(await pg.inner_text('#cSave')); await pg.click('#cSave'); await pg.wait_for_timeout(400)
        print("log0:", await pg.evaluate("S.log[0].action+' | '+S.log[0].item+' | '+S.log[0].notes"), "route", await pg.evaluate("S.route"))
        print("lastMiles:", await pg.evaluate("lastMiles()"))
        # second check lower mileage warns
        await pg.evaluate("go('checkoff')"); await pg.wait_for_timeout(200)
        await pg.fill("#cMiles","12000")
        for k in ["ext","fluids","engine","mobile","port","runlights","emlights","horns","liftgate","tires"]: await pg.click(f'[data-tck="{k}"][data-v="ok"]')
        await pg.click('[data-match="Entry Wall"]') if False else None
        await pg.click('#cSave'); await pg.wait_for_timeout(300); print("after first tap route:", await pg.evaluate("S.route"))
        await pg.click('#cSave'); await pg.wait_for_timeout(400); print("after second tap route:", await pg.evaluate("S.route"), await pg.evaluate("S.log[0].notes"))
        await pg.evaluate("go('reports')"); await pg.wait_for_timeout(400)
        print("report has truck check item:", 'Truck check' in await pg.inner_text('#view'))
        await pg.evaluate("go('home')"); await pg.wait_for_timeout(200)
        print([t for t in (await pg.inner_text('#view')).split('\n') if 'Last check' in t])
        print("errs",errs); await b.close()
asyncio.run(main())
