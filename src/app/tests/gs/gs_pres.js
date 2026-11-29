const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(require('path').join(__dirname,'..','..','Code.gs'),'utf8');
function sheet(rows){ return { rows, getDataRange(){ const s=this; return {getValues:()=>s.rows.map(r=>r.slice())}; }, getLastRow(){ return this.rows.length; },
  getRange(r,c,nr=1,nc=1){ const s=this; if(typeof r==='string') return {setNumberFormat(){}}; return { setValue(v){ s.rows[r-1]=s.rows[r-1]||[]; s.rows[r-1][c-1]=v; }, setFontWeight(){return this}, setBackground(){return this}, setFontColor(){return this},
    setValues(v){ v.forEach((row,i)=>{ s.rows[r-1+i]=s.rows[r-1+i]||[]; row.forEach((x,j)=>s.rows[r-1+i][c-1+j]=x); }); },
    getValues(){ return s.rows.slice(r-1,r-1+nr).map(x=>x.slice(c-1,c-1+nc)); }, getDisplayValues(){ return this.getValues().map(r=>r.map(String)); } }; }, setFrozenRows(){} }; }
const tabs={Admins:sheet([["Name","PIN"],["Chris Savage","1234"]])};
const store={};
const ctx=vm.createContext({console, Date, LockService:{getScriptLock:()=>({waitLock(){},tryLock(){return true},releaseLock(){}})},
  CacheService:{getScriptCache:()=>({get:k=>store[k]||null, put:(k,v)=>{store[k]=v}, remove:k=>{delete store[k]}})},
  SpreadsheetApp:{getActive:()=>({getSheetByName:n=>tabs[n]||null, insertSheet:n=>(tabs[n]=sheet([]))})}});
vm.runInContext(src+'\n;globalThis.__t={ping,signEvent,getPresence};',ctx);
const T=ctx.__t;
T.signEvent({name:'Brett Medlock',unit:'A',dev:'d1',device:'iPhone'},'IN');
T.ping({name:'Brett Medlock',unit:'A',dev:'d1',device:'iPhone',screen:'Check-Off',on:'🚒 Fire'});
T.signEvent({name:'Jo Smith',unit:'B',dev:'d2',device:'Android'},'IN');
T.signEvent({name:'Jo Smith',unit:'B',dev:'d2',device:'Android'},'OUT');
const r=T.getPresence({name:'Chris Savage',pin:'1234'});
console.log(r.list.map(x=>x.name+' '+x.screen+' '+x.on), r.events.map(e=>e.name+' '+e.ev));
try{ T.getPresence({name:'Brett Medlock',pin:'1'}); }catch(e){ console.log('non-admin ->',e.message); }
console.log('Sign-ins rows', tabs['Sign-ins'].rows.length);
