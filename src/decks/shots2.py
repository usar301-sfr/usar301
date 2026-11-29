import asyncio
from playwright.async_api import async_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,"shots")+"/"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+os.path.join(HERE,"..","app","Index.html")); await pg.wait_for_timeout(1200)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.fill("#siUnit","Eng. 301 · A Shift"); await pg.click("#siGo"); await pg.wait_for_timeout(2000)
        async def shot(n):
            await pg.wait_for_timeout(250)
            await pg.evaluate("""(()=>{ document.querySelectorAll('.banner').forEach(b=>b.style.display='none'); const st=document.querySelector('#status')||[...document.querySelectorAll('header *')].find(e=>/^Preview/.test(e.textContent)&&!e.children.length); if(st) st.textContent='Live · 9:55 PM'; })()""")
            await pg.screenshot(path=OUT+n+".png")
        await pg.evaluate("""(async()=>{ const f=r=>S.items.find(x=>r.test(x.item)).id; await submit({action:'USED',lines:[{id:f(/^Airbag Kit$/),qty:1,note:'Issued to: Squad: Interior Shoring'}],kind:'Incident',details:'Bldg collapse 123 Main St',incident:'2026-0412'}); })()""")
        await pg.wait_for_timeout(600)
        await pg.evaluate("go('squads')"); await pg.wait_for_timeout(200)
        await pg.click('[data-ci="Squad: Interior Shoring"]'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('[data-rk], .kitlist').scrollIntoView({block:'start'}); $('#sheet').scrollTop-=80"); await shot("28_kitcheckin")
        await pg.evaluate("closeSheet(); go('home')"); await pg.click('#ovShore'); await pg.wait_for_timeout(300)
        await pg.click('[data-sbk="RS"]'); await pg.wait_for_timeout(200)
        await pg.fill('[data-sbi="ih"]','96'); await pg.dispatch_event('[data-sbi="ih"]','change'); await pg.wait_for_timeout(200)
        await pg.fill('[data-sbn="n"]','2'); await pg.dispatch_event('[data-sbn="n"]','change'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.rp').scrollIntoView({block:'start'}); $('#sheet').scrollTop-=70"); await shot("27_raker")
        print("errors:", errs); await b.close()
asyncio.run(main())
