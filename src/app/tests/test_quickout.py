import asyncio, json
from playwright.async_api import async_playwright
# Log Items (On scene ▸ Log Used / Returned): Returned / Needs replacing / Restocked list ONLY items that are out
# (On Hand below full load, or issued to someone). Used still lists everything. "Show all items" escape hatch.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        total = await pg.evaluate("S.items.length")
        (A, an), (B, bn), (C, cn) = await pg.evaluate("S.items.filter(i=>!(i.kit&&i.kit.length)&&Number(i.full)>=4).slice(0,3).map(i=>[i.id,i.item])")
        ctx = "kind:'Training', details:'Out test', incident:'', notes:''"
        await pg.evaluate(f"submit({{action:'USED', lines:[{{id:'{A}', qty:2}}], {ctx}}})"); await pg.wait_for_timeout(300)                         # A: 2 used
        await pg.evaluate(f"submit({{action:'USED', lines:[{{id:'{B}', qty:1, note:'Issued to: Jake Perry'}}], {ctx}}})"); await pg.wait_for_timeout(300)  # B: issued to Jake
        expect_out = await pg.evaluate("S.items.filter(i=>(Number(i.full)>0&&Number(i.onHand)<Number(i.full))||kitHolders(i.id).length).map(i=>i.id).sort()")
        rows = lambda: pg.evaluate("[...document.querySelectorAll('[data-qty]')].map(x=>x.dataset.qty).sort()")
        act = lambda a: pg.click(f'[data-act="{a}"]')
        await pg.evaluate("S.quick=null; go('quick')"); await pg.wait_for_timeout(400)
        check("Used lists every item:", len(await rows()), total)

        for a in ['RETURNED','REPLACE','RESTOCKED']:
            await act(a); await pg.wait_for_timeout(300)
            r = await rows()
            check(f"{a}: only items that are out:", r, expect_out)
            check(f"{a}: includes used + issued items:", A in r and B in r and C not in r, True)
            check(f"{a}: label says how many are out:", f"only items that are out ({len(expect_out)})" in (await pg.inner_text('#view')), True)
        txt = await pg.inner_text('#view')
        check("row shows how many are out:", '2 out' in txt, True)
        await pg.screenshot(path="s_quickout.png")

        # Show all items → everything; picking a hidden item keeps it visible after switching back
        await pg.click('#qAll'); await pg.wait_for_timeout(300)
        check("Show all items → every item:", len(await rows()), total)
        await pg.fill(f'[data-qty="{C}"]', '1'); await pg.dispatch_event(f'[data-qty="{C}"]', 'input'); await pg.wait_for_timeout(200)
        await act('RETURNED'); await pg.wait_for_timeout(300)
        r = await rows()
        check("picked item stays visible:", C in r, True)
        await pg.fill(f'[data-qty="{C}"]', '0'); await pg.dispatch_event(f'[data-qty="{C}"]', 'input')

        # Search still works inside the filtered list
        await pg.evaluate("S.quick.all=false; render()"); await pg.wait_for_timeout(200)
        await pg.fill('#qQ', bn[:6]); await pg.dispatch_event('#qQ', 'input'); await pg.wait_for_timeout(300)
        r = await rows()
        check("search inside out-items:", B in r and A not in r, True)

        # Nothing out → friendly message + Show all
        await pg.fill('#qQ', ''); await pg.dispatch_event('#qQ', 'input'); await pg.wait_for_timeout(200)
        await pg.evaluate(f"submit({{action:'RETURNED', lines:[{{id:'{A}', qty:2}}], {ctx}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"submit({{action:'RETURNED', lines:[{{id:'{B}', qty:1, note:'Returned by: Jake Perry'}}], {ctx}}})"); await pg.wait_for_timeout(300)
        left = await pg.evaluate("S.items.filter(i=>(Number(i.full)>0&&Number(i.onHand)<Number(i.full))||kitHolders(i.id).length).length")
        if left == 0:
            await pg.evaluate("go('quick')"); await pg.wait_for_timeout(300)
            check("nothing out → message:", 'Nothing is out' in await pg.inner_text('#view'), True)
        print("errors:", errs); await b.close()
asyncio.run(main())
