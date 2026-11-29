import asyncio
from playwright.async_api import async_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,"shots")+"/"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+os.path.join(HERE,"..","app","Index.html")); await pg.wait_for_timeout(1500)
        async def shot(n):
            await pg.wait_for_timeout(250)
            await pg.evaluate("""(()=>{ document.querySelectorAll('.banner').forEach(b=>b.style.display='none'); const st=document.querySelector('#status')||[...document.querySelectorAll('header *')].find(e=>/^Preview/.test(e.textContent)&&!e.children.length); if(st) st.textContent='Live · 9:55 PM'; })()""")
            await pg.screenshot(path=OUT+n+".png")
        await shot("01_signin")
        await pg.click('[data-sish="B"]') if await pg.query_selector('[data-sish="B"]') else None
        await shot("02_signin_shift")
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.fill("#siUnit","Eng. 301 · A Shift"); await pg.click("#siGo"); await pg.wait_for_timeout(2000)
        # sample activity
        await pg.evaluate("""(async()=>{ const f=r=>S.items.find(x=>r.test(x.item)).id; const I={kind:'Incident',details:'Bldg collapse 123 Main St',incident:'2026-0412'};
          await submit({action:'USED',lines:[{id:f(/Chainsaw, M18/),qty:1,note:'Issued to: Squad: Exterior Shoring'}],...I});
          await submit({action:'USED',lines:[{id:f(/^Airbag Kit$/),qty:1,note:'Issued to: Squad: Interior Shoring'}],...I});
          await submit({action:'USED',lines:[{id:f(/Plywood/),qty:2},{id:f(/^2x4x12$/),qty:3}],...I});
          await submit({action:'USED',lines:[{id:f(/^Shoring Cache$/),qty:6,piece:'2x4 Wedges'}],...I});
          await submit({action:'USED',lines:[{id:f(/Utility Rope/),qty:6}],...I});
          await submit({action:'USED',lines:[{id:f(/Ear Plugs|N95/),qty:4}],kind:'Training',details:'Trench rescue drill'}); })()""")
        await pg.wait_for_timeout(1200)
        await pg.evaluate("go('home')"); await shot("03_overview")
        await pg.evaluate("window.scrollTo(0,520)"); await shot("04_overview2")
        await pg.evaluate("openDrawer()"); await shot("05_menu"); await pg.evaluate("closeDrawer()")
        await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(200); await shot("06_logistics")
        await pg.evaluate("secState={}; const L=[...new Set(S.items.map(i=>i.loc))]; secState[S.items.find(x=>/Plywood/.test(x.item)).loc]=true; render()"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelectorAll('.lochd')[0].scrollIntoView()"); await pg.evaluate("window.scrollBy(0,-120)"); await shot("07_logistics_open")
        await pg.evaluate("go('quick')"); await shot("08_quick")
        await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true)")
        await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(200)
        ak=await pg.evaluate("S.items.find(x=>x.item==='USAR Packout #2').id")
        await pg.click(f'[data-item="{ak}"]'); await pg.wait_for_timeout(300); await shot("09_kit")
        await pg.evaluate("$('#sheet').scrollTop=700"); await shot("10_kit_issue")
        await pg.evaluate("closeSheet()")
        sc=await pg.evaluate("S.items.find(x=>x.item==='Shoring Cache').id")
        await pg.click(f'[data-item="{sc}"]'); await pg.wait_for_timeout(300); await pg.click('[data-sa="PUSE"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-pp="0"]'); await pg.click('[data-pp="0"]'); await pg.evaluate("document.querySelector('[data-sa=PUSE]').scrollIntoView()"); await shot("11_pieces")
        await pg.evaluate("closeSheet()")
        cs=await pg.evaluate("S.items.find(x=>/Chainsaw, M18/.test(x.item)).id")
        await pg.click(f'[data-item="{cs}"]'); await pg.wait_for_timeout(300); await pg.click('[data-sqfill="Rescue"]'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelector('#sWho').scrollIntoView({block:'center'})"); await shot("12_issue_item"); await pg.evaluate("closeSheet()")
        await pg.evaluate("go('squads')"); await shot("13_squads")
        await pg.evaluate("go('home')"); await pg.click('#ovShore'); await pg.wait_for_timeout(300); await shot("14_shore1")
        await pg.fill('[data-sbi="h"]','108'); await pg.dispatch_event('[data-sbi="h"]','change'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.rp').scrollIntoView({block:'start'}); $('#sheet').scrollTop-=60"); await shot("15_shore2")
        await pg.evaluate("document.querySelector('[data-sbnail]').scrollIntoView({block:'center'})"); await shot("16_shore3"); await pg.evaluate("closeSheet()")
        await pg.evaluate("go('checkoff')"); await pg.wait_for_timeout(200); await shot("17_checkoff")
        await pg.evaluate("window.scrollTo(0,700)"); await shot("18_checkoff2")
        await pg.evaluate("go('history')"); await pg.wait_for_timeout(900); await shot("19_history")
        await pg.click('[data-hev]'); await pg.wait_for_timeout(300); await shot("20_history_detail")
        await pg.evaluate("[...document.querySelectorAll('h2')].find(h=>/Timeline/.test(h.textContent)).scrollIntoView()"); await shot("21_history_tl")
        await pg.evaluate("go('restock')"); await shot("22_restock")
        await pg.evaluate("go('cuts')"); await shot("23_cuts")
        await pg.evaluate("go('weather')"); await pg.wait_for_timeout(800); await shot("24_weather")
        # admin
        await pg.evaluate("S.me={name:'Chris Savage',unit:'Special Operations',shift:'Staff'}; go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300); await shot("25_admin")
        await pg.evaluate("go('reports')"); await pg.wait_for_timeout(800); await pg.evaluate("S.rep.mode='range'; render()"); await pg.click('[data-rq="all"]'); await pg.wait_for_timeout(300); await shot("26_reports")
        print("errors:", errs); await b.close()
asyncio.run(main())
