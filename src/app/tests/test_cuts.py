import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)  # prices need the admin PIN (demo 0000)
        print(await pg.evaluate("CUTS.map(c=>{const x=cutCost(c); return c.name+': '+(x?x.src+' $'+x.stock+'/'+x.per+' = $'+x.price.toFixed(3):'none')})"))
        sc=await pg.evaluate("S.items.find(x=>x.item==='Shoring Cache').id"); dg=await pg.evaluate("S.items.find(x=>x.item==='Double Gussets').id")
        I="kind:'Incident',details:'Trench',incident:'1'"
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:'{sc}',qty:6,piece:'2x4 Wedges'}},{{id:'{sc}',qty:4,piece:'Half Gussets'}},{{id:'{sc}',qty:2,piece:'4x4 Wedges'}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:'{dg}',qty:2}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate("go('reports')"); await pg.wait_for_timeout(800); await pg.evaluate("S.rep.mode='range'; render()"); await pg.click('[data-rq="all"]'); await pg.wait_for_timeout(300)
        print(await pg.evaluate("repText()"))
        await pg.evaluate("[...document.querySelectorAll('h2')].find(h=>/Consumables used/i.test(h.textContent)).scrollIntoView()"); await pg.screenshot(path="s_cut_rep.png")
        await pg.evaluate("go('cuts')"); await pg.wait_for_timeout(200); await pg.screenshot(path="s_cuts1.png")
        await pg.evaluate("window.scrollTo(0,1100)"); await pg.screenshot(path="s_cuts2.png")
        print("errors:", errs); await b.close()
asyncio.run(main())
