import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        async def dollars(route):
            await pg.evaluate(f"go('{route}')"); await pg.wait_for_timeout(600); return '$' in (await pg.inner_text('#view'))
        await pg.evaluate("submit({action:'USED',lines:[{id:S.items.find(x=>/Plywood/.test(x.item)).id,qty:1}],kind:'Incident',details:'X'})"); await pg.wait_for_timeout(300)
        print("crew:", {r: await dollars(r) for r in ['home','restock','cuts','history','reports']})
        await pg.evaluate("openDrawer()"); print("crew menu has Reports:", 'Reports' in await pg.inner_text('#drawer')); await pg.evaluate("closeDrawer()")
        await pg.evaluate("go('quick')"); await pg.click('#qShore'); await pg.wait_for_timeout(300); print("crew builder $:", '$' in await pg.inner_text('#sheet')); await pg.evaluate("closeSheet()")
        await pg.evaluate("go('history')"); await pg.wait_for_timeout(500); await pg.click('[data-hev]'); await pg.wait_for_timeout(200); print("crew history detail $:", '$' in await pg.inner_text('#view'))
        await pg.evaluate("S.me={name:'Chris Savage',unit:'Special Operations',shift:'Staff'}; render()")
        print("admin:", {r: await dollars(r) for r in ['restock','cuts','reports']})
        await pg.evaluate("go('quick')"); await pg.click('#qShore'); await pg.wait_for_timeout(300)
        # measurements start blank, so there is nothing to price until a height is entered
        print("admin builder $ before height:", '$' in await pg.inner_text('#sheet'))
        await pg.fill('[data-sbi="h"]', '108'); await pg.dispatch_event('[data-sbi="h"]', 'change'); await pg.wait_for_timeout(300)
        print("admin builder $:", '$' in await pg.inner_text('#sheet'))
        await pg.evaluate("document.querySelector('.admcost').scrollIntoView({block:'center'})"); await pg.screenshot(path="s_admcost.png")
        print("errors:", errs); await b.close()
asyncio.run(main())
