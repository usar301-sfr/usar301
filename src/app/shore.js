// ================= SHORE BUILDER =================
// Bills of material from the USACE US&R Structures Specialist Field Operations Guide (FOG, Ed. 9, Oct 2021). Lengths in inches.
// Cut lengths marked est:true are "cut to fit" estimates (braces/diagonals); the crew cuts those on site.
const SB_W = {'4x4':3.5,'6x6':5.5,'2x4':1.5,'2x6':1.5};
const KERF = 0.125;
const halfIn = x => Math.floor(x*2)/2;              // round to nearest 1/2" (FEMA SM 2b)
const upIn = x => Math.ceil(x*2)/2;
const fmtLen = x => { x=Math.round(x*2)/2; const f=Math.floor(x/12), i=x-f*12; return (f?f+"'-":'')+(Math.floor(i))+(i%1?'½':'')+'"'; };
const hyp = (a,b) => Math.sqrt(a*a+b*b);
const fmtIn = x => { x=Math.round(x*2)/2; return Math.floor(x)+(x%1?'½':'')+'"'; };
const sbUnit = () => { try{ return localStorage.getItem('usar301_sbunit')||'in'; }catch(e){ return 'in'; } };
const fmtL = x => sbUnit()==='in' ? fmtIn(x) : fmtLen(x);   // cut list shows what the crew measures in
const braceSize = s => s==='6x6'?'2x6':'2x4';
const wedgeSize = s => s==='6x6'?'2x6':'2x4';
// A wedge "set" = 2 wedges, married. Deduct the thickness of one wedge (1½") from post length (FEMA SM 2b).
const WDED = 1.5;

// FOG page pictures live at <site>/fog/<page>.png; fog/index.html shows just the pages asked for.
const FOG_VIEW = 'https://usar301-sfr.github.io/usar301/fog/';
// 'FOG p. 2-16/17' -> ['2-16','2-17'] · '2-26 to 2-28' -> 2-26,2-27,2-28 · '2-47 to 2-49, 4-23' -> ... + 4-23
function fogPages(ref){ const out=[];
  String(ref||'').replace(/^FOG p\.\s*/,'').split(/,\s*/).forEach(part=>{ let m;
    if((m=part.match(/^(\d+)-(\d+)\s+to\s+(?:\d+-)?(\d+)$/))) for(let i=+m[2];i<=+m[3];i++) out.push(m[1]+'-'+i);
    else if((m=part.match(/^(\d+)-(\d+)\/(?:(\d+)-)?(\d+)$/))) out.push(m[1]+'-'+m[2],(m[3]||m[1])+'-'+m[4]);
    else if(/^\d+-\d+$/.test(part)) out.push(part); });
  return out; }
// Section-wide FOG pages, shown as a link under that section's heading in the shore picker.
const FOG_INSERT = { name:'Insertion point – height, angle & raker length', ref:'FOG p. 3-4, 3-5, 3-10' };
const FOG_GROUP = { Rakers: [ { name:'Raker basics – angle, length, bracing, anchoring', ref:'FOG p. 3-2 to 3-10, 3-14, 3-15, 3-25' }, FOG_INSERT ] };
// Small FOG link shown beside a measurement box's label
const FOG_FIELD = { ih: FOG_INSERT, ih2: FOG_INSERT };
function sbLabel(k,f){ const fg=FOG_FIELD[k];
  return `<label class="f" style="display:flex;align-items:baseline;justify-content:space-between;gap:8px"><span>${f.label}</span>${fg?`<a class="fogfld" href="${esc(fogLink(fg))}" target="_blank" rel="noopener" style="flex:none;text-transform:none;letter-spacing:0;font-size:13px;font-weight:800;color:var(--ink);text-decoration:none;border:1.5px solid #15202b;border-radius:8px;padding:4px 8px">📖 FOG ${esc(fg.ref.replace(/^FOG p\.\s*/,''))} ›</a>`:''}</label>`; }
function fogLink(def){ const p=fogPages(def.ref); return p.length? FOG_VIEW+'?p='+p.join(',')+'&t='+encodeURIComponent(def.name) : ''; }

