import asyncio, json
from playwright.async_api import async_playwright
# Shore Builder: pickets (1" × 36" per the FOG) come off the truck's "Pickets" item by count, not listed as hardware.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        PK = await pg.evaluate("S.items.find(i=>i.item==='Pickets').id")
        R = lambda k, v: pg.evaluate(f"(()=>{{ const d=SHORES.find(s=>s.k==='{k}'), R=sbCompute(d,{json.dumps(v)}); return {{from:R.from.filter(f=>f.id==='{PK}').map(f=>[f.q,f.label]), hw:R.hw.map(h=>h[0]), lines:sbLines(R,'x').filter(l=>l.id==='{PK}').map(l=>l.qty)}}; }})()")
        base = {"ih":96,"angle":45,"size":"4x4","n":2,"rs":96,"soil":False}
        r = await R('RS', base)
        check("solid raker ×2 on paving → 6 pickets from the truck:", r['from'], [[6, 'Pickets (1" × 36")']])
        check("not listed as hardware:", [h for h in r['hw'] if 'picket' in h.lower()], [])
        check("logged by count:", r['lines'], [6])
        r = await R('RS', {**base, "soil":True})
        check("on soil → 12:", r['lines'], [12])
        r = await R('RP', {**base, "n":1})
        check("split sole raker → 2:", r['lines'], [2])
        r = await R('T', {"h":96,"n":1})
        check("T-shore → no pickets:", r['lines'], [])
        # on screen: listed under "From the truck", with the count
        await pg.evaluate("sbState(); S.sb.k='RS'; Object.assign(S.sb.v,{ih:96,angle:45,size:'4x4',n:2,rs:96,soil:false})")
        await pg.evaluate("openShoreBuilder()"); await pg.wait_for_timeout(400)
        await pg.evaluate("Object.assign(S.sb.v,{ih:96}); document.querySelector('[data-sbk=\"RS\"]')&&document.querySelector('[data-sbk=\"RS\"]').click()"); await pg.wait_for_timeout(300)
        if await pg.locator('[data-sbf="ih"][data-u="ft"]').count():
            await pg.fill('[data-sbf="ih"][data-u="ft"]','8'); await pg.fill('[data-sbf="ih"][data-u="in"]','0'); await pg.dispatch_event('[data-sbf="ih"][data-u="in"]','change')
        else:
            await pg.fill('[data-sbi="ih"]','96'); await pg.dispatch_event('[data-sbi="ih"]','change')
        await pg.wait_for_timeout(400)
        v = await pg.inner_text('#view') if await pg.locator('#view').count() else ''
        s = v + (await pg.inner_text('#sheet') if await pg.locator('#sheet').count() else '')
        check("screen shows 3 × Pickets (one raker):", '3 × Pickets (1" × 36")' in s and 'picket (sole anchor' not in s, True)
        print("errors:", errs); await b.close()
asyncio.run(main())
