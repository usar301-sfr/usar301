/* ================= FIELD FORMS =================
   Trench Rescue Tactical Worksheet (SC-TF1 Ops Manual App. U, draft) and Confined Space Entry Permit (App. Y, draft),
   plus our additions (12/9/2026): printed air limits, bump test, Safety Officer, RIT, comms, go/no-go check,
   victim/medical, trench owner, entry in/out log on the permit.
   Saved on this phone only (localStorage usar301_forms) – Print / Save PDF keeps a copy. Anyone signed in can fill them. */
(function(){ const st=document.createElement('style'); st.textContent=`
.fmsec h3{margin:0 0 4px;font-size:16px}.fmsec .fmnote{font-size:12.5px;color:var(--muted);margin:0 0 6px}
.fmyn{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid var(--line)}.fmyn:last-child{border-bottom:0}
.fmyn>span{flex:1;font-size:14.5px;min-width:0}
.fmseg{display:flex;gap:4px;flex:none}.fmseg button{min-width:48px;min-height:42px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:9px;font-weight:700;font-size:13.5px;cursor:pointer}
.fmseg button.on{background:var(--sel);color:#fff;border-color:var(--sel)}.fmseg button.on[data-v="No"]{background:var(--miss);border-color:var(--miss)}.fmseg button.on[data-v="Yes"]{background:var(--ok);border-color:var(--ok)}
.fmchips{display:flex;flex-wrap:wrap;gap:6px}.fmchips .chip{white-space:normal;text-align:left}
.fmgrid{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.fmgrid>div{min-width:0}.fmgrid input[type=date],.fmgrid input[type=time]{-webkit-appearance:none;appearance:none;display:block;width:100%;min-width:0;box-sizing:border-box}.fmgrid input::-webkit-date-and-time-value{text-align:left}.fmgrid .full{grid-column:1/-1}@media(max-width:360px){.fmgrid{grid-template-columns:1fr}}
.fmhz{margin:4px 0 6px}.fmhz .in{margin:0}
.fmair{border-radius:10px;padding:10px 12px;font-weight:800;margin:8px 0;font-size:15px}
.fmair.ok{background:var(--ok-bg);color:var(--ok)}.fmair.bad{background:var(--miss-bg);color:var(--miss)}.fmair.none,.fmair.inc,.fmair.due{background:var(--short-bg);color:var(--short)}
.fmair small{display:block;font-weight:600;font-size:12.5px;margin-top:2px}
.fmtw{overflow-x:auto}table.fmt{width:100%;border-collapse:collapse;font-size:13.5px}table.fmt th,table.fmt td{border-bottom:1px solid var(--line);padding:6px 4px;text-align:center;white-space:nowrap}
table.fmt th{font-size:11.5px;color:var(--muted)}table.fmt th small{display:block;font-weight:500}table.fmt td.bad{background:var(--miss-bg);color:var(--miss);font-weight:800}table.fmt td.l{text-align:left;white-space:normal}
.fmadd{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:6px;margin-top:8px}.fmadd label{font-size:11px;font-weight:700;color:var(--muted);display:block;text-align:center}
.fmadd .in{margin:0;padding:10px 4px;text-align:center;font-size:16px}
.fmq{margin-top:6px}.fmq .chip{min-height:38px;padding:7px 12px;font-size:13.5px}
.fmadd .in.chg{border-color:var(--sel);font-weight:800}.fmadd .in.bad{border-color:var(--miss);background:var(--miss-bg);color:var(--miss);font-weight:800}
.fmlvl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.fmlvl>span{font-size:12.5px;font-weight:700;color:var(--muted)}.fmlvl .chip{min-height:38px;padding:7px 12px;font-size:13.5px}
.fmx{border:0;background:none;color:var(--muted);font-size:18px;cursor:pointer;padding:4px 8px}
.fmcard{cursor:pointer}.fmcard h3{margin:0 0 2px;font-size:16px}.fmcard p{margin:0;font-size:13px;color:var(--muted)}
.fmok{color:var(--ok);font-weight:800}.fmbad{color:var(--miss);font-weight:800}
.fmdoc{font-size:12.5px;color:var(--ink)}.fmdoc h1{font-size:20px;margin:0}.fmdoc h2{font-size:14px;margin:12px 0 4px;padding:3px 6px;background:var(--sel);color:#fff}
.fmdoc table{width:100%;border-collapse:collapse}.fmdoc td,.fmdoc th{border:1px solid var(--line2);padding:3px 5px;vertical-align:top;text-align:left}.fmdoc th{background:var(--soft)}
.fmdoc td.k{width:42%;color:var(--muted)}.fmdoc td.bad{font-weight:800;color:var(--miss)}
@media print{.fmdoc,.fmdoc td,.fmdoc th,.fmdoc td.k{color:#000!important;border-color:#999!important}.fmdoc th{background:#eee!important}.fmdoc h2{background:#15202b!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}.fmdoc{font-size:11px}}
`; document.head.appendChild(st); })();

const FM_KEY='usar301_forms';
let FM_MEM=null;
function fmList(){ if(!FM_MEM){ try{ FM_MEM=JSON.parse(localStorage.getItem(FM_KEY)||'[]'); }catch(e){ FM_MEM=[]; } } return FM_MEM; }
function fmSave(){ try{ localStorage.setItem(FM_KEY, JSON.stringify(fmList())); return true; }catch(e){ toast('Not saved: this phone’s storage is full'); return false; } }
const fmCur = () => fmList().find(f=>f.id===(S.fm&&S.fm.id)) || null;
const fmTime = s => s? new Date(s).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}) : '';
const fmDate = s => s? new Date(s).toLocaleDateString('en-US') : '';
const fmNowT = () => { const d=new Date(), p=n=>String(n).padStart(2,'0'); return p(d.getHours())+':'+p(d.getMinutes()); };
const fmToday = () => { const d=new Date(), p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); };

// ---- gas limits (SC-TF1 App. Y acceptable entry conditions; OSHA 1910.146 hazardous atmosphere) ----
const FG = {
  O2:{n:'O₂', u:'%', lim:'19.5–23.5%', ok:v=>v>=19.5&&v<23.5},
  LEL:{n:'LEL', u:'%', lim:'<10%', ok:v=>v<10},
  CO:{n:'CO', u:'ppm', lim:'<35', ok:v=>v<35},
  H2S:{n:'H₂S', u:'ppm', lim:'≤10', ok:v=>v<=10},
  PH3:{n:'PH₃', u:'ppm', lim:'≤0.3', ok:v=>v<=0.3},
  NH3:{n:'NH₃', u:'ppm', lim:'≤25', ok:v=>v<=25},
  HCN:{n:'HCN', u:'ppm', lim:'no limit set'},
  VOC:{n:'PID', u:'ppm', lim:'note rise'},
  OT:{n:'Other', u:'', lim:'no limit set'} };