const SHORES = [
 {g:'Vertical', k:'T', name:'T-Shore (T Spot)', cls:'Class 1 spot shore', ref:'FOG p. 2-16/17', f:['h','n'], sizes:['4x4'],
  load:'4,000 lb only if load is centered', build(p){ const w=3.5, post=halfIn(p.h-2*w-WDED), P=[], warn=[];
   if(p.h>132) warn.push('Over the 11 ft max height for a T-shore – use a Double-T or 2-post shore.');
   if(post>123) warn.push('Post over 10\'-3" max.');
   P.push(L('4x4',post,1,'Post'),L('4x4',36,1,'Header'),L('4x4',36,1,'Sole'));
   return {P, wedges:{[wedgeSize('4x4')]:1}, gus:{full:2,half:1}, ply:[], nails:{'8d':2*13+8}, hw:[], warn}; }},
 {g:'Vertical', k:'T4', name:'4-4×4 T-Shore', cls:'Class 1 – 4 posts bundled', ref:'FOG p. 2-18/19', f:['h','n'], sizes:['4x4'],
  load:'32,000 lb (15k @ 14 ft · 12k @ 16 ft · 9k @ 18 ft · 7.5k @ 20 ft)', build(p){ const w=3.5, post=halfIn(p.h-2*w-WDED), warn=[];
   if(p.h>152) warn.push('Over the 12\'-8" max height.'); if(post>144) warn.push('Posts over 12 ft max.');
   return {P:[L('4x4',post,4,'Post (bundle of 4)'),L('4x4',36,1,'Header'),L('4x4',36,1,'Sole')], wedges:{'2x4':2}, gus:{full:4,half:2}, gusNote:'4 full gussets at top + bottom gussets each side', ply:[], nails:{'8d':4*13+2*8}, hw:[], warn}; }},
 {g:'Vertical', k:'DT', name:'Double T-Shore', cls:'Class 2', ref:'FOG p. 2-20/21', f:['h','n'], sizes:['4x4'],
  load:'16,000 lb @ 8 ft · 10,000 @ 10 ft · 7,000 @ 12 ft', build(p){ const w=3.5, post=halfIn(p.h-2*w-WDED), warn=[];
   if(p.h>144) warn.push('Over the 12 ft max height for a Double-T.'); if(post>135) warn.push('Post over 11\'-3" max.');
   return {P:[L('4x4',post,2,'Post'),L('4x4',36,1,'Header'),L('4x4',36,1,'Sole')], wedges:{'2x4':2}, gus:{double:3,half:2},
     gusNote:'2 double gussets at header + 1 12"×24" plywood mid-brace', ply:[], nails:{'8d':2*24+16+16}, hw:[], warn}; }},
 {g:'Vertical', k:'V2', name:'2-Post Vertical Shore', cls:'Class 2', ref:'FOG p. 2-26 to 2-28', f:['h','size','oc','n'], sizes:['4x4','6x6'],
  load:'4×4: 16,000 lb @ 8 ft · 6×6: 40,000 lb @ 12 ft', build(p){ const w=SB_W[p.size], post=halfIn(p.h-2*w-WDED), hl=upIn(p.oc+w+24), warn=[], b=braceSize(p.size);
   const ft=p.h/12, nd=ft<=6?1:ft<=11?2:ft<=17?3:4, nh=ft<=6?0:ft<=11?1:ft<=17?2:3, dl=upIn(hyp(p.oc,post/nd)+6);
   if(p.h>(p.size==='4x4'?144:240)) warn.push(`Over the ${p.size==='4x4'?12:20} ft max height.`); if(dl>90) warn.push('Diagonal over 7\'-6" – X-brace it.');
   const P=[L(p.size,post,2,'Post'),L(p.size,hl,1,'Header'),L(p.size,hl,1,'Sole'),L(b,dl,nd,'Diagonal',true)]; if(nh) P.push(L(b,upIn(p.oc+w+6),nh,'Mid-point horizontal',true));
   return {P, wedges:{[wedgeSize(p.size)]:2}, gus:{half:4}, ply:[], nails:{'8d':32,'16d':nd*10+nh*6}, hw:[], warn}; }},
 {g:'Vertical', k:'VM', name:'Vertical Shore (3, 4 or 5 posts)', cls:'Class 2', ref:'FOG p. 2-22 to 2-24', f:['h','size','posts','oc','n'], sizes:['4x4','6x6'],
  load:'4×4: 8,000 lb/post @ 8 ft · 6×6: 20,000 lb/post @ 12 ft', build(p){ const w=SB_W[p.size], N=p.posts, post=halfIn(p.h-2*w-WDED), hl=upIn((N-1)*p.oc+w+24), warn=[];
   const dl=upIn(hyp(p.oc,post-12)+6), mid=(p.size==='4x4'&&p.h>96)||(p.size==='6x6'&&p.h>144);
   if(p.h>(p.size==='4x4'?144:240)) warn.push(`Over the ${p.size==='4x4'?12:20} ft max height.`); if(dl>90) warn.push('Diagonal over 7\'-6".');
   const ply=mid?[{w:6,h:upIn((N-1)*p.oc+w),q:1,label:'Mid-point brace (⅝" ply strip)'}]:[];
   return {P:[L(p.size,post,N,'Post'),L(p.size,hl,1,'Header'),L(p.size,hl,1,'Sole'),L('2x6',dl,2,'Diagonal (X)',true)], wedges:{[wedgeSize(p.size)]:N}, gus:{half:{3:5,4:8,5:11}[N]}, ply,
     nails:{'8d':{3:5,4:8,5:11}[N]*8+(mid?N*5:0),'16d':20}, hw:[], warn}; }},
 {g:'Vertical', k:'LP', name:'Laced Post (2 Double-Ts laced)', cls:'Class 3', ref:'FOG p. 2-30 to 2-32', f:['h','size','oc','n'], sizes:['4x4','6x6'],
  load:'4×4: 32,000 lb · 6×6: 80,000 lb', build(p){ const w=SB_W[p.size], post=halfIn(p.h-2*w-WDED), hl=upIn(p.oc+w+24), warn=[], b=braceSize(p.size);
   const ft=p.h/12, tot=ft<=6?4:ft<=11?8:ft<=17?12:16, per=tot/4, nd=Math.ceil(per/2), nh=per-nd, dl=upIn(hyp(p.oc,post/Math.max(1,nd))+6);
   if(p.h>(p.size==='4x4'?204:240)) warn.push(`Over the ${p.size==='4x4'?17:20} ft max height.`); if(dl>90) warn.push('Lacing over 7\'-6" – X-brace those bays.');
   const P=[L(p.size,post,4,'Post'),L(p.size,hl,2,'Header'),L(p.size,hl,2,'Sole'),L(b,dl,nd*4,'Diagonal lacing',true)]; if(nh) P.push(L(b,upIn(p.oc+w+6),nh*4,'Horizontal lacing',true));
   return {P, wedges:{[wedgeSize(p.size)]:4}, gus:{half:8}, ply:[], nails:{'8d':64,'16d':tot*10}, hw:[], warn}; }},
 {g:'Plywood laced post', k:'P24', name:"2'×4' Plywood Laced Post", cls:'Class 3', ref:'FOG p. 2-34 to 2-36', f:['h','size','n'], sizes:['4x4','6x6'],
  load:'4×4: 32,000 lb · 6×6: 80,000 lb', build(p){ const w=SB_W[p.size], post=halfIn(p.h-2*w-WDED), sets=p.h<=108?1:2, warn=[];
   if(p.h>156) warn.push('Over the 13 ft max height.');
   return {P:[L(p.size,post,4,'Post'),L(p.size,48,2,'Header'),L(p.size,48,2,'Sole')], wedges:{[wedgeSize(p.size)]:4}, gus:{half:8,double:2},
     ply:[{w:8,h:48,q:4,label:'Top/bottom brace 8"×48"'},{w:24,h:24,q:2*sets,label:'Mid-brace 24"×24"'},{w:24,h:48,q:2*sets,label:'Mid-brace 24"×48"'}],
     nails:{'8d':4*10+4*sets*22+8*8+2*24}, hw:[], warn}; }},
 {g:'Plywood laced post', k:'P44', name:"4'×4' Plywood Laced Post", cls:'Class 3', ref:'FOG p. 2-37 to 2-39', f:['h','size','n'], sizes:['4x4','6x6'],
  load:'4×4: 32,000 lb · 6×6: 80,000 lb', build(p){ const w=SB_W[p.size], post=halfIn(p.h-2*w-WDED), m=p.h<=108?4:p.h<=156?8:12, warn=[];
   if(p.h>204) warn.push('Over the 17 ft max height.');
   return {P:[L(p.size,post,4,'Post'),L(p.size,72,2,'Header'),L(p.size,72,2,'Sole')], wedges:{[wedgeSize(p.size)]:4}, gus:{half:12},
     ply:[{w:8,h:48,q:4,label:'Top/bottom brace 8"×48"'},{w:24,h:48,q:m,label:'Mid-brace 24"×48"'}], nails:{'8d':4*10+m*22+12*8}, hw:[], warn}; }},
 {g:'Sloped floor', k:'SF2', name:'Sloped Floor Shore – Type 2 (pair)', cls:'Hinged slab still connected', ref:'FOG p. 2-40 to 2-42', f:['lp','sp','size','oc','slope','n'], sizes:['4x4','6x6'],
  load:'Up to 24,000 lb (4×4) / 60,000 lb (6×6) – check with StS', build(p){ const w=SB_W[p.size], c=Math.cos(p.slope*Math.PI/180), hl=upIn((p.oc+w)/c+12), sl=upIn(p.oc+w+12+30), warn=[];
   if(p.slope>45) warn.push('Over the 45° max slope.'); if(p.lp>(p.size==='4x4'?96:144)) warn.push(`Long post over ${p.size==='4x4'?8:12} ft max.`); warn.push('Consult a Structures Specialist for sloped floor shores.');
   return {P:[L(p.size,halfIn(p.lp),2,'Long post'),L(p.size,halfIn(p.sp),2,'Short post'),L(p.size,hl,2,'Header (sloped)'),L(p.size,sl,2,'Sole'),L('2x6',18,4,'Cleat'),L('2x6',upIn(hyp(p.oc,(p.lp+p.sp)/2)+6),4,'Diagonal',true)],
     wedges:{}, gus:{half:8}, ply:[], nails:{'8d':64,'16d':4*11+40}, hw:[['½" × 8" drill-in anchor (or pickets)',4]], warn}; }},
 {g:'Sloped floor', k:'SF3', name:'Sloped Floor Shore – Type 3 (pair)', cls:'Slab may slide', ref:'FOG p. 2-44/45', f:['lp','sp','size','oc','slope','n'], sizes:['4x4','6x6'],
  load:'Same as Type 2 – check with StS', build(p){ const w=SB_W[p.size], c=Math.cos(p.slope*Math.PI/180), hl=upIn((p.oc+w)/c+12+30), sl=upIn(p.oc+w+24), warn=[];
   if(p.slope>45) warn.push('Over the 45° max slope.'); warn.push('Consult a Structures Specialist for sloped floor shores.');
   return {P:[L(p.size,halfIn(p.lp),2,'Long post'),L(p.size,halfIn(p.sp),2,'Short post'),L(p.size,hl,2,'Header (sloped)'),L(p.size,sl,2,'Sole'),L('2x6',18,4,'Cleat'),L('2x6',upIn(hyp(p.oc,(p.lp+p.sp)/2)+6),4,'Diagonal',true)],
     wedges:{[wedgeSize(p.size)]:4}, gus:{half:8}, ply:[], nails:{'8d':64,'16d':4*11+40}, hw:[['½" × 8½" wedge anchor (header)',2],['½" drill-in anchor or 1"×36" picket (sole)',4]], warn}; }},
 {g:'Window / door', k:'WB', name:'Window / Door Shore (built in place)', cls:'Opening shore', ref:'FOG p. 2-50/51', f:['ow','oh','size','n'], sizes:['4x4','6x6'],
  load:'4×4 header 2,000 lb · 6×6 header 6,000 lb', build(p){ const w=SB_W[p.size], hl=halfIn(p.ow-WDED), post=halfIn(p.oh-2*w-WDED), warn=[];
   if(p.ow>48) warn.push('Opening over 4 ft wide – have a StS design the header (1" depth per foot of opening).');
   return {P:[L(p.size,hl,1,'Header'),L(p.size,hl,1,'Sole'),L(p.size,post,2,'Post'),L('2x4',18,3,'Cleat'),L('2x4',upIn(hyp(hl,post)+6),2,'Diagonal brace (skip if used for access)',true)], wedges:{'2x4':4}, gus:{half:1}, ply:[], nails:{'8d':8,'16d':2*3+2*2+3*5+2*10}, hw:[], warn}; }},
 {g:'Window / door', k:'WD', name:'Window / Door Shore (pre-built)', cls:'Opening shore', ref:'FOG p. 2-53/54', f:['ow','oh','size','n'], sizes:['4x4','6x6'],
  load:'4×4 header 2,000 lb · 6×6 header 6,000 lb', build(p){ const w=SB_W[p.size], hl=halfIn(p.ow-1.5), post=halfIn(p.oh-1.5-2*w), warn=[];
   if(p.ow>48) warn.push('Opening over 4 ft wide – have a StS design the header (1" depth per foot of opening).');
   return {P:[L(p.size,hl,1,'Header'),L(p.size,hl,1,'Sole'),L(p.size,post,2,'Post')], wedges:{'2x4':4}, gus:{half:8}, ply:[], nails:{'8d':64}, hw:[], warn}; }},
 {g:'Horizontal', k:'HZ', name:'Horizontal Shore (3-strut)', cls:'Wall-to-wall', ref:'FOG p. 3-26 to 3-28', f:['gap','pl','size','n'], sizes:['4x4','6x6'],
  load:'Check with StS', build(p){ const w=SB_W[p.size], st=halfIn(p.gap-2*w-WDED), b=braceSize(p.size), warn=[];
   if(p.gap>(p.size==='4x4'?120:192)) warn.push(`Over the ${p.size==='4x4'?10:16} ft max width for ${p.size} struts.`);
   return {P:[L(p.size,halfIn(p.pl),2,'Wall plate'),L(p.size,st,3,'Strut'),L('2x4',14,3,'Cleat at strut'),L('2x4',14,3,'Flat cleat at wedges'),L('2x6',upIn(hyp(p.gap,p.pl/2)+6),2,'X-brace',true)], wedges:{[wedgeSize(p.size)]:3}, gus:{half:1},
     ply:[], nails:{'8d':8,'16d':6*5+2*10}, hw:[], warn}; }},
 {g:'Rakers', k:'RS', name:'Solid Sole Raker', cls:'Lateral – 2 or more', ref:'FOG p. 3-16 to 3-19', f:['ih','angle','size','n','rs','soil'], sizes:['4x4','6x6'],
  load:'4×4: 4,000 lb · 6×6: 5,600 lb per raker', build(p){ return raker(p,'solid'); }},
 {g:'Rakers', k:'RP', name:'Split Sole Raker', cls:'Lateral – 2 or more', ref:'FOG p. 3-20 to 3-22', f:['ih','angle','size','n','rs','soil'], sizes:['4x4','6x6'],
  load:'4×4: 4,000 lb · 6×6: 5,600 lb per raker', build(p){ return raker(p,'split'); }},
 {g:'Rakers', k:'RF', name:'Flying Raker (spot shore)', cls:'Lateral spot shore', ref:'FOG p. 3-12/13', f:['ih','angle','n'], sizes:['4x4'],
  load:'1,000 lb per raker', build(p){ return raker({...p,size:'4x4'},'flying'); }},
 {g:'Rakers', k:'RD', name:'Double Raker (solid sole)', cls:'Lateral', ref:'FOG p. 3-23/24', f:['ih','ih2','angle','size','n','rs','soil'], sizes:['4x4','6x6'],
  load:'Check with StS', build(p){ return raker(p,'double'); }},
 {g:'Cribbing', k:'CR', name:'Box Crib', cls:'Cribbing', ref:'FOG p. 2-47 to 2-49, 4-23', f:['h','size','crib','plen','n'], sizes:['4x4','6x6'],
  load:'4×4 2×2: 24,000 lb · 3×3: 54,000 lb · 6×6 2×2: 60,000 lb · 3×3: 135,000 lb', build(p){ const t=SB_W[p.size], layers=Math.ceil(p.h/t), warn=[];
   if(p.h>(p.size==='4x4'?48:72)) warn.push(`Over the ${p.size==='4x4'?4:6} ft recommended max for ${p.size} cribbing.`); if(p.h>3*p.plen) warn.push('Taller than 3× the crib width.');
   return {P:[L(p.size,p.plen,layers*p.crib,`Crib piece (${layers} layers × ${p.crib})`)], wedges:{}, gus:{}, ply:[], nails:{}, hw:[], warn}; }}
];
function L(size,len,q,label,est){ return {size,len:halfIn(len),q,label,est:!!est}; }
function raker(p,type){
  // FOG Ed.9 Sect. 3: raker tip-to-tip = insertion ht (ft) × 17 (45°) or × 14 (60°); wall plate & sole extend ≥30" past the raker for cleats
  const s=p.size, t=p.angle===60?Math.tan(Math.PI/3):1, ihF=p.ih/12, rl=halfIn(ihF*(p.angle===60?14:17)), run=p.ih/t, warn=[], P=[], hw=[];
  const lim=s==='4x4'?132:192, cl=s==='6x6'?'2x6':'2x4';
  const topN=s==='6x6'?(p.angle===60?29:20):(p.angle===60?20:14), botN=s==='6x6'?20:14;
  if(p.angle>60) warn.push('60° is the max recommended angle.');
  let gus={}, wed={'2x4':1}, n16=0;
  if(type==='flying'){
    P.push(L('4x4',72,1,'Wall plate'),L('4x4',rl,1,'Raker'),L('2x4',24,1,'Cleat'),L('2x6',48,2,'Brace'),L('4x4',18,1,'Trough base'));
    gus={full:2}; n16=14+2*10; hw.push(['½" drill-in anchor',2],['1" × 36" picket',2]);
  } else {
    const rl2 = type==='double'? halfIn((p.ih2/12)*(p.angle===60?14:17)) : 0;
    P.push(L(s,upIn(p.ih+30),1,'Wall plate'),L(s,rl,1,'Raker')); if(type==='double') P.push(L(s,rl2,1,'Lower raker'));
    if(type==='solid'||type==='double'){ P.push(L(s,upIn(run+30),1,'Sole plate')); gus={full:type==='double'?8:6}; }
    if(type==='split'){ P.push(L('2x6',upIn(run+12),2,'Bottom brace',true),L(s,18,1,'Trough')); gus={full:2+2}; }
    const nCleat = type==='double'?4:type==='split'?1:2;
    P.push(L(cl,p.angle===60?30:24,1,'Top cleat')); if(nCleat>1) P.push(L(cl,24,nCleat-1,'Cleat'));
    n16 = topN + (nCleat-1)*botN;
    const nMid = type==='double'? (p.ih>=192?4:2) : type==='solid'? 2 : (rl>lim?2:0);
    if(rl>lim) warn.push(`Raker over ${s==='4x4'?11:16} ft – mid-point braces required (included).`);
    if(nMid){ P.push(L('2x6',upIn(run/2+12),Math.ceil(nMid/2),'Mid-point brace (horizontal)',true),L('2x6',upIn(p.ih/2+12),Math.floor(nMid/2),'Mid-point brace (vertical)',true)); n16+=nMid*10; }
    hw.push(['½" drill-in anchor (wall)', type==='double'?(p.angle===60?5:3):(p.angle===60?3:2)]);
    const pk = type==='double'? (p.soil?8:4) : (p.soil?6:3);
    hw.push([`1" × 36" picket (sole anchor, ${p.soil?'soil':'paving'})`, type==='split'?(p.soil?4:2):pk]);
    if(type==='double') wed={'2x4':2};
    if(p.soil&&type!=='split') P.push(L('2x6',18,3,'Footing under sole'));
  }
  const per={P, wedges:wed, gus, ply:[], nails:{'16d':n16,'8d':(gus.full||0)*13}, hw, warn};
  // bracing between rakers: 2x6 horizontals + X per bay (FOG p. 3-6/3-7: rakers 8 ft o.c. max)
  per.bays = p.n>1 && type!=='flying' ? {bays:p.n-1, P:[L('2x6',upIn(p.rs+12),2,'Horizontal brace between rakers',true),L('2x6',upIn(hyp(p.rs,p.ih/2)+12),2,'X-brace between rakers',true)]} : null;
  if(p.n>1 && p.rs>96) per.warn.push('Rakers over 8 ft on center.');
  return per;
}
// ---- nails: logged by count from the open box; a whole box comes off the truck each time one is used up ----
// Collated boxes print the count on the box. 5 lb duplex boxes: ≈425 (8d, 2¼") and ≈219 (16d, 3") nails per box.
const NAIL_DEF = {'8d':{rx:/^8d nails/i}, '16d':{rx:/^16d nails/i}, '8d duplex':{rx:/^8d duplex/i, per:425}, '16d duplex':{rx:/^16d duplex/i, per:219}};
function nailBox(kind){ const d=NAIL_DEF[kind]; if(!d) return null; const i=S.items.find(x=>d.rx.test(x.item)&&(d.per?true:!/duplex/i.test(x.item))); if(!i) return null;
  const m=/\(([\d,]+)\s*\/\s*box\)/i.exec(i.item); const per=m? Number(m[1].replace(/,/g,'')) : d.per; return per? {i, per, kind} : null; }
