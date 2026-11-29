import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Brett Medlock"); await pg.fill("#siUnit","Eng. 301 · A Shift"); await pg.click("#siGo"); await pg.wait_for_timeout(2500)
        await pg.evaluate("openDrawer()"); await pg.wait_for_timeout(300); await pg.screenshot(path="s_menu_crew.png")
        print("crew menu:", (await pg.inner_text('#drawer')).replace('\n',' | '))
        await pg.click('[data-route="tickets"]'); await pg.wait_for_timeout(400)
        await pg.click('[data-tkt="Problem"]'); await pg.fill('#tkTitle','Check-Off will not save on my phone'); await pg.fill('#tkDet','iPhone 13, after the truck check the Save button spins.'); await pg.select_option('#tkWhere','Check-Off'); await pg.select_option('#tkPri','Urgent')
        await pg.click('#tkSend'); await pg.wait_for_timeout(500)
        await pg.click('[data-tkt="Idea"]'); await pg.fill('#tkTitle','Add photos of each kit'); await pg.click('#tkSend'); await pg.wait_for_timeout(500)
        await pg.screenshot(path="s_tk_crew.png", full_page=False)
        print("list:", await pg.evaluate("S.tk.list.map(x=>x.id+' '+x.type+' '+x.status+' '+x.priority)"))
        # admin
        await pg.evaluate("S.me={name:'Chris Savage',unit:'Special Operations',shift:'Staff'}; go('admin')"); await pg.fill('#admPin','0000'); await pg.click('#admGo'); await pg.wait_for_timeout(300)
        await pg.evaluate("openDrawer()"); await pg.wait_for_timeout(200); await pg.screenshot(path="s_menu_admin.png"); await pg.evaluate("closeDrawer()")
        await pg.evaluate("go('tickets')"); await pg.wait_for_timeout(400)
        await pg.select_option('[data-tks="T001"]','Reviewing'); await pg.fill('[data-tkr="T001"]','Looking at it – try closing the app fully and reopening.'); await pg.click('[data-tksave="T001"]'); await pg.wait_for_timeout(400)
        print("after admin:", await pg.evaluate("S.tk.list.map(x=>x.id+' '+x.status+' '+x.reply+' / '+x.updatedBy)"), "open:", await pg.evaluate("S.ticketsOpen"))
        await pg.evaluate("document.querySelector('.tkcard').scrollIntoView({block:'center'})"); await pg.screenshot(path="s_tk_admin.png")
        # shore from menu
        await pg.evaluate("openDrawer()"); await pg.click('[data-route="shore"]'); await pg.wait_for_timeout(300); print("shore open:", await pg.evaluate("$('#sheet').classList.contains('open')"))
        print("errors:", errs); await b.close()
asyncio.run(main())
