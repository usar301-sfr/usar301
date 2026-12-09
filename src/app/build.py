import os; os.chdir(os.path.dirname(os.path.abspath(__file__))); os.makedirs('github', exist_ok=True)
t=open('Index.template.html').read().replace('/*__SHORE__*/', open('shore.js').read()).replace('/*__FORMS__*/', open('forms.js').read())
import base64
_b64=lambda f: base64.b64encode(open(f,'rb').read()).decode()
# Share-the-app QR codes (Menu ▸ Share the app): live link and sandbox link, built into the page
t=t.replace('__QR_LIVE__',_b64('qr_live.png')).replace('__QR_SANDBOX__',_b64('qr_sandbox.png'))
t=t.replace('__PATCH__',open('patch_b64.txt').read()).replace('__SEED__',open('seed.json').read().strip()).replace('__WM__',open('patch_wm_b64.txt').read().strip()).replace('__CREW__',open('crew.json').read().strip())
# Apps Script copy (and Claude preview): no extra head tags
open('Index.html','w').write(t.replace('__GH_HEAD__',''))
# GitHub Pages copy: real home-screen icon, manifest, and config.js with the API URL
import time
BUILD=str(int(time.time()))
UPD = """<script>window.USAR301_BUILD="%s";
(function(){ // auto-update: if a newer version is on GitHub, load it (skips while a pop-up is open)
  function chk(){ try{ if(location.protocol!=='https:'||document.querySelector('#sheet.open')) return; var u=location.pathname;
    fetch(u+'?nc='+Date.now(),{cache:'no-store'}).then(function(r){return r.text();}).then(function(t){ var m=t.match(/USAR301_BUILD="(\\d+)"/);
      if(m&&m[1]!==window.USAR301_BUILD&&!sessionStorage.getItem('usar301_upd_'+m[1])){ sessionStorage.setItem('usar301_upd_'+m[1],'1'); location.replace(u+'?v='+m[1]+(/[?&]sandbox/i.test(location.search)?'&sandbox=1':'')); } }).catch(function(){}); }catch(e){} }
  window.addEventListener('load',chk); document.addEventListener('visibilitychange',function(){ if(!document.hidden) chk(); });
})();</script>
""" % BUILD
gh = t.replace('__GH_HEAD__', '<script src="config.js"></script>\n'+UPD)
gh = gh.replace('<link rel="apple-touch-icon" href="data:image/png;base64,', '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="x-old-touch-icon" href="data:image/png;base64,',1)
# Sandbox lives at its own address, sandbox/, with its own Home Screen name + manifest written into the
# page (not swapped by script – iPhone Safari kept saving the live app). Old ?sandbox=1 links forward there.
_t = '<meta name="apple-mobile-web-app-title" content="USAR 301">'
_sb = "const SANDBOX = /[?&]sandbox/i.test(location.search);"
assert gh.count(_t)==1 and gh.count(_sb)==1 and gh.count('<script src="config.js"></script>')==1
sb = (gh.replace(_sb, "const SANDBOX = true; // sandbox/ build")
        .replace('<script src="config.js"></script>\n', '')
        .replace('<link rel="manifest" href="manifest.webmanifest">', '<link rel="manifest" href="manifest.webmanifest?v=%s">' % BUILD)
        .replace('<link rel="apple-touch-icon" href="apple-touch-icon.png">', '<link rel="apple-touch-icon" href="../apple-touch-icon.png">')
        .replace(_t, '<meta name="apple-mobile-web-app-title" content="301 Sandbox">')
        .replace('<title>USAR 301 Inventory</title>', '<title>USAR 301 Sandbox</title>'))
os.makedirs('github/sandbox', exist_ok=True)
open('github/sandbox/index.html','w').write(sb)
open('github/sandbox/manifest.webmanifest','w').write("""{
  "id": "./",
  "name": "USAR 301 Sandbox (practice)",
  "short_name": "301 Sandbox",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#eceef1",
  "theme_color": "#15202b",
  "icons": [
    {"src": "../icon-192.png", "sizes": "192x192", "type": "image/png"},
    {"src": "../icon-512.png", "sizes": "512x512", "type": "image/png"}
  ]
}
""")
# Live page: an old ?sandbox=1 link (QR sign, decks, bookmarks) forwards to sandbox/ before anything loads
gh = gh.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>if(/[?&]sandbox/i.test(location.search)) location.replace(location.pathname.replace(/[^/]*$/,"")+"sandbox/");</script>', 1)
open('github/index.html','w').write(gh)
# Offline mode: one saved copy (service worker) for the live app, the sandbox and the FOG pages → github/sw.js (publish to the site root)
import glob, json as _json
_fog = sorted(os.path.basename(f) for f in glob.glob(os.path.join('..', '..', 'fog', '*.png')))
_pre = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
        'sandbox/', 'sandbox/index.html', 'sandbox/manifest.webmanifest', 'fog/', 'fog/index.html'] + ['fog/' + f for f in _fog]
open('github/sw.js', 'w').write(open('sw.template.js').read().replace('__BUILD__', BUILD).replace('__PRECACHE__', _json.dumps(_pre)))
