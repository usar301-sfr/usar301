import asyncio, json
from playwright.async_api import async_playwright
# Still out: reusable gear used with no name is listed under "No name" (Check in); used-up stock, Damaged / OOS and
# kit pieces used up are hidden behind "Show everything off the truck" (counted, not checked in).
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        ids = await pg.evaluate("Object.fromEntries([['K-Saw',/K-Saw/],['2x4x12',/^2x4x12$/],['8d Nails',/^8d Nails/],['Shoring Cache',/^Shoring Cache$/],['Sledge',/^Sledgehammer$/]].map(([k,rx])=>[k,S.items.find(i=>rx.test(i.item)).id]))")
        await pg.evaluate("S.ctx={action:'USED', kind:'Training', details:'SO test', incident:''}")
        sub = lambda a, lines, notes='': pg.evaluate(f"submit({{action:'{a}', lines:{json.dumps(lines)}, kind:'Training', details:'SO test', incident:'', notes:{json.dumps(notes)}}})")
        await sub('USED', [{'id':ids['Sledge'],'qty':1}]); await pg.wait_for_timeout(300)              # reusable, no name
        await sub('USED', [{'id':ids['2x4x12'],'qty':3}]); await pg.wait_for_timeout(300)              # lumber
        await sub('REPLACE', [{'id':ids['K-Saw'],'qty':1}], 'Cracked guard'); await pg.wait_for_timeout(300)  # damaged
        await sub('USED', [{'id':ids['8d Nails'],'qty':1}]); await pg.wait_for_timeout(300)            # a nail box
        await sub('USED', [{'id':ids['Shoring Cache'],'qty':4,'piece':'2x4 Wedges','note':''}]); await pg.wait_for_timeout(300)
        await pg.evaluate("S.soAll=false; go('squads')"); await pg.wait_for_timeout(300)
        v = await pg.inner_text('#view')
        check("No name lists the sledgehammer:", await pg.locator(f'[data-cin="{ids["Sledge"]}"]').count(), 1)
        check("lumber / damaged / nails not under No name:", [await pg.locator(f'[data-cin="{ids[k]}"]').count() for k in ('2x4x12','K-Saw','8d Nails')], [0,0,0])
        check("summary counts gear to bring back (sledge + 4 wedges):", '5 pieces out' in v, True)
        check("kit pieces pulled with no name → Put back:", await pg.evaluate("[...document.querySelectorAll('[data-cipn]')].map(b=>b.closest('.sqitem').innerText.replace(/\\s+/g,' ').trim())"), ['KITShoring Cache › 2x4 Wedges ×4 Top of driver side lumber rack Put back'])
        check("used-up list hidden by default:", 'Used up · damaged'.lower() in v.lower(), False)
        btn = (await pg.inner_text('#soAll')).strip()
        check("button shows how many more:", btn, 'Show everything off the truck · 5 more')
        await pg.click('#soAll'); await pg.wait_for_timeout(300)
        rows = await pg.evaluate("[...document.querySelectorAll('.sqcard:last-of-type .sqitem')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
        print(rows)
        def has(txt): return any(txt in r for r in rows)
        check("shows lumber ×3 Used:", has('2x4x12 ×3') and has('Used'), True)
        check("shows K-Saw ×1 Damaged / OOS:", any('K-Saw' in r and '×1' in r and 'Damaged / OOS' in r for r in rows), True)
        check("shows nail box ×1 BOX:", any('8d Nails' in r and '×1 BOX' in r for r in rows), True)

        await pg.screenshot(path="s_stillout_all.png", full_page=True)
        check("button now hides:", (await pg.inner_text('#soAll')).strip(), 'Hide used up & damaged')
        # check in the sledgehammer from No name
        await pg.click(f'[data-cin="{ids["Sledge"]}"]'); await pg.wait_for_timeout(400)
        check("opens Returned:", await pg.evaluate("document.querySelector('#sheet [data-sa].on').dataset.sa"), 'RETURNED')
        await pg.click('#sSave'); await pg.wait_for_timeout(500)
        if await pg.locator('#ovwGo').count(): await pg.fill('#ovwN','x'); await pg.click('#ovwGo'); await pg.wait_for_timeout(400)
        await pg.evaluate("closeSheet(); go('squads')"); await pg.wait_for_timeout(300)
        await pg.click('[data-cipn]'); await pg.wait_for_timeout(400)
        check("Put back opens with the wedges:", await pg.evaluate("document.querySelector('.kitacts [data-sa].on').dataset.sa"), 'PRET')
        x = await pg.evaluate(f"S.items.find(i=>i.id==='{ids['Shoring Cache']}').kit.findIndex(k=>k.n==='2x4 Wedges')")
        await pg.fill(f'[data-pv="{x}"]','4'); await pg.dispatch_event(f'[data-pv="{x}"]','change'); await pg.wait_for_timeout(150); await pg.click('#pSave'); await pg.wait_for_timeout(500)
        await pg.evaluate("closeSheet(); go('squads')"); await pg.wait_for_timeout(300)
        check("back on the truck → truck clear:", '✓ Nothing out – truck is clear.' in await pg.inner_text('#view'), True)
        check("everything-else button still there:", await pg.locator('#soAll').count(), 1)
        print("errors:", errs); await b.close()
asyncio.run(main())
