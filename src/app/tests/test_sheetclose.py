import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(200)
        await pg.evaluate("go('inventory')"); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        pk = await pg.evaluate("S.items.find(x=>x.item.startsWith('USAR Packout #1')).id")
        await pg.click(f'[data-item="{pk}"]'); await pg.wait_for_timeout(300)
        await pg.evaluate("$('#sheet').scrollTop=2000"); await pg.wait_for_timeout(200)
        await pg.screenshot(path="s_sheet_scrolled.png")
        print("X visible after scroll:", await pg.is_visible('.sheet-x'), await pg.evaluate("$('.sheet-x').getBoundingClientRect().top"))
        await pg.tap('.sheet-x'); await pg.wait_for_timeout(300)
        print("closed by X:", not await pg.evaluate("$('#sheet').classList.contains('open')"))
        # swipe
        await pg.click(f'[data-item="{pk}"]'); await pg.wait_for_timeout(300)
        r = await pg.evaluate("""(()=>{const sh=$('#sheet'),t=sh.querySelector('.grab');const mk=(type,y)=>{const tc=new Touch({identifier:1,target:t,clientX:200,clientY:y});t.dispatchEvent(new TouchEvent(type,{touches:type==='touchend'?[]:[tc],changedTouches:[tc],bubbles:true,cancelable:true}))};
          mk('touchstart',100);mk('touchmove',150);mk('touchmove',260);mk('touchend',260);return sh.classList.contains('open')})()""")
        print("closed by swipe:", not r)
        # small swipe should not close
        await pg.click(f'[data-item="{pk}"]'); await pg.wait_for_timeout(300)
        r = await pg.evaluate("""(()=>{const sh=$('#sheet'),t=sh.querySelector('.grab');const mk=(type,y)=>{const tc=new Touch({identifier:1,target:t,clientX:200,clientY:y});t.dispatchEvent(new TouchEvent(type,{touches:type==='touchend'?[]:[tc],changedTouches:[tc],bubbles:true,cancelable:true}))};
          mk('touchstart',100);mk('touchmove',140);mk('touchend',140);return [sh.classList.contains('open'),sh.style.transform]})()""")
        print("small swipe stays open:", r)
        await pg.screenshot(path="s_sheet_top.png")
        print("errors:", errs); await b.close()
asyncio.run(main())
