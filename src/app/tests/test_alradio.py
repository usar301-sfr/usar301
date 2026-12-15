import asyncio, json, os
from playwright.async_api import async_playwright
# Alerts ▸ Send: radio channel picker (who it's for → zone → channel from FM_RADIO) adds "Ops on OPS 2 (FD MAIN)" to the title.
async def main():
    errs = []
    def check(label, got, want):
        print(label, json.dumps(got))
        if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+os.getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName", "Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(900)
        await pg.evaluate("go('alerts')"); await pg.wait_for_timeout(300)
        await pg.fill('#sndPin','0000'); await pg.click('#sndGo'); await pg.wait_for_timeout(300)
        check("picker open for Info:", await pg.locator('.alradio').count(), 1)
        await pg.fill('#alBody','typed first')
        await pg.click('[data-alrc="OPS 2"]'); await pg.wait_for_timeout(150)
        check("title gets channel:", await pg.input_value('#alTitle'), 'OPS 2 (FD MAIN)')
        check("picked channel lit:", await pg.evaluate("document.querySelector('[data-alrc=\"OPS 2\"]').classList.contains('on')"), True)
        check("typed details kept:", await pg.input_value('#alBody'), 'typed first')
        await pg.click('[data-alrz="8SCTAC"]'); await pg.wait_for_timeout(150)
        await pg.click('[data-alrc="8SCTAC 1"]'); await pg.wait_for_timeout(150)
        check("second channel added:", await pg.input_value('#alTitle'), 'OPS 2 (FD MAIN) · 8SCTAC 1 (8SCTAC)')
        await pg.click('[data-alrz="FD MAIN"]'); await pg.click('[data-alrc="OPS 2"]'); await pg.wait_for_timeout(150)
        check("tap lit one takes it off:", await pg.input_value('#alTitle'), '8SCTAC 1 (8SCTAC)')
        await pg.click('[data-alrz="8SCTAC"]'); await pg.wait_for_timeout(150)
        await pg.locator('.alradio').screenshot(path="/tmp/alradio.png")
        await pg.click('[data-alt="URGENT"]'); await pg.wait_for_timeout(150)
        check("other types: closed button:", [await pg.locator('#alRadioOpen').count(), await pg.locator('.alradio').count()], [0, 1])
        await pg.click('#alRadioClose'); await pg.wait_for_timeout(150)
        check("can hide:", await pg.locator('#alRadioOpen').count(), 1)
        await pg.click('[data-alt="INFO"]'); await pg.wait_for_timeout(150)
        await pg.click('#alSend'); await pg.wait_for_timeout(500)
        check("sent with channels:", await pg.evaluate("activeAlerts().some(a=>a.title.includes('8SCTAC 1 (8SCTAC)'))"), True)
        await b.close()
    print("errors:", errs)
asyncio.run(main())