const AIR0={O2:'20.9',LEL:'0',CO:'0',H2S:'0',VOC:'0.0',PH3:'0',NH3:'0',HCN:'0',OT:''}; // clean-air starting point for a new reading
const FG_BASE=['O2','LEL','CO','H2S','VOC'], FG_EXTRA=['PH3','NH3','HCN','OT'];
const fmSens = F => [...FG_BASE, ...FG_EXTRA.filter(g=>(F.extra||[]).includes(g))];
const fgBad = (g,v) => { if(v===''||v==null) return false; const n=Number(v), G=FG[g]; return !!(G&&G.ok&&!isNaN(n)&&!G.ok(n)); };
const rdBad = r => Object.keys(FG).some(g=>fgBad(g,r[g]));
function airState(F){
  const r=F.air[F.air.length-1]; if(!r) return {s:'none'};
  if(rdBad(r)) return {s:'bad', r};
  const miss=['O2','LEL'].filter(g=>r[g]===''||r[g]==null); if(miss.length) return {s:'inc', r, miss};
  if(F.type==='cs' && F.f.cont!=='Yes'){ const due=new Date(r.t).getTime()+30*60e3; return {s: Date.now()>due?'due':'ok', r, due}; }
  return {s:'ok', r}; }
function airBanner(F){ const a=airState(F);
  const at=a.r? ` · last reading ${fmTime(a.r.t)}${a.r.by?' by '+esc(a.r.by):''}` : '';
  const out=a.r? Object.keys(FG).filter(g=>fgBad(g,a.r[g])).map(g=>`${FG[g].n} ${a.r[g]}${FG[g].u} (limit ${FG[g].lim})`).join(' · ') : '';
  return `<div class="fmair ${a.s}" id="fmAir">${
    a.s==='none'? '⚠ No air reading yet – no entry' :
    a.s==='bad'? `⛔ OUT OF LIMITS – NO ENTRY<small>${out}${at}</small>` :
    a.s==='inc'? `⚠ Reading needs O₂ and LEL<small>Missing: ${a.miss.map(g=>FG[g].n).join(', ')}${at}</small>` :
    a.s==='due'? `⚠ Re-test due – over 30 min since the last reading<small>Test every ½ hour unless the entrant wears the meter${at}</small>` :
    `✅ Within entry limits${F.type==='cs'&&a.due?` · next test by ${fmTime(a.due)}`:''}<small>${at.slice(3)}</small>`}</div>`; }

// ---- our gas monitors (edit this list when we get the sensor sets) ----
const FM_MONITORS = [
  {name:'RAE Systems MultiRAE (5-gas)', short:'MultiRAE', where:'USAR 301 – Work Bench Upper', sensors:'O₂ · LEL · CO · H₂S · PID'},
  {name:'Blackline Safety monitor', short:'Blackline', where:'Several units', note:'Sensors vary by unit – write the unit number or serial on the form.'}
];

