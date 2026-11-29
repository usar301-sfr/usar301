import asyncio
from playwright.async_api import async_playwright
# Prices are admin-only AND need the admin PIN: typing an admin's name at sign-in is not enough.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        async def signin(name):
            if not await pg.is_visible('#siManual'): await pg.click('#soIn'); await pg.wait_for_timeout(300)  # from the "Signed out" screen
            await pg.click("#siManual"); await pg.fill("#siName",name); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        async def dollars(route):
            await pg.evaluate(f"go('{route}')"); await pg.wait_for_timeout(600); return '$' in (await pg.inner_text('#view'))
        async def builder_dollars():
            await pg.evaluate("go('quick')"); await pg.click('#qShore'); await pg.wait_for_timeout(300)
            await pg.fill('[data-sbi="h"]', '108'); await pg.dispatch_event('[data-sbi="h"]', 'change'); await pg.wait_for_timeout(300)
            r = '$' in await pg.inner_text('#sheet'); await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(200); return r
        def check(label, got, want):
            print(label, got);
            if got != want: errs.append(f"{label} expected {want}, got {got}")

        # 1) crew member
        await signin("Brett Medlock")
        await pg.evaluate("submit({action:'USED',lines:[{id:S.items.find(x=>/Plywood/.test(x.item)).id,qty:1}],kind:'Incident',details:'X'})"); await pg.wait_for_timeout(300)
        crew = {r: await dollars(r) for r in ['home','restock','cuts','history','reports']}
        check("crew $:", any(crew.values()), False)
        await pg.evaluate("openDrawer()"); check("crew menu has Reports:", 'Reports' in await pg.inner_text('#drawer'), False); await pg.evaluate("closeDrawer()")
        check("crew builder $:", await builder_dollars(), False)
        await pg.evaluate("go('history')"); await pg.wait_for_timeout(500); await pg.click('[data-hev]'); await pg.wait_for_timeout(200)
        check("crew history detail $:", '$' in await pg.inner_text('#view'), False)

        # 2) admin's NAME typed at sign-in, no PIN yet
        await pg.evaluate("signOut()"); await pg.wait_for_timeout(500); await signin("Chris Savage")
        noPin = {r: await dollars(r) for r in ['restock','cuts','reports']}
        check("admin name, no PIN $:", any(noPin.values()), False)
        await pg.evaluate("go('cuts')"); await pg.wait_for_timeout(300)
        check("cut sheet shows unlock prompt:", await pg.is_visible('.costlock'), True)
        check("admin name, no PIN builder $:", await builder_dollars(), False)

        # 3) unlock with the (demo) PIN from the Cut Sheet prompt
        await pg.evaluate("go('cuts')"); await pg.wait_for_timeout(300); await pg.click('[data-unlock]'); await pg.wait_for_timeout(300)
        await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(400)
        unlocked = {r: await dollars(r) for r in ['restock','cuts','reports']}
        check("admin with PIN $:", all(unlocked.values()), True)
        check("unlock prompt still showing:", await pg.is_visible('.costlock'), False)
        check("admin with PIN builder $:", await builder_dollars(), True)
        await pg.evaluate("go('quick')"); await pg.click('#qShore'); await pg.wait_for_timeout(300)
        await pg.fill('[data-sbi="h"]', '108'); await pg.dispatch_event('[data-sbi="h"]', 'change'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('.admcost').scrollIntoView({block:'center'})"); await pg.screenshot(path="s_admcost.png"); await pg.evaluate("closeSheet()")

        # 4) sign out, then someone else types the admin's name: locked again
        await pg.evaluate("signOut()"); await pg.wait_for_timeout(500); await signin("Chris Savage")
        check("after sign-out, admin name $:", await dollars('cuts'), False)
        print("errors:", errs); await b.close()
asyncio.run(main())
