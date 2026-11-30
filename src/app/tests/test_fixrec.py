import asyncio, json
from playwright.async_api import async_playwright
# Admin "fix record": gear already back on the truck but checked in without the holder's name.
# Saved as TRANSFER "From: <holder> · To: Back on truck · Record fix: <reason>" – clears the holder, no On Hand change.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)  # prices need the admin PIN (demo 0000)
        def check(label, got, want):
            print(label, json.dumps(got))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        iid = await pg.evaluate("S.items.find(i=>!(i.kit&&i.kit.length)).id")
        ctx = "kind:'Training', details:'fix test', incident:''"
        async def sub(action, qty, note):
            await pg.evaluate(f"submit({{action:'{action}', lines:[{{id:'{iid}', qty:{qty}, note:{json.dumps(note)}}}], {ctx}, notes:''}})"); await pg.wait_for_timeout(250)
        holders = lambda: pg.evaluate(f"kitHolders('{iid}')")
        onhand = lambda: pg.evaluate(f"S.items.find(i=>i.id==='{iid}').onHand")
        start = await onhand()

        # issued 3 to Jake, then checked in WITHOUT his name ("Returned, but not from anyone above")
        await sub('USED', 3, 'Issued to: Jake Perry'); await sub('RETURNED', 3, '')
        check("after plain return – holders:", await holders(), [['Jake Perry', 3]])
        check("after plain return – On Hand back to start:", await onhand(), start)

        # fix 1 of 3: Jake keeps 2, On Hand unchanged, nobody called "Back on truck"
        await sub('TRANSFER', 1, 'From: Jake Perry · To: Back on truck · Record fix: logged without name')
        check("fix 1 – holders:", await holders(), [['Jake Perry', 2]])
        check("fix 1 – On Hand unchanged:", await onhand(), start)
        check("no 'Back on truck' holder anywhere:", await pg.evaluate("Object.keys(allHolders()).filter(h=>/back on truck/i.test(h))"), [])

        # fix the other 2 → Jake gone; a later real issue counts from zero again
        await sub('TRANSFER', 2, 'From: Jake Perry · To: Back on truck · Record fix: logged without name')
        check("fix rest – holders:", await holders(), [])
        await sub('USED', 1, 'Issued to: Jake Perry')
        check("issued again after fix – holders:", await holders(), [['Jake Perry', 1]])
        await sub('RETURNED', 1, 'Returned by: Jake Perry')

        # squads work the same way
        await sub('USED', 2, 'Issued to: Squad: Rescue'); await sub('RETURNED', 2, '')
        await sub('TRANSFER', 2, 'From: Squad: Rescue · To: Back on truck · Record fix: squad returned it')
        check("squad fixed – holders:", await holders(), [])
        check("On Hand at the end:", await onhand(), start)

        # History wording for the event
        await pg.evaluate("S.hist.tab='Training'; go('history')"); await pg.wait_for_timeout(500)
        await pg.click('[data-hev]'); await pg.wait_for_timeout(300)
        txt = await pg.inner_text('#view')
        check("history says 'record fixed':", 'record fixed' in txt.lower(), True)
        check("history shows the reason:", 'logged without name' in txt, True)
        check("history does not say '→ Back on truck':", '→ Back on truck' in txt, False)
        # a record fix counts as returned in the per-person summary (the gear really is back)
        check("squad summary had 2 · returned 2:", 'had 2 · returned 2' in txt, True)
        check("Jake summary had 4 · returned 4:", 'had 4 · returned 4' in txt, True)
        await pg.screenshot(path="s_fixrec_hist.png", full_page=True)

        # ---------- Task 2: the admin button ----------
        async def signin(name):
            await pg.evaluate("signOut()"); await pg.wait_for_timeout(400)
            if not await pg.is_visible('#siManual'): await pg.click('#soIn'); await pg.wait_for_timeout(300)
            await pg.click("#siManual"); await pg.fill("#siName", name); await pg.click("#siGo"); await pg.wait_for_timeout(1500)
        async def fx_buttons():
            await pg.evaluate("go('squads')"); await pg.wait_for_timeout(300); a = await pg.locator('[data-fx]').count()
            await pg.evaluate(f"itemSheet('{iid}',{{action:'RETURNED'}})"); await pg.wait_for_timeout(300); c = await pg.locator('[data-hfx]').count()
            await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200); return [a, c]
        await sub('USED', 1, 'Issued to: Jake Perry'); await sub('RETURNED', 1, '')
        await signin("Brett Medlock")
        check("crew sees no fix buttons [squads, item]:", await fx_buttons(), [0, 0])
        await signin("Chris Savage")
        check("admin name without PIN sees no fix buttons:", await fx_buttons(), [0, 0])
        await pg.evaluate("go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)
        check("admin with PIN sees fix buttons:", await fx_buttons(), [1, 1])

        # from Squads & Issued Gear
        await pg.evaluate("go('squads')"); await pg.wait_for_timeout(300); await pg.click('[data-fx]'); await pg.wait_for_timeout(300)
        sheet = await pg.inner_text('#sheet')
        check("sheet names the holder:", 'Jake Perry' in sheet, True)
        check("Save disabled with no reason:", await pg.is_disabled('#fxSave'), True)
        await pg.fill('#fxWhy', '   '); await pg.dispatch_event('#fxWhy', 'input')
        check("Save disabled with only spaces:", await pg.is_disabled('#fxSave'), True)
        reason = 'Came back 11/29, logged without his name'
        await pg.fill('#fxWhy', reason); await pg.dispatch_event('#fxWhy', 'input')
        await pg.screenshot(path="s_fixrec.png")
        check("Save enabled with a reason:", await pg.is_disabled('#fxSave'), False)
        await pg.click('#fxSave'); await pg.wait_for_timeout(500)
        check("Jake cleared via Squads:", await holders(), [])
        check("On Hand unchanged:", await onhand(), start)
        check("logged exactly:", await pg.evaluate("[S.log[0].action, S.log[0].notes]"), ['TRANSFER', f'From: Jake Perry · To: Back on truck · Record fix: {reason}'])

        # from the item's Returned screen, fixing only 1 of 3
        await sub('USED', 3, 'Issued to: Jake Perry'); await sub('RETURNED', 3, '')
        await pg.evaluate(f"itemSheet('{iid}',{{action:'RETURNED'}})"); await pg.wait_for_timeout(300)
        await pg.click('[data-hfx="Jake Perry"]'); await pg.wait_for_timeout(300)
        check("qty starts at what he holds:", await pg.input_value('#fxQ'), '3')
        await pg.fill('#fxQ', '1'); await pg.dispatch_event('#fxQ', 'change'); await pg.fill('#fxWhy', 'one came back early'); await pg.dispatch_event('#fxWhy', 'input')
        await pg.click('#fxSave'); await pg.wait_for_timeout(500)
        check("fixed 1 of 3 via item screen:", await holders(), [['Jake Perry', 2]])
        check("On Hand still unchanged:", await onhand(), start)
        # smallest phones: Move / Check in / Fix record must fit on the Squads row
        await pg.set_viewport_size({"width":320,"height":640}); await pg.evaluate("go('squads')"); await pg.wait_for_timeout(300)
        check("Squads fits at 320px:", await pg.evaluate("document.documentElement.scrollWidth<=320 && [...document.querySelectorAll('[data-fx]')].every(b=>b.getBoundingClientRect().right<=320)"), True)
        await pg.screenshot(path="s_fixrec_320.png")
        print("errors:", errs); await b.close()
asyncio.run(main())
