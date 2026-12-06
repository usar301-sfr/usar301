import asyncio, json, os
from playwright.async_api import async_playwright
# Crew alerts: who can send, two banner slots (pinned + top active), personal ACK / PAR answers,
# sender clear / unpin / end PAR, response list for everyone, TIMER ends on its own.
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome"); errs=[]
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        pg = await b.new_page(viewport={"width":390,"height":844}); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+os.getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        async def who(name):
            if await pg.evaluate("!!S.me"): await pg.evaluate("signOut()"); await pg.wait_for_timeout(200); await pg.evaluate("signIn(()=>render())"); await pg.wait_for_timeout(300)
            await pg.click("#siManual"); await pg.fill("#siName", name); await pg.click("#siGo"); await pg.wait_for_timeout(900)
        bar = "[...document.querySelectorAll('#alertbar .abar')].map(x=>x.className.replace('abar ','')+': '+x.querySelector('b').textContent)"
        async def to(r): await pg.evaluate(f"go('{r}')"); await pg.wait_for_timeout(300)
        async def unlock(pin='0000'):
            await pg.fill('#sndPin', pin); await pg.click('#sndGo'); await pg.wait_for_timeout(300)

        await who("Brett Medlock")   # Captain
        await to('alerts')
        check("captain: no send form", await pg.locator('#alSend').count(), 0)
        check("captain: told who sends", 'Staff, Battalion Chiefs and admins send alerts' in await pg.inner_text('#view'), True)
        check("captain: no PIN box", await pg.locator('#sndPin').count(), 0)
        check("captain: empty state", '✓ No active alerts' in await pg.inner_text('#view'), True)
        await pg.evaluate("openDrawer()"); await pg.wait_for_timeout(200)
        check("menu has Alerts", await pg.locator('#drawer [data-route="alerts"]').count(), 1); await pg.evaluate("closeDrawer()")

        await who("John Kahler")     # Battalion Chief
        await to('alerts')
        check("BC: locked until PIN", [await pg.locator('#sndLock').count(), await pg.locator('#alSend').count()], [1, 0])
        await unlock('1234')
        check("BC: wrong PIN stays locked", await pg.locator('#alSend').count(), 0)
        await unlock()
        check("BC: send form after PIN", await pg.locator('#alSend').count(), 1)
        await pg.evaluate("S.snd={n:'John Kahler',pin:'9',ok:true}")   # PIN changed on the Sheet since unlock
        await pg.fill('#alTitle', 'x'); await pg.click('#alSend'); await pg.wait_for_timeout(300)
        check("bad PIN on send: locks again", await pg.locator('#sndLock').count(), 1)
        await unlock()
        await pg.fill('#alTitle', 'Ops on 8-TAC 2'); await pg.check('#alPin'); await pg.click('#alSend'); await pg.wait_for_timeout(400)
        await pg.click('[data-alt="PAR"]'); await pg.wait_for_timeout(150)
        check("PAR: no pin box", await pg.locator('#alPin').count(), 0)
        await pg.fill('#alTitle', 'PAR – all crews'); await pg.click('#alSend'); await pg.wait_for_timeout(400)
        check("slots: pinned radio + PAR", await pg.evaluate(bar), ['pin: Ops on 8-TAC 2', 'par: PAR – all crews'])
        await pg.click('[data-alt="URGENT"]'); await pg.fill('#alTitle', 'Evacuate zone B'); await pg.click('#alSend'); await pg.wait_for_timeout(400)
        check("URGENT beats PAR in slot B, pinned stays", await pg.evaluate(bar), ['pin: Ops on 8-TAC 2', 'urg: Evacuate zone B'])
        await to('home')
        check("home alerts card hot", await pg.locator('.homealert.hot').count(), 1)
        check("home alerts count", await pg.inner_text('.homealert .ahn'), '3')

        await who("Brett Medlock")
        check("captain sees both slots", await pg.evaluate(bar), ['pin: Ops on 8-TAC 2', 'urg: Evacuate zone B'])
        await pg.click('#alertbar .abar.urg'); await pg.wait_for_timeout(300)
        check("detail: no sender controls for captain", await pg.locator('[data-aclr]').count(), 0)
        await pg.click('[data-ares="ACK"]'); await pg.wait_for_timeout(300)
        check("ACK: banner stays", await pg.evaluate(bar), ['pin: Ops on 8-TAC 2', 'urg: Evacuate zone B'])
        await to('alerts'); await pg.click('#view .acard:has-text("PAR – all crews")'); await pg.wait_for_timeout(300)
        await pg.fill('#alNote', 'Need a saw at Side C'); await pg.click('[data-ares="HELP"]'); await pg.wait_for_timeout(300)
        check("my answer shown", 'You: ⚠ Needs help' in await pg.inner_text('#view'), True)

        await who("William Porter")  # FF
        await to('alerts'); await pg.click('#view .acard:has-text("PAR – all crews")'); await pg.wait_for_timeout(300)
        await pg.click('[data-ares="OK"]'); await pg.wait_for_timeout(300)
        rows = await pg.evaluate("[...document.querySelectorAll('.arow')].map(r=>r.querySelector('b').textContent+' '+r.querySelector('.st').textContent)")
        check("everyone sees who responded (help first)", rows, ['Brett Medlock ⚠ Needs help', 'William Porter ✓ OK'])
        check("note shown", 'Need a saw at Side C' in await pg.inner_text('#view'), True)

        await who("Richie Evangelista")   # Staff
        await to('alerts'); await pg.click('#view .acard:has-text("PAR – all crews")'); await pg.wait_for_timeout(300)
        check("Staff: controls locked until PIN", [await pg.locator('#sndLock').count(), await pg.locator('[data-aclr]').count()], [1, 0])
        await unlock()
        await pg.click('[data-aclr="end"]'); await pg.wait_for_timeout(200)
        check("two-tap end", (await pg.inner_text('[data-aclr="end"]')).strip(), 'Tap again: End PAR')
        await pg.click('[data-aclr="end"]'); await pg.wait_for_timeout(300)
        await to('alerts'); await pg.click('#view .acard:has-text("Evacuate zone B")'); await pg.wait_for_timeout(300)
        await pg.click('[data-aclr="end"]'); await pg.click('[data-aclr="end"]'); await pg.wait_for_timeout(300)
        check("after end: only pinned", await pg.evaluate(bar), ['pin: Ops on 8-TAC 2'])
        await pg.click('#alertbar .abar.pin'); await pg.wait_for_timeout(300)
        check("unlock lasts for this session", await pg.locator('#sndLock').count(), 0)
        await pg.click('[data-aclr="unpin"]'); await pg.wait_for_timeout(300)
        check("unpinned radio moves to slot B", await pg.evaluate(bar), ['info: Ops on 8-TAC 2'])

        await who("Johnathan Knapp")   # Training Captain, Staff
        await to('alerts'); check("Knapp (Staff) is a sender", await pg.locator('#sndLock').count(), 1)
        await who("Chad Lobo")       # admin, roster CAPT
        await to('alerts'); await unlock(); check("admin (CAPT on roster) can send", await pg.locator('#alSend').count(), 1)
        await pg.click('[data-alt="TIMER"]'); await pg.click('[data-almin="5"]'); await pg.fill('#alTitle', 'Rotate shoring crews'); await pg.click('#alSend'); await pg.wait_for_timeout(400)
        check("timer in slot B with time left", await pg.evaluate("document.querySelector('#alertbar .abar.tmr small').textContent"), 'Timer · 5 minutes left')
        # time passes: move the end time into the past
        await pg.evaluate("(()=>{ const d=demo.load(); d.alerts.find(a=>a.type==='TIMER').expiresAt=new Date(Date.now()-1000).toISOString(); demo.save(d); })()")
        await pg.evaluate("refresh(true)"); await pg.wait_for_timeout(500)
        check("timer ended by itself", await pg.evaluate(bar), ['info: Ops on 8-TAC 2'])
        await to('alerts')
        check("ended list shows timer", 'Ended' in await pg.inner_text('#view') and 'Timer' in await pg.inner_text('#view'), True)
        print("errors:", errs); await b.close()
asyncio.run(main())
