import asyncio, json
from playwright.async_api import async_playwright
# Shore Builder board plan: identical boards are grouped ("20 × 16' 4×4") and repeated cuts are counted ("7 × Crib piece 24\"").
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        def check(label, got, want):
            print(label, json.dumps(got, ensure_ascii=False))
            if got != want: errs.append(f"{label} expected {want!r}, got {got!r}")
        async def build(k, v):
            await pg.evaluate(f"sbState(); S.sb.k='{k}'; openShoreBuilder(); Object.assign(S.sb.v, {json.dumps(v)})"); await pg.wait_for_timeout(200)
            await pg.evaluate("document.querySelector('[data-sbst=\"best\"]')||0"); 
            # redraw with the values set (tap the current stock choice)
            await pg.click('[data-sbst="best"]'); await pg.wait_for_timeout(400)
            return await pg.evaluate("[...document.querySelectorAll('#sheet .board')].map(d=>d.innerText.replace(/\\s+/g,' ').trim())")
        # 4 box cribs, 5 ft tall, 4x4 2x2 → 144 crib pieces 24"
        cards = await build('CR', {"h":60,"size":"4x4","crib":2,"plen":24,"n":4})
        tot = await pg.evaluate("(()=>{ const d=SHORES.find(s=>s.k==='CR'); return sbCompute(d,{...S.sb.v, stock:'best'}).lumber[0].plan.length; })()")
        print(cards)
        check("cribs: few cards, not one per board:", len(cards) <= 3, True)
        check("cut counted, not repeated:", all(c.count('Crib piece') == 1 for c in cards), True)
        check("board counts add up:", sum(int(c.split(' × ')[0]) for c in cards), tot)
        check("first card says how many boards and how many cuts:", cards[0].startswith('20 × 16\' 4×4') and '7 × Crib piece (18 layers × 2) 24"' in cards[0], True)
        # mixed boards (raker) still list each different cut
        cards = await build('RS', {"ih":96,"angle":45,"size":"4x4","n":1,"rs":96,"soil":False})
        print(cards)
        check("raker cards still show different cuts joined with +:", any(' + ' in c for c in cards), True)
        print("errors:", errs); await b.close()
asyncio.run(main())
