import asyncio, json, os
from playwright.async_api import async_playwright
# Appearance: Light | Dark | System in the menu. Saved in localStorage usar301_theme, applied before first paint,
# meta theme-color follows. Light keeps the navy header; dark flips surfaces.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome"); errs=[]
        def check(label, got, want):
            print(label, json.dumps(got))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        url = "file://"+os.getcwd()+"/Index.html"
        info = "(()=>({t:document.documentElement.dataset.theme, m:document.querySelector('meta[name=theme-color]').content, hdr:getComputedStyle(document.querySelector('header.top')).backgroundColor, bg:getComputedStyle(document.body).backgroundColor}))()"
        for scheme in ("light","dark"):
            ctx = await b.new_context(viewport={"width":390,"height":800}, color_scheme=scheme)
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(url); await pg.wait_for_timeout(800)
            s = await pg.evaluate(info)
            check(f"system ({scheme}): theme", s['t'], scheme)
            check(f"system ({scheme}): theme-color", s['m'], '#15202b' if scheme=='light' else '#0a0f15')
            if scheme=='light':
                check("light: header navy", s['hdr'], 'rgb(21, 32, 43)')
                check("light: page bg unchanged", s['bg'], 'rgb(236, 238, 241)')
            await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(1500)
            check(f"{scheme}: header solid after sign-in", (await pg.evaluate(info))['hdr'], 'rgb(21, 32, 43)' if scheme=='light' else 'rgb(10, 15, 21)')
            # pick Dark / Light from the menu
            want = 'dark' if scheme=='light' else 'light'
            await pg.evaluate("openDrawer()") if await pg.evaluate("typeof openDrawer==='function'") else await pg.click("#menuBtn")
            await pg.wait_for_timeout(300)
            check("menu has 3 appearance buttons", await pg.locator('[data-th]').count(), 3)
            check("System is on by default", await pg.locator('[data-th="system"].on').count(), 1)
            await pg.click(f'[data-th="{want}"]'); await pg.wait_for_timeout(200)
            s = await pg.evaluate(info)
            check(f"picked {want}: theme", s['t'], want)
            check(f"picked {want}: saved", await pg.evaluate("localStorage.getItem('usar301_theme')"), want)
            await pg.reload(); await pg.wait_for_timeout(600)
            check(f"after reload still {want}", (await pg.evaluate(info))['t'], want)
            if want=='dark':
                check("dark: page bg dark", (await pg.evaluate(info))['bg'], 'rgb(13, 18, 24)')
                for r in ['home','quick','squads','restock','log','inventory','shore']:
                    await pg.evaluate(f"go('{r}')"); await pg.wait_for_timeout(250)
                # no white cards left on dark home
                await pg.evaluate("go('home')"); await pg.wait_for_timeout(250)
                white = await pg.evaluate("[...document.querySelectorAll('#view *')].filter(e=>getComputedStyle(e).backgroundColor==='rgb(255, 255, 255)').length")
                check("dark home: no white boxes", white, 0)
            await ctx.close()
        print("errors:", errs); await b.close()
asyncio.run(main())
