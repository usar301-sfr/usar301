// Crew alerts backend: who can send, pinned slot, responses, clear / unpin / end, TIMER auto-end.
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
  Alerts:sheet([['ID']]), Tickets:sheet([['ID']]), 'Sign-ins':sheet([['Time']]), Assignments:sheet([['Section']])};
const ctx=vm.createContext({console, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  SpreadsheetApp:{getActive:()=>({getSheetByName:n=>tabs[n]||null, insertSheet:n=>(tabs[n]=sheet([]))})}});
vm.runInContext(src+'\n;globalThis.__t={createAlert,respondAlert,clearAlert,getAlerts,canSendAlert_};',ctx);
const T=ctx.__t, errs=[];
const check=(l,got,want)=>{ console.log(l, JSON.stringify(got)); if(JSON.stringify(got)!==JSON.stringify(want)) errs.push(l+' expected '+JSON.stringify(want)); };
const throws=(l,fn,re)=>{ try{ fn(); errs.push(l+' did not throw'); console.log(l,'NO ERROR'); }catch(e){ console.log(l,'->',e.message); if(!re.test(e.message)) errs.push(l+' wrong error '+e.message); } };
const me=n=>({name:n, unit:'U'});
check('captain can send', T.canSendAlert_('Brett Medlock'), false);
check('FF can send', T.canSendAlert_('William Porter'), false);
check('BC can send', T.canSendAlert_('john kahler'), true);
check('Staff can send', T.canSendAlert_('Richie Evangelista'), true);
check('admin (roster CAPT) can send', T.canSendAlert_('Chad Lobo'), true);
throws('captain create', ()=>T.createAlert(me('Brett Medlock'),{type:'INFO',title:'x'}), /Only Staff/);
throws('no title', ()=>T.createAlert(me('John Kahler'),{type:'INFO',title:' '}), /title/);
let L=T.createAlert(me('John Kahler'),{type:'INFO',title:'Ops on 8-TAC 2',pinned:true});
L=T.createAlert(me('John Kahler'),{type:'PAR',title:'PAR – all crews',pinned:true});
const par=L.find(a=>a.type==='PAR'), radio=L.find(a=>a.type==='INFO');
check('PAR can not be pinned', par.pinned, false);
check('INFO pinned', radio.pinned, true);
L=T.respondAlert(me('Brett Medlock'), par.id, 'OK');
L=T.respondAlert(me('William Porter'), par.id, 'HELP', 'Trapped hand');
L=T.respondAlert(me('Brett Medlock'), par.id, 'HELP', 'changed');
const p2=L.find(a=>a.id===par.id);
check('responses (one per name)', p2.responses.map(r=>r.name+':'+r.status).sort(), ['Brett Medlock:HELP','William Porter:HELP']);
check('still active for everyone', p2.active, true);
throws('ACK on PAR', ()=>T.respondAlert(me('X'), par.id, 'ACK'), /Unknown response/);
throws('captain clear', ()=>T.clearAlert(me('Brett Medlock'), par.id, 'end'), /Only Staff/);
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
console.log('errors:', errs);