// ---- form layouts ----
const YN = (k,l) => ({k,l,t:'yn'});
const fmAddH = (t,h) => { const m=/^(\d{1,2}):(\d{2})/.exec(t||fmNowT()); if(!m) return ''; const H=(+m[1]+h)%24; return String(H).padStart(2,'0')+':'+m[2]; };
// ---- APX 6000XE zones / channels (2026 radio handout; PD and secure zones left out) ----
const FM_RADIO = {"FD MAIN": ["SFD DISPATCH", "FIRE OPS", "OPS 2", "OPS 3", "OPS 4", "OPS 5", "OPS 6", "EMS Ops", "DC FIRE OPS", "E/F INCIDENT 3", "E/F INCIDENT 5", "SFD DIR 1", "DOR SVL MED", "SC AIR 3", "SC REGION 06", "8 SC TAC 5", "REGROUP"], "DORCH CNTY": ["F/E DISPATCH", "EMS OPS", "FIRE OPS", "F/E INCIDENT 3", "F/E INCIDENT 4", "F/E INCIDENT 5", "F/E INCIDENT 6", "F/E INCIDENT 7", "F/E INCIDENT 8", "DORCALL", "DD4 OPS", "DD4 TRANS"], "BERK CNTY": ["F/E DISPATCH", "F/E OPS", "INCIDENT-4", "INCIDENT-5", "INCIDENT-6", "INCIDENT-7", "INCIDENT-8", "INCIDENT-9", "INCIDENT-10", "INCIDENT-11", "INCIDENT-12", "GOOSE CRK FIRE", "GCFD INC-1", "GCFD INC-2", "HANAHAN FD", "HANAHAN FG"], "CC Common": ["Harbor", "FIRE CMN", "EMS CMN", "EMD OPS", "AIR 2 Ground", "SC AIR 1", "SC AIR 2", "SC AIR 3"], "SC FIRE": ["SC FIRE 1", "SC FIRE 2", "SC FIRE OPS", "MOT NET", "MOT COM"], "8SCTAC": ["8CALL90", "8TAC91", "8TAC92", "8TAC93", "8TAC94", "8SCTAC 1", "8SCTAC 2", "8SCTAC 3", "8SCTAC 4", "8SCTAC 5", "8SCDTAC4", "8SCDTAC5"], "8SCDIR": ["8SCDIR 1", "8SCDIR 2", "8SCDIR 3", "8SCDIR 4", "8SCDIR 5"]};
const FM_SPEC = {
 trench:{ title:'Trench Rescue Tactical Worksheet', short:'Trench', src:'SC-TF1 Ops Manual App. U (draft) + USAR 301 additions', sec:[
  {h:'Incident', it:[{k:'date',l:'Date',t:'date',pre:fmToday,half:1},{k:'onscene',l:'On-scene time',t:'time',pre:fmNowT,half:1},
    {k:'inc',l:'Incident #',pre:()=>S.ctx.incident||'',half:1},{k:'mode',l:'Rescue or recovery',t:'pick',o:['Rescue','Recovery'],half:1},
    {k:'addr',l:'Address / location',pre:()=>S.ctx.details||''},
    {k:'owner',l:'Trench owner / contractor & phone',add:1},{k:'cp',l:'Competent person on scene',add:1}]},
  {h:'Initial actions', it:[YN('endw','Approach from end walls'),YN('witness','Interview witnesses'),YN('ladders','Ladders'),YN('edge','Edge protection'),
    YN('spoil','Clear spoil (3′)'),YN('shovel','Rescue shovel'),YN('mark','Victim location marked'),YN('fissure','Fissure'),YN('drop','Victim protection (drop panels)'),
    YN('vib','Eliminate vibration sources'),YN('hydro','HydroVac – specify “to move soil”'),
    {k:'lkl',l:'Last known location',ch:['Center of trench','Near an end wall','Under spoil pile','Under collapse','Unknown']},{k:'nvic',l:'Number of victims',t:'num',ch:['1','2','3','4+']},{k:'purpose',l:'Purpose of trench',ch:['Sewer','Water line','Storm drain','Gas line','Electric / telecom','Foundation / footing']},{k:'addl',l:'Additional resources',t:'multi',oth:1,o:['ALS / EMS','More TRT','Vac truck','Utility company','Heavy equipment','Police','More lumber']}]},
  {h:'Victim & medical', add:1, note:'Long entrapment: have ALS ready for crush syndrome before the victim is freed.', it:[
    {k:'vcond',l:'Victim condition',ch:['Conscious / talking','Conscious – confused','Unconscious','Not visible']},{k:'vdepth',l:'How deep buried / position',ch:['Ankles','Knees','Waist','Chest','Head / fully buried']},{k:'als',l:'ALS / transport unit assigned',ch:['Medic on scene','Medic requested']}]},
  {h:'Trench hazards', it:[{k:'haz',l:'Collapse hazards',t:'multi',o:['Spoil slide','Wall shear','Slough-in','Shoring failure']},{k:'hzoth',l:'Other'},
    YN('water','Water / pump'),{k:'soil',l:'Soil conditions',t:'pick',o:['Type A','Type B','Type C','Unknown']},
    YN('ugas','Utilities – gas'),YN('uelec','Utilities – electrical'),YN('uwat','Utilities – water')]},
  {h:'Air monitoring', note:'Entry limits: O₂ 19.5–23.5% · LEL under 10% · CO under 35 ppm · H₂S 10 ppm or less.', it:[
    {k:'mon',l:'Meter used',t:'mon'},YN('bump','Bump tested today'),{t:'air'}]},
  {h:'Operations', it:[YN('brief','Pre-entry briefing'),{k:'prim',l:'Primary shoring',ch:['Pneumatic struts','Timber struts','Screw jacks','Hydraulic shores','Trench box','Panels + struts']},{k:'secd',l:'Secondary shoring',ch:['Pneumatic struts','Timber struts','Screw jacks','Hydraulic shores','Trench box','Panels + struts']},{k:'tab',l:'Tab data'},
    YN('edge2','Edge protection'),YN('gird','Girders / bridging'),YN('vent','Ventilation'),YN('perim','Perimeter control'),YN('light','Lighting'),YN('loto','Lockout / tagout')]},
  {h:'Communications', add:1, it:[{k:'chan',l:'Radio channel / talkgroup',t:'radio'},{k:'cmeth',l:'With rescuers in the trench',t:'multi',o:['Radio','Voice','Hard line']}]},
  {h:'Scene management', it:[{k:'ic',crew:1,l:'Incident Commander',half:1},{k:'so',crew:1,l:'Safety Officer',half:1,add:1},{k:'rl',crew:1,l:'Rescue Leader',half:1},{k:'panel',crew:1,l:'Panel Team Lead',half:1},
    {k:'shl',crew:1,l:'Shoring Team Lead',half:1},{k:'cut',crew:1,l:'Cutting / Supplemental Station',half:1},{k:'ropes',crew:1,l:'Removal / Ropes',half:1},
    {k:'rit',crew:1,l:'RIT / backup rescue team',half:1,add:1},{k:'ritloc',l:'RIT staged at',add:1}]},
  {h:'Go / no-go before first entry', add:1, it:[{t:'gonogo'}]},
  {h:'Scene diagram', it:[{k:'w',l:'Width (ft)',t:'num',ch:['2','3','4','6','8']},{k:'d',l:'Depth (ft)',t:'num',ch:['4','6','8','10','12','15']},{k:'L',l:'Lip to FURTHEST failure – “L” (ft)',t:'num'},
    {k:'sketch',l:'Sketch notes (draw on the printed copy)',t:'area'}]},
  {h:'Personnel accountability', it:[{t:'entry', roles:['Patient care','Shoring','Other']}]},
  {h:'Incident termination', it:[YN('acct','Personnel accountability'),YN('eqrem','Equipment removed'),YN('secured','Scene secured'),YN('debrief','Debriefing'),
    YN('osha','OSHA contacted'),{k:'police',l:'Police incident #'}]},
  {h:'Notes', it:[{k:'notes',l:'Notes',t:'area'}]} ]},
 cs:{ title:'Confined Space Entry Permit', short:'Confined space', src:'SC-TF1 Ops Manual App. Y (draft) + USAR 301 additions', sec:[
  {h:'Permit', note:'Valid for one shift only · post near the entry point · keep on file one year.', it:[
    {k:'date',l:'Date',t:'date',pre:fmToday,half:1},{k:'inc',l:'Incident #',pre:()=>S.ctx.incident||'',half:1},
    {k:'entryT',l:'Entry time',t:'time',pre:fmNowT},{k:'expT',l:'Permit expiration time',t:'time',plus:[4,8,12]},
    {k:'space',l:'Confined space name / ID',ch:['Manhole','Vault','Tank','Pit','Silo / hopper','Pipe / culvert','Lift station','Training prop']},{k:'loc',l:'Location',pre:()=>S.ctx.details||''},
    {k:'reason',l:'Reason for entry',t:'pick',o:['Rescue','Recovery','Training','Other'],add:1,pre:()=>S.ctx.kind==='Training'?'Training':''},{k:'reasonTx',l:'Reason details'},
    {k:'epoint',l:'Entry point',t:'multi',o:['Top','Bottom','Side']},{k:'comm',l:'Communication used',t:'multi',o:['Voice','Hand signal','Radio','Other']},
    {k:'chan',l:'Radio channel',t:'radio',add:1}]},
  {h:'Atmospheric hazards', it:[{k:'athz',l:'Present or potentially present',t:'multi',o:['O₂ deficient <19.5%','O₂ enriched ≥23.5%','Airborne combustible dust','Flammable gas/vapor ≥10% LFL','Toxic gas/vapor ≥PEL','Other']},
    {k:'atctl',l:'Control',t:'multi',o:['Test before entry','Continuous monitoring','Natural ventilation','Forced-air ventilation','Other']}]},
  {h:'Engulfment & entrapment', it:[{k:'enhz',l:'Present or potentially present',t:'multi',o:['Flowing material','Hung up / bridged / crusted material','Inwardly converging walls','Sloping floors','Other']},
    {k:'enctl',l:'Control',t:'multi',o:['LOTO fill / emptying equipment','Lock gates','Block spouts / pipes','Drain / empty','Lifeline use']}]},
  {h:'Other hazards', note:'Mark Yes and write the control used.', it:[...['Egress','Insufficient lighting','Chemical','Mechanical (unguarded items)','Electrical','Fall','Respiratory','Skin','Heat / cold','Snake, rodent, animal & insect','Vehicle','Noise']
    .map((l,i)=>({k:'hz'+i,l,t:'hz'})),{k:'othhz',l:'Other hazards & control',t:'area'}]},
  {h:'Safety & emergency rescue', note:'Entrants always wear hard hats, work boots and eyewear.', it:[{k:'rescNum',l:'Rescue / Fire contact #',pre:()=>'911',ch:['911','Dispatch by radio']},
    YN('secure','Entry area secure'),YN('loto','LOTO / de-energization & isolation'),YN('light','Lighting (rated for type of space/work)'),YN('hotwork','Hot work permit'),
    YN('gfci','GFCI equipment'),YN('nonspark','Non-sparking tools'),YN('harness','Safety harness & lifeline or retrieval line'),YN('ppeinsp','PPE inspection completed before use'),
    YN('mech','Mechanical retrieval device'),YN('resp','Respirator'),YN('hear','Hearing protection'),{k:'othppe',l:'Other PPE',t:'multi',oth:1,o:['SCBA','Supplied air (SAR)','APR','Gloves','Chemical suit','Knee / elbow pads']},
    YN('resq','Rescue equipment available'),{k:'resqT',l:'Rescue equipment type',t:'multi',oth:1,o:['Tripod','Davit arm','Mechanical advantage','SKED','Stokes basket','Wristlets / harness','SCBA / SAR']},YN('standby','Standby personnel used'),{k:'standbyN',crew:1,l:'Standby name(s)'},
    YN('cpr','CPR-trained person available'),{k:'cprN',crew:1,l:'CPR-trained name(s)'}]},
  {h:'Atmospheric monitoring', note:'Acceptable entry: O₂ 19.5–23.5% · LFL under 10% · CO under 35 ppm · H₂S 10 ppm or less · PH₃ 0.3 or less · NH₃ 25 or less. First reading = pre-entry. Test every ½ hour unless the entrant wears the meter.', it:[
    {k:'mon',l:'Meter used',t:'mon'},YN('cal','Monitor calibrated'),{k:'calD',l:'Date calibrated',t:'date'},YN('func','Monitor functioning correctly'),
    YN('bump','Bump tested against known gas'),YN('cont','Entrant wears the meter continuously'),{t:'air'}]},
  {h:'Entrants & attendants', note:'Each person signs: “I have been trained for the confined space job duties assigned and agree with the conditions on the permit.”', it:[
    {k:'entrants',l:'Entrant(s)',t:'people'},{k:'attend',l:'Attendant(s)',t:'people'},{t:'entry', roles:[], add:1}]},
  {h:'Authorization', note:'Entry Supervisor: I certify all conditions and actions necessary for safe entry have been performed and the entry is authorized.', it:[{t:'auth'}]},
  {h:'Cancellation', it:[{k:'cancT',l:'Permit cancellation time',t:'time',half:1},YN('retcond','Space returned to owner / operating condition'),{k:'cancBy',crew:1,l:'Entry Supervisor (cancel)'},
    YN('trained','Training for the job & tasks is documented')]},
  {h:'Notes', it:[{k:'notes',l:'Notes',t:'area'}]} ]}
};

