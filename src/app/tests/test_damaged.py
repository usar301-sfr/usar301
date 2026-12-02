import asyncio, json
from playwright.async_api import async_playwright
# "Needs replacing" is now "Damaged / OOS" (out of service) and needs a description of what's wrong.
# Same REPLACE action underneath, so the Sheet, Restock List and the Activity Log's still-waiting list keep working.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        A = await pg.evaluate("S.items.find(i=>!(i.kit&&i.kit.length)&&Number(i.full)>=4).id")
        reps = lambda: pg.evaluate(f"S.log.filter(l=>l.id==='{A}'&&l.action==='REPLACE')")
        toast = lambda: pg.evaluate("document.querySelector('#toast').textContent")
        # Log Items
        await pg.evaluate("S.quick=null; go('quick')"); await pg.wait_for_timeout(300)
        check("Log Items button says Damaged / OOS:", (await pg.inner_text('[data-act="REPLACE"]')).strip(), 'Damaged / OOS')
        await pg.click('[data-act="REPLACE"]'); await pg.wait_for_timeout(200)
        if await pg.locator('[data-kind="Training"][data-p="q"]').count():
            await pg.click('[data-kind="Training"][data-p="q"]')
            if await pg.locator('#qDet').count(): await pg.fill('#qDet', 'OOS test')
        await pg.click('#qAll'); await pg.wait_for_timeout(200)
        await pg.fill(f'[data-qty="{A}"]', '1'); await pg.dispatch_event(f'[data-qty="{A}"]', 'input')
        check("description box says required:", 'required' in (await pg.get_attribute('#qNotes', 'placeholder')).lower(), True)
        await pg.click('#qSave'); await pg.wait_for_timeout(300)
        check("no description → not saved:", len(await reps()), 0)
        check("no description → tells them:", 'describe' in (await toast()).lower(), True)
        await pg.fill('#qNotes', 'Cracked housing, tagged out'); await pg.dispatch_event('#qNotes', 'input')
        await pg.click('#qSave'); await pg.wait_for_timeout(400)
        r = await reps()
        check("with description → saved with it:", [len(r), r[0]['notes'] if r else None], [1, 'Cracked housing, tagged out'])
        # Activity Log label + filter
        await pg.evaluate("go('log')"); await pg.wait_for_timeout(300)
        check("Log row label:", 'DAMAGED / OOS' in (await pg.inner_text('.logrow')).upper(), True)
        check("filter button:", (await pg.inner_text('[data-la="REPLACE"]')).strip(), '⚠ Damaged / OOS · 1')
        # item screen
        await pg.evaluate(f"itemSheet('{A}',{{action:'REPLACE'}})"); await pg.wait_for_timeout(300)
        check("item screen button:", (await pg.inner_text('[data-sa="REPLACE"]')).strip(), 'Damaged / OOS')
        await pg.fill('#sQty', '1'); n = len(await reps())
        await pg.click('#sSave'); await pg.wait_for_timeout(300)
        check("item screen: no description → not saved:", len(await reps()), n)
        await pg.fill('#sNote', 'Bent tip'); await pg.click('#sSave'); await pg.wait_for_timeout(400)
        check("item screen: with description → saved:", len(await reps()), n + 1)
        # History wording
        await pg.evaluate("S.hist.tab='Training'; go('history')"); await pg.wait_for_timeout(400)
        await pg.click('[data-hev]'); await pg.wait_for_timeout(300)
        v = await pg.inner_text('#view')
        check("History says damaged / out of service:", 'damaged / out of service' in v.lower() and 'needs replacing' not in v.lower(), True)
        # no 'Needs replacing' wording left on the main screens
        left = []
        for r_ in ['home','quick','log','help']:
            await pg.evaluate(f"go('{r_}')"); await pg.wait_for_timeout(250)
            if 'needs replacing' in (await pg.inner_text('#view')).lower(): left.append(r_)
        check("old wording gone from screens:", left, [])
        print("errors:", errs); await b.close()
asyncio.run(main())
