import asyncio
from playwright.async_api import async_playwright
F=lambda s: s.replace("\n"," | ")[:400]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, accept_downloads=True)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        ids = await pg.evaluate("({cs:S.items.find(x=>/Chainsaw, M18/.test(x.item)).id, ak:S.items.find(x=>x.item==='Airbag Kit').id, sc:S.items.find(x=>x.item==='Shoring Cache').id, ws:S.items.find(x=>/^2.4.8/.test(x.item)||/plywood/i.test(x.item)).id})")
        print(ids)
        I="kind:'Incident',details:'Bldg collapse 123 Main St',incident:'2026-0301'"
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:'{ids['cs']}',qty:2,note:'Issued to: Squad: Exterior Shoring'}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:'{ids['ak']}',qty:1,note:'Issued to: Squad: Interior Shoring'}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"submit({{action:'TRANSFER',lines:[{{id:'{ids['cs']}',qty:1,note:'From: Squad: Exterior Shoring · To: Squad: Interior Shoring'}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:'{ids['sc']}',qty:6,piece:'2x4 Wedges'}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"submit({{action:'USED',lines:[{{id:'{ids['ws']}',qty:3}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"submit({{action:'RETURNED',lines:[{{id:'{ids['ak']}',qty:1,note:'Returned by: Squad: Interior Shoring · Missing/damaged: Paratech hose ×1'}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"submit({{action:'RETURNED',lines:[{{id:'{ids['cs']}',qty:1,note:'Returned by: Squad: Interior Shoring'}}],{I}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate("submit({action:'USED',lines:[{id:'%s',qty:1}],kind:'Training',details:'Trench rescue drill'})" % ids['ws']); await pg.wait_for_timeout(300)
        await pg.evaluate("go('history')"); await pg.wait_for_timeout(800)
        print('sheet open?', await pg.evaluate("$('#sheet').classList.contains('open')"), await pg.evaluate('S.me && S.me.name')); await pg.screenshot(path='s_hist_list.png')
        print("list:", F(await pg.inner_text('#view')))
        await pg.click('[data-hev]'); await pg.wait_for_timeout(300); print('after click sheet:', await pg.evaluate("$('#sheet').classList.contains('open')"), await pg.evaluate('S.me && S.me.name'))
        await pg.screenshot(path="s_hist_detail.png"); await pg.evaluate("[...document.querySelectorAll('h2')].find(h=>/Items used/i.test(h.textContent)).scrollIntoView()"); await pg.screenshot(path="s_hist_tl.png")
        print("detail:", F(await pg.inner_text('#view'))[:400])
        async with pg.expect_download() as dl: await pg.click('#hCsv')
        d=await dl.value; path=await d.path(); print("csv name:", d.suggested_filename); print(open(path).read()[:400])
        await pg.click('#hBack'); await pg.click('[data-htab="Training"]'); await pg.wait_for_timeout(200)
        print("training tab:", F(await pg.inner_text('#view'))[:200])
        print("errors:", errs); await b.close()
asyncio.run(main())