function fmNew(type){ const F={id:'F'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), type, created:new Date().toISOString(), by:S.me?S.me.name:'', status:'open', f:{}, air:[], entry:[], extra:[], ppl:{}};
  FM_SPEC[type].sec.forEach(s=>s.it.forEach(it=>{ if(it.pre){ const v=it.pre(); if(v) F.f[it.k]=v; } }));
  fmList().unshift(F); fmSave(); S.fm.id=F.id; go('form'); }
const fmTitle = F => { const p=[F.f.space, F.f.addr||F.f.loc, F.f.inc&&('#'+F.f.inc)].filter(Boolean); return p.join(' · ') || 'No location yet'; };

// ---- field renderers ----
function fmItem(F,it){ const v=F.f[it.k]??'', A=it.add?' <span class="tag" style="font-size:10.5px;padding:1px 7px">added</span>':'';
  const lab=`<label class="f">${esc(it.l)}${A}</label>`;
  switch(it.t){
  case 'yn': return `<div class="fmyn"><span>${esc(it.l)}${A}</span><div class="fmseg">${['Yes','No','NA'].map(o=>`<button data-yn="${it.k}" data-v="${o}" class="${v===o?'on':''}">${o}</button>`).join('')}</div></div>`;
  case 'hz': return `<div class="fmyn"><span>${esc(it.l)}</span><div class="fmseg">${['Yes','No'].map(o=>`<button data-yn="${it.k}" data-v="${o}" class="${v===o?'on':''}">${o}</button>`).join('')}</div></div>${v==='Yes'?`<div class="fmhz"><input class="in" data-fk="${it.k}_c" placeholder="Type / control used" value="${esc(F.f[it.k+'_c']||'')}"></div>`:''}`;
  case 'pick': return `<div class="${it.half?'':'full'}">${lab}<div class="fmchips">${it.o.map(o=>`<button class="chip ${v===o?'on':''}" data-pk="${it.k}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;
  case 'multi': { const a=Array.isArray(v)?v:[]; return `<div class="full">${lab}<div class="fmchips">${it.o.map(o=>`<button class="chip ${a.includes(o)?'on':''}" data-ml="${it.k}" data-v="${esc(o)}">${a.includes(o)?'✓ ':''}${esc(o)}</button>`).join('')}</div>${it.oth?`<input class="in" data-fk="${it.k}_o" placeholder="Other – type it" value="${esc(F.f[it.k+'_o']||'')}" style="margin-top:6px">`:''}</div>`; }
  case 'area': return `<div class="full">${lab}<textarea class="in" rows="3" data-fk="${it.k}">${esc(v)}</textarea></div>`;
  case 'mon': return `<div class="full">${lab}<input class="in" data-fk="${it.k}" list="fmMonList" placeholder="Pick or type the meter" value="${esc(v)}"><datalist id="fmMonList">${FM_MONITORS.map(m=>`<option value="${esc(m.name)}">`).join('')}</datalist><div class="fmchips fmq">${FM_MONITORS.map(m=>`<button class="chip ${v===m.name?'on':''}" data-qk="${it.k}" data-v="${esc(m.name)}">${esc(m.short||m.name)}</button>`).join('')}</div></div>`;
  case 'radio': { const z=(S.fm&&S.fm.rz)||'FD MAIN', sm='min-height:36px;padding:6px 11px;font-size:13px';
    return `<div class="full">${lab}<input class="in" data-fk="${it.k}" placeholder="Pick a zone, then a channel – or type it" value="${esc(v)}">
    <div class="fmchips fmq"><span class="muted" style="font-size:12.5px;align-self:center">Zone:</span>${Object.keys(FM_RADIO).map(n=>`<button class="chip ${n===z?'on':''}" data-rz="${esc(n)}" style="${sm}">${esc(n)}</button>`).join('')}</div>
    <div class="fmchips fmq">${FM_RADIO[z].map(c=>{ const t=z+' · '+c; return `<button class="chip ${v===t?'on':''}" data-qk="${it.k}" data-v="${esc(t)}" style="${sm}">${v===t?'✓ ':''}${esc(c)}</button>`; }).join('')}</div></div>`; }
  case 'air': return fmAirBlock(F);
  case 'entry': return fmEntryBlock(F,it);
  case 'people': return fmPeople(F,it);
  case 'gonogo': return fmGoNoGo(F);
  case 'auth': return fmAuth(F);
  default: { const ty=it.t==='date'?'date':it.t==='time'?'time':'text', im=it.t==='num'?' inputmode="decimal"':'', ls=it.crew?' list="fmCrew" placeholder="Pick or type a name"':'';
    const q = it.ch? `<div class="fmchips fmq">${it.ch.map(o=>`<button class="chip ${String(v)===o?'on':''}" data-qk="${it.k}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
      : it.plus? `<div class="fmchips fmq">${it.plus.map(h=>{ const t=fmAddH(F.f.entryT,h); return `<button class="chip ${v&&v===t?'on':''}" data-tp="${it.k}" data-h="${h}">+${h} h${t?' · '+fmTime(fmToday()+'T'+t):''}</button>`; }).join('')}</div>` : '';
    return `<div class="${it.half&&!it.ch&&!it.plus?'':'full'}">${lab}<input class="in" type="${ty}"${im}${ls} data-fk="${it.k}" value="${esc(v)}">${q}</div>`; } } }
