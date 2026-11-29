import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)  # prices need the admin PIN (demo 0000)
        await pg.evaluate("S.ctx.kind='Incident'; S.ctx.details='Nail test'")
        await pg.evaluate("go('quick')"); await pg.click('#qShore'); await pg.wait_for_timeout(300)
        await pg.click('[data-sbk="DT"]'); await pg.wait_for_timeout(200); await pg.fill('[data-sbi="h"]','108'); await pg.dispatch_event('[data-sbi="h"]','change'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelector('[data-sbnail]').scrollIntoView({block:'center'})"); await pg.screenshot(path="s_nails.png")
        await pg.fill('[data-sbi="h"]','108'); await pg.dispatch_event('[data-sbi="h"]','change'); await pg.wait_for_timeout(200)
        await pg.fill('[data-sbnail="8d"]','3990'); await pg.dispatch_event('[data-sbnail="8d"]','change'); await pg.wait_for_timeout(200)
        await pg.fill('[data-sbi="h"]','108'); await pg.dispatch_event('[data-sbi="h"]','change'); await pg.wait_for_timeout(200)
        await pg.click('#sbLog'); await pg.wait_for_timeout(500)
        print(json.dumps(await pg.evaluate("S.log.slice(0,10).filter(l=>/Nail/.test(l.item)).map(l=>[l.action,l.item,l.qty,l.notes])"),ensure_ascii=False))
        nb=await pg.evaluate("(()=>{const n=nailBox('8d'); return [n.i.onHand, nailOpen(n)]})()"); print("box onHand, open used:", nb)
        # second shore crosses box
        await pg.click('#qShore'); await pg.wait_for_timeout(300); await pg.click('[data-sbk="T"]'); await pg.wait_for_timeout(200)
        await pg.fill('[data-sbi="h"]','108'); await pg.dispatch_event('[data-sbi="h"]','change'); await pg.wait_for_timeout(200)
        await pg.click('#sbLog'); await pg.wait_for_timeout(500)
        print(json.dumps(await pg.evaluate("S.log.slice(0,10).filter(l=>/Nail/.test(l.item)).map(l=>[l.action,l.item,l.qty,l.notes])"),ensure_ascii=False))
        nb=await pg.evaluate("(()=>{const n=nailBox('8d'); return [n.i.onHand, nailOpen(n)]})()"); print("box onHand, open used:", nb)
        await pg.evaluate("go('reports')"); await pg.wait_for_timeout(800); await pg.evaluate("S.rep.mode='range'; render()"); await pg.click('[data-rq="all"]'); await pg.wait_for_timeout(300)
        print(await pg.evaluate("repText()"))
        print("errors:", errs); await b.close()
asyncio.run(main())
