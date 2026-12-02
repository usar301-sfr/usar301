import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html")
        await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName", "Chris Savage"); await pg.fill("#siUnit", "Eng. 306")
        await pg.click("#siGo"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="s_home.png", full_page=False)
        # inventory
        await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(200); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        await pg.screenshot(path="s_inv.png")
        # quick log: use 9 of 4x4x12 and 2 plywood
        await pg.evaluate("go('quick')"); await pg.wait_for_timeout(200)
        await pg.click('[data-kind="Incident"][data-p="q"]'); await pg.wait_for_timeout(100)
        await pg.fill("#qDet", "461 Navona Dr – 11/19"); await pg.fill("#qInc", "2026-0268581")
        await pg.fill('[data-qty="I001"]', "9")
        await pg.fill('[data-qty="I008"]', "2")
        await pg.screenshot(path="s_quick.png")
        await pg.click("#qSave"); await pg.wait_for_timeout(300)
        if await pg.locator('.ovw').count(): await pg.fill('#ovwN','test: count was off'); await pg.click('#ovwGo'); await pg.wait_for_timeout(300)  # Not enough on the truck: log anyway
        await pg.screenshot(path="s_log.png")
        # single item replace
        await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(200); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        await pg.click('[data-item="I014"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-sa="REPLACE"]'); await pg.wait_for_timeout(200)
        await pg.fill("#sQty", "4"); await pg.fill("#sNote", "test: blades cracked"); await pg.click("#sSave"); await pg.wait_for_timeout(300)  # Damaged / OOS needs a description
        if await pg.locator('.ovw').count(): await pg.fill('#ovwN','test: count was off'); await pg.click('#ovwGo'); await pg.wait_for_timeout(300)  # Not enough on the truck: log anyway
        await pg.evaluate("go('restock')"); await pg.wait_for_timeout(200)
        await pg.screenshot(path="s_restock.png", full_page=True)
        await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(200); await pg.evaluate("S.items.forEach(i=>secState[i.loc]=true); render()")
        await pg.screenshot(path="s_inv.png")
        await pg.evaluate("go('checkoff')"); await pg.wait_for_timeout(200); await pg.evaluate("S.items.forEach(i=>coState[i.loc]=true); render()")
        await pg.click('[data-match="Top of driver side lumber rack"]'); await pg.wait_for_timeout(100)
        await pg.fill("#cMiles","12345"); [await pg.click(f"[data-tck=\"{k}\"][data-v=\"ok\"]") for k in ["ext","fluids","engine","mobile","port","runlights","emlights","horns","liftgate","tires"]]; await pg.click("#cSave"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="s_home2.png")
        state = await pg.evaluate("S.items.filter(i=>['I001','I008','I014'].includes(i.id)).map(i=>i.item+':'+i.onHand)")
        print(state, len(await pg.evaluate("S.log")), errs)
        await b.close()

asyncio.run(main())