const FM_LVL = { trench:['Lip','2 ft','4 ft','6 ft','8 ft','10 ft','12 ft'], cs:['Top','Middle','Bottom'] };
function fmAirBlock(F){ const sens=fmSens(F), dep=F.type==='trench', lv=(S.fm&&S.fm.lvl)||'';
  return `<div class="full">${airBanner(F)}
  ${F.air.length?`<div class="fmtw"><table class="fmt"><tr><th>Time</th>${dep?'<th>Depth<small>ft</small></th>':'<th>Level</th>'}${sens.map(g=>`<th>${FG[g].n}<small>${esc(FG[g].lim)}</small></th>`).join('')}<th></th></tr>
    ${F.air.map((r,i)=>`<tr><td>${fmTime(r.t)}${F.type==='cs'&&i===0?'<br><small class="muted">pre-entry</small>':''}</td>${dep?`<td>${esc(r.depth??'')}</td>`:`<td>${esc(r.lvl||'')}</td>`}${sens.map(g=>`<td class="${fgBad(g,r[g])?'bad':''}">${esc(r[g]??'')}</td>`).join('')}<td><button class="fmx" data-airdel="${i}" aria-label="Remove reading">✕</button></td></tr>`).join('')}</table></div>`:''}
  <label class="f" style="margin-top:10px">New reading</label>
  <p class="fmnote" style="margin:0">Starts at clean air (O₂ 20.9 · everything else 0). Tap a box and type only what the meter shows differently.</p>
  <div class="fmlvl"><span>${dep?'Depth:':'Sample at:'}</span>${FM_LVL[F.type].map(o=>`<button class="chip ${lv===o?'on':''}" data-alvl="${esc(o)}">${esc(o)}</button>`).join('')}</div>
  <div class="fmadd">${dep?`<div><label>Depth ft</label><input class="in" id="fmA_depth" inputmode="decimal" value="${esc(dep&&lv?String(parseFloat(lv)||0):'')}"></div>`:''}${sens.map(g=>`<div><label>${FG[g].n} ${FG[g].u}</label><input class="in" id="fmA_${g}" inputmode="decimal" data-a0="${AIR0[g]}" value="${AIR0[g]}"></div>`).join('')}</div>
  <button class="btn primary block" id="fmAirAdd" style="margin-top:8px">+ Add reading (${fmTime(new Date())})</button>
  <div class="fmchips" style="margin-top:8px"><span class="muted" style="font-size:12.5px;align-self:center">More sensors:</span>${FG_EXTRA.map(g=>`<button class="chip ${(F.extra||[]).includes(g)?'on':''}" data-sens="${g}">${FG[g].n}</button>`).join('')}</div></div>`; }
function fmEntryBlock(F,it){ const inNow=F.entry.filter(e=>!e.tout), roles=it.roles||[];
  const mins=e=>Math.round(((e.tout?new Date(e.tout):new Date())-new Date(e.tin))/60000);
  return `<div class="full">${it.add?`<label class="f">Entry log – time in / out <span class="tag" style="font-size:10.5px;padding:1px 7px">added</span></label>`:''}
  <div class="fmair ${inNow.length?'due':'ok'}" style="font-size:14px">${inNow.length?`👷 ${inNow.length} in ${F.type==='cs'?'the space':'the trench'} now: ${inNow.map(e=>esc(e.n)).join(', ')}`:`Nobody in ${F.type==='cs'?'the space':'the trench'}`}</div>
  ${F.entry.length?`<div class="fmtw"><table class="fmt"><tr><th style="text-align:left">Rescuer</th><th>In</th><th>Out</th><th>Min</th>${roles.length?'<th>Role</th>':''}<th></th></tr>
    ${F.entry.map((e,i)=>`<tr><td class="l">${esc(e.n)}</td><td>${fmTime(e.tin)}</td><td>${e.tout?fmTime(e.tout):`<button class="btn" data-enout="${i}" style="min-height:38px;padding:6px 12px">Out</button>`}</td><td>${mins(e)}</td>${roles.length?`<td>${esc(e.role||'')}</td>`:''}<td><button class="fmx" data-endel="${i}" aria-label="Remove">✕</button></td></tr>`).join('')}</table></div>`:''}
  <div class="row" style="margin-top:8px;flex-wrap:wrap"><input class="in" id="fmEnName" list="fmCrew" placeholder="Rescuer name" style="margin:0;flex:1;min-width:150px">
  ${roles.length?`<select class="in" id="fmEnRole" style="margin:0;width:auto">${roles.map(r=>`<option>${esc(r)}</option>`).join('')}</select>`:''}<button class="btn primary" id="fmEnIn">In now</button></div></div>`; }
function fmPeople(F,it){ const L=(F.ppl[it.k]=F.ppl[it.k]||[]);
  return `<div class="full"><label class="f">${esc(it.l)}</label>${L.map((p,i)=>`<div class="fmyn"><span><b>${esc(p.n)}</b> <span class="muted" style="font-size:12.5px">signed ${fmTime(p.t)}</span></span><button class="fmx" data-pdel="${it.k}" data-i="${i}" aria-label="Remove">✕</button></div>`).join('')}
  <div class="row" style="margin-top:6px"><input class="in" id="fmP_${it.k}" list="fmCrew" placeholder="Name" style="margin:0;flex:1"><button class="btn" data-padd="${it.k}">Sign</button></div></div>`; }
function fmGoNoGo(F){ const a=airState(F), chk=[['gn_shore','Shoring in place'],['gn_air','Air within limits (latest reading)'],['gn_util','Utilities located / locked out'],['gn_edge','Edge protection set']];
  if(F.f.gnT) return `<div class="full fmair ok">✅ Cleared for entry ${fmTime(F.f.gnT)} · RL ${esc(F.f.rlI||'')} · SO ${esc(F.f.soI||'')} <button class="fmx" id="fmGnUndo" style="font-size:13px">Undo</button></div>`;
  return `<div class="full">${chk.map(([k,l])=>k==='gn_air'? `<div class="fmyn"><span>${l}</span><b class="${a.s==='ok'?'fmok':'fmbad'}">${a.s==='ok'?'✓ OK':'✗ Not OK'}</b></div>`
     : `<div class="fmyn"><span>${l}</span><div class="fmseg"><button data-yn="${k}" data-v="Yes" class="${F.f[k]==='Yes'?'on':''}">${F.f[k]==='Yes'?'✓ Yes':'Yes'}</button></div></div>`).join('')}
   <div class="fmgrid"><div><label class="f">Rescue Leader initials</label><input class="in" data-fk="rlI" value="${esc(F.f.rlI||'')}"></div><div><label class="f">Safety Officer initials</label><input class="in" data-fk="soI" value="${esc(F.f.soI||'')}"></div></div>
   <button class="btn dark block" id="fmGnGo" style="margin-top:10px">Clear for entry</button></div>`; }
function fmAuth(F){ if(F.f.authT) return `<div class="full fmair ok">✅ Entry authorized ${fmTime(F.f.authT)} by ${esc(F.f.supN||'')} <button class="fmx" id="fmAuthUndo" style="font-size:13px">Undo</button></div>`;
  return `<div class="full"><label class="f">Entry Supervisor</label><input class="in" data-fk="supN" list="fmCrew" value="${esc(F.f.supN||'')}"><button class="btn dark block" id="fmAuthGo" style="margin-top:10px">Authorize entry</button>
  <p class="muted" style="font-size:12.5px;margin:6px 0 0">Needs a pre-entry reading within limits and at least one entrant and attendant signed.</p></div>`; }

