import asyncio, json
from playwright.async_api import async_playwright
# Header status pill never shows a cut-off "…": on narrow phones it drops AM/PM, then the time, instead of truncating.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome"); errs=[]
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        st = "(()=>{ const e=document.querySelector('#status'); return {t:e.textContent, cut:e.scrollWidth>e.clientWidth+1}; })()"
        for w in (320, 360, 390, 430):
            pg = await b.new_page(viewport={"width":w,"height":800}); pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
            await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
            await pg.evaluate("lastSync=new Date(2026,11,6,12,56); idle()"); await pg.wait_for_timeout(100)
            home = await pg.evaluate(st)
            await pg.evaluate("go('inventory')"); await pg.wait_for_timeout(300)
            sub = await pg.evaluate(st)
            for where, s in (("home", home), ("back button", sub)):
                check(f"{w}px {where}: not cut off:", s['cut'], False)
                check(f"{w}px {where}: still says Preview:", s['t'].startswith('Preview'), True)
                print('   ', s['t'])
            if w == 430: check("430px home: full time shown:", home['t'], 'Preview · 12:56 PM')
            await pg.close()
        print("errors:", errs); await b.close()
asyncio.run(main())
