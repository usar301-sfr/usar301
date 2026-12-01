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
vm.runInContext(src+'\n;globalThis.__t={getData,adminLogin,saveItem,deleteItem,saveCrew,saveAssignments,logEntry,API_FNS};',ctx);
const T=ctx.__t;
let d=T.getData(); console.log('apiv',d.apiVersion,'admins',d.admins,'tabs',Object.keys(tabs));
try{ T.adminLogin({name:'Chris Savage',pin:''}); }catch(e){ console.log('blank pin:',e.message); }
tabs.Admins.rows[1][1]='4321';
try{ T.adminLogin({name:'Chris Savage',pin:'1'}); }catch(e){ console.log('wrong:',e.message); }
console.log('right:',T.adminLogin({name:'chris savage',pin:'4321'}));
const A={name:'Chris Savage',pin:'4321'};
T.saveItem(A,{item:'Ratchet Strap',loc:'Driver side wall',cat:'Rigging',unit:'EA',full:4,price:12.5});
console.log('inv ids', tabs.Inventory.rows.map(r=>r[0]+':'+r[1]).join(' | '));
T.saveItem(A,{id:'I004',item:'Ratchet Strap 2in',loc:'Driver side wall',unit:'EA',full:6,onHand:5,kit:[]});
console.log('I004', JSON.stringify(tabs.Inventory.rows.find(r=>r[0]==='I004').slice(0,7)));
T.saveItem(A,{item:'Crib Kit',loc:'New Spot',unit:'KIT',full:1,kit:[{n:'Crib',q:10,p:3},{n:'Wedge',q:4,g:'Small'}]});
console.log('kit row', JSON.stringify(tabs.Inventory.rows.at(-1).slice(0,7)), tabs.Inventory.rows.at(-1)[14]);
T.deleteItem(A,'I001'); console.log('after delete', tabs.Inventory.rows.map(r=>r[0]).join(','));
T.saveCrew(A,[{shift:'A',unit:'Eng. 301',pos:'CAPT',name:'Brett Medlock'},{shift:'B',unit:'Lad. 302',pos:'CAPT',name:'Chad Lobo'}]); console.log('crew', JSON.stringify(tabs.Crew.rows));
T.saveAssignments(A,[{loc:'Driver side wall',shift:'B',unit:'Lad. 302',every:7}]); console.log('assign', JSON.stringify(T.getData().assign));
T.logEntry({action:'USED',name:'X',kind:'Incident',details:'d',lines:[{id:'I002',qty:2,note:'Issued to: Squad: Exterior Shoring'}]});
T.logEntry({action:'TRANSFER',name:'X',lines:[{id:'I002',qty:1,note:'From: Squad: Exterior Shoring · To: Squad: Interior Shoring'}]});
console.log('saw onHand', tabs.Inventory.rows.find(r=>r[0]==='I002')[6]);
console.log('log', tabs.Log.rows.slice(1).map(r=>r[1]+'|'+r[3]+'|'+r[9]).join('\n'));
console.log('api fns', Object.keys(T.API_FNS).join(','));
for(let i=0;i<6;i++) try{ T.adminLogin({name:'Chad Lobo',pin:'x'}); }catch(e){ if(i>=4) console.log('try',i,e.message); }
