import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("openDrawer()"); print("drawer:", (await pg.inner_text('#drawer')).replace('\n',' | ')[-120:])
        await pg.click('#signOut'); await pg.wait_for_timeout(300); await pg.screenshot(path="s_signedout.png")
        print("signed out view:", await pg.is_visible('#soIn'), "stored:", await pg.evaluate("localStorage.getItem('usar301_me')"))
        await pg.reload(); await pg.wait_for_timeout(2500)
        print("after reload sign-in sheet open:", await pg.evaluate("$('#sheet').classList.contains('open')"))
        await pg.evaluate("closeSheet()"); print("view after closing sheet:", await pg.is_visible('#soIn'))
        await pg.click('#soIn'); await pg.wait_for_timeout(200); await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(300)
        print("back in:", await pg.evaluate("S.me.name"), await pg.is_visible('.hero'))
        print("errors:", errs); await b.close()
asyncio.run(main())