// ---- Mark all Yes: fills only unanswered Yes/No/NA rows of a section (never the hazard rows); Undo clears just those ----
const FM_NOALL=['cont']; // 'entrant wears the meter' changes the re-test timer – always answer it on purpose
const fmYnKeys = s => s.it.filter(it=>it.t==='yn'&&!FM_NOALL.includes(it.k)).map(it=>it.k);
function fmAllYes(F,s,si){ const ks=fmYnKeys(s); if(ks.length<2) return '';
  const did=(F.ay&&F.ay[si])||[], und=did.filter(k=>F.f[k]==='Yes');
  if(und.length) return `<button class="chip" data-ayu="${si}" style="min-height:36px;padding:6px 12px;font-size:13px">↩ Undo all Yes</button>`;
  const open=ks.filter(k=>!F.f[k]).length;
  return open? `<button class="chip" data-ay="${si}" style="min-height:36px;padding:6px 12px;font-size:13px">✓ Mark ${open===ks.length?'all':'the rest'} Yes</button>` : ''; }
// ---- views ----
function fmReference(){
  const row=(a,b)=>`<tr><td class="l">${a}</td><td class="l">${b}</td></tr>`;
  return `<div class="card"><h3 style="margin:0 0 6px">Air – acceptable entry limits</h3><div class="fmtw"><table class="fmt"><tr><th style="text-align:left">Gas</th><th style="text-align:left">Enter only if</th></tr>
    ${row('O₂','19.5% to under 23.5%')}${row('LEL / LFL','under 10%')}${row('CO','under 35 ppm')}${row('H₂S','10 ppm or less')}${row('PH₃','0.3 ppm or less')}${row('NH₃','25 ppm or less')}</table></div>
    <p class="muted" style="font-size:12.5px;margin:6px 0 0">OSHA 1910.146 calls air hazardous below 19.5% / above 23.5% O₂ or over 10% LFL.</p></div>
  <div class="card"><h3 style="margin:0 0 6px">Our meters</h3>${FM_MONITORS.map(m=>`<div style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${esc(m.name)}</b><div class="muted" style="font-size:13px">${esc(m.where)}</div><div style="font-size:13.5px">${m.sensors?'Sensors: '+esc(m.sensors):esc(m.note)}</div></div>`).join('')}
    <div class="fmtw" style="margin-top:8px"><table class="fmt"><tr><th style="text-align:left">Sensor</th><th style="text-align:left">Finds</th></tr>
      ${row('O₂','Oxygen deficiency / enrichment')}${row('LEL','Fire and explosion (flammable gas)')}${row('CO','Exhaust and combustion')}${row('H₂S','Sewage and decomposition')}${row('PID','Chemical and fuel vapors (VOCs)')}</table></div>
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">The MultiRAE carries all five sensors; Blackline units vary – check the unit. PID has no single entry number – any rise above the clean-air reading means find the source before entry.</p></div>
  <div class="card"><h3 style="margin:0 0 6px">Using the meter</h3><ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.45">
    <li>Bump test before the day’s use; note the last calibration date.</li>
    <li>Test in this order: <b>O₂ → flammables → toxics</b>.</li>
    <li>Sample top, middle and bottom – gases layer. In a trench, test as you go deeper and log the depth.</li>
    <li>Give the pump and tubing time to pull the sample before you read it.</li>
    <li>LEL sensors need oxygen: in low-O₂ air the LEL reading can read falsely low.</li>
    <li>Confined space: re-test every ½ hour unless the entrant wears the meter.</li></ul></div>
  <div class="card"><h3 style="margin:0 0 6px">Trench – quick rules (OSHA 1926 Subpart P)</h3><ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.45">
    <li>Protective system (shoring) at 5 ft deep or more.</li><li>Ladder within 25 ft of travel in trenches 4 ft or deeper.</li>
    <li>Spoil at least 2 ft back (SC-TF1 uses 3 ft).</li><li>Test the air in trenches over 4 ft where a bad atmosphere could exist.</li>
    <li>Approach from the end walls; keep vehicles and vibration back past “L”.</li></ul></div>
  <div class="card"><h3 style="margin:0 0 6px">Confined space – quick rules (OSHA 1910.146)</h3><ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.45">
    <li>Nobody enters until the Entry Supervisor authorizes the permit.</li><li>Attendant stays outside and keeps count of who is in.</li>
    <li>Retrieval system for vertical entries over 5 ft deep.</li><li>Rescue team named and ready before entry.</li>
    <li>Cancel the permit when the entry is over.</li></ul></div>`; }
Object.assign(VIEWS, {
forms(){ S.fm=S.fm||{tab:'forms'}; const L=fmList(), open=L.filter(f=>f.status!=='done'), done=L.filter(f=>f.status==='done').slice(0,20);
  const card=F=>{ const a=airState(F), inNow=F.entry.filter(e=>!e.tout).length;
    return `<div class="card navcard fmcard" data-fmopen="${F.id}"><h3>${F.type==='cs'?'🕳️':'🚧'} ${esc(FM_SPEC[F.type].short)} · ${esc(fmTitle(F))}</h3>
    <p>Started ${fmDate(F.created)} ${fmTime(F.created)}${F.by?' by '+esc(F.by):''} · ${F.air.length} air reading${F.air.length===1?'':'s'}${inNow?` · <b>${inNow} in now</b>`:''}${F.status!=='done'&&F.air.length?` · <span class="${a.s==='ok'?'fmok':'fmbad'}">${a.s==='ok'?'air OK':'air check'}</span>`:''}</p><span class="tag">${F.status==='done'?'Closed':'Open'}</span></div>`; };
  return `<h1>Trench & Confined Space</h1>
  <div class="seg" style="grid-template-columns:1fr 1fr;margin-bottom:8px"><button data-fmtab="forms" class="${S.fm.tab!=='ref'?'on':''}">Forms</button><button data-fmtab="ref" class="${S.fm.tab==='ref'?'on':''}">Air & reference</button></div>
  ${S.fm.tab==='ref'? fmReference() : `
  <div class="fmgrid" style="gap:8px"><button class="btn primary" id="fmNewT" style="min-height:56px">🚧 New trench worksheet</button><button class="btn primary" id="fmNewC" style="min-height:56px">🕳️ New confined space permit</button></div>
  <p class="muted" style="font-size:12.5px">Saved on this phone only. Use <b>Print / Save PDF</b> on a form to keep a copy for the report.</p>
  ${open.length?'<h2 class="hh">Open</h2>'+open.map(card).join(''):'<div class="empty">No open forms.</div>'}
  ${done.length?'<h2 class="hh">Closed</h2>'+done.map(card).join(''):''}`}`; },
form(){ const F=fmCur(); if(!F) return `<h1>Form not found</h1><div class="empty">It may have been deleted on this phone.</div>`;
  if(S.fm.print) return fmPrintDoc(F);
  const P=FM_SPEC[F.type];
  return `<h1 style="font-size:22px">${esc(P.title)}${F.status==='done'?' <span class="tag">Closed</span>':''}</h1><p class="sub" style="margin-top:-4px">Saves as you type · on this phone</p>
  <datalist id="fmCrew">${[...new Set((S.crew||[]).map(c=>c.name))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
  ${P.sec.map((s,si)=>`<div class="card fmsec"><h3 style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span style="flex:1">${esc(s.h)}${s.add?' <span class="tag" style="font-size:10.5px;padding:1px 7px">added</span>':''}</span>${fmAllYes(F,s,si)}</h3>${s.note?`<p class="fmnote">${esc(s.note)}</p>`:''}
    ${s.it.some(it=>!it.t||['date','time','num','pick','area','mon'].includes(it.t)) && !s.it.some(it=>['yn','hz'].includes(it.t)) ? `<div class="fmgrid">${s.it.map(it=>fmItem(F,it)).join('')}</div>`
      : s.it.map(it=>['yn','hz'].includes(it.t)? fmItem(F,it) : `<div class="fmgrid">${fmItem(F,it)}</div>`).join('')}</div>`).join('')}
  <div class="card noprint"><button class="btn dark block" id="fmPrint">🖨️ Print / Save PDF</button>
   <div class="fmgrid" style="gap:8px;margin-top:8px"><button class="btn" id="fmDone">${F.status==='done'?'Reopen':'Close form'}</button><button class="btn" id="fmDel" style="color:var(--miss)">Delete</button></div></div>`; }
});

