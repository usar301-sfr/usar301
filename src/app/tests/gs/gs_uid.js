// Offline mode, server side: an entry carrying a uid is applied once; a resend with the same uid changes nothing.
const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(require('path').join(__dirname,'..','..','Code.gs'),'utf8');
function sheet(rows, maxc){ return { rows, maxc: maxc||26,
  getDataRange(){ const s=this; return {getValues:()=>s.rows.map(r=>r.slice())}; },
  getLastRow(){ return this.rows.length; },
  getMaxColumns(){ return this.maxc; }, insertColumnsAfter(a,n){ this.maxc+=n; },
  getRange(r,c,nr=1,nc=1){ const s=this; if(c+nc-1>s.maxc) throw new Error('Range out of bounds: column '+(c+nc-1)+' > '+s.maxc); return {
    setValue(v){ s.rows[r-1][c-1]=v; },
    setValues(v){ v.forEach((row,i)=>{ s.rows[r-1+i]=s.rows[r-1+i]||[]; row.forEach((x,j)=>s.rows[r-1+i][c-1+j]=x); }); },
    getValues(){ return s.rows.slice(r-1,r-1+nr).map(x=>{ const o=x.slice(c-1,c-1+nc); while(o.length<nc) o.push(''); return o; }); } }; } }; }
const inv=sheet([["ID","Location","Category","Item","Unit","Full Load","On Hand"],["I1","Top","Lumber","4x4x12","PC",15,15,"","","","","","","",""]]);
const log=sheet([["Timestamp"]], 12);   // a Log tab trimmed to its 12 original columns
const ctx=vm.createContext({console, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  SpreadsheetApp:{getActive:()=>({getSheetByName:n=>n==='Inventory'?inv:n==='Log'?log:null})}});
vm.runInContext(src+'\n;globalThis.__t={logEntry, readLog_, LOG_HEADERS, getData};',ctx);
const realGetData=ctx.__t.getData; vm.runInContext("getData=()=>'ok'",ctx);
const errs=[]; const check=(l,g,w)=>{ console.log(l, JSON.stringify(g)); if(JSON.stringify(g)!==JSON.stringify(w)) errs.push(`${l} expected ${JSON.stringify(w)} got ${JSON.stringify(g)}`); };
const e={action:'USED',name:'Chris',unit:'SO',kind:'Training',details:'Drill',incident:'',notes:'',uid:'u1',lines:[{id:'I1',qty:2}]};
check('LOG_HEADERS has Entry ID as column 13:', ctx.__t.LOG_HEADERS[12], 'Entry ID');
ctx.__t.logEntry(JSON.parse(JSON.stringify(e)));
check('first send applied:', inv.rows[1][6], 13);
check('Log row carries the uid:', log.rows[1][12], 'u1');
ctx.__t.logEntry(JSON.parse(JSON.stringify(e)));
check('resend with same uid – On Hand unchanged:', inv.rows[1][6], 13);
check('resend – no new Log row:', log.rows.length, 2);
ctx.__t.logEntry({...JSON.parse(JSON.stringify(e)), uid:'u2'});
check('different uid applies:', inv.rows[1][6], 11);
ctx.__t.logEntry({...JSON.parse(JSON.stringify(e)), uid:undefined});
check('no uid (old pages) still applies:', inv.rows[1][6], 9);
check('readLog_ returns uid:', ctx.__t.readLog_(10).map(r=>r.uid), ['', 'u2', 'u1']);
check('apiVersion 8 (7 = Entry ID, 8 = alerts):', /apiVersion:\s*8\b/.test(src), true);
check('Log tab grew to 13 columns:', log.maxc >= 13, true);
// a busy day: 1,500 rows written after u1 – a late resend of u1 is still recognised
for(let i=0;i<1500;i++) log.rows.push(['2026-12-01','COUNT','I1','4x4x12',9,9,'','Chris','SO','','Check-off','','c'+i]);
const before=inv.rows[1][6];
ctx.__t.logEntry(JSON.parse(JSON.stringify(e)));
check('resend after 1,500 rows – still ignored:', inv.rows[1][6], before);
console.log('errors:', JSON.stringify(errs));
