const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(require('path').join(__dirname,'..','..','Code.gs'),'utf8');
function sheet(rows){ return { rows,
  getDataRange(){ const s=this; return {getValues:()=>s.rows.map(r=>r.slice())}; },
  getLastRow(){ return this.rows.length; }, getMaxColumns(){ return 26; }, insertColumnsAfter(){},  // like a real Sheet tab
  getRange(r,c,nr=1,nc=1){ const s=this; return {
    setValue(v){ s.rows[r-1][c-1]=v; },
    setValues(v){ v.forEach((row,i)=>{ s.rows[r-1+i]=s.rows[r-1+i]||[]; row.forEach((x,j)=>s.rows[r-1+i][c-1+j]=x); }); },
    getValues(){ return s.rows.slice(r-1,r-1+nr).map(x=>x.slice(c-1,c-1+nc)); } }; } }; }
const inv=sheet([["ID","Location","Category","Item","Unit","Full Load","On Hand"],["I1","Top","Shoring","Shoring Cache","KIT",1,1,"","","","","","","",""]]);
const log=sheet([["Timestamp"]]);
const ctx=vm.createContext({console, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  SpreadsheetApp:{getActive:()=>({getSheetByName:n=>n==='Inventory'?inv:n==='Log'?log:null})}});
vm.runInContext(src+'\n;globalThis.__t={logEntry};',ctx);
ctx.getData=()=>'ok'; vm.runInContext("getData=()=>'ok'",ctx);
console.log(ctx.__t.logEntry({action:'USED',name:'Chris',unit:'SO',kind:'Incident',details:'x',lines:[{id:'I1',qty:6,piece:'2x4 Wedges',note:'cut'}]}));
console.log('onHand', inv.rows[1][6], 'log', JSON.stringify(log.rows[1].slice(1,10)));
ctx.__t.logEntry({action:'USED',name:'Chris',lines:[{id:'I1',qty:1}]}); console.log('whole kit onHand', inv.rows[1][6]);