function fmPrintDoc(F){ const P=FM_SPEC[F.type], img=(document.querySelector('#homeBtn img')||{}).src||'';
  const val=(it)=>{ const v=F.f[it.k]; if(it.t==='multi') return [...(v||[]), F.f[it.k+'_o']].filter(Boolean).join(', '); if(it.t==='hz') return (v||'')+(F.f[it.k+'_c']?' – '+F.f[it.k+'_c']:''); return v??''; };
  const rows=s=>s.it.map(it=>{
    if(it.t==='air'){ const sens=fmSens(F), dep=F.type==='trench'; return `<tr><td colspan="2"><table><tr><th>Time</th><th>${dep?'Depth ft':'Level'}</th>${sens.map(g=>`<th>${FG[g].n} (${esc(FG[g].lim)})</th>`).join('')}<th>By</th></tr>
      ${F.air.map(r=>`<tr><td>${fmTime(r.t)}</td><td>${esc(dep?(r.depth??''):(r.lvl||''))}</td>${sens.map(g=>`<td class="${fgBad(g,r[g])?'bad':''}">${esc(r[g]??'')}</td>`).join('')}<td>${esc(r.by||'')}</td></tr>`).join('')||`<tr><td colspan="${sens.length+3}">No readings</td></tr>`}</table></td></tr>`; }
    if(it.t==='entry') return `<tr><td colspan="2"><table><tr><th>Rescuer</th><th>Time in</th><th>Time out</th><th>Minutes</th>${(it.roles||[]).length?'<th>Role</th>':''}</tr>
      ${F.entry.map(e=>`<tr><td>${esc(e.n)}</td><td>${fmTime(e.tin)}</td><td>${fmTime(e.tout)}</td><td>${e.tout?Math.round((new Date(e.tout)-new Date(e.tin))/60000):''}</td>${(it.roles||[]).length?`<td>${esc(e.role||'')}</td>`:''}</tr>`).join('')||'<tr><td colspan="5">No entries</td></tr>'}</table></td></tr>`;
    if(it.t==='people') return `<tr><td class="k">${esc(it.l)}</td><td>${(F.ppl[it.k]||[]).map(p=>`${esc(p.n)} (signed ${fmTime(p.t)})`).join('<br>')}</td></tr>`;
    if(it.t==='gonogo') return `<tr><td class="k">Cleared for entry</td><td>${F.f.gnT?`${fmTime(F.f.gnT)} · Rescue Leader ${esc(F.f.rlI||'')} · Safety Officer ${esc(F.f.soI||'')}`:'Not cleared'}</td></tr>`;
    if(it.t==='auth') return `<tr><td class="k">Entry authorized by Entry Supervisor</td><td>${F.f.authT?`${esc(F.f.supN||'')} at ${fmTime(F.f.authT)}`:'Not authorized'}</td></tr>`;
    return `<tr><td class="k">${esc(it.l)}</td><td>${esc(val(it))}</td></tr>`; }).join('');
  return `<div class="fmdoc"><div class="row noprint" style="margin-bottom:10px"><button class="btn" id="fmPrBack">‹ Back to form</button><button class="btn dark" id="fmPrGo">Print / Save PDF</button></div>
   <div class="row" style="gap:10px">${img?`<img src="${img}" alt="" style="width:48px;height:48px">`:''}<div><h1>${esc(P.title)}</h1><div>USAR 301 · Summerville Fire-Rescue Special Operations</div>
   <div>Started ${fmDate(F.created)} ${fmTime(F.created)}${F.by?' by '+esc(F.by):''} · ${F.status==='done'?'Closed':'Open'} · printed ${fmDate(new Date())} ${fmTime(new Date())}</div></div></div>
   ${P.sec.map(s=>`<h2>${esc(s.h)}</h2>${s.note?`<div style="font-size:11px;margin:0 0 3px">${esc(s.note)}</div>`:''}<table>${rows(s)}</table>`).join('')}</div>`; }

