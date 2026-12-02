import asyncio, json
from playwright.async_api import async_playwright
# Returns must say who brought gear back whenever someone has it issued.
# "Not issued to anyone" is only allowed for gear used without being issued (out − issued), and only up to that many.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        A, an = await pg.evaluate("(()=>{ const i=S.items.find(i=>!(i.kit&&i.kit.length)&&Number(i.full)>=8); return [i.id,i.item]; })()")
        ctx = "kind:'Training', details:'Return test', incident:'', notes:''"
        async def sub(action, qty, note=''):
            await pg.evaluate(f"submit({{action:'{action}', lines:[{{id:'{A}', qty:{qty}, note:{json.dumps(note)}}}], {ctx}}})"); await pg.wait_for_timeout(300)
        holders = lambda: pg.evaluate(f"kitHolders('{A}')")
        rets = lambda: pg.evaluate(f"S.log.filter(l=>l.id==='{A}'&&l.action==='RETURNED').length")
        toast = lambda: pg.evaluate("document.querySelector('#toast').textContent")
        await sub('USED', 3, 'Issued to: Marion Gibbs'); await sub('USED', 2)          # 3 issued to Marion, 2 used in a shore (not issued)
        async def quick(qty):
            await pg.evaluate("S.quick=null; go('quick')"); await pg.wait_for_timeout(300)
            await pg.click('[data-act="RETURNED"]'); await pg.wait_for_timeout(200)
            if await pg.locator('[data-kind="Training"][data-p="q"]').count():
                await pg.click('[data-kind="Training"][data-p="q"]'); await pg.wait_for_timeout(100)
                if await pg.locator('#qDet').count(): await pg.fill('#qDet', 'Return test')
            await pg.fill(f'[data-qty="{A}"]', str(qty)); await pg.dispatch_event(f'[data-qty="{A}"]', 'input'); await pg.wait_for_timeout(200)

        # 1) Log Items ▸ Returned: item someone holds → must pick who
        await quick(3)
        chips = await pg.evaluate(f"[...document.querySelectorAll('[data-qfrom=\"{A}\"]')].map(b=>b.textContent.trim())")
        check("who-chips shown:", chips, ['Marion Gibbs · has 3', 'Not issued to anyone · 2'])
        await pg.evaluate("document.querySelector('.whoback').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(200)
        await pg.screenshot(path="s_returnwho.png")
        n0 = await rets()
        await pg.click('#qSave'); await pg.wait_for_timeout(300)
        check("no pick → not saved:", await rets(), n0)
        check("no pick → tells them:", 'Who brought back' in await toast(), True)
        # 2) pick Marion → saved with her name, she's off the list
        await pg.click(f'[data-qfrom="{A}"][data-h="Marion Gibbs"]'); await pg.wait_for_timeout(150)
        await pg.click('#qSave'); await pg.wait_for_timeout(400)
        check("picked Marion → note:", await pg.evaluate(f"S.log.find(l=>l.id==='{A}'&&l.action==='RETURNED').notes"), 'Returned by: Marion Gibbs')
        check("Marion off the list:", await holders(), [])
        # 3) the 2 used in the shore → "Not issued to anyone" works, up to 2
        await quick(3)
        check("nobody holds it now → no picker:", await pg.evaluate(f"[...document.querySelectorAll('[data-qfrom=\"{A}\"]')].map(b=>b.textContent.trim())"), [])
        n1 = await rets()
        await pg.fill(f'[data-qty="{A}"]', '2'); await pg.dispatch_event(f'[data-qty="{A}"]', 'input')
        await pg.click('#qSave'); await pg.wait_for_timeout(400)
        check("2 back, nobody holding → saved:", await rets(), n1 + 1)
        # 3b) someone holds it and "Not issued to anyone" is picked for more than were used un-issued → blocked
        await sub('USED', 2, 'Issued to: Marion Gibbs'); await sub('USED', 1)          # Marion has 2, 1 used in a shore
        await quick(2)
        await pg.click(f'[data-qfrom="{A}"][data-h=""]'); await pg.wait_for_timeout(150)
        nb = await rets(); await pg.click('#qSave'); await pg.wait_for_timeout(300)
        check("not-issued pick for 2 when only 1 → blocked:", await rets(), nb)
        check("…says only 1 wasn't issued:", 'Only 1' in await toast(), True)
        await pg.fill(f'[data-qty="{A}"]', '2'); await pg.click(f'[data-qfrom="{A}"][data-h="Marion Gibbs"]'); await pg.wait_for_timeout(150)
        await pg.click('#qSave'); await pg.wait_for_timeout(400)
        await quick(1); await pg.click('#qSave'); await pg.wait_for_timeout(400)          # nobody holds it now → saves without a pick
        check("back to nobody holding:", await holders(), [])
        # 4) Jake has 1 – returning 2 from Jake is blocked
        await sub('USED', 1, 'Issued to: Jake Perry')
        await quick(2)
        check("Jake only (nothing un-issued out):", await pg.evaluate(f"[...document.querySelectorAll('[data-qfrom=\"{A}\"]')].map(b=>b.textContent.trim())"), ['Jake Perry · has 1'])
        await pg.click(f'[data-qfrom="{A}"][data-h="Jake Perry"]'); await pg.wait_for_timeout(150)
        n2 = await rets()
        await pg.click('#qSave'); await pg.wait_for_timeout(300)
        check("2 from Jake (has 1) → blocked:", await rets(), n2)
        check("…says Jake only has 1:", 'Jake Perry only has 1' in await toast(), True)
        # 5) item screen: no plain-return button while everything out is issued
        await pg.evaluate(f"go('home'); itemSheet('{A}',{{action:'RETURNED'}})"); await pg.wait_for_timeout(300)
        check("item screen: no 'not from anyone' button when all out is issued:", await pg.locator('#plainRet').count(), 0)
        await pg.evaluate("closeSheet()"); await sub('USED', 2)                        # 2 more used in a shore
        await pg.evaluate(f"itemSheet('{A}',{{action:'RETURNED'}})"); await pg.wait_for_timeout(300)
        check("item screen: button shows how many weren't issued:", (await pg.inner_text('#plainRet')).strip(), 'Returned, not issued to anyone (up to 2)')
        await pg.click('#plainRet'); await pg.wait_for_timeout(200)
        await pg.fill('#sQty', '3'); n3 = await rets(); await pg.click('#sSave'); await pg.wait_for_timeout(300)
        check("item screen: 3 plain when only 2 un-issued → blocked:", await rets(), n3)
        await pg.fill('#sQty', '2'); await pg.click('#sSave'); await pg.wait_for_timeout(400)
        check("item screen: 2 plain → saved:", await rets(), n3 + 1)
        # 6) items nobody holds: Returned works as before (no picker)
        B = await pg.evaluate(f"S.items.find(i=>!(i.kit&&i.kit.length)&&Number(i.full)>=4&&i.id!=='{A}').id")
        await pg.evaluate(f"submit({{action:'USED', lines:[{{id:'{B}', qty:1}}], {ctx}}})"); await pg.wait_for_timeout(300)
        await pg.evaluate("S.quick=null; go('quick')"); await pg.wait_for_timeout(300); await pg.click('[data-act="RETURNED"]')
        if await pg.locator('[data-kind="Training"][data-p="q"]').count():
            await pg.click('[data-kind="Training"][data-p="q"]')
            if await pg.locator('#qDet').count(): await pg.fill('#qDet', 'Return test')
        await pg.fill(f'[data-qty="{B}"]', '1'); await pg.dispatch_event(f'[data-qty="{B}"]', 'input')
        check("no holders → no picker:", await pg.locator(f'[data-qfrom="{B}"]').count(), 0)
        await pg.click('#qSave'); await pg.wait_for_timeout(400)
        check("no holders → saves as before:", await pg.evaluate(f"S.log.some(l=>l.id==='{B}'&&l.action==='RETURNED')"), True)
        print("errors:", errs); await b.close()
asyncio.run(main())
