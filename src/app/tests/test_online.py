import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome"); pg=await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(1500)
        await pg.evaluate("setCtx({kind:'Training',details:'Collapse drill',incident:''}); go('checkoff')"); await pg.wait_for_timeout(300)
        await pg.evaluate("api.ping()"); 
        await pg.evaluate("openDrawer()"); await pg.wait_for_timeout(200); print("menu has it:", "Who's Logged In" in await pg.inner_text('#drawer')); await pg.evaluate("closeDrawer()")
        await pg.evaluate("go('online')"); await pg.wait_for_timeout(300); print("locked:", await pg.inner_text('#view') )
        await pg.click('#onUnlock'); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)
        await pg.evaluate("go('online')"); await pg.wait_for_timeout(600)
        print((await pg.inner_text('#view'))[:500].replace('\n',' | '))
        await pg.screenshot(path="on1.png"); await pg.evaluate("window.scrollTo(0,900)"); await pg.wait_for_timeout(200); await pg.screenshot(path="on2.png")
        print("errors:",errs); await b.close()
asyncio.run(main())
