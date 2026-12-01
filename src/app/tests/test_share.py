import asyncio, json, os, base64
import numpy as np, cv2
from playwright.async_api import async_playwright
# Menu ▸ "Share the app (QR code)": a big QR anyone can scan to open the app.
# Live build → live link; sandbox build → sandbox link (never sends practice users to the live app).
LIVE = 'https://usar301-sfr.github.io/usar301/'
SANDBOX = 'https://usar301-sfr.github.io/usar301/sandbox/'
def decode(png_bytes):
    im = cv2.imdecode(np.frombuffer(png_bytes, np.uint8), cv2.IMREAD_COLOR)
    g = cv2.copyMakeBorder(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), 40, 40, 40, 40, cv2.BORDER_CONSTANT, value=255)
    return cv2.QRCodeDetector().detectAndDecode(g)[0]
async def main():
    errs = []
    def check(label, got, want):
        print(label, json.dumps(got))
        if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        for label, path, want in [('live', 'github/index.html', LIVE), ('sandbox', 'github/sandbox/index.html', SANDBOX)]:
            pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2)
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.route("**/*", lambda r: r.abort() if 'script.google' in r.request.url else r.continue_())
            await pg.goto("file://"+os.path.join(os.getcwd(), path)); await pg.wait_for_timeout(800)
            await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(1500)
            # crew member (not admin) sees it in the menu, under Truck
            await pg.evaluate("openDrawer()"); await pg.wait_for_timeout(200)
            drawer = await pg.inner_text('#drawer')
            check(f"{label}: menu has Share the app:", 'Share the app' in drawer, True)
            await pg.click('#drawer [data-route="share"]'); await pg.wait_for_timeout(400)
            check(f"{label}: share screen open:", await pg.evaluate("S.route"), 'share')
            src = await pg.get_attribute('#shareQR', 'src')
            check(f"{label}: QR built into the page (no outside service):", (src or '').startswith('data:image/png;base64,'), True)
            check(f"{label}: QR opens the right app:", decode(base64.b64decode(src.split(',',1)[1])), want)
            v = await pg.inner_text('#view')
            check(f"{label}: link written out:", want.replace('https://','') in v, True)
            check(f"{label}: has the sign-in steps:", all(t in v for t in ['camera', 'your name', 'Add to Home Screen']), True)
            box = await pg.locator('#shareQR').bounding_box()
            check(f"{label}: QR is big (≥ 280px wide on a phone):", box['width'] >= 280, True)
            await pg.screenshot(path=f"s_share_{label}.png")
            await pg.close()
        print("errors:", errs); await b.close()
asyncio.run(main())