function nailOpen(nb){ const l=S.log.find(l=>l.id===nb.i.id && /box=\d+\/\d+/.test(l.notes||'')); const m=l&&/box=(\d+)\/(\d+)/.exec(l.notes); return m? Number(m[1]) : 0; }
// ---- stock on the truck ----
function sbStock(){
  const lum={}; S.items.forEach(i=>{ const m=/^(\d)\s*[x×]\s*(\d)\s*[x×]\s*(\d+)$/i.exec(String(i.item).trim()); if(!m) return;
    const size=m[1]+'x'+m[2]; (lum[size]=lum[size]||[]).push({id:i.id, item:i.item, len:Number(m[3])*12, price:i.price==null||i.price===''?null:Number(i.price), onHand:Number(i.onHand)||0}); });
  const ply=S.items.find(i=>PLY_RX.test(i.item));
  return {lum, ply};
}
function cacheAvail(){ // pre-cut pieces in the Shoring Cache kit
  const c=S.items.find(i=>i.item==='Shoring Cache'); if(!c||!c.kit) return {c:null,a:{}};
  const out=Object.fromEntries(pieceOut(c)), mis=Object.fromEntries(kitMissing(c)), kits=Math.max(0,Number(c.onHand)||0), a={};
  c.kit.forEach(k=>{ a[k.n]=Math.max(0,(Number(k.q)||1)*kits-(out[k.n]||0)-(mis[k.n]||0)); }); return {c,a};
}
// first-fit decreasing into boards of one length
function ffd(pieces, len){ const bs=[]; pieces.slice().sort((a,b)=>b.len-a.len).forEach(pc=>{
    if(pc.len>len) { bs.push({len, cuts:[pc], over:true}); return; }
    let b=bs.find(b=>!b.over && b.left>=pc.len+(b.cuts.length?KERF:0)); if(!b){ b={len, cuts:[], left:len}; bs.push(b); }
    b.left-=pc.len+(b.cuts.length?KERF:0); b.cuts.push(pc); }); return bs; }
