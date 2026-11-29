import asyncio
from playwright.async_api import async_playwright
F=lambda s: s.replace("\n"," | ")[:260]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        # non-admin: no admin menu
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.click("#siGo"); await pg.wait_for_timeout(2000)
        await pg.evaluate("openDrawer()"); print("non-admin menu has Admin:", 'Admin' in await pg.inner_text('#drawer')); await pg.evaluate("closeDrawer()")
        await pg.evaluate("S.me={name:'Chris Savage',unit:'Special Operations',shift:'Staff'}; render()")
        await pg.evaluate("openDrawer()"); print("admin menu has Admin:", 'ADMIN' in await pg.inner_text('#drawer')); await pg.evaluate("closeDrawer()")
        await pg.evaluate("go('admin')"); await pg.fill('#admPin','1111'); await pg.click('#admGo'); await pg.wait_for_timeout(300)
        print("wrong pin locked:", await pg.is_visible('#admPin'))
        await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)
        await pg.screenshot(path="s_admin_items.png")
        # add a kit item
        await pg.click('#admAdd'); await pg.wait_for_timeout(200)
        await pg.fill('[data-ef="item"]','Cribbing Kit Test')
        await pg.select_option('#efLoc', label='Driver side wall')
        await pg.check('#efKit'); await pg.wait_for_timeout(150)
        await pg.fill('[data-kpe="0"][data-k="n"]','4x4 Crib 18in'); await pg.fill('[data-kpe="0"][data-k="q"]','10')
        await pg.click('#efAddP'); await pg.fill('[data-kpe="1"][data-k="n"]','Wedge'); await pg.fill('[data-kpe="1"][data-k="q"]','4'); await pg.fill('[data-kpe="1"][data-k="p"]','3.5')
        await pg.fill('[data-ef="full"]','2')
        await pg.screenshot(path="s_admin_edit.png", full_page=False)
        await pg.click('#efSave'); await pg.wait_for_timeout(400)
        it = await pg.evaluate("S.items.find(x=>x.item==='Cribbing Kit Test')")
        print("added:", it['id'], it['loc'], it['unit'], it['full'], it['onHand'], it['kit'])
        print("position after last driver side wall item:", await pg.evaluate("(()=>{const k=S.items.findIndex(x=>x.item==='Cribbing Kit Test');return [S.items[k-1].loc,S.items[k+1]&&S.items[k+1].loc]})()"))
        # edit full load
        await pg.click(f'[data-admi="{it["id"]}"]'); await pg.wait_for_timeout(200)
        await pg.fill('[data-ef="full"]','3'); await pg.click('#efSave'); await pg.wait_for_timeout(300)
        print("edited full:", await pg.evaluate(f"S.items.find(x=>x.id==='{it['id']}').full"), "log:", await pg.evaluate("S.log[0].action+' '+S.log[0].notes"))
        # delete
        await pg.click(f'[data-admi="{it["id"]}"]'); await pg.wait_for_timeout(200)
        await pg.click('#efDel'); await pg.click('#efDel'); await pg.wait_for_timeout(300)
        print("deleted:", await pg.evaluate(f"!S.items.find(x=>x.id==='{it['id']}')"))
        # crew
        await pg.click('[data-admt="crew"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-cradd="A"]'); await pg.wait_for_timeout(100)
        n=await pg.evaluate("S.adm.crew.length-1"); await pg.fill(f'[data-cr="{n}"][data-k="name"]','Test Person'); await pg.fill(f'[data-cr="{n}"][data-k="unit"]','Eng. 301'); await pg.fill(f'[data-cr="{n}"][data-k="pos"]','FF')
        await pg.click('#crSave'); await pg.wait_for_timeout(300)
        print("crew has test:", await pg.evaluate("S.crew.some(c=>c.name==='Test Person'&&c.shift==='A')"), len(await pg.evaluate("S.crew")))
        # assignments
        await pg.click('[data-admt="assign"]'); await pg.wait_for_timeout(200)
        await pg.select_option('[data-as="Driver side wall"][data-k="shift"]','B'); await pg.fill('[data-as="Driver side wall"][data-k="unit"]','Lad. 302'); await pg.fill('[data-as="Driver side wall"][data-k="every"]','7')
        await pg.select_option('[data-as="Entry wall"][data-k="shift"]','A'); await pg.fill('[data-as="Entry wall"][data-k="unit"]','Eng. 301')
        await pg.screenshot(path="s_admin_assign.png")
        await pg.click('#asSave'); await pg.wait_for_timeout(300)
        print("assign:", await pg.evaluate("S.assign"))
        # check-off as B shift Lad 302 person
        await pg.evaluate("S.me={name:'Chad Lobo',unit:'Lad. 302 · B Shift',shift:'B'}; go('checkoff')"); await pg.wait_for_timeout(200)
        print("mine btn:", await pg.inner_text('[data-comine="1"]'))
        await pg.click('[data-comine="1"]'); await pg.wait_for_timeout(200)
        print("sections shown:", await pg.evaluate("[...document.querySelectorAll('[data-cosec]')].map(b=>b.dataset.cosec)"))
        await pg.evaluate("document.querySelector('[data-cosec]').scrollIntoView({block:'center'})"); await pg.screenshot(path="s_co_mine.png")
        await pg.evaluate("go('home')"); print("overview checkoff:", F(await pg.inner_text('[data-go="checkoff"] h3')))
        print("errors:", errs); await b.close()
asyncio.run(main())
