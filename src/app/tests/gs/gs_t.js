const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(require('path').join(__dirname,'..','..','Code.gs'),'utf8');
function sheet(name,rows){ const s={ name, rows,
  getDataRange(){ return {getValues:()=>s.rows.map(r=>r.slice())}; },
  getLastRow(){ return s.rows.length; }, getMaxColumns(){ return 26; }, insertColumnsAfter(){},  // like a real Sheet tab
  setFrozenRows(){}, insertRowAfter(r){ s.rows.splice(r,0,[]); }, deleteRow(r){ s.rows.splice(r-1,1); },
  getRange(r,c,nr=1,nc=1){ if(typeof r==='string') return {setNumberFormat(){return this}};
    const R={ setValue(v){ (s.rows[r-1]=s.rows[r-1]||[])[c-1]=v; },
    setValues(v){ v.forEach((row,i)=>{ s.rows[r-1+i]=s.rows[r-1+i]||[]; row.forEach((x,j)=>s.rows[r-1+i][c-1+j]=x); }); return R; },
    getValues(){ return s.rows.slice(r-1,r-1+nr).map(x=>{ const o=[]; for(let j=0;j<nc;j++) o.push(x[c-1+j]===undefined?'':x[c-1+j]); return o; }); },
    getDisplayValues(){ return R.getValues().map(x=>x.map(String)); },
    clearContent(){ for(let i=0;i<nr;i++) if(s.rows[r-1+i]) for(let j=0;j<nc;j++) s.rows[r-1+i][c-1+j]=''; s.rows=s.rows.filter((x,k)=>k===0||x.some(v=>v!==''&&v!==undefined)); },
    setFontWeight(){return R}, setBackground(){return R}, setFontColor(){return R} }; return R; } }; return s; }
const H=["ID","Location","Category","Item","Unit","Full Load","On Hand","Spec","Src","Price","Notes","Upd","By","Color","Kit"];
const tabs={Inventory:sheet('Inventory',[H,["I001","Entry wall","Rigging","Rope","EA",6,6,"","","","","","","",""],["I002","Driver side wall","Tools","Saw","EA",2,2,"","","","","","","",""],["I003","Back wall","Tools","Light","EA",1,1,"","","","","","","",""]]),
  Log:sheet('Log',[["Timestamp"]]), Crew:sheet('Crew',[["Shift","Unit","Position","Name"],["A","Eng. 301","CAPT","Brett Medlock"]])};
const cache={};
const ss={getSheetByName:n=>tabs[n]||null, insertSheet:n=>(tabs[n]=sheet(n,[]))};
const ctx=vm.createContext({console, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}, SpreadsheetApp:{getActive:()=>ss},
  CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>{cache[k]=v},remove:k=>{delete cache[k]}})}});
vm.runInContext(src+'\n;globalThis.__t={getData,adminLogin,saveItem,deleteItem,saveCrew,saveAssignments,logEntry,API_FNS,submitTicket,getTickets,updateTicket};',ctx);
const T=ctx.__t;
let d=T.getData(); console.log('apiv',d.apiVersion,'open',d.ticketsOpen,'tabs',Object.keys(tabs));
tabs.Admins.rows[1][1]='4321';
console.log(T.submitTicket({name:'Brett Medlock',unit:'Eng. 301',type:'Idea',where:'Logistics',priority:'Normal',title:'Add photos to items',details:'So new guys know what it looks like'}).map(x=>x.id+' '+x.status));
console.log(T.submitTicket({name:'Chad Lobo',type:'Problem',title:'=HYPERLINK bad',details:''}).map(x=>x.id+' '+x.title));
console.log(T.updateTicket({name:'Chris Savage',pin:'4321'},'T001','Planned','Good idea – next update').map(x=>x.id+' '+x.status+' '+x.reply+' '+x.updatedBy));
try{ T.updateTicket({name:'Brett Medlock',pin:'1'},'T001','Done',''); }catch(e){ console.log('non-admin:',e.message); }
console.log('open now', T.getData().ticketsOpen, 'fns', Object.keys(T.API_FNS).join(','));
