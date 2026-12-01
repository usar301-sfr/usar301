import asyncio, json
from playwright.async_api import async_playwright
# Logging Used / Issue / Needs replacing for more than the app shows on the truck:
# warn with the list of short items; Go back = nothing logged; Log anyway needs a note, saved as "NOT ON HAND −N (had H): note".
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        (A, an), (B, bn) = await pg.evaluate("S.items.filter(i=>!(i.kit&&i.kit.length)&&Number(i.full)>=4).slice(0,2).map(i=>[i.id,i.item])")
        onhand = lambda i: pg.evaluate(f"S.items.find(x=>x.id==='{i}').onHand")
        logn = lambda: pg.evaluate("S.log.length")
        ctx = "kind:'Training', details:'Short test', incident:'', notes:''"
        # A: set to 1 on the truck (check-off count)
        await pg.evaluate(f"submit({{action:'COUNT', lines:[{{id:'{A}', qty:1}}], notes:''}})"); await pg.wait_for_timeout(300)
        check("A on hand set to 1:", await onhand(A), 1)
        startB = await onhand(B)

        # 1) within stock → no warning
        await pg.evaluate(f"window.__r=undefined; submit({{action:'USED', lines:[{{id:'{B}', qty:1}}], {ctx}}}).then(v=>window.__r=v); 0"); await pg.wait_for_timeout(400)
        check("within stock – no warning:", await pg.locator('.ovw').count(), 0)
        check("within stock – logged:", await onhand(B), startB-1)

        # 2) Used 3 of A (has 1) + 1 of B → warning lists only A
        n0 = await logn()
        await pg.evaluate(f"window.__r=undefined; submit({{action:'USED', lines:[{{id:'{A}', qty:3}},{{id:'{B}', qty:1}}], {ctx}}}).then(v=>window.__r=v); 0"); await pg.wait_for_timeout(400)
        check("short – warning shown:", await pg.locator('.ovw').count(), 1)
        w = await pg.inner_text('.ovw')
        check("warning title:", 'not enough on the truck' in w.lower(), True)
        check("lists A with numbers:", an in w and 'logging 3' in w and 'shows 1' in w and '2 not on hand' in w, True)
        check("does not list B:", bn in w, False)
        await pg.screenshot(path="s_short.png")
        check("Log anyway disabled without a note:", await pg.is_disabled('#ovwGo'), True)
        await pg.click('#ovwBack'); await pg.wait_for_timeout(300)
        check("Go back → nothing logged:", [await pg.evaluate("window.__r"), await logn(), await onhand(A)], [False, n0, 1])

        # 3) Log anyway with a note
        await pg.evaluate(f"window.__r=undefined; submit({{action:'USED', lines:[{{id:'{A}', qty:3}}], {ctx}}}).then(v=>window.__r=v); 0"); await pg.wait_for_timeout(400)
        await pg.fill('#ovwN', 'Count was off – there were 3'); await pg.dispatch_event('#ovwN', 'input')
        await pg.click('#ovwGo'); await pg.wait_for_timeout(500)
        check("Log anyway → logged, On Hand 0:", [await pg.evaluate("window.__r"), await onhand(A)], [True, 0])
        check("note marks it:", await pg.evaluate(f"S.log.find(l=>l.id==='{A}').notes"), 'NOT ON HAND −2 (had 1): Count was off – there were 3')

        # 4) Needs replacing also warns; Returned / Restocked never do
        await pg.evaluate(f"window.__r=undefined; submit({{action:'REPLACE', lines:[{{id:'{A}', qty:1}}], {ctx}}}).then(v=>window.__r=v); 0"); await pg.wait_for_timeout(400)
        check("Needs replacing with 0 on hand – warns:", await pg.locator('.ovw').count(), 1)
        await pg.click('#ovwBack'); await pg.wait_for_timeout(300)
        await pg.evaluate(f"window.__r=undefined; submit({{action:'RETURNED', lines:[{{id:'{A}', qty:1}}], {ctx}}}).then(v=>window.__r=v); 0"); await pg.wait_for_timeout(400)
        check("Returned – no short warning:", await pg.locator('.ovw').count(), 0)

        # 5) same item on two lines (e.g. Shore Builder) counts together: has 1, two lines of 1 → short by 1
        await pg.evaluate(f"window.__r=undefined; submit({{action:'USED', lines:[{{id:'{A}', qty:1}},{{id:'{A}', qty:1}}], {ctx}}}).then(v=>window.__r=v); 0"); await pg.wait_for_timeout(400)
        w2 = await pg.inner_text('.ovw') if await pg.locator('.ovw').count() else ''
        check("two lines of the same item add up:", 'logging 2' in w2 and '1 not on hand' in w2, True)
        print("errors:", errs); await b.close()
asyncio.run(main())
