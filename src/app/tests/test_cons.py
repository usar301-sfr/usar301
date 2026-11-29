import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)  # prices need the admin PIN (demo 0000)
        I="kind:'Incident',details:'Bldg collapse',incident:'2026-0301'"
        ids=await pg.evaluate("({ply:S.items.find(x=>/Plywood/.test(x.item)).id, nails:S.items.find(x=>/16d Duplex/.test(x.item)).id, blade:S.items.find(x=>/12\" x 44T/.test(x.item)).id, cs:S.items.find(x=>/Chainsaw, M18/.test(x.item)).id, sc:S.items.find(x=>x.item==='Shoring Cache').id, hose:S.items.find(x=>/High Pressure Air Hose/.test(x.item)).id})")
        for l in [f"{{id:'{ids['ply']}',qty:4}}",f"{{id:'{ids['nails']}',qty:1}}",f"{{id:'{ids['blade']}',qty:1}}",f"{{id:'{ids['sc']}',qty:6,piece:'2x4 Wedges'}}"]:
            await pg.evaluate(f"submit({{action:'USED',lines:[{l}],{I}}})"); await pg.wait_for_timeout(250)
        await pg.evaluate(f"submit({{action:'REPLACE',lines:[{{id:'{ids['hose']}',qty:1}}],{I}}})"); await pg.wait_for_timeout(250)
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:'{ids['cs']}',qty:1,note:'Issued to: Squad: Rescue'}}],{I}}})"); await pg.wait_for_timeout(250)
        await pg.evaluate("go('reports')"); await pg.wait_for_timeout(800)
        await pg.evaluate("S.rep.mode='range'; render()"); await pg.click('[data-rq="all"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path="s_rep1.png")
        await pg.evaluate("[...document.querySelectorAll('h2')].find(h=>/Consumables used/i.test(h.textContent)).scrollIntoView()"); await pg.screenshot(path="s_rep2.png")
        await pg.evaluate("[...document.querySelectorAll('h2')].find(h=>/Equipment used/i.test(h.textContent)).scrollIntoView()"); await pg.screenshot(path="s_rep3.png")
        print(await pg.evaluate("repText()"))
        print("errors:", errs); await b.close()
asyncio.run(main())
