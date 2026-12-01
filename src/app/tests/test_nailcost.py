import asyncio, json
from playwright.async_api import async_playwright
# Nails are never priced per nail (decision 12/1/2026): the Shore Builder's cost ignores nail box prices.
# Nails are still counted from the open box and a whole box comes off the truck when it's used up.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        cost = lambda: pg.evaluate("(()=>{ const d=SHORES.find(s=>s.k==='DT'); const R=sbCompute(d,{...sbState().v,h:108,n:2,size:d.sizes[0],stock:'best'}); return [Math.round(R.wholeCost*100), Math.round(R.lenCost*100), Object.values(R.nails).reduce((a,q)=>a+q,0)>0]; })()")
        with_prices = await cost()
        check("shore uses nails:", with_prices[2], True)
        await pg.evaluate("S.items.filter(i=>/nails/i.test(i.item)).forEach(i=>i.price=null)")
        no_prices = await cost()
        check("cost is the same with or without nail box prices:", with_prices[:2], no_prices[:2])
        print("errors:", errs); await b.close()
asyncio.run(main())