function packLumber(pieces, opts, mode){
  // pieces: [{len,label}], opts: stock lengths available [{id,len,price}]
  let best=null; const tries = mode==='best'? [...opts.map(o=>[o]), opts] : [opts.filter(o=>o.len===Number(mode)*12)].filter(a=>a.length);
  if(!tries.length) tries.push(opts);
  tries.forEach(set=>{ if(!set.length) return; let plan;
    if(set.length===1) plan=ffd(pieces,set[0].len).map(b=>({...b, st:set[0]}));
    else { // mixed: pack into the longest, then move boards that fit into a shorter one
      const lg=set.reduce((a,b)=>b.len>a.len?b:a); plan=ffd(pieces,lg.len).map(b=>({...b, st:lg}));
      plan.forEach(b=>{ const used=b.cuts.reduce((s,c)=>s+c.len,0)+KERF*(b.cuts.length-1); const sh=set.filter(o=>o.len>=used).sort((a,c)=>(a.price??1e9)-(c.price??1e9))[0]; if(sh&&!b.over){ b.st=sh; b.len=sh.len; } }); }
    if(plan.some(b=>b.over)) return;
    const cost=plan.reduce((s,b)=>s+(b.st.price??0),0), noPrice=plan.some(b=>b.st.price==null);
    if(!best || (noPrice?0:cost)<(best.noPrice?0:best.cost)-0.001 || (Math.abs(cost-best.cost)<0.001 && plan.length<best.plan.length)) best={plan,cost,noPrice}; });
  return best;
}
// board plan for the screen: same stock + same cuts → one card "N × 16' 4×4"; repeated cuts counted ("7 × Crib piece 24\"")
function boardGroups(plan){ const out=[]; plan.forEach((b,i)=>{ const m={}; b.cuts.forEach(c=>{ const k=c.label+'\u0001'+c.len; m[k]=(m[k]||0)+1; });
    const cuts=Object.entries(m).map(([k,q])=>{ const [l,len]=k.split('\u0001'); return [l,Number(len),q]; }), key=b.st.len+'|'+JSON.stringify(cuts), last=out[out.length-1];
    if(last&&last.key===key) last.n++; else out.push({key, len:b.st.len, cuts, n:1, from:i+1, scrap:Math.max(0,b.st.len-(b.cuts.reduce((s,c)=>s+c.len,0)+KERF*(b.cuts.length-1)))}); });
  return out; }
