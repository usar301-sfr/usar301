// Crew alerts backend (test PINs only): who can send (Alert Senders tab / admin PIN), pinned slot, responses, clear / unpin / end, TIMER auto-end.
const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(require('path').join(__dirname,'..','..','Code.gs'),'utf8');
function sheet(rows){ return { rows,
  getLastRow(){ return this.rows.length; },
  getRange(r,c,nr=1,nc=1){ const s=this; const get=()=>s.rows.slice(r-1,r-1+nr).map(x=>{ const o=[]; for(let j=0;j<nc;j++) o.push(x[c-1+j]===undefined?'':x[c-1+j]); return o; }); return {
    setValue(v){ s.rows[r-1]=s.rows[r-1]||[]; s.rows[r-1][c-1]=v; },
    setValues(v){ v.forEach((row,i)=>{ s.rows[r-1+i]=s.rows[r-1+i]||[]; row.forEach((x,j)=>s.rows[r-1+i][c-1+j]=x); }); },
    getValues:get, getDisplayValues:()=>get().map(r=>r.map(String)) }; } }; }
const tabs={
  Admins:sheet([['Name','PIN'],['Chris Savage','x'],['Chad Lobo','y']]),
  Crew:sheet([['Shift','Unit','Position','Name'],['A','Eng. 301','CAPT','Brett Medlock'],['A','Battalion Chief','BC','John Kahler'],['Staff','Deputy Chief of Operations','DC','Richie Evangelista'],['A','Eng. 301','FF','William Porter'],['A','Lad. 302','CAPT','Chad Lobo']]),
  'Alert Senders':sheet([['Name','PIN','Role'],['John Kahler','1111','BC'],['Richie Evangelista','2222','Staff'],['Johnathan Knapp','','Staff']]),
  Alerts:sheet([['ID']]), Tickets:sheet([['ID']]), 'Sign-ins':sheet([['Time']]), Assignments:sheet([['Section']])};
