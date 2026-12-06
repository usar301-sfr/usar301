import asyncio, json, os
from playwright.async_api import async_playwright
# Kit Put back all / Restock all: fills every piece up to what is out (the stock number) – never over;
# Save checks again, so a put back can never go past the stock number.
# Restock whole kit on a kit that is already on the truck refills its pieces – it never adds a 2nd kit.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome"); errs=[]
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        pg = await b.new_page(viewport={"width":390,"height":844}); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+os.getcwd()+"/Index.html"); await pg.wait_for_timeout(700)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(800)
        await pg.evaluate("S.ctx={action:'USED',kind:'Training',details:'Drill',incident:''}")
        I = "S.items.find(x=>x.item==='Shoring Cache')"
        kid = await pg.evaluate(I+".id")
        async def pull(lines):
            await pg.evaluate(f"submit({{action:'USED', lines:{json.dumps(lines)}.map(l=>({{id:'{kid}',...l}})), incident:'', details:'Drill', notes:'', kind:'Training'}})"); await pg.wait_for_timeout(400)
        await pull([{'qty':3,'piece':'2x4 Wedges','note':''},{'qty':2,'piece':'4x4 Wedges','note':''}])
        out = f"pieceOut({I})"
        check("out", await pg.evaluate(out), [['2x4 Wedges',3],['4x4 Wedges',2]])
        await pg.evaluate(f"itemSheet('{kid}',{{action:'PRET'}})"); await pg.wait_for_timeout(400)
        check("Put back all button", (await pg.inner_text('#pAll')).split('–')[0].strip(), 'Put back all · 5 pcs')
        await pg.click('#pAll'); await pg.wait_for_timeout(200)
        vals = await pg.evaluate("[...document.querySelectorAll('[data-pv]')].map(x=>x.value)")
        check("fills to what is out", vals, ['3','2'])
        await pg.click('#pAll'); await pg.wait_for_timeout(200)
        check("tap again clears", await pg.evaluate("[...document.querySelectorAll('[data-pv]')].map(x=>x.value)"), ['0','0'])
        await pg.click('#pAll'); await pg.wait_for_timeout(200)
        # someone else puts 1 wedge back while this screen is open
        await pull([])
        await pg.evaluate(f"api.logEntry({{action:'RETURNED', lines:[{{id:'{kid}',qty:1,piece:'2x4 Wedges',note:''}}], incident:'', details:'Drill', notes:'', kind:'Training', name:'X', unit:''}}).then(d=>{{ S.log=d.log; }})"); await pg.wait_for_timeout(300)
        await pg.click('#pSave'); await pg.wait_for_timeout(600)
        check("never over: all pieces back, none extra", await pg.evaluate(out), [])
        rets = await pg.evaluate(f"S.log.filter(l=>l.id==='{kid}'&&l.action==='RETURNED').map(l=>l.item+':'+l.qty)")
        check("saved only up to stock (2 + 2, plus the 1 from the other phone)", sorted(rets), sorted(['Shoring Cache › 2x4 Wedges:1','Shoring Cache › 2x4 Wedges:2','Shoring Cache › 4x4 Wedges:2']))
        check("kit count unchanged", await pg.evaluate(I+".onHand"), 1)
        # Restock all
        await pull([{'qty':4,'piece':'Half Gussets','note':''}])
        await pg.evaluate(f"itemSheet('{kid}',{{action:'PRST'}})"); await pg.wait_for_timeout(400)
        check("Restock all button", (await pg.inner_text('#pAll')).split('–')[0].strip(), 'Restock all · 4 pcs')
        await pg.click('#pAll'); await pg.click('#pSave'); await pg.wait_for_timeout(600)
        check("restocked to full", await pg.evaluate(out), [])
        await pg.evaluate(f"itemSheet('{kid}',{{action:'PRET'}})"); await pg.wait_for_timeout(300)
        check("nothing out: no button", await pg.locator('#pAll').count(), 0)
        # Restock whole kit while the kit is on the truck (photo 12/6): refill pieces, never a 2nd kit
        await pull([{'qty':5,'piece':'Half Gussets','note':''},{'qty':2,'piece':'Full Gussets','note':''}])
        await pg.evaluate(f"itemSheet('{kid}',{{action:'PUSE'}})"); await pg.wait_for_timeout(300)
        await pg.click('#kMore'); await pg.wait_for_timeout(200)
        await pg.click('.kitmore [data-sa="RESTOCKED"]'); await pg.wait_for_timeout(300)
        check("Restock whole kit → refill pieces", "already on the truck" in await pg.inner_text('#sheet'), True)
        check("pieces filled to stock", await pg.evaluate("[...document.querySelectorAll('[data-pv]')].map(x=>x.value)"), ['2','5'])
        await pg.click('#pSave'); await pg.wait_for_timeout(600)
        check("no 'more than a full load' warning", await pg.locator('.ovw').count(), 0)
        check("kit count stays 1", await pg.evaluate(I+".onHand"), 1)
        check("all pieces back to stock", await pg.evaluate(out), [])
        await pg.evaluate(f"itemSheet('{kid}',{{action:'RESTOCKED'}})"); await pg.wait_for_timeout(300)
        check("full kit: nothing to restock", "is full" in await pg.inner_text('#sheet') and await pg.locator('#pSave').count()==0, True)
        # kit really gone from the truck: Restock whole kit still adds the kit
        await pg.evaluate(f"(()=>{{ const d=demo.load(); d.items.find(x=>x.id==='{kid}').onHand=0; demo.save(d); }})()"); await pg.evaluate("refresh(true)"); await pg.wait_for_timeout(400)
        await pg.evaluate(f"itemSheet('{kid}',{{action:'RESTOCKED'}})"); await pg.wait_for_timeout(300)
        check("kit off the truck: whole-kit restock form", await pg.locator('#sSave').count(), 1)
        print("errors:", errs); await b.close()
asyncio.run(main())
