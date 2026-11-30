import os; os.chdir(os.path.dirname(os.path.abspath(__file__))); os.makedirs('github', exist_ok=True)
t=open('Index.template.html').read().replace('/*__SHORE__*/', open('shore.js').read())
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
# Sandbox link (?sandbox=1): its own Home Screen manifest + name, so "Add to Home Screen" from the
# sandbox opens the sandbox (not the live app) and is clearly labelled.
SBX = """<script>(function(){ if(!/[?&]sandbox/i.test(location.search)) return;
  var m=document.querySelector('link[rel="manifest"]'); if(m) m.href='manifest-sandbox.webmanifest';
  var t=document.querySelector('meta[name="apple-mobile-web-app-title"]'); if(t) t.content='301 Sandbox';
  document.title='USAR 301 Sandbox'; })();</script>"""
_t = '<meta name="apple-mobile-web-app-title" content="USAR 301">'
assert gh.count(_t)==1, 'apple title meta not found'
gh = gh.replace(_t, _t+'\n'+SBX)
open('github/index.html','w').write(gh)
