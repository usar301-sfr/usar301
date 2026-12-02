import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("go('inventory')"); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        pk = await pg.evaluate("S.items.find(x=>x.item.startsWith('USAR Packout #2')).id")
        await pg.click(f'[data-item="{pk}"]'); await pg.wait_for_timeout(300)
        await pg.click('#kMore'); await pg.click('.kitmore [data-sa="KCHK"]'); await pg.wait_for_timeout(300)   # contents check is under More
        print("set:", await pg.evaluate("(()=>{const s=$(\"#sheet\");s.scrollTop=120;return [s.scrollTop,s.scrollHeight,s.clientHeight]})()"))
        await pg.screenshot(path="s_sub_closed.png")
        await pg.evaluate("document.querySelector('[data-sk]').click()"); await pg.wait_for_timeout(200)
        st=await pg.evaluate("$('#sheet').scrollTop"); print("scroll kept after toggle:", st)
        await pg.evaluate("document.querySelector('.skb [data-kc]').click()"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelectorAll('.skb [data-kx]')[1].click()"); await pg.wait_for_timeout(200)
        print("scroll after tap:", await pg.evaluate("$('#sheet').scrollTop"))
        await pg.screenshot(path="s_sub_open.png")
        print("errors:", errs); await b.close()
asyncio.run(main())
