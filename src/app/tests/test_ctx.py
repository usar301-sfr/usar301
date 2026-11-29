import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx=await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2); pg=await ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        # someone else logs a training
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.fill("#siUnit","A Shift"); await pg.click("#siGo"); await pg.wait_for_timeout(1500)
        await pg.evaluate("go('quick')"); await pg.wait_for_timeout(300)
        await pg.click('[data-kind="Training"][data-p="q"]'); await pg.fill('#qDet','Structural collapse drill 11/27')
        await pg.evaluate("const it=S.items.find(i=>!isKit(i)); S.quick.qty[it.id]=1;"); await pg.evaluate("render()")
        await pg.click('#qSave') if await pg.query_selector('#qSave') else None
        await pg.wait_for_timeout(800)
        print("log kinds:", await pg.evaluate("S.log.slice(0,2).map(l=>l.kind+' '+l.details)"))
        # new person, fresh ctx
        await pg.evaluate("localStorage.removeItem('usar301_ctx'); S.ctx={action:'USED',kind:'',details:'',incident:''}; _ctxSaved=''; S.me={name:'Chris Savage',unit:'Special Operations',shift:'Staff'}; go('home')"); await pg.wait_for_timeout(300)
        print("bar:", await pg.inner_text('#ctxbar'))
        await pg.screenshot(path="c1.png")
        await pg.click('#cbOpen'); await pg.wait_for_timeout(300); await pg.screenshot(path="c2.png")
        await pg.click('[data-act="cs"]'); await pg.wait_for_timeout(300)
        print("bar after join:", await pg.inner_text('#ctxbar'))
        await pg.evaluate("go('quick')"); await pg.wait_for_timeout(300); await pg.screenshot(path="c3.png")
        # reload persists
        await pg.reload(); await pg.wait_for_timeout(1500); print("after reload:", await pg.evaluate("S.ctx.kind+' / '+S.ctx.details"))
        # shore builder shows summary
        await pg.evaluate("openShoreBuilder()"); await pg.wait_for_timeout(300); print("sb summary:", bool(await pg.query_selector('#sbCtxChg')))
        await pg.evaluate("closeSheet()")
        await pg.evaluate("go('quick')"); await pg.wait_for_timeout(200); await pg.click('#qCtxChg'); await pg.wait_for_timeout(200); await pg.screenshot(path="c4.png")
        print("errors:",errs); await b.close()
asyncio.run(main())
