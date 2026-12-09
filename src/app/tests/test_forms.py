import asyncio, json, os
from playwright.async_api import async_playwright
# Menu ▸ On scene ▸ Trench & Confined Space: trench worksheet (App. U + additions) and confined space permit (App. Y + additions).
# Saved on this phone (localStorage usar301_forms); air limits flag readings; go/no-go and authorize are gated; print view.
async def main():
    errs = []
    def check(label, got, want):
        print(label, json.dumps(got))
        if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844})
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.route("**/*", lambda r: r.abort() if 'script.google' in r.request.url else r.continue_())
        await pg.goto("file://"+os.path.join(os.getcwd(), "github/sandbox/index.html")); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(1200)
        await pg.evaluate("openDrawer()"); await pg.wait_for_timeout(200)
        check("menu has the item:", 'Trench & Confined Space' in await pg.inner_text('#drawer'), True)
        await pg.click('#drawer [data-route="forms"]'); await pg.wait_for_timeout(300)
        check("forms screen:", await pg.evaluate("S.route"), 'forms')
        # reference tab
        await pg.click('[data-fmtab="ref"]'); await pg.wait_for_timeout(200)
        v = (await pg.inner_text('#view')).lower()
        check("reference shows limits + MultiRAE:", all(s in v for s in ['19.5% to under 23.5%','multirae','o₂ → flammables → toxics','sewage and decomposition','o₂ · lel · co · h₂s · pid']), True)
        await pg.click('[data-fmtab="forms"]'); await pg.wait_for_timeout(200)
        # --- trench ---
        await pg.click('#fmNewT'); await pg.wait_for_timeout(300)
        v = (await pg.inner_text('#view')).lower()
        check("trench form opens with added sections:", all(s in v for s in ['trench rescue tactical worksheet','safety officer','rit / backup rescue team','go / no-go before first entry','victim & medical','bump tested today']), True)
        await pg.fill('[data-fk="addr"]', '123 main st'); await pg.click('[data-yn="endw"][data-v="Yes"]'); await pg.wait_for_timeout(150)
        check("yes/no saved:", await pg.evaluate("fmCur().f.endw"), 'Yes')
        check("text saved:", await pg.evaluate("fmCur().f.addr"), '123 main st')
        check("no reading yet banner:", 'No air reading yet' in await pg.inner_text('#fmAir'), True)
        await pg.fill('#fmA_depth','4'); await pg.fill('#fmA_O2','19.0'); await pg.fill('#fmA_LEL','0'); await pg.fill('#fmA_CO','0'); await pg.fill('#fmA_H2S','0')
        await pg.click('#fmAirAdd'); await pg.wait_for_timeout(200)
        check("low O2 flagged:", 'OUT OF LIMITS' in await pg.inner_text('#fmAir'), True)
        check("bad cell marked:", await pg.locator('table.fmt td.bad').count(), 1)
        # go / no-go blocked by air
        for k in ['gn_shore','gn_util','gn_edge']: await pg.click(f'[data-yn="{k}"]'); await pg.wait_for_timeout(100)
        await pg.fill('[data-fk="rlI"]','BM'); await pg.fill('[data-fk="soI"]','CS')
        await pg.click('#fmGnGo'); await pg.wait_for_timeout(150)
        check("not cleared with bad air:", await pg.evaluate("!!fmCur().f.gnT"), False)
        await pg.fill('#fmA_depth','6'); await pg.fill('#fmA_O2','20.9'); await pg.fill('#fmA_LEL','0'); await pg.fill('#fmA_CO','2'); await pg.fill('#fmA_H2S','0')
        await pg.click('#fmAirAdd'); await pg.wait_for_timeout(200)
        check("good air:", 'Within entry limits' in await pg.inner_text('#fmAir'), True)
        await pg.click('#fmGnGo'); await pg.wait_for_timeout(150)
        check("cleared for entry:", await pg.evaluate("!!fmCur().f.gnT"), True)
        # entry log
        await pg.fill('#fmEnName','brett medlock'); await pg.select_option('#fmEnRole','Shoring'); await pg.click('#fmEnIn'); await pg.wait_for_timeout(150)
        check("1 in now:", 'in the trench now' in (await pg.inner_text('#view')).lower(), True)
        await pg.click('[data-enout="0"]'); await pg.wait_for_timeout(150)
        check("timed out:", await pg.evaluate("!!fmCur().entry[0].tout"), True)
        # extra sensor
        check("PID column by default:", await pg.locator('#fmA_VOC').count(), 1)
        await pg.click('[data-sens="PH3"]'); await pg.wait_for_timeout(150)
        check("PH3 column added:", await pg.locator('#fmA_PH3').count(), 1)
        # print view
        await pg.click('#fmPrint'); await pg.wait_for_timeout(500)
        v = (await pg.inner_text('#view')).lower()
        check("print doc:", all(s in v for s in ['trench rescue tactical worksheet','123 main st','cleared for entry','brett medlock']), True)
        await pg.click('#fmPrBack'); await pg.wait_for_timeout(200)
        # persists across reload
        await pg.reload(); await pg.wait_for_timeout(1200)
        check("saved on phone:", await pg.evaluate("JSON.parse(localStorage.getItem('usar301_forms')).length"), 1)
        # --- confined space ---
        await pg.evaluate("go('forms')"); await pg.wait_for_timeout(200)
        check("trench listed:", '123 main st' in (await pg.inner_text('#view')).lower(), True)
        await pg.click('#fmNewC'); await pg.wait_for_timeout(300)
        v = (await pg.inner_text('#view')).lower()
        check("permit opens:", all(s in v for s in ['confined space entry permit','entry supervisor','entrant(s)','attendant(s)','entry log – time in / out']), True)
        await pg.fill('[data-fk="supN"]','Chad Lobo')
        await pg.click('#fmAuthGo'); await pg.wait_for_timeout(150)
        check("can't authorize w/o air + people:", await pg.evaluate("!!fmCur().f.authT"), False)
        await pg.fill('#fmA_O2','20.9'); await pg.fill('#fmA_LEL','0'); await pg.fill('#fmA_CO','0'); await pg.fill('#fmA_H2S','0'); await pg.click('#fmAirAdd'); await pg.wait_for_timeout(200)
        check("next test time shown:", 'next test by' in await pg.inner_text('#fmAir'), True)
        await pg.fill('#fmP_entrants','brett medlock'); await pg.click('[data-padd="entrants"]'); await pg.wait_for_timeout(150)
        await pg.fill('#fmP_attend','Chris Savage'); await pg.click('[data-padd="attend"]'); await pg.wait_for_timeout(150)
        await pg.click('#fmAuthGo'); await pg.wait_for_timeout(150)
        check("authorized:", await pg.evaluate("!!fmCur().f.authT"), True)
        # 30-min retest: age the reading
        await pg.evaluate("fmCur().air[0].t=new Date(Date.now()-31*60e3).toISOString(); fmSave(); render()"); await pg.wait_for_timeout(150)
        check("re-test due:", 'Re-test due' in await pg.inner_text('#fmAir'), True)
        await pg.click('[data-yn="cont"][data-v="Yes"]'); await pg.wait_for_timeout(150)
        check("continuous meter clears it:", 'Within entry limits' in await pg.inner_text('#fmAir'), True)
        await pg.click('#fmDone'); await pg.wait_for_timeout(200)
        check("closed + cancel time set:", await pg.evaluate("[fmList().find(f=>f.type==='cs').status, !!fmList().find(f=>f.type==='cs').f.cancT]"), ['done', True])
        await pg.screenshot(path="s_forms.png", full_page=False)
        # dark mode renders without errors
        await pg.evaluate("applyTheme('dark'); S.fm.id=fmList()[0].id; go('form')"); await pg.wait_for_timeout(200)
        await pg.screenshot(path="s_forms_dark.png")
        print("errors:", errs); await b.close()
asyncio.run(main())
