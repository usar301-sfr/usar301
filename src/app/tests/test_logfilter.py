import asyncio, json
from playwright.async_api import async_playwright
# Activity Log: "Needs replacing" shows only what is STILL waiting (not yet restocked), with a count on the button;
# all filter buttons are visible on a phone (no sideways scrolling); "Restocked" still shows the history.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        # three plain (non-kit) items with a full load of 2 or more
        ids = await pg.evaluate("S.items.filter(i=>!(i.kit&&i.kit.length)&&Number(i.full)>=3).slice(0,3).map(i=>[i.id,i.item,Number(i.full)])")
        (A, an, af), (B, bn, bf), (C, cn, cf) = ids
        async def sub(action, iid, qty):
            await pg.evaluate(f"submit({{action:'{action}', lines:[{{id:'{iid}', qty:{qty}}}], kind:'Training', details:'Shoring drill', incident:'', notes:''}})"); await pg.wait_for_timeout(250)
        await sub('REPLACE', A, 2); await sub('RESTOCKED', A, 2)   # A: fully restocked → not waiting
        await sub('REPLACE', B, 1)                                   # B: waiting 1
        await sub('REPLACE', C, 3); await sub('RESTOCKED', C, 1)   # C: 2 of 3 still needed
        await pg.evaluate("go('log')"); await pg.wait_for_timeout(400)

        btn = lambda a: pg.locator(f'[data-la="{a}"]')
        check("all filter buttons fit on screen (no sideways scroll):", await pg.evaluate("[...document.querySelectorAll('[data-la]')].every(b=>b.getBoundingClientRect().right<=390)"), True)
        check("Needs replacing button is right after All:", await pg.evaluate("[...document.querySelectorAll('[data-la]')].slice(0,3).map(b=>b.dataset.la)"), ['All','REPLACE','RESTOCKED'])
        check("Needs replacing button shows count of items waiting:", (await btn('REPLACE').inner_text()).strip().endswith('2'), True)

        await btn('REPLACE').click(); await pg.wait_for_timeout(300)
        rows = await pg.locator('.logrow').all_inner_texts()
        check("only waiting items listed:", sorted(any(n in r for r in rows) for n in [an, bn, cn]), sorted([False, True, True]))
        check(f"{an} (restocked) not listed:", any(an in r for r in rows), False)
        check(f"{cn} shows 2 of 3 still needed:", any(cn in r and '2 of 3 still needed' in r for r in rows), True)
        check(f"{bn} shows 1 still needed:", any(bn in r and '1 still needed' in r for r in rows), True)
        await pg.screenshot(path="s_logfilter.png")

        # On Hand back at Full Load (e.g. a check-off count) also clears it
        await pg.evaluate(f"submit({{action:'COUNT', lines:[{{id:'{B}', qty:{bf}}}], notes:''}})"); await pg.wait_for_timeout(300)
        await pg.evaluate("go('log')"); await pg.wait_for_timeout(300)
        check("count to full clears it – button shows 1:", (await btn('REPLACE').inner_text()).strip().endswith('1'), True)

        # restock the rest → empty state, button has no count
        await sub('RESTOCKED', C, 2); await pg.evaluate("go('log')"); await pg.wait_for_timeout(300)
        await btn('REPLACE').click(); await pg.wait_for_timeout(300)
        check("nothing waiting → no rows:", await pg.locator('.logrow').count(), 0)
        check("nothing waiting → friendly message:", 'Nothing waiting' in await pg.inner_text('#view'), True)

        # Restocked still shows the history (A ×2, C ×1, C ×2)
        await btn('RESTOCKED').click(); await pg.wait_for_timeout(300)
        check("Restocked shows history entries:", await pg.locator('.logrow').count(), 3)
        print("errors:", errs); await b.close()
asyncio.run(main())