// whole build for p.n shores
function sbCompute(def, p){
  const one=def.build(p), n=p.n||1, warn=[...one.warn];
  const parts=[]; one.P.forEach(x=>parts.push({...x,q:x.q*n}));
  if(one.bays) one.bays.P.forEach(x=>parts.push({...x,q:x.q*one.bays.bays}));
  const need={w24:0,w26:0,w44:0,half:0,full:0,double:0};
  Object.entries(one.wedges||{}).forEach(([s,q])=>{ need[s==='2x6'?'w26':'w24']+=q*2*n; });
  Object.entries(one.gus||{}).forEach(([k,q])=>{ need[k]+=q*n; });
  // 1) Shoring Cache first, 2) Entry tote (Sole Plate 36", Double Gussets), 3) cut from stock
  const {c:cache,a:av}=cacheAvail(), from=[], take=(key,cacheName,label)=>{ const k=Object.keys(av).find(n=>n.toLowerCase()===cacheName.toLowerCase()); if(!k||!need[key]) return; const q=Math.min(need[key],av[k]); if(q>0){ from.push({src:'cache', id:cache.id, piece:k, q, label}); need[key]-=q; } };
  take('w24','2x4 Wedges','2×4 wedges'); take('w44','4x4 Wedges','4×4 wedges'); take('half','Half Gussets','Half gussets'); take('full','Full Gussets','Full gussets'); take('double','Double Gussets','Double gussets');
  const tote=(rx,key,label,match)=>{ const it=S.items.find(i=>rx.test(i.item)&&i.loc!=='Top of driver side lumber rack'&&!(i.kit&&i.kit.length)); if(!it) return; const have=Math.max(0,Number(it.onHand)||0);
    if(key){ const q=Math.min(need[key],have); if(q>0){ from.push({src:'item',id:it.id,q,label}); need[key]-=q; } return; }
    // 36" sole plates: use for any 36" 4x4 part
    let q=0; parts.forEach(pt=>{ if(pt.size==='4x4'&&pt.len===36&&!pt.fromTote){ const u=Math.min(pt.q,have-q); if(u>0){ q+=u; pt.q-=u; pt.tote=(pt.tote||0)+u; } } });
    if(q>0) from.push({src:'item',id:it.id,q,label}); };
  tote(/^double gussets?$/i,'double','Double gussets (Entry tote)'); tote(/^sole plates?\s*36/i,null,'36" sole plates (Entry tote)');
  // wedges still needed → cut from stock (one block = 2 wedges)
  if(need.w24) parts.push(L('2x4',12,Math.ceil(need.w24/2),`Wedge blocks → ${need.w24} wedges`));
  if(need.w26) parts.push(L('2x6',12,Math.ceil(need.w26/2),`2×6 wedge blocks → ${need.w26} wedges`));
  // plywood: gussets still needed + braces
  const ply=[...one.ply.map(x=>({...x,q:x.q*n}))]; [['half',6,12],['full',12,12],['double',12,24]].forEach(([k,w,h])=>{ if(need[k]) ply.push({w,h,q:need[k],label:`${k[0].toUpperCase()+k.slice(1)} gusset ${w}"×${h}" (cut)`}); });
  // lumber packing per size
  const stock=sbStock(), lumber=[]; let wholeCost=0, lenCost=0, missingPrice=false;
  [...new Set(parts.filter(x=>x.q>0).map(x=>x.size))].forEach(size=>{
    const pcs=[]; parts.filter(x=>x.size===size&&x.q>0).forEach(x=>{ for(let i=0;i<x.q;i++) pcs.push({len:x.len,label:x.label}); });
    const opts=(stock.lum[size]||[]); if(!opts.length){ warn.push(`No ${size.replace('x','×')} stock on the truck list.`); lumber.push({size,pcs,plan:null}); return; }
    const res=packLumber(pcs,opts,p.stock||'best'); if(!res){ warn.push(`A ${size.replace('x','×')} piece is longer than any board on the truck.`); lumber.push({size,pcs,plan:null}); return; }
    const used=pcs.reduce((s,c)=>s+c.len,0);
    res.plan.forEach(b=>{ if(b.st.price==null) missingPrice=true; wholeCost+=b.st.price||0; lenCost+=(b.st.price||0)*(b.cuts.reduce((s,c)=>s+c.len,0)/b.st.len); });
    lumber.push({size,pcs,plan:res.plan,used});
  });
  // plywood sheets (area with 10% waste allowance)
  let sheets=0, area=0; if(ply.length){ area=ply.reduce((s,x)=>s+x.w*x.h*x.q,0); sheets=Math.ceil(area*1.10/4608);
    if(stock.ply&&stock.ply.price!=null){ wholeCost+=sheets*stock.ply.price; lenCost+=stock.ply.price*area/4608; } else missingPrice=true; }
  from.forEach(f=>{ const pm=priceMap(), k=f.src==='cache'? f.id+'|'+f.piece : f.id, pr=pm[k]&&pm[k].price; if(pr!=null&&pr!==''){ wholeCost+=pr*f.q; lenCost+=pr*f.q; } });
  const nails={'8d':0,'16d':0,'16d duplex':0,'8d duplex':0}; Object.entries(one.nails||{}).forEach(([k,q])=>nails[k]=q*n);
  nails['16d duplex']=Object.values(one.wedges||{}).reduce((a,q)=>a+q,0)*n*2;   // keeper nails at wedges (FOG p. 2-14), 2 per set – edit to suit
  // Nails are not priced per nail (decided 12/1/2026): they're counted from the open box and the whole box is replaced when used up.
  // Pickets: the FOG sets the size (1" × 36"), so they come off the truck's "Pickets" item by count
  let hw=(one.hw||[]).map(([l,q])=>[l,q*n]); const pkI=S.items.find(i=>/^pickets?$/i.test(String(i.item).trim()));
  if(pkI){ const pk=hw.filter(([l])=>/^1" × 36" picket/.test(l)).reduce((a,[,q])=>a+q,0);
    if(pk>0){ from.push({src:'item', id:pkI.id, q:pk, label:'Pickets (1" × 36")'}); hw=hw.filter(([l])=>!/^1" × 36" picket/.test(l)); } }
  return {def,p,one,parts,lumber,ply,sheets,area,from,nails,hw,warn:[...new Set(warn)],wholeCost,lenCost,missingPrice,stock};
}
// log lines for a computed build
function sbLines(R, label){
  const lines=[], tag='Shore: '+label;
  R.lumber.forEach(g=>{ if(!g.plan) return; const by={}; g.plan.forEach(b=>{ (by[b.st.id]=by[b.st.id]||{st:b.st,n:0,used:0,cap:0,cuts:[]}); const o=by[b.st.id]; o.n++; o.cap+=b.st.len; o.used+=b.cuts.reduce((s,c)=>s+c.len,0); o.cuts.push(...b.cuts); });
    Object.values(by).forEach(o=>{ const frac=Math.min(1,o.used/o.cap); const cl={}; o.cuts.forEach(c=>{ const k=c.label+' '+fmtLen(c.len); cl[k]=(cl[k]||0)+1; });
      lines.push({id:o.st.id, qty:o.n, note:`${tag} · cut: ${Object.entries(cl).map(([k,q])=>q+'× '+k).join(', ')} · use=${frac.toFixed(3)}`}); }); });
  Object.entries(R.nailsUse||{}).forEach(([k,q])=>{ q=Math.round(Number(q)||0); const nb=nailBox(k); if(!nb||q<=0) return;
    const before=nailOpen(nb), tot=before+q, emptied=Math.floor(tot/nb.per), left=tot%nb.per;
    lines.push({id:nb.i.id, qty:q, piece:k+' nails', note:`${tag} · box=${left}/${nb.per}`});
    if(emptied>0) lines.push({id:nb.i.id, qty:emptied, note:`${tag} · ${emptied} box${emptied>1?'es':''} of ${k} nails used up · nocharge`}); });
  if(R.sheets&&R.stock.ply) lines.push({id:R.stock.ply.id, qty:R.sheets, note:`${tag} · cut: ${R.ply.map(x=>x.q+'× '+x.label).join(', ')} · use=${Math.min(1,R.area/(R.sheets*4608)).toFixed(3)}`});
  R.from.forEach(f=> lines.push(f.src==='cache'? {id:f.id, qty:f.q, piece:f.piece, note:tag} : {id:f.id, qty:f.q, note:tag}));
  return lines;
}

