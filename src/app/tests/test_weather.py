import asyncio, json, datetime
from playwright.async_api import async_playwright
now=datetime.datetime.now().replace(minute=0,second=0,microsecond=0)
hrs=[(now+datetime.timedelta(hours=i)).strftime('%Y-%m-%dT%H:%M') for i in range(72)]
days=[(now+datetime.timedelta(days=i)).strftime('%Y-%m-%d') for i in range(3)]
OM={"current":{"time":now.strftime('%Y-%m-%dT%H:%M'),"temperature_2m":91.4,"apparent_temperature":104.2,"relative_humidity_2m":62,"precipitation":0,"weather_code":2,"wind_speed_10m":9.8,"wind_direction_10m":225,"wind_gusts_10m":18,"is_day":1},
 "hourly":{"time":hrs,"temperature_2m":[90-i*0.3 for i in range(72)],"apparent_temperature":[100]*72,"precipitation_probability":[10,10,20,30,60,70,40]+[10]*65,"weather_code":[2,2,3,3,61,95,3]+[1]*65,"wind_speed_10m":[10]*72,"wind_gusts_10m":[18,22,25,31,28,20]+[15]*66},
 "daily":{"time":days,"weather_code":[95,3,0],"temperature_2m_max":[93,88,85],"temperature_2m_min":[74,72,70],"precipitation_probability_max":[70,20,5],"wind_gusts_10m_max":[31,20,15],"sunrise":[d+"T06:58" for d in days],"sunset":[d+"T17:15" for d in days],"uv_index_max":[8.2,7,6]}}
PT={"properties":{"relativeLocation":{"properties":{"city":"Summerville","state":"SC"}}}}
AL={"features":[{"properties":{"event":"Heat Advisory","headline":"Heat Advisory issued for Dorchester County until 8 PM","description":"Heat index values up to 110.","instruction":"Drink plenty of fluids."}}]}
GEO={"results":[{"name":"Moncks Corner","latitude":33.196,"longitude":-80.013,"admin1":"South Carolina","admin2":"Berkeley"}]}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width":390,"height":844}, geolocation={"latitude":33.02,"longitude":-80.17}, permissions=["geolocation"])
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        calls=[]
        async def h(route):
            u=route.request.url; calls.append(u.split('?')[0])
            body = OM if 'open-meteo.com/v1/forecast' in u else GEO if 'geocoding' in u else PT if '/points/' in u else AL
            await route.fulfill(status=200, content_type="application/json", body=json.dumps(body), headers={"Access-Control-Allow-Origin":"*"})
        await pg.route("**/*open-meteo.com/**", h); await pg.route("https://api.weather.gov/**", h)
        await pg.goto("file://"+__import__('os').getcwd()+"/Index.html"); await pg.wait_for_timeout(800)
        await pg.click("#siManual"); await pg.fill("#siName","Chris Savage"); await pg.click("#siGo"); await pg.wait_for_timeout(200)
        await pg.evaluate("go('weather')"); await pg.wait_for_timeout(500)
        await pg.click("#wxGps"); await pg.wait_for_timeout(700)
        await pg.screenshot(path="s_wx.png", full_page=True)
        print("place:", await pg.evaluate("wxPlace()"), S:=await pg.evaluate("JSON.stringify(S.wx.loc)"))
        print("flags:", [await f.inner_text() for f in await pg.query_selector_all(".wxflag")])
        await pg.fill("#wxQ","Moncks Corner"); await pg.click("#wxGo"); await pg.wait_for_timeout(300)
        await pg.click('[data-wxr="0"]'); await pg.wait_for_timeout(500)
        print("after search:", await pg.evaluate("wxPlace()"))
        print(sorted(set(calls)), "errs", errs); await b.close()
asyncio.run(main())
