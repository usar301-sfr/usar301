import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        it = await pg.evaluate("(()=>{const i=S.items.find(x=>!(x.kit&&x.kit.length)&&Number(x.full)>=4); i.onHand=i.full;return [i.id,i.item,i.onHand,i.full]})()")
        print("item:",it)
        # under: return 0 extra when used first
        await pg.evaluate(f"void (window._a=submit({{action:'USED',lines:[{{id:'{it[0]}',qty:2}}],kind:'Training',details:'t'}}))"); await pg.wait_for_timeout(600)
        print('after used', await pg.evaluate(f"S.items.find(x=>x.id==='{it[0]}').onHand"), await pg.evaluate("!!document.querySelector('.ovw')"))
        await pg.evaluate(f"void (window._b=submit({{action:'RETURNED',lines:[{{id:'{it[0]}',qty:2}}],kind:'Training',details:'t'}}))"); await pg.wait_for_timeout(400)
        print("return to full, no warning:", await pg.evaluate("!!document.querySelector('.ovw')"))
        await pg.evaluate(f"void (window._p=submit({{action:'RETURNED',lines:[{{id:'{it[0]}',qty:3}}],kind:'Incident',incident:'26-123',details:''}}))"); await pg.wait_for_timeout(300)
        print("warning shown:", await pg.is_visible('.ovw'), "go disabled:", await pg.is_disabled('#ovwGo'))
        await pg.screenshot(path="s_over.png")
        await pg.click('#ovwBack'); print("go back result:", await pg.evaluate("window._p"), "onHand:", await pg.evaluate(f"S.items.find(x=>x.id==='{it[0]}').onHand"))
        await pg.evaluate(f"void (window._p=submit({{action:'RETURNED',lines:[{{id:'{it[0]}',qty:3}}],kind:'Incident',incident:'26-123',details:''}}))"); await pg.wait_for_timeout(300)
        await pg.fill('#ovwN','Mutual aid straps from Goose Creek'); await pg.click('#ovwGo'); await pg.wait_for_timeout(500)
        print("saved:", await pg.evaluate("window._p"), "onHand:", await pg.evaluate(f"S.items.find(x=>x.id==='{it[0]}').onHand"))
        print("log note:", await pg.evaluate("S.log[0].notes||JSON.stringify(S.log[0])"))
        print("errors:", errs); await b.close()
asyncio.run(main())
