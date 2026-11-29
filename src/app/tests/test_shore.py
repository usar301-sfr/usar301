import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)  # prices need the admin PIN (demo 0000)
        # compute every shore type with defaults
        res = await pg.evaluate("""SHORES.map(d=>{ const st=sbState(); const p={...st.v,size:d.sizes[0],stock:'best'}; try{ const R=sbCompute(d,p);
          return d.name+' | boards '+R.lumber.map(g=>g.size+':'+(g.plan?g.plan.length:'X')).join(',')+' | sheets '+R.sheets+' | from '+R.from.map(f=>f.q+' '+f.label).join(';')+' | $'+R.wholeCost.toFixed(2)+'/$'+R.lenCost.toFixed(2)+(R.warn.length?' | ⚠ '+R.warn.join(' / '):''); }catch(e){ return d.name+' ERROR '+e.message; } })""")
        print("\n".join(res))
        # 9 ft T shore, 12' vs 16' vs best
        for m in ['12','16','best']:
            r = await pg.evaluate(f"(()=>{{const d=SHORES[0]; const R=sbCompute(d,{{...sbState().v,h:108,n:1,stock:'{m}'}}); return R.lumber.map(g=>g.plan.map(b=>b.st.len/12+'ft: '+b.cuts.map(c=>c.label+' '+fmtLen(c.len)).join(' + ')).join(' || ')).join(' ## ')+' $'+R.wholeCost.toFixed(2)+' / $'+R.lenCost.toFixed(2)}})()")
            print(m, r)
        await pg.evaluate("go('quick')"); await pg.wait_for_timeout(200); await pg.click('#qShore'); await pg.wait_for_timeout(300); await pg.fill('[data-sbi="h"]','108'); await pg.dispatch_event('[data-sbi="h"]','change'); await pg.wait_for_timeout(200)
        await pg.screenshot(path="s_sb1.png")
        await pg.evaluate("$('#sheet').scrollTop=900"); await pg.screenshot(path="s_sb2.png")
        await pg.evaluate("$('#sheet').scrollTop=1700"); await pg.screenshot(path="s_sb3.png")
        await pg.click('[data-kind="Incident"][data-p="sb"]'); await pg.wait_for_timeout(200); await pg.fill('#sbDet','Bldg collapse 123 Main'); await pg.fill('#sbInc','2026-0400')
        await pg.fill('[data-sbi="h"]','108'); await pg.dispatch_event('[data-sbi="h"]','change'); await pg.wait_for_timeout(200)
        await pg.click('#sbLog'); await pg.wait_for_timeout(500)
        print("log:", json.dumps(await pg.evaluate("S.log.slice(0,6).map(l=>[l.action,l.item,l.qty,l.notes])"), ensure_ascii=False)[:900])
        await pg.evaluate("go('reports')"); await pg.wait_for_timeout(800); await pg.evaluate("S.rep.mode='range'; render()"); await pg.click('[data-rq="all"]'); await pg.wait_for_timeout(300)
        t1=await pg.evaluate("repText()"); await pg.click('[data-rchg="length"]'); await pg.wait_for_timeout(200); t2=await pg.evaluate("repText()")
        print(t1.split('Total before tax')[1][:30], '|', t2.split('Total before tax')[1][:30])
        await pg.evaluate("[...document.querySelectorAll('h2')].find(h=>/Consumables used/i.test(h.textContent)).scrollIntoView()"); await pg.screenshot(path="s_sb_rep.png")
        print("errors:", errs); await b.close()
asyncio.run(main())