// ---------------- Shore Builder UI ----------------
const SB_FIELDS = {
  h:{label:'Total height (floor to ceiling)', ft:true, def:108}, lp:{label:'Long post (measured)', ft:true, def:84}, sp:{label:'Short post (measured)', ft:true, def:60},
  ow:{label:'Opening width', ft:true, def:36}, oh:{label:'Opening height', ft:true, def:80}, gap:{label:'Wall to wall', ft:true, def:72}, pl:{label:'Wall plate length', ft:true, def:96},
  ih:{label:'Insertion point height', ft:true, def:96}, ih2:{label:'Lower insertion point', ft:true, def:48},
  oc:{label:'Post spacing (on center)', ft:true, def:48}, rs:{label:'Raker spacing (on center)', ft:true, def:96},
  posts:{label:'Number of posts', opts:[3,4,5], def:4}, angle:{label:'Raker angle', opts:[45,60], unit:'°', def:45}, slope:{label:'Floor slope', num:true, unit:'°', def:20},
  crib:{label:'Crib layout', opts:[2,3], fmt:v=>v+'×'+v, def:2}, plen:{label:'Crib piece length', opts:[18,24,36], unit:'"', def:24},
  n:{label:'How many', num:true, def:1}, size:{label:'Post / member size'}, soil:{label:'On soil (footing + more pickets)', check:true, def:false}
};
function sbState(){ if(!S.sb){ S.sb={k:'T', stock:'best', v:{}, nails:{}}; Object.entries(SB_FIELDS).forEach(([k,f])=>{ if('def' in f) S.sb.v[k]=f.def; }); S.sb.v.size='4x4'; } return S.sb; }
// Measured values start blank every time the builder opens (standard spacings keep their FOG defaults)
const SB_MEASURED = ['h','lp','sp','ow','oh','gap','ih','ih2','slope'];
function openShoreBuilder(){
  const st=sbState(), ctx=linkCtx({action:'USED'});
  SB_MEASURED.forEach(k=>{ st.v[k]=null; }); st.v.n=1; st.nails={};
  const draw=()=>{ const def=SHORES.find(s=>s.k===st.k); if(!def.sizes.includes(st.v.size)) st.v.size=def.sizes[0];
    const p={...st.v, stock:st.stock}, missing=def.f.filter(k=>SB_MEASURED.includes(k)&&!(Number(st.v[k])>0));
    let R=null, err=''; if(!missing.length){ try{ R=sbCompute(def,p); }catch(e){ err=String(e.message||e); } }
    const ftIn=(k,f)=>{ const blank=!(Number(st.v[k])>0), v=Number(st.v[k])||0, F=Math.floor(v/12), I=Math.round((v-F*12)*2)/2;
      if(sbUnit()==='in') return `${sbLabel(k,f)}<div class="ftin"><input class="in" inputmode="decimal" data-sbi="${k}" value="${blank?'':Math.round(v*2)/2}" placeholder="inches" style="max-width:120px"><span>inches</span>${blank?'':`<span class="muted" style="font-weight:600;margin-left:6px">= ${fmtLen(v)}</span>`}</div>`;
      return `${sbLabel(k,f)}<div class="ftin"><input class="in" inputmode="numeric" data-sbf="${k}" data-u="ft" value="${blank?'':F}" placeholder="ft"><span>ft</span><input class="in" inputmode="decimal" data-sbf="${k}" data-u="in" value="${blank?'':I}" placeholder="in"><span>in</span></div>`; };
    const field=k=>{ const f=SB_FIELDS[k]; if(k==='size') return def.sizes.length>1?`<label class="f">${f.label}</label><div class="seg">${def.sizes.map(s=>`<button data-sbs="${s}" class="${st.v.size===s?'on':''}">${s.replace('x','×')}</button>`).join('')}</div>`:'';
      if(f.ft) return ftIn(k,f); if(f.check) return `<label class="ckline"><input type="checkbox" data-sbc="${k}" ${st.v[k]?'checked':''}><span>${f.label}</span></label>`;
      if(f.opts) return `<label class="f">${f.label}</label><div class="seg">${f.opts.map(o=>`<button data-sbo="${k}" data-val="${o}" class="${st.v[k]==o?'on':''}">${f.fmt?f.fmt(o):o+(f.unit||'')}</button>`).join('')}</div>`;
      return `<label class="f">${k==='n'?(def.g==='Rakers'?'How many rakers':def.k==='CR'?'How many cribs':'How many shores'):f.label}${f.unit?' ('+f.unit+')':''}</label><input class="in" inputmode="numeric" data-sbn="${k}" value="${st.v[k]==null?'':esc(st.v[k])}" placeholder="${k==='slope'?'degrees':''}" style="max-width:120px">`; };
    const groups=[...new Set(SHORES.map(s=>s.g))];
    const cutRows = R? (()=>{ const m={}; R.parts.filter(x=>x.q>0||x.tote).forEach(x=>{ const k=x.label+'|'+x.size+'|'+x.len; const o=(m[k]=m[k]||{...x,q:0,tote:0}); o.q+=x.q+(x.tote||0); o.tote+=(x.tote||0); }); return Object.values(m); })() : [];
    openSheet(`<h3>Build a shore</h3><p class="sub">Pick the shore and size. The app works out every cut, which boards to cut them from, and logs it all in one step. Sizes per the USACE Field Operations Guide (FOG, Ed. 9).</p>
      ${groups.map(g=>`<div class="muted" style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;margin:10px 0 4px">${g}</div>${(FOG_GROUP[g]||[]).map(fg=>`<a class="foggrp" href="${esc(fogLink(fg))}" target="_blank" rel="noopener" style="display:block;margin:0 0 6px;padding:9px 12px;border:1.5px solid #15202b;border-radius:10px;color:var(--ink);font-weight:800;font-size:14px;text-decoration:none">📖 ${esc(fg.name)} <span style="font-weight:600;color:var(--muted)">(FOG ${esc(fg.ref.replace(/^FOG p\.\s*/,''))})</span> ›</a>`).join('')}<div class="chips" style="margin:0;flex-wrap:wrap;overflow:visible">${SHORES.filter(s=>s.g===g).map(s=>`<button class="chip ${st.k===s.k?'on':''}" data-sbk="${s.k}">${esc(s.name)}</button>`).join('')}</div>`).join('')}
      <div class="card" style="margin-top:12px;padding:10px 12px"><b style="font-size:17px">${esc(def.name)}</b> <span class="muted" style="font-size:12.5px">· ${esc(def.cls)} · ${esc(def.ref)}</span><div class="muted" style="font-size:12.5px;margin-top:2px">Capacity: ${esc(def.load)}</div>${fogLink(def)?`<a class="fogbtn" href="${esc(fogLink(def))}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;gap:6px;margin-top:8px;padding:11px 12px;border-radius:10px;background:#15202b;color:#fff;font-weight:800;font-size:15px;text-decoration:none">📖 Open FOG ${esc(def.ref.replace(/^FOG\s*/,''))} – picture ›</a>`:''}<a href="https://firemarshal.ks.gov/DocumentCenter/View/189/US-Army-Corps-of-Engineers-Field-Operations-Guide---05-2022-PDF" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:700;color:var(--muted)">Whole FOG (PDF) ›</a></div>
      <div class="row" style="margin-top:12px;gap:8px"><span class="muted" style="font-size:12.5px;font-weight:700">Measure in</span><div class="seg" style="flex:1;margin:0">${[['in','Inches'],['ftin','Ft + in']].map(([k,l])=>`<button data-sbu="${k}" class="${sbUnit()===k?'on':''}">${l}</button>`).join('')}</div></div>
      ${def.f.map(field).join('')}${field('size')!==''&&!def.f.includes('size')?'':''}
      <label class="f">Cut from</label><div class="seg">${[['best','Best fit'],['12',"12' boards"],['16',"16' boards"]].map(([k,l])=>`<button data-sbst="${k}" class="${st.stock===k?'on':''}">${l}</button>`).join('')}</div>
      ${err?`<div class="empty" style="color:var(--miss)">${esc(err)}</div>`:''}
      ${missing.length?`<div class="empty" style="margin-top:12px">Enter the ${missing.map(k=>SB_FIELDS[k].label.toLowerCase()).join(' and ')} to see the cut list.</div>`:''}
      ${R?`${R.warn.length?`<div class="card" style="border-color:var(--short-line);background:var(--short-bg2);margin-top:12px">${R.warn.map(w=>`<div>⚠ ${esc(w)}</div>`).join('')}</div>`:''}
      <h3 style="margin:16px 0 6px">Cut list${st.v.n>1?` (${st.v.n} ${def.g==='Rakers'?'rakers':'shores'})`:''}</h3>
      <div class="card" style="padding:4px 10px"><table class="rp"><tr><th>Piece</th><th>Size</th><th>Length</th><th>Qty</th></tr>
        ${cutRows.map(x=>`<tr><td>${esc(x.label)}${x.est?' <span class="muted" style="font-size:11px">(cut to fit)</span>':''}${x.tote?` <span class="muted" style="font-size:11px">(${x.tote} pre-cut from Entry tote)</span>`:''}</td><td>${x.size.replace('x','×')}</td><td><b>${fmtL(x.len)}</b></td><td>${x.q}</td></tr>`).join('')}</table></div>
      ${R.lumber.filter(g=>g.plan).map(g=>`<div class="muted" style="font-weight:800;margin:12px 2px 4px">${g.size.replace('x','×')} boards: ${g.plan.length}</div>${boardGroups(g.plan).map(x=>{ const cuts=x.cuts.map(([l,len,q])=>`${q>1?`<b>${q} ×</b> `:''}${esc(l)} ${fmtL(len)}`).join(' + ');
        return `<div class="board"><b>${x.n} × ${x.len/12}' ${g.size.replace('x','×')}</b> <span class="muted">${x.n>1?`boards #${x.from}–${x.from+x.n-1}`:`board #${x.from}`}</span><div>${x.n>1?'Cut each into: ':''}${cuts}</div><div class="muted" style="font-size:12px">scrap ${fmtL(x.scrap)}${x.n>1?' each':''}</div></div>`; }).join('')}`).join('')}
      ${R.from.length?`<div class="muted" style="font-weight:800;margin:12px 2px 4px">From the truck (Shoring Cache, Entry tote, pickets)</div><div class="card" style="padding:8px 12px">${R.from.map(f=>`<div>${f.q} × ${esc(f.label)}</div>`).join('')}</div>`:''}
      ${R.sheets?`<div class="muted" style="font-weight:800;margin:12px 2px 4px">Plywood: ${R.sheets} sheet${R.sheets>1?'s':''} (¾" 4×8)</div><div class="card" style="padding:8px 12px">${R.ply.map(x=>`<div>${x.q} × ${esc(x.label)}</div>`).join('')}</div>`:''}
      ${Object.keys(R.nails).length?`<div class="muted" style="font-weight:800;margin:12px 2px 4px">Nails (logged – adjust if you used more or less)</div><div class="card" style="padding:8px 12px">${Object.entries(R.nails).map(([k,q])=>{ const nb=nailBox(k), v=st.nails[k]??q;
        return `<div class="row" style="gap:8px;margin:4px 0"><span style="flex:1"><b>${k}</b> nails${nb?`<div class="muted" style="font-size:12px">${esc(nb.i.item)} · open box ≈ ${(nb.per-nailOpen(nb)).toLocaleString()} left</div>`:'<div class="muted" style="font-size:12px">No collated '+k+' box on the truck list – not logged</div>'}</span><input class="in" inputmode="numeric" data-sbnail="${k}" value="${v}" style="max-width:90px;margin:0"></div>`; }).join('')}
        <div class="muted" style="font-size:12px;margin-top:4px">Starting counts are estimates from the FOG nail patterns (16d duplex = 2 keeper nails per wedge set). Set to 0 for any you didn't use.</div></div>`:''}
      ${R.hw.length?`<div class="muted" style="font-weight:800;margin:12px 2px 4px">Hardware (not logged)</div><div class="card" style="padding:8px 12px">${R.hw.map(([l,q])=>`<div>${q} × ${esc(l)}</div>`).join('')}</div>`:''}
      ${canCost()?`<details class="card admcost" style="margin-top:12px"><summary><b>Cost</b> <span class="muted">(admin) · ${money(R.wholeCost)}</span></summary><div class="grandtot" style="padding:8px 0 0"><div class="row"><span>Whole boards / sheets</span><b>${money(R.wholeCost)}</b></div><div class="row"><span>Length used only</span><b>${money(R.lenCost)}</b></div>
        ${R.missingPrice?'<div class="muted" style="font-size:12px">Some stock has no price on file – not in the totals.</div>':''}<div class="muted" style="font-size:12px;margin-top:4px">Whole boards come off the truck so restocking matches. Reports can charge either way.</div></div></details>`:''}
      ${kindBlock(ctx,'sb')}
      <div style="height:12px"></div><button class="btn primary block" id="sbLog">Log materials as Used</button>`:''}`, ()=>{
      document.querySelectorAll('[data-sbk]').forEach(b=>b.onclick=()=>{ st.k=b.dataset.sbk; st.nails={}; draw(); });
      document.querySelectorAll('[data-sbnail]').forEach(x=>x.onchange=()=>{ st.nails[x.dataset.sbnail]=Math.max(0,Math.round(Number(x.value)||0)); draw(); });
      document.querySelectorAll('[data-sbs]').forEach(b=>b.onclick=()=>{ st.v.size=b.dataset.sbs; if(st.v.oc===48||st.v.oc===60) st.v.oc=st.v.size==='6x6'?60:48; draw(); });
      document.querySelectorAll('[data-sbu]').forEach(b=>b.onclick=()=>{ try{ localStorage.setItem('usar301_sbunit',b.dataset.sbu); }catch(e){} draw(); });
      document.querySelectorAll('[data-sbi]').forEach(x=>x.onchange=()=>{ st.v[x.dataset.sbi]=String(x.value).trim()===''? null : Math.max(0,Number(String(x.value).replace(/[^\d.]/g,''))||0); st.nails={}; draw(); });
      document.querySelectorAll('[data-sbst]').forEach(b=>b.onclick=()=>{ st.stock=b.dataset.sbst; draw(); });
      document.querySelectorAll('[data-sbo]').forEach(b=>b.onclick=()=>{ st.v[b.dataset.sbo]=Number(b.dataset.val); draw(); });
      document.querySelectorAll('[data-sbc]').forEach(b=>b.onchange=()=>{ st.v[b.dataset.sbc]=b.checked; draw(); });
      document.querySelectorAll('[data-sbn]').forEach(x=>x.onchange=()=>{ const k=x.dataset.sbn; st.v[k]= (k!=='n'&&String(x.value).trim()==='')? null : Math.max(k==='n'?1:0,Number(x.value)||0); st.nails={}; draw(); });
      document.querySelectorAll('[data-sbf]').forEach(x=>x.onchange=()=>{ const k=x.dataset.sbf, F=document.querySelector(`[data-sbf="${k}"][data-u="ft"]`), I=document.querySelector(`[data-sbf="${k}"][data-u="in"]`);
        st.v[k]=(F.value===''&&I.value==='')? null : Math.max(0,(Number(F.value)||0)*12+(Number(I.value)||0)); st.nails={}; draw(); });
      bindKind(ctx,'sb',draw);
      const lg=$('#sbLog'); if(lg) lg.onclick=async()=>{ if(kindError(ctx,'sb')) return; const R2=sbCompute(def,{...st.v,stock:st.stock}); R2.nailsUse=Object.fromEntries(Object.entries(R2.nails).map(([k,q])=>[k,st.nails[k]??q]));
        const label=`${def.name}${def.f.includes('h')?' '+fmtLen(st.v.h):def.f.includes('ih')?' @ '+fmtLen(st.v.ih):''}${st.v.n>1?' ×'+st.v.n:''}`;
        const lines=sbLines(R2,label); if(!lines.length){ toast('Nothing to log'); return; }
        const ok=await submit({action:'USED', lines, kind:ctx.kind, details:String(ctx.details||'').trim(), incident:ctx.kind==='Incident'?String(ctx.incident||'').trim():'', notes:''});
        if(ok){ closeSheet(); toast(`Logged ${label}: ${lines.length} line${lines.length>1?'s':''}`); } };
    });
  };
  draw();
}