// ---- wiring ----
Object.assign(BIND, {
forms(){
  document.querySelectorAll('[data-fmtab]').forEach(b=>b.onclick=()=>{ S.fm.tab=b.dataset.fmtab; render(); });
  const t=$('#fmNewT'), c=$('#fmNewC'); if(t) t.onclick=()=>fmNew('trench'); if(c) c.onclick=()=>fmNew('cs');
  document.querySelectorAll('[data-fmopen]').forEach(d=>d.onclick=()=>{ S.fm.id=d.dataset.fmopen; S.fm.print=false; go('form'); }); },
form(){ const F=fmCur(); if(!F) return; const v=$('#view');
  const keep=()=>{ const y=window.scrollY; F.upd=new Date().toISOString(); fmSave(); render(); window.scrollTo(0,y); };
  if(S.fm.print){ $('#fmPrBack').onclick=()=>{ S.fm.print=false; render(); }; $('#fmPrGo').onclick=()=>window.print(); return; }
  const aMark=el=>{ const g=el.id.slice(4), x=el.value.trim(); el.classList.toggle('chg', x!==(el.dataset.a0||'')); el.classList.toggle('bad', fgBad(g,x)); };
  v.onfocusin=e=>{ if(e.target.closest&&e.target.closest('.fmadd')) setTimeout(()=>{ try{ e.target.select(); }catch(_){} },0); };
  v.oninput=e=>{ if(e.target.dataset&&e.target.dataset.a0!=null){ aMark(e.target); return; } const k=e.target.dataset&&e.target.dataset.fk; if(!k) return; F.f[k]=e.target.value; F.upd=new Date().toISOString(); fmSave(); };
  v.onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const d=b.dataset;
    if(d.yn){ F.f[d.yn]= F.f[d.yn]===d.v? '' : d.v; keep(); }
    else if(d.pk){ F.f[d.pk]= F.f[d.pk]===d.v? '' : d.v; keep(); }
    else if(d.ay!=null){ const s=FM_SPEC[F.type].sec[+d.ay], ks=fmYnKeys(s).filter(k=>!F.f[k]); ks.forEach(k=>F.f[k]='Yes'); F.ay=F.ay||{}; F.ay[d.ay]=ks; keep(); toast(ks.length+' marked Yes – change any that aren’t'); }
    else if(d.ayu!=null){ ((F.ay||{})[d.ayu]||[]).forEach(k=>{ if(F.f[k]==='Yes') F.f[k]=''; }); delete F.ay[d.ayu]; keep(); }
    else if(d.rz){ S.fm.rz=d.rz; keep(); }
    else if(d.qk){ F.f[d.qk]= F.f[d.qk]===d.v? '' : d.v; keep(); }
    else if(d.tp){ const t=fmAddH(F.f.entryT,+d.h); F.f[d.tp]= F.f[d.tp]===t? '' : t; keep(); }
    else if(d.alvl!=null){ S.fm.lvl= S.fm.lvl===d.alvl? '' : d.alvl; // no re-render: keep what was typed in the reading
      b.parentNode.querySelectorAll('[data-alvl]').forEach(x=>x.classList.toggle('on', x.dataset.alvl===S.fm.lvl));
      const dp=$('#fmA_depth'); if(dp) dp.value= S.fm.lvl? String(parseFloat(S.fm.lvl)||0) : ''; }
    else if(d.ml){ const a=Array.isArray(F.f[d.ml])?F.f[d.ml]:[]; F.f[d.ml]= a.includes(d.v)? a.filter(x=>x!==d.v) : [...a, d.v]; keep(); }
    else if(d.sens){ F.extra=F.extra||[]; F.extra= F.extra.includes(d.sens)? F.extra.filter(x=>x!==d.sens) : [...F.extra, d.sens]; keep(); }
    else if(d.airdel!=null){ if(confirm('Remove this air reading?')){ F.air.splice(+d.airdel,1); keep(); } }
    else if(d.enout!=null){ F.entry[+d.enout].tout=new Date().toISOString(); keep(); }
    else if(d.endel!=null){ if(confirm('Remove this entry?')){ F.entry.splice(+d.endel,1); keep(); } }
    else if(d.padd){ const i=$('#fmP_'+d.padd), n=i.value.trim(); if(!n){ toast('Type the name first'); return; } (F.ppl[d.padd]=F.ppl[d.padd]||[]).push({n, t:new Date().toISOString()}); keep(); }
    else if(d.pdel){ F.ppl[d.pdel].splice(+d.i,1); keep(); } };
  const add=$('#fmAirAdd'); if(add) add.onclick=()=>{ const r={t:new Date().toISOString(), by:S.me?S.me.name:''}; let any=false;
    fmSens(F).forEach(g=>{ const x=$('#fmA_'+g).value.trim(); if(x!==''){ if(isNaN(Number(x))){ any=null; } r[g]=x; if(any!==null) any=true; } });
    if(any===null){ toast('Readings must be numbers'); return; } if(!any){ toast('Enter at least one reading'); return; }
    const same=fmSens(F).every(g=>$('#fmA_'+g).value.trim()===AIR0[g]);
    if(same && !confirm('Every box is still at the clean-air start (O₂ 20.9, everything else 0).\n\nSave it – is that what the meter shows right now?')) return;
    const dp=$('#fmA_depth'); if(dp&&dp.value.trim()) r.depth=dp.value.trim();
    if(F.type!=='trench' && S.fm.lvl) r.lvl=S.fm.lvl;
    F.air.push(r); keep(); toast(rdBad(r)?'⛔ Out of limits – no entry':'Reading saved'); };
  const ein=$('#fmEnIn'); if(ein) ein.onclick=()=>{ const n=$('#fmEnName').value.trim(); if(!n){ toast('Type the rescuer’s name'); return; }
    if(F.entry.some(e=>!e.tout&&e.n.toLowerCase()===n.toLowerCase())){ toast(n+' is already in'); return; }
    const a=airState(F); if(a.s==='bad' && !confirm('Air is OUT OF LIMITS. Log entry anyway?')) return;
    const rs=$('#fmEnRole'); F.entry.push({n, tin:new Date().toISOString(), tout:'', role:rs?rs.value:''}); keep(); };
  const gg=$('#fmGnGo'); if(gg) gg.onclick=()=>{ const miss=[];
    if(F.f.gn_shore!=='Yes') miss.push('shoring'); if(airState(F).s!=='ok') miss.push('air'); if(F.f.gn_util!=='Yes') miss.push('utilities'); if(F.f.gn_edge!=='Yes') miss.push('edge protection');
    if(!String(F.f.rlI||'').trim()) miss.push('Rescue Leader initials'); if(!String(F.f.soI||'').trim()) miss.push('Safety Officer initials');
    if(miss.length){ toast('Not cleared – check: '+miss.join(', ')); return; } F.f.gnT=new Date().toISOString(); keep(); toast('Cleared for entry'); };
  const gu=$('#fmGnUndo'); if(gu) gu.onclick=()=>{ F.f.gnT=''; keep(); };
  const ag=$('#fmAuthGo'); if(ag) ag.onclick=()=>{ const miss=[], first=F.air[0];
    if(!String(F.f.supN||'').trim()) miss.push('Entry Supervisor name');
    if(!first || rdBad(first) || first.O2==null || first.O2==='' || first.LEL==null || first.LEL==='') miss.push('pre-entry reading with O₂ and LEL in limits');
    else if(airState(F).s!=='ok') miss.push('latest air reading');
    if(!(F.ppl.entrants||[]).length) miss.push('an entrant signed'); if(!(F.ppl.attend||[]).length) miss.push('an attendant signed');
    if(miss.length){ toast('Can’t authorize yet: '+miss.join(', ')); return; } F.f.authT=new Date().toISOString(); keep(); toast('Entry authorized'); };
  const au=$('#fmAuthUndo'); if(au) au.onclick=()=>{ F.f.authT=''; keep(); };
  $('#fmPrint').onclick=()=>{ S.fm.print=true; render(); window.scrollTo(0,0); setTimeout(()=>window.print(), 300); };
  $('#fmDone').onclick=()=>{ if(F.status==='done'){ F.status='open'; keep(); return; }
    if(F.entry.some(e=>!e.tout) && !confirm('Someone is still logged in. Close the form anyway?')) return;
    if(F.type==='cs' && !F.f.cancT) F.f.cancT=fmNowT(); F.status='done'; F.done=new Date().toISOString(); fmSave(); toast('Form closed – print a copy for the report'); render(); };
  $('#fmDel').onclick=()=>{ if(!confirm('Delete this form from this phone? This can’t be undone.')) return; FM_MEM=fmList().filter(x=>x.id!==F.id); fmSave(); S.fm.id=null; go('forms'); };
}});
window.addEventListener('afterprint', ()=>{ if(S.fm&&S.fm.print&&S.route==='form'){ S.fm.print=false; render(); } });