const cache={}; const CacheService={getScriptCache:()=>({get:k=>cache[k]||null, put:(k,v)=>{cache[k]=v;}, remove:k=>{delete cache[k];}})};
const ctx=vm.createContext({console, CacheService, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  SpreadsheetApp:{getActive:()=>({getSheetByName:n=>tabs[n]||null, insertSheet:n=>(tabs[n]=sheet([]))})}});
vm.runInContext(src+'\n;globalThis.__t={createAlert,respondAlert,clearAlert,getAlerts,senderNames_,senderAuth_,readAlerts_,API_FNS};',ctx);
const T=ctx.__t, errs=[];
const check=(l,got,want)=>{ console.log(l, JSON.stringify(got)); if(JSON.stringify(got)!==JSON.stringify(want)) errs.push(l+' expected '+JSON.stringify(want)); };
const throws=(l,fn,re)=>{ try{ fn(); errs.push(l+' did not throw'); console.log(l,'NO ERROR'); }catch(e){ console.log(l,'->',e.message); if(!re.test(e.message)) errs.push(l+' wrong error '+e.message); } };
const PINS={'John Kahler':'1111','Richie Evangelista':'2222','Chris Savage':'x','Chad Lobo':'y'};
const me=n=>({name:n, unit:'U', pin:PINS[n]||''});
check('sender names (no PINs)', T.senderNames_(), ['Chris Savage','Chad Lobo','John Kahler','Richie Evangelista','Johnathan Knapp']);
throws('captain create', ()=>T.createAlert(me('Brett Medlock'),{type:'INFO',title:'x'}), /Wrong sender PIN/);
throws('BC wrong PIN', ()=>T.createAlert({name:'John Kahler',pin:'9999'},{type:'INFO',title:'x'}), /Wrong sender PIN/);
throws('Staff with no PIN set yet', ()=>T.createAlert({name:'Johnathan Knapp',pin:''},{type:'INFO',title:'x'}), /Wrong sender PIN/);
throws('sender PIN for another name', ()=>T.createAlert({name:'Brett Medlock',pin:'1111'},{type:'INFO',title:'x'}), /Wrong sender PIN/);
check('BC right PIN (name as on the tab)', T.senderAuth_({name:'john kahler',pin:'1111'}), 'John Kahler');
check('admin PIN works (roster CAPT)', T.senderAuth_({name:'Chad Lobo',pin:'y'}), 'Chad Lobo');
for(let i=0;i<5;i++){ try{ T.senderAuth_({name:'Richie Evangelista',pin:'0'}); }catch(e){} }
throws('locked after 5 wrong', ()=>T.senderAuth_(me('Richie Evangelista')), /Too many/);
delete cache['sndfail_richie evangelista'];
throws('no title', ()=>T.createAlert(me('John Kahler'),{type:'INFO',title:' '}), /title/);
let L=T.createAlert(me('John Kahler'),{type:'INFO',title:'Ops on 8-TAC 2',pinned:true});
L=T.createAlert(me('John Kahler'),{type:'PAR',title:'PAR – all crews',pinned:true});
const par=L.find(a=>a.type==='PAR'), radio=L.find(a=>a.type==='INFO');
check('PAR can not be pinned', par.pinned, false);
check('INFO pinned', radio.pinned, true);
L=T.respondAlert(me('Brett Medlock'), par.id, 'OK');
L=T.respondAlert(me('William Porter'), par.id, 'HELP', 'Trapped hand');
L=T.respondAlert(me('Brett Medlock'), par.id, 'HELP', 'changed');
const mine=L.find(a=>a.id===par.id);
check('crew answer: sees own answer + counts only', [mine.responses.map(r=>r.name), mine.nResp, mine.nHelp], [['Brett Medlock'],2,2]);
check('crew getData view: no other names', T.getAlerts({name:'William Porter'}).find(a=>a.id===par.id).responses.map(r=>r.name), ['William Porter']);
check('nobody signed in: no names', T.getAlerts().find(a=>a.id===par.id).responses.length, 0);
throws('responses list needs a sender PIN', ()=>T.API_FNS.alertResponses({name:'Brett Medlock',pin:''}), /Wrong sender PIN/);
const p2=T.API_FNS.alertResponses(me('John Kahler')).find(a=>a.id===par.id);
check('responses (one per name)', p2.responses.map(r=>r.name+':'+r.status).sort(), ['Brett Medlock:HELP','William Porter:HELP']);
check('still active for everyone', p2.active, true);
throws('ACK on PAR', ()=>T.respondAlert(me('X'), par.id, 'ACK'), /Unknown response/);
throws('captain clear', ()=>T.clearAlert(me('Brett Medlock'), par.id, 'end'), /Wrong sender PIN/);
L=T.createAlert(me('Chris Savage'),{type:'CONDITION',title:'Heat – rehab every 30 min',pinned:true});
check('new pinned replaces old pinned', L.filter(a=>a.active&&a.pinned).map(a=>a.title), ['Heat – rehab every 30 min']);
check('old pinned ended', L.find(a=>a.id===radio.id).active, false);
const cond=L.find(a=>a.type==='CONDITION');
L=T.clearAlert(me('Chris Savage'), cond.id, 'unpin');
check('unpin keeps it active', [L.find(a=>a.id===cond.id).active, L.find(a=>a.id===cond.id).pinned], [true,false]);
L=T.clearAlert(me('Richie Evangelista'), par.id, 'end');
const pe=L.find(a=>a.id===par.id); check('End PAR', [pe.active, pe.endedBy], [false,'Richie Evangelista']);
throws('respond after end', ()=>T.respondAlert(me('X'), par.id, 'OK'), /ended/);
throws('timer in the past', ()=>T.createAlert(me('John Kahler'),{type:'TIMER',title:'t',expiresAt:new Date(Date.now()-1000).toISOString()}), /future/);
L=T.createAlert(me('John Kahler'),{type:'TIMER',title:'Rotate crews',expiresAt:new Date(Date.now()+60000).toISOString()});
const tm=L.find(a=>a.type==='TIMER'); check('timer active', tm.active, true);
tabs.Alerts.rows.find(r=>r[0]===tm.id)[9]=new Date(Date.now()-1000);   // time passes
const t2=T.getAlerts().find(a=>a.id===tm.id); check('timer ended by itself', [t2.active, t2.endedBy], [false,'Timer']);
// a new Alert Senders tab starts with the roster's Staff and BCs, PINs blank
delete tabs['Alert Senders']; tabs.Alerts.rows=[['ID']];
const made={}; ctx.SpreadsheetApp.getActive=()=>({getSheetByName:n=>tabs[n]||null, insertSheet:n=>{ const sh=sheet([]); const gr=sh.getRange.bind(sh);
  sh.getRange=(r,...x)=>typeof r==='string'?{setNumberFormat(){}}:gr(r,...x); sh.setFrozenRows=()=>{}; const g2=sh.getRange; sh.getRange=(r,c,nr,nc)=>{ const o=g2(r,c,nr,nc); o.setFontWeight=()=>({setBackground:()=>({setFontColor(){}})}); return o; }; tabs[n]=sh; made[n]=1; return sh; }});
T.getAlerts();
check('seeded senders', tabs['Alert Senders'].rows.slice(1).map(r=>r[0]+'|'+r[1]+'|'+r[2]), ['John Kahler||BC · A Shift','Richie Evangelista||Staff · Deputy Chief of Operations']);
console.log('errors:', errs);
