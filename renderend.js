// Renderend landschap: bedrijf of gebied bekijken volgens het 4 Returns-model van Commonland
// (inspiratie, sociaal, natuurlijk en financieel kapitaal; natuurzone, gecombineerde zone, economische zone; 20 jaar).
// Bundelt Mijn bedrijf, de simulatie en de ligging uit de kaartlagen; inspiratie en sociaal via een korte vragenlijst.
// Indicatoren en klassen zijn een eigen keuze van NNL; Commonland geeft geen rekenregels.
// Bronnen: Ferwerda (2015) 4 Returns, 3 Zones, 20 Years (RSM/IUCN CEM); UN Decade-rapport The 4 Returns Framework for Landscape Restoration.
{
const KT=window.KT,map=KT.map,esc=KT.esc;
const SLEUTEL='nnl-renderend';
const fmt=(x,n=0)=>(+x||0).toLocaleString('nl-NL',{minimumFractionDigits:n,maximumFractionDigits:n});
const eur=x=>'\u20ac '+fmt(Math.round(x));
let st={rol:'boer',zones:{},nu:{},plan:{},waarom:'',type:'auto',grond:'',nil:{},vm:{}};
try{const s=JSON.parse(localStorage.getItem(SLEUTEL)||'null');if(s) st=Object.assign(st,s)}catch(e){}
['nil','vm','nu','plan','zones'].forEach(k=>{if(!st[k]||typeof st[k]!=='object') st[k]={}});
const bewaar=()=>{try{localStorage.setItem(SLEUTEL,JSON.stringify(st))}catch(e){}};

// ---------- Tabbladen in de rechterkolom ----------
const rechts=document.getElementById('rechts');
const punt=document.createElement('div');punt.id='rpunt';
while(rechts.firstChild) punt.appendChild(rechts.firstChild);
const bar=document.createElement('div');bar.id='rtabs';bar.setAttribute('role','tablist');
bar.innerHTML='<button type="button" role="tab" data-t="punt" aria-selected="true">Op dit punt</button><button type="button" role="tab" data-t="rl" aria-selected="false">Renderend landschap</button>';
const ui=document.createElement('div');ui.id='renderend';ui.hidden=true;
rechts.append(bar,punt,ui);
const css=document.createElement('style');
css.textContent=`#rtabs{display:flex;gap:4px;margin:-4px 0 12px;border-bottom:1px solid var(--line);position:sticky;top:-16px;background:#fff;z-index:5;padding-top:4px}
#rtabs button{background:#fff;color:var(--muted);border:0;border-bottom:3px solid transparent;border-radius:0;padding:6px 8px;font-size:13.5px;font-weight:600}
#rtabs button[aria-selected=true]{color:var(--acc);border-bottom-color:var(--acc)}
body.rl{grid-template-columns:330px 1fr 470px}
#renderend{font-size:13px}#renderend h3{font-size:14px;margin:14px 0 6px}#renderend p{margin:4px 0 8px}
#renderend .rq{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin-bottom:10px}
#renderend .rq h3{margin:0 0 6px;display:flex;align-items:center;gap:8px}
#renderend table{width:100%;border-collapse:collapse}#renderend td,#renderend th{padding:3px 4px;border-bottom:1px solid var(--line);vertical-align:top;text-align:left}
#renderend th{font-weight:600;color:var(--muted);font-size:12px}#renderend td.k{white-space:nowrap;text-align:center;width:62px}
#renderend .kl{display:inline-block;min-width:52px;padding:1px 6px;border-radius:10px;font-size:11.5px;font-weight:600;text-align:center}
#renderend .rij{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#renderend .rij button{padding:5px 10px;font-size:13px}
#renderend button.licht{background:#fff;color:var(--acc);border:1px solid var(--acc)}
#renderend .zb{display:flex;height:16px;border-radius:4px;overflow:hidden;margin:4px 0}
#renderend details>summary{cursor:pointer;font-weight:600}#renderend textarea{width:100%;font:inherit;font-size:13px;padding:6px;border:1px solid var(--line);border-radius:6px}
#renderend .vl td{padding:2px 4px}#renderend .vl input{margin:0}
@media(max-width:1000px){body.rl{grid-template-columns:1fr}#rtabs{top:0}}`;
document.head.appendChild(css);
let tab='punt';
function kies(t){
  tab=t;bar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));
  punt.hidden=t!=='punt';ui.hidden=t!=='rl';document.body.classList.toggle('rl',t==='rl');
  setTimeout(()=>map.invalidateSize(),50);
  if(t==='rl') teken(); else zoneLaag.remove();
}
bar.onclick=e=>{const b=e.target.closest('button');if(b) kies(b.dataset.t)};
// Klik op de kaart (niet tijdens aanklikken/intekenen) toont weer de perceelinformatie
map.on('click',()=>{if(tab==='rl'&&!KT.kiezen) kies('punt')});

// ---------- Kaartlagen aanzetten ----------
function laagAan(id,re){
  const cb=document.getElementById('c-'+id),sel=document.getElementById('s-'+id);if(!cb) return;
  const d=KT.LAYERS.find(x=>x.id===id);
  if(re&&d?.subs?.length&&sel){const i=d.subs.findIndex(s=>re.test(s.name));if(i>=0&&[...sel.options].some(o=>o.value==String(i))){sel.value=i;sel.dispatchEvent(new Event('change'))}}
  if(!cb.checked){cb.checked=true;cb.dispatchEvent(new Event('change'))}
}

// ---------- Indeling en vragenlijst ----------
const ZONE={natuur:['Natuurzone','#1b7837'],comb:['Gecombineerde zone','#a6d96a'],eco:['Economische zone','#f4a261']};
const RET={
  inspiratie:{naam:'Inspiratie',en:'Return of inspiration',uitleg:'Toekomstbeeld, trots en het verhaal van het landschap.'},
  sociaal:{naam:'Sociaal kapitaal',en:'Social capital',uitleg:'Samenwerking, werk, kennis en mensen die bij het land betrokken zijn.'},
  natuurlijk:{naam:'Natuurlijk kapitaal',en:'Natural capital',uitleg:'Bodem, water, biodiversiteit en klimaat.'},
  financieel:{naam:'Financieel kapitaal',en:'Financial capital',uitleg:'Een verdienmodel dat ook over 20 jaar overeind staat.'}};
const VOLG={boer:['financieel','natuurlijk','sociaal','inspiratie'],tb:['natuurlijk','sociaal','inspiratie','financieel']};
// Vragenlijst: telkens nu en in het plan
const VRAAG={
  partners:{titel:'Met wie werkt u samen?',ret:'sociaal',items:{collectief:'Agrarisch collectief',tb:'Terreinbeheerder (bijv. Staatsbosbeheer, Natuurmonumenten, Landschapsbeheer)',ws:'Waterschap of drinkwaterbedrijf',boeren:'Andere boeren of buren',overheid:'Gemeente of provincie',burgers:'Burgers, vrijwilligers of gebiedscoöperatie',onderwijs:'Onderwijs of onderzoek',keten:'Afnemers of ketenpartijen'}},
  mensen:{titel:'Wie komt er op of bij het bedrijf?',ret:'sociaal',items:{bezoek:'Bezoekers of recreanten (wandelpad, camping, rondleiding)',educatie:'Scholen, excursies of studenten',zorg:'Zorg of dagbesteding',winkel:'Klanten voor streekproducten',vrijw:'Vrijwilligers (bijv. landschapsonderhoud, monitoring)',werk:'Extra werkgelegenheid (betaald)'}},
  inkomsten:{titel:'Welke andere inkomsten heeft het bedrijf?',ret:'financieel',items:{keten:'Ketenpremie of meerprijs voor natuurinclusief product',streek:'Streekverkoop of eigen merk',recreatie:'Recreatie of verblijf',koolstof:'Koolstof- of biodiversiteitscredits',landschap:'Landschapsfonds of groenblauwe diensten (gemeente, waterschap)',pacht:'Natuurpacht of beheer voor een terreinbeheerder'}}};
const STELLING={toekomst:'Ik zie een goede toekomst voor het bedrijf in dit landschap',trots:'Ik ben trots op hoe het land eruitziet en wat het oplevert',verhaal:'Ik ken het verhaal van dit landschap en vertel het graag',samen:'Ik voel me onderdeel van een gezamenlijke aanpak in het gebied'};

// ---------- Berekening ----------
const RE_NAT=/natuur|heide|riet|bos|houtwal|bloem|akkerrand|braak|landschapselement/i;
const RE_BEDEKT=/gras|natuur|heide|luzerne|klaver|bos|riet/i;
const BEDEKT_B=['kruidengras','extensief','natuur','braak','rustgewas','plasdras'];
const kl=(v,a,b)=>v==null||isNaN(v)?null:v<a?'l':v<b?'m':'h';
const KL={l:['Laag','#fbe3e1','#9b1c14'],m:['Midden','#fdf0cf','#7a5200'],h:['Hoog','#dcefd9','#1f6b2a']};
const pill=k=>k?`<span class="kl" style="background:${KL[k][1]};color:${KL[k][2]}">${KL[k][0]}</span>`:'<span class="kl" style="background:#eee;color:#666">n.v.t.</span>';
const gem=ks=>{const v=ks.filter(Boolean).map(k=>({l:1,m:2,h:3})[k]);if(!v.length) return null;const g=v.reduce((a,b)=>a+b,0)/v.length;return g<1.67?'l':g<2.34?'m':'h'};
const telV=(w,k)=>Object.values((st[w]||{})[k]||{}).filter(Boolean).length;
// In het plan telt alles wat nu al gebeurt mee, plus wat erbij komt
const telP=k=>{const a=st.nu[k]||{},b=st.plan[k]||{};return new Set([...Object.keys(a).filter(x=>a[x]),...Object.keys(b).filter(x=>b[x])]).size};

// ---------- Natuurinclusief (NIL-toets) ----------
// Gezamenlijke KPI-set natuurinclusieve landbouw 2023 van Staatsbosbeheer, Natuurmonumenten en LandschappenNL
// (toelichting KPI's NIL, versie 6-2-2024). Per KPI een drempel (minimum) en streefwaarde. Alleen eigen en gepachte landbouwgrond telt.
const BRON_NIL='https://www.staatsbosbeheer.nl/-/media/12-zakendoen/natuurinclusieve-landbouw/notitie-nilkpis-v06022024.pdf';
const NIL=[
 {id:'anlb',grp:'alg',naam:'Agrarisch natuurbeheer (ANLb/SNL) op eigen grond',eh:'%',dr:10,st:25,op:1,hoe:'Berekend: natuurterrein plus maatregelen in ANLb-zoekgebied of omzetting naar natuur. Drempel 5% als ANLb hier niet kan.'},
 {id:'door',grp:'alg',naam:'Groenblauwe dooradering op eigen grond',eh:'%',dr:5,st:10,op:1,hoe:'Plan berekend uit akkerranden, bufferstroken en landschapselementen; nu invullen.'},
 {id:'langgras',grp:'gras',naam:'Langjarig grasland (van productief areaal)',eh:'%',dr:40,st:90,op:1,hoe:'Berekend uit BRP (blijvend grasland) plus kruidenrijk of extensief grasland in het plan.'},
 {id:'weide',grp:'gras',naam:'Verlengde weidegang',eh:'uur/jaar',dr:900,st:1800,op:1,hoe:'Plan uit weidegang in de simulatie; nu invullen.'},
 {id:'eiwit',grp:'gras',naam:'Eiwit van eigen bedrijf of regio (<20 km)',eh:'%',dr:65,st:90,op:1,hoe:'KringloopWijzer.'},
 {id:'gve',grp:'gras',naam:'Veebezetting, incl. beweidbare natuurgrond',eh:'GVE/ha',dr:2,st:1.5,op:-1,hoe:'CBS-definities.'},
 {id:'nbod',grp:'gras',naam:'Stikstofbodemoverschot',eh:'kg N/ha',dr:g=>g==='veen'?320:g?160:null,st:g=>g==='veen'?260:g?60:null,op:-1,hoe:'KringloopWijzer. Norm verschilt voor veen en minerale grond.'},
 {id:'kunstG',grp:'gras',naam:'Stikstofkunstmest',eh:'kg N/ha',dr:100,st:0,op:-1,hoe:'KringloopWijzer.'},
 {id:'kracht',grp:'gras',naam:'Krachtvoer',eh:'kg/100 l melk',dr:25,st:10,op:-1,hoe:'KringloopWijzer.'},
 {id:'gbG',grp:'gras',naam:'Gewasbescherming grasland',keuze:['Breedwerkend','Alleen pleksgewijs','Geen'],dr:1,st:2,hoe:'Milieubelastingpunten (MIG).'},
 {id:'ab',grp:'gras',naam:'Antibiotica (alleen curatief)',eh:'DDD',dr:3,st:null,op:-1,hoe:'MEDIRUND.'},
 {id:'rust',grp:'akker',naam:'Rustgewassen (van bouwland)',eh:'%',dr:30,st:50,op:1,hoe:'Berekend uit BRP (granen, gras, luzerne) plus rustgewas in het plan.'},
 {id:'bedek',grp:'akker',naam:'Bodembedekking (van bedrijf)',eh:'%',dr:50,st:80,op:1,hoe:'Benadering uit BRP plus groenbedekking en rustgewas in het plan. Controleer met de gecombineerde opgave.'},
 {id:'nket',grp:'akker',naam:'Niet-kerende of gereduceerde grondbewerking',eh:'%',dr:50,st:80,op:1,hoe:'Gereduceerd = niet dieper dan 12 cm.'},
 {id:'nbed',grp:'akker',naam:'Stikstofbedrijfsoverschot',eh:'kg N/ha',dr:g=>({zand:88,klei:130,loss:71})[g]??null,st:g=>({zand:50,klei:100,loss:50})[g]??null,op:-1,hoe:'Agrimatie-methode. Norm verschilt per grondsoort.'},
 {id:'gbA',grp:'akker',naam:'Gewasbescherming bouwland',keuze:['Met glyfosaat','Geen glyfosaat, >100 MBP per bespuiting','Geen glyfosaat, <100 MBP per bespuiting','0 MBP'],dr:2,st:3,hoe:'Milieubelastingpunten (MIG).'},
 {id:'div',grp:'akker',naam:'Gewasdiversiteit (gewassen van min. 6,25% bouwland)',eh:'gewassen',dr:5,st:8,op:1,hoe:'Berekend uit BRP plus nieuwe gewassen in het plan.'},
 {id:'npacht',grp:'sbb',naam:'Gepachte natuurgrond per ha eigen grond',eh:'ha/ha',dr:1,st:null,op:-1,hoe:'Uit de pacht natuurgrond bij Verdienmodel. Maximaal 1 op 1.'}];
const GRP={alg:'Alle bedrijven',gras:'Grasland en melkvee',akker:'Bouwland en akkerbouw',sbb:'Aanvullend Staatsbosbeheer'};
const GROND={'':'Kies grondsoort',zand:'Zand',klei:'Klei',veen:'Veen',loss:'Löss'};
const dw=(d,k)=>typeof d[k]==='function'?d[k](st.grond):d[k];
// Status: o = onder drempel, d = drempel gehaald, s = streef gehaald
function nilStat(d,v){
  if(v==null||v===''||isNaN(v)) return null;const dr=dw(d,'dr'),sw=dw(d,'st');
  if(d.keuze) return v>=sw?'s':v>=dr?'d':'o';
  if(dr==null) return null;
  const ok=x=>x!=null&&(d.op>0?v>=x:v<=x);
  return ok(sw)?'s':ok(dr)?(sw==null?'s':'d'):'o';
}
const NS={o:['Onder drempel','#c0392b'],d:['Drempel gehaald','#e0a100'],s:['Streef gehaald','#2f8a3a']};
const nsStip=k=>k?`<span title="${NS[k][0]}" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${NS[k][1]}"></span>`:'<span title="Onbekend" style="display:inline-block;width:10px;height:10px;border-radius:50%;border:1px solid #bbb"></span>';
const fmtNil=(d,v)=>v==null||v===''||isNaN(v)?'-':d.keuze?d.keuze[v]:fmt(v,d.eh==='GVE/ha'||d.eh==='ha/ha'?1:0)+(d.eh==='%'?'%':'');
const normTxt=d=>{const dr=dw(d,'dr'),sw=dw(d,'st'),z=d.op>0?'min.':'max.';
  if(d.keuze) return `drempel: ${d.keuze[dr].toLowerCase()}; streef: ${d.keuze[sw].toLowerCase()}`;
  if(dr==null) return 'kies eerst de grondsoort';
  const u=v=>fmt(v,v%1?1:0)+(d.eh==='%'?'%':' '+d.eh);
  return `drempel ${z} ${u(dr)}${sw!=null?', streef '+u(sw):''}`};

const RE_BLIJVEND=/blijvend|natuurlijk grasland|grasland, natuurlijk/i,RE_GRAS=/gras/i,RE_NATUURT=/natuur/i;
const RE_RUST=/tarwe|gerst|rogge|haver|triticale|spelt|graszaad|gras|luzerne|klaver/i;
const RE_BEDEKT2=/gras|natuur|luzerne|klaver|winter|tarwe|gerst|rogge|spelt|triticale/i;
function nilAuto(rows,tot){
  const ha=f=>rows.filter(f).reduce((a,r)=>a+r.p.ha,0),mha=f=>rows.filter(f).reduce((a,r)=>a+r.mha,0);
  const natT=ha(r=>RE_NATUURT.test(r.p.gewas||'')),prod=Math.max(tot-natT,1e-9);
  const bouw=rows.filter(r=>!RE_GRAS.test(r.p.gewas||'')&&!RE_NATUURT.test(r.p.gewas||'')),bha=bouw.reduce((a,r)=>a+r.p.ha,0);
  const pct=(x,n)=>n>0?100*x/n:null;
  const A={nu:{},plan:{}};
  A.nu.anlb=pct(natT,tot);
  A.plan.anlb=pct(natT+mha(r=>!RE_NATUURT.test(r.p.gewas||'')&&((r.b.lg&&r.lig?.zg?.[r.b.lg])||r.b.nat)),tot);
  const doorPlan=mha(r=>['akkerrand','bufferGras','landschap'].includes(r.b.id));if(doorPlan) A.plan.door=pct(doorPlan,tot);
  if(rows.some(r=>RE_GRAS.test(r.p.gewas||''))){
    A.nu.langgras=pct(ha(r=>RE_BLIJVEND.test(r.p.gewas||'')),prod);
    A.plan.langgras=pct(ha(r=>RE_BLIJVEND.test(r.p.gewas||'')||['kruidengras','extensief'].includes(r.b.id)),prod);
  }
  const wg=rows.some(r=>r.b.id==='weide2500')?2500:rows.some(r=>r.b.id==='weide1500')?1500:null;if(wg) A.plan.weide=wg;
  if(bha>0){
    A.nu.rust=pct(bouw.filter(r=>RE_RUST.test(r.p.gewas||'')).reduce((a,r)=>a+r.p.ha,0),bha);
    A.plan.rust=pct(bouw.reduce((a,r)=>a+(RE_RUST.test(r.p.gewas||'')?r.p.ha:r.b.id==='rustgewas'?r.mha:0),0),bha);
    const gw={};bouw.forEach(r=>{const k=(r.p.gewas||'onbekend').toLowerCase();gw[k]=(gw[k]||0)+r.p.ha});
    A.nu.div=Object.values(gw).filter(v=>v>=.0625*bha).length;
    const gp={...gw};bouw.forEach(r=>{if(['rustgewas','eiwit'].includes(r.b.id)&&r.mha>0){const k=r.b.naam;gp[k]=(gp[k]||0)+r.mha;const o=(r.p.gewas||'onbekend').toLowerCase();gp[o]-=r.mha}});
    A.plan.div=Object.values(gp).filter(v=>v>=.0625*bha).length;
  }
  A.nu.bedek=pct(ha(r=>RE_BEDEKT2.test(r.p.gewas||'')),tot);
  A.plan.bedek=pct(rows.reduce((a,r)=>a+(RE_BEDEKT2.test(r.p.gewas||'')?r.p.ha:['groenbedekking','rustgewas','braak','kruidengras','extensief','natuur'].includes(r.b.id)?r.mha:0),0),tot);
  const p=st.vm.pacht||{};if(p.nuHa!==undefined&&p.nuHa!=='') A.nu.npacht=(+p.nuHa||0)/(tot||1);
  if(p.planHa!==undefined&&p.planHa!=='') A.plan.npacht=(+p.planHa||0)/(tot||1);
  const gras=ha(r=>RE_GRAS.test(r.p.gewas||'')),type=gras>=.5*prod?'gras':'akker';
  return {A,type};
}
const inv=(w,id)=>{const v=(st.nil[id]||{})[w];return v===undefined||v===''?null:+v};
function nilBereken(rows,tot){
  const {A,type}=nilAuto(rows,tot),typ=st.type==='auto'?type:st.type;
  const grp=['alg',...(typ==='beide'?['gras','akker']:[typ]),'sbb'];
  const kpi=NIL.filter(d=>grp.includes(d.grp)).map(d=>{
    const nu=inv('nu',d.id)??A.nu[d.id]??null;
    const plan=inv('plan',d.id)??A.plan[d.id]??nu;
    return {d,nu,plan,autoNu:A.nu[d.id],autoPlan:A.plan[d.id],sn:nilStat(d,nu),sp:nilStat(d,plan)};
  });
  const tel=k=>{const a=kpi.map(x=>x[k]).filter(Boolean);return {n:a.length,d:a.filter(s=>s!=='o').length,s:a.filter(s=>s==='s').length}};
  return {kpi,typ,autoType:type,nu:tel('sn'),plan:tel('sp'),totaal:kpi.length};
}

// ---------- Verdienmodel ----------
const VMR=[
 {id:'saldo',naam:'Verandering saldo op percelen met een maatregel',hoe:'Uit de saldi bij Simulatie beheer: (saldo nieuw \u2212 saldo nu) \u00d7 ha.'},
 {id:'anlb',naam:'ANLb-vergoeding',hoe:'Plan uit de simulatie (ANLb per ha); nu invullen.'},
 {id:'eco',naam:'Eco-premie (GLB)',hoe:'Plan uit de simulatie (eco-premie per ha); GLB 2027 max. 200 euro/ha.'},
 {id:'pacht',naam:'Pacht natuurgrond (netto)',hoe:'Ha natuurgrond \u00d7 netto opbrengst per ha (ruwvoer, beweiding, GLB-toeslag min pacht). Pacht bij Staatsbosbeheer ca. 150 tot 200 euro/ha (WUR 2018).'},
 {id:'keten',naam:'Ketenpremie of meerprijs',hoe:'Bijv. Biodiversiteitsmonitor/Foqus Planet (tot ca. 20.000 euro/jaar), PlanetProof, streekproduct.'},
 {id:'kosten',naam:'Lagere kosten (kunstmest, krachtvoer, middelen)',hoe:'Besparing ten opzichte van nu; nu = 0.'},
 {id:'gebied',naam:'Gebiedsfondsen, groenblauwe diensten, credits',hoe:'Waterschap, drinkwaterbedrijf, gemeente, provincie, koolstof- of biodiversiteitscredits.'},
 {id:'overig',naam:'Overig (recreatie, streekverkoop, zorg)',hoe:'Netto bijdrage per jaar.'}];
const getal=v=>v===undefined||v===''||v===null?null:+v;
function vmBereken(rows,tot){
  let saldo=0,anlb=0,eco=0,sH=0,aH=0,eH=0;
  rows.forEach(r=>{const s=r.s;if(!r.b.id) return;
    if(getal(s.nu)!=null&&getal(s.nieuw)!=null){saldo+=(+s.nieuw-+s.nu)*r.mha;sH+=r.mha}
    if(getal(s.anlb)!=null){anlb+=+s.anlb*r.mha;aH+=r.mha}
    if(getal(s.ecoP)!=null){eco+=+s.ecoP*r.mha;eH+=r.mha}});
  const auto={saldo:{nu:0,plan:sH?saldo:null},anlb:{plan:aH?anlb:null},eco:{plan:eH?eco:null},kosten:{nu:0}};
  const p=st.vm.pacht||{},net=getal(p.netto);
  auto.pacht={nu:getal(p.nuHa)!=null&&net!=null?+p.nuHa*net:null,plan:getal(p.planHa)!=null&&net!=null?+p.planHa*net:null};
  const rij=VMR.map(d=>{const i=st.vm[d.id]||{};
    const nu=d.id==='pacht'?auto.pacht.nu:(getal(i.nu)??auto[d.id]?.nu??null);
    const plan=d.id==='pacht'?(auto.pacht.plan??nu):(getal(i.plan)??auto[d.id]?.plan??nu);
    return {d,nu,plan,aNu:auto[d.id]?.nu,aPlan:auto[d.id]?.plan}});
  const som=k=>rij.reduce((a,r)=>a+(r[k]||0),0),ingevuld=rij.some(r=>(r.nu||0)!==0||(r.plan||0)!==0);
  return {rij,nu:som('nu'),plan:som('plan'),verschil:som('plan')-som('nu'),ingevuld,tot};
}

const ligCache={};
async function liggingen(per){
  const S=KT.simulatie,uit=[];
  for(let i=0;i<per.length;i+=3) uit.push(...await Promise.all(per.slice(i,i+3).map(p=>ligCache[p.id]?Promise.resolve(ligCache[p.id]):S.ligging(p).then(l=>ligCache[p.id]=l).catch(()=>null))));
  return uit;
}
function zoneAuto(p,b,lig){
  if(/natuur/i.test(p.gewas||'')||b.nat||lig?.nnn) return 'natuur';
  if(b.id||lig?.ambitie||lig?.nnnNabij||(lig?.zg&&Object.values(lig.zg).some(Boolean))) return 'comb';
  return 'eco';
}
async function bereken(){
  const S=KT.simulatie,per=KT.bedrijf.data.percelen,plan=S.plan(),B=id=>S.BEHEER.find(b=>b.id===id)||S.BEHEER[0];
  const ligs=await liggingen(per);
  const tot=per.reduce((s,p)=>s+p.ha,0)||1;
  const rows=per.map((p,i)=>{const s=plan.p[p.id]||{},b=B(s.b||''),lig=ligs[i];
    const mha=b.id?Math.min(p.ha,s.ha>0?+s.ha:p.ha):0;
    const auto=zoneAuto(p,b,lig);return {p,s,b,lig,mha,auto,zone:st.zones[p.id]||auto}});
  // Natuurlijk kapitaal
  const natNu=rows.filter(r=>RE_NAT.test(r.p.gewas||'')).reduce((a,r)=>a+r.p.ha,0);
  const natPlan=rows.reduce((a,r)=>a+(RE_NAT.test(r.p.gewas||'')?r.p.ha:r.mha),0);
  const pt=[0,0,0,0,0];rows.forEach(r=>{if(r.b.eco) S.ECO[r.b.eco].p.forEach((v,j)=>pt[j]+=v*r.mha)});
  const ptHa=pt.reduce((a,b)=>a+b,0)/tot;
  const bedNu=rows.filter(r=>RE_BEDEKT.test(r.p.gewas||'')).reduce((a,r)=>a+r.p.ha,0);
  const bedPlan=rows.reduce((a,r)=>a+(RE_BEDEKT.test(r.p.gewas||'')||BEDEKT_B.includes(r.b.id)?r.p.ha:0),0);
  const draagt=r=>!!r.lig&&((r.b.lg&&r.lig.zg?.[r.b.lg])||((r.b.nat||r.b.lg)&&(r.lig.nnn||r.lig.nnnNabij))||(r.b.nat&&r.lig.ambitie));
  const doelNu=rows.filter(r=>/natuur/i.test(r.p.gewas||'')&&r.lig&&(r.lig.nnn||r.lig.ambitie)).reduce((a,r)=>a+r.p.ha,0);
  const doelPlan=doelNu+rows.filter(r=>!(/natuur/i.test(r.p.gewas||'')&&r.lig&&(r.lig.nnn||r.lig.ambitie))&&draagt(r)).reduce((a,r)=>a+r.mha,0);
  const pc=x=>100*x/tot;
  const totW=per.reduce((s,p)=>s+p.ha,0),nilR=nilBereken(rows,totW),vm=vmBereken(rows,totW);
  const nilPct=t=>t.n?100*t.d/t.n:null;
  // Financieel kapitaal
  let gat=0,gatHa=0;rows.forEach(r=>{const s=r.s;if(r.b.id&&s.nu!==undefined&&s.nu!==''&&s.nieuw!==undefined&&s.nieuw!==''){gat+=((+s.nu||0)-(+s.nieuw||0)-(+s.anlb||0)-(+s.ecoP||0))*r.mha;gatHa+=r.mha}});
  const bron=new Set();
  rows.forEach(r=>{if(r.b.eco) bron.add('Eco-regeling (GLB)');if(r.b.lg&&r.lig?.zg?.[r.b.lg]) bron.add('ANLb via het collectief');
    if(r.b.nat&&(r.lig?.nnn||r.lig?.ambitie)) bron.add('Provincie (natuurbeheer of functieverandering)');if(draagt(r)&&(r.lig?.nnn||r.lig?.nnnNabij)) bron.add('Samenwerking met terreinbeheerder')});
  const inkNu=telV('nu','inkomsten'),inkPlan=telP('inkomsten');
  const gewNu=new Set(rows.map(r=>r.p.gewas||'onbekend')).size;
  const gewPlan=new Set(rows.flatMap(r=>[r.b.id&&r.mha>=r.p.ha-1e-6?null:(r.p.gewas||'onbekend'),r.b.id?r.b.naam:null]).filter(Boolean)).size;
  // Sociaal kapitaal
  const tbPerc=rows.filter(draagt).length;
  // Inspiratie
  const lik=w=>Object.keys(STELLING).map(k=>+((st[w]||{}).stelling||{})[k]||null).filter(Boolean);
  const likG=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const lNu=likG(lik('nu')),lPlan=likG(lik('plan'));
  const IND={
    natuurlijk:[
      {naam:'NIL-KPI\'s boven de drempel (van ingevulde)',nu:nilPct(nilR.nu),plan:nilPct(nilR.plan),f:v=>fmt(v)+'%',k:v=>kl(v,50,80),bron:'Natuurinclusief: KPI-set terreinbeheerders'},
      {naam:'Areaal met natuur of natuurinclusief beheer',nu:pc(natNu),plan:pc(natPlan),f:v=>fmt(v)+'%',k:v=>kl(v,10,30),bron:'BRP-gewas en gekozen maatregelen'},
      {naam:'Eco-punten per ha bedrijf (5 doelen samen)',nu:null,plan:ptHa,f:v=>fmt(v,1),k:v=>kl(v,5,10),bron:'Simulatie, RVO-punten; GLB 2027 vraagt min. 5 per ha'},
      {naam:'Jaarrond bedekte bodem (grasland, natuur, rustgewas)',nu:pc(bedNu),plan:pc(bedPlan),f:v=>fmt(v)+'%',k:v=>kl(v,30,60),bron:'BRP-gewas en gekozen maatregelen'},
      {naam:'Areaal dat bijdraagt aan natuurdoelen van het gebied',nu:pc(doelNu),plan:pc(doelPlan),f:v=>fmt(v)+'%',k:v=>kl(v,10,30),bron:'ANLb-leefgebied, Natuurnetwerk, ambitiekaart'}],
    financieel:[
      {naam:'Verdienmodel: verschil met nu (per ha bedrijf)',nu:null,plan:vm.ingevuld?vm.verschil/tot:null,f:v=>(v>0?'+':'')+eur(v)+'/ha',k:v=>v<0?'l':v<50?'m':'h',bron:vm.ingevuld?'Verdienmodel (deel 2)':'Vul het verdienmodel in'},
      {naam:'Aantal inkomstenbronnen naast de productie',nu:inkNu||null,plan:(bron.size+inkPlan)||null,f:v=>fmt(v),k:v=>v==null?'l':kl(v,2,4),bron:'Vragenlijst plus regelingen uit de simulatie'},
      {naam:'Spreiding: aantal teelten en beheervormen',nu:gewNu,plan:gewPlan,f:v=>fmt(v),k:v=>kl(v,3,6),bron:'BRP-gewas en gekozen maatregelen'}],
    sociaal:[
      {naam:'Samenwerkingspartners',nu:telV('nu','partners'),plan:telP('partners'),f:v=>fmt(v),k:v=>kl(v,2,4),bron:'Vragenlijst'},
      {naam:'Mensen op of bij het bedrijf (bezoek, educatie, zorg, werk)',nu:telV('nu','mensen'),plan:telP('mensen'),f:v=>fmt(v),k:v=>kl(v,1,3),bron:'Vragenlijst'},
      {naam:'Percelen die aansluiten op terreinbeheer of leefgebied',nu:null,plan:tbPerc,f:v=>fmt(v)+' van '+rows.length,k:v=>kl(v,1,Math.max(2,Math.ceil(rows.length/3))),bron:'Ligging (NNN, ambitie, ANLb) en simulatie'}],
    inspiratie:[
      {naam:'Gemiddelde score stellingen (1 tot 5)',nu:lNu,plan:lPlan??lNu,f:v=>fmt(v,1),k:v=>kl(v,2.5,3.75),bron:'Vragenlijst'},
      {naam:'Toekomstbeeld voor 20 jaar opgeschreven',nu:st.waarom.trim()?1:0,plan:st.waarom.trim()?1:0,f:v=>v?'ja':'nee',k:v=>v?'h':'l',bron:'Vragenlijst'}]};
  const RS={};Object.entries(IND).forEach(([k,a])=>{a.forEach(x=>{x.kn=x.nu==null?null:x.k(x.nu);x.kp=x.plan==null?null:x.k(x.plan)});RS[k]={nu:gem(a.map(x=>x.kn)),plan:gem(a.map(x=>x.kp))}});
  const zha={natuur:0,comb:0,eco:0};rows.forEach(r=>zha[r.zone]+=r.p.ha);
  return {rows,IND,RS,zha,tot:totW,bron:[...bron],pt,nil:nilR,vm};
}

// ---------- Zones op de kaart ----------
const zoneLaag=L.featureGroup();
function zonesKaart(res){
  zoneLaag.clearLayers();
  res.rows.forEach(r=>L.geoJSON(r.p.geometry,{interactive:false,style:{color:ZONE[r.zone][1],weight:1,fillColor:ZONE[r.zone][1],fillOpacity:.55}}).addTo(zoneLaag));
  if(tab==='rl') zoneLaag.addTo(map);
}

// ---------- Weergave ----------
let laatst=null,bezig=0,gezoomd=false;
const zbalk=res=>`<div class="zb">${Object.entries(ZONE).map(([k,[n,c]])=>res.zha[k]>0?`<span title="${n}: ${fmt(res.zha[k],1)} ha" style="background:${c};width:${100*res.zha[k]/(res.tot||1)}%"></span>`:'').join('')}</div>
  <p class="s" style="margin:0 0 6px">${Object.entries(ZONE).map(([k,[n,c]])=>`<span style="display:inline-block;width:10px;height:10px;background:${c};border-radius:2px;margin-right:4px"></span>${n} ${fmt(res.zha[k],1)} ha`).join(' &nbsp; ')}</p>`;
const vinkTabel=w=>{const v=VRAAG[w];return `<p style="margin:8px 0 2px"><b>${esc(v.titel)}</b></p><table class="vl"><tr><th></th><th style="width:40px">Nu</th><th style="width:48px">In plan</th></tr>${Object.entries(v.items).map(([k,n])=>`<tr><td>${esc(n)}</td>${['nu','plan'].map(t=>`<td style="text-align:center"><input type="checkbox" data-w="${t}" data-v="${w}" data-k="${k}"${(st[t][w]||{})[k]?' checked':''} aria-label="${esc(n)} (${t==='nu'?'nu':'in plan'})"></td>`).join('')}</tr>`).join('')}</table>`};
const likTabel=()=>`<p style="margin:8px 0 2px"><b>In hoeverre bent u het eens? (1 = helemaal oneens, 5 = helemaal eens)</b></p><table class="vl"><tr><th></th><th style="width:58px">Nu</th><th style="width:58px">Met plan</th></tr>${Object.entries(STELLING).map(([k,n])=>`<tr><td>${esc(n)}</td>${['nu','plan'].map(t=>`<td><select data-w="${t}" data-s="${k}" aria-label="${esc(n)} (${t})" style="font-size:12.5px"><option value="">-</option>${[1,2,3,4,5].map(i=>`<option${+((st[t].stelling||{})[k])===i?' selected':''}>${i}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}</table>`;
const KNOP={natuurlijk:[['ank',/bodemcbalans/,'Bodemkoolstof'],['ank',/bestuivers/,'Bestuivers'],['ndep',null,'Stikstofdepositie'],['nnn',null,'Natuurnetwerk']],
  financieel:[['brp',null,'Gewaspercelen']],sociaal:[['ank',/landbeleving/,'Landbeleving'],['dw',null,'Drinkwaterbescherming']],
  inspiratie:[['topo',null,'Topotijdreis'],['plb',null,'Landschapsbeleid'],['fgr',null,'Landschapstypen']]};

// HTML voor NIL-toets en verdienmodel
const inp=(attr,val,ph,w=64)=>`<input type="number" ${attr} value="${val??''}"${ph!=null&&ph!==''?` placeholder="${esc(ph)}"`:''} step="any" style="width:${w}px;font-size:12.5px;padding:2px 4px">`;
const autoPh=(d,v)=>v==null||isNaN(v)?'':String(Math.round(v*(d.eh==='GVE/ha'||d.eh==='ha/ha'?10:1))/(d.eh==='GVE/ha'||d.eh==='ha/ha'?10:1));
function nilHtml(res){
  const n=res.nil;let g='';
  const regels=n.kpi.map(x=>{const d=x.d;let kop='';if(d.grp!==g){g=d.grp;kop=`<tr><td colspan="3" style="font-weight:600;color:var(--acc);padding-top:8px">${esc(GRP[g])}</td></tr>`}
    const cel=w=>{const auto=w==='nu'?x.autoNu:x.autoPlan,cur=(st.nil[d.id]||{})[w];
      if(d.id==='npacht') return `${esc(fmtNil(d,x[w]))} ${nsStip(w==='nu'?x.sn:x.sp)}`;
      if(d.keuze) return `<select data-nil="${d.id}" data-w="${w}" style="font-size:12px;max-width:120px" aria-label="${esc(d.naam)} (${w})"><option value="">${w==='plan'?'zelfde als nu':'-'}</option>${d.keuze.map((k,i)=>`<option value="${i}"${cur!==undefined&&cur!==''&&+cur===i?' selected':''}>${esc(k)}</option>`).join('')}</select> ${nsStip(w==='nu'?x.sn:x.sp)}`;
      return inp(`data-nil="${d.id}" data-w="${w}" aria-label="${esc(d.naam)} (${w})"`,cur,auto!=null?autoPh(d,auto):(w==='plan'&&x.nu!=null?autoPh(d,x.nu):''))+' '+nsStip(w==='nu'?x.sn:x.sp)};
    return kop+`<tr><td title="${esc(d.hoe)}">${esc(d.naam)}<div class="s" style="font-size:11.5px">${esc(normTxt(d))}</div></td><td style="white-space:nowrap">${cel('nu')}</td><td style="white-space:nowrap">${cel('plan')}</td></tr>`}).join('');
  const sam=t=>t.n?`${t.d} van ${t.n} boven de drempel, ${t.s} op streef`:'nog niets ingevuld';
  return `<h3>1. Natuurinclusief: KPI's van de terreinbeheerders</h3>
  <p class="s" style="margin:0 0 4px">Staatsbosbeheer, Natuurmonumenten en LandschappenNL toetsen pachters aan dezelfde KPI's natuurinclusieve landbouw, elk met een drempel en een streefwaarde (<a href="${BRON_NIL}" target="_blank" rel="noopener">toelichting KPI's NIL</a>). Grijze getallen zijn berekend uit je percelen (BRP) en de simulatie; typ eroverheen als je het beter weet. De meeste veecijfers staan in de KringloopWijzer. Een leeg plan-veld neemt de waarde van nu over. Wijs een KPI aan voor uitleg.</p>
  <div class="rij" style="align-items:center"><label style="font-size:12.5px">Bedrijfstype <select id="rltype" style="font-size:12.5px">${[['auto','Automatisch ('+(n.autoType==='gras'?'grasland':'bouwland')+')'],['gras','Grasland en melkvee'],['akker','Bouwland en akkerbouw'],['beide','Beide']].map(([k,t])=>`<option value="${k}"${st.type===k?' selected':''}>${t}</option>`).join('')}</select></label>
  <label style="font-size:12.5px">Grondsoort <select id="rlgrond" style="font-size:12.5px">${Object.entries(GROND).map(([k,t])=>`<option value="${k}"${st.grond===k?' selected':''}>${t}</option>`).join('')}</select></label></div>
  <p style="margin:4px 0"><b>Nu:</b> ${sam(n.nu)}. <b>Met plan:</b> ${sam(n.plan)}. <span class="s">${n.totaal} KPI's voor dit bedrijfstype.</span></p>
  <p class="s" style="margin:0 0 4px">${Object.entries(NS).map(([k,[t]])=>nsStip(k)+' '+t).join(' &nbsp; ')}</p>
  <table><tr><th>KPI</th><th>Nu</th><th>Plan</th></tr>${regels}</table>`;
}
function vmHtml(res){
  const v=res.vm,p=st.vm.pacht||{};
  const regels=v.rij.map(r=>{const d=r.d,i=st.vm[d.id]||{};
    if(d.id==='pacht') return `<tr><td>${esc(d.naam)}<div class="s" style="font-size:11.5px">${esc(d.hoe)}</div><label style="font-size:12px">Netto per ha (euro) ${inp('data-pacht="netto"',p.netto,'bijv. 300',70)}</label></td>
      <td style="white-space:nowrap">${inp('data-pacht="nuHa" aria-label="Ha natuurpacht nu"',p.nuHa,'ha',52)}<div class="s" style="font-size:11.5px;margin:0">${r.nu!=null?eur(r.nu):''}</div></td><td style="white-space:nowrap">${inp('data-pacht="planHa" aria-label="Ha natuurpacht plan"',p.planHa,'ha',52)}<div class="s" style="font-size:11.5px;margin:0">${r.plan!=null?eur(r.plan):''}</div></td></tr>`;
    const cel=w=>d.id==='saldo'&&w==='nu'||d.id==='kosten'&&w==='nu'?'<span class="s">0 (basis)</span>':inp(`data-vm="${d.id}" data-w="${w}" aria-label="${esc(d.naam)} (${w})"`,i[w],w==='nu'?(r.aNu!=null?Math.round(r.aNu):''):(r.aPlan!=null?Math.round(r.aPlan):(r.nu!=null?Math.round(r.nu):'')),84);
    return `<tr><td>${esc(d.naam)}<div class="s" style="font-size:11.5px">${esc(d.hoe)}</div></td><td>${cel('nu')}</td><td>${cel('plan')}</td></tr>`}).join('');
  const ha=v.tot||1;
  return `<h3>2. Verdienmodel</h3>
  <p class="s" style="margin:0 0 4px">Bedragen in euro per jaar voor het hele bedrijf, bovenop de huidige bedrijfsvoering. Grijze getallen komen uit de saldi en vergoedingen bij "Simulatie beheer". Natuurinclusief omschakelen kost vaak inkomen; het loont als bronnen gestapeld worden (<a href="https://edepot.wur.nl/468776" target="_blank" rel="noopener">WUR 2018</a>, <a href="https://edepot.wur.nl/550586" target="_blank" rel="noopener">Veeteelt 2021</a>).</p>
  <table><tr><th>Bouwsteen</th><th>Nu</th><th>Plan</th></tr>${regels}
  <tr><td><b>Totaal</b></td><td><b>${eur(v.nu)}</b></td><td><b>${eur(v.plan)}</b></td></tr></table>
  <p style="margin:6px 0"><b>Verschil plan t.o.v. nu: ${v.verschil>=0?'+':''}${eur(v.verschil)} per jaar</b> (${v.verschil>=0?'+':''}${eur(v.verschil/ha)} per ha bedrijf). ${!v.ingevuld?'<span class="s">Vul saldi in bij de simulatie of bedragen hierboven.</span>':v.verschil<0?'Het plan kost nog geld: kijk welke bouwsteen het gat kan dichten (pacht natuurgrond, ketenpremie, gebiedsfonds).':'Het plan levert met deze bouwstenen meer op dan nu.'}</p>`;
}
let open4r=false;
async function teken(){
  if(ui.hidden) return;
  const per=KT.bedrijf?.data?.percelen||[];
  const kop=`<h2 style="margin-top:0">Renderend landschap</h2>
  <p class="s">Wat levert dit bedrijf of gebied op, nu en met het plan uit "Simulatie beheer"? Eerst getoetst aan de KPI's natuurinclusieve landbouw van de terreinbeheerders, dan het verdienmodel, en daaronder als breder kader het 4 Returns-model van Commonland. Alles blijft in deze browser.</p>
  <div class="rij" role="group" aria-label="Weergave"><button type="button" class="${st.rol==='boer'?'':'licht'}" data-rol="boer">Bekijk als boer</button><button type="button" class="${st.rol==='tb'?'':'licht'}" data-rol="tb">Bekijk als terreinbeheerder</button></div>`;
  if(!per.length){ui.innerHTML=kop+'<p class="s">Zet eerst percelen in "Mijn bedrijf" (links). Een natuurgebied kun je intekenen als perceel. Kies daarna maatregelen onder "Simulatie beheer".</p>';rolKnoppen();zoneLaag.clearLayers();return}
  const mijn=++bezig;
  if(!laatst) ui.innerHTML=kop+'<p class="s">Ligging van de percelen opvragen...</p>';
  const res=await bereken();if(mijn!==bezig) return;laatst=res;
  zonesKaart(res);
  if(!gezoomd&&res.rows.length){gezoomd=true;try{map.fitBounds(zoneLaag.getBounds(),{maxZoom:15,padding:[20,20]})}catch(e){}}
  const volg=VOLG[st.rol];
  const kaart=k=>{const r=RET[k],a=res.IND[k];
    return `<div class="rq"><h3>${esc(r.naam)} <span class="s" style="margin:0;font-weight:400">${esc(r.en)}</span><span style="margin-left:auto">${pill(res.RS[k].nu)} &rarr; ${pill(res.RS[k].plan)}</span></h3>
    <p class="s" style="margin:0 0 4px">${esc(r.uitleg)}</p>
    <table><tr><th>Indicator</th><th style="text-align:center">Nu</th><th style="text-align:center">Plan</th></tr>${a.map(x=>`<tr><td>${esc(x.naam)}<div class="s" style="font-size:11.5px">${esc(x.bron)}</div></td>
      <td class="k">${x.nu==null?'<span class="s">-</span>':esc(x.f(x.nu))+'<br>'+pill(x.kn)}</td><td class="k">${x.plan==null?'<span class="s">-</span>':esc(x.f(x.plan))+'<br>'+pill(x.kp)}</td></tr>`).join('')}</table>
    ${k==='financieel'&&res.bron.length?`<p style="margin:6px 0 0">Regelingen en partners in het plan: ${esc(res.bron.join(', '))}.</p>`:''}
    <div class="rij">${KNOP[k].map(([id,re,n],i)=>`<button type="button" class="licht laag" data-k="${k}" data-i="${i}" style="padding:3px 8px;font-size:12px">${esc(n)} op kaart</button>`).join('')}</div></div>`};
  const zl=res.rows.map((r,i)=>`<tr><td>${esc(r.p.naam||r.p.gewas||'Perceel '+(i+1))}<div class="s" style="font-size:11.5px">${esc(r.b.id?r.b.naam:(r.p.gewas||''))} · ${fmt(r.p.ha,2)} ha</div></td>
    <td><select data-z="${esc(r.p.id)}" style="font-size:12.5px" aria-label="Zone">${Object.entries(ZONE).map(([k,[n]])=>`<option value="${k}"${r.zone===k?' selected':''}>${n}${r.auto===k?' (voorstel)':''}</option>`).join('')}</select></td></tr>`).join('');
  ui.innerHTML=kop+nilHtml(res)+vmHtml(res)+`
  <div class="rij"><button type="button" id="rlpng">Download plaat (PNG)</button><button type="button" class="licht" id="rlvern">Vernieuw</button></div>
  <p class="s">In het Word-verslag ("Analyseer mijn bedrijf") komt dit als apart hoofdstuk.</p>
  <details id="rl4r" class="rq"${open4r?' open':''}><summary style="font-size:14px">3. Breder kader: 4 Returns van Commonland</summary>
  <p class="s" style="margin:6px 0">Vier rendementen (inspiratie, sociaal, natuurlijk en financieel kapitaal), drie zones en 20 jaar, volgens het <a href="https://www.unccd.int/resources/unccd-library/4-returns-framework-landscape-restoration-un-decade-ecosystem-restoration" target="_blank" rel="noopener">4 Returns-model van Commonland</a>. De NIL-toets en het verdienmodel tellen mee in natuurlijk en financieel kapitaal. De klassen laag, midden en hoog zijn een eigen, indicatieve indeling van deze tool.</p>
  <h3>Drie zones</h3>
  <p class="s" style="margin:0 0 4px">Voorstel per perceel: natuurzone bij natuurterrein, omzetting naar natuur of ligging in het Natuurnetwerk; gecombineerde zone bij een maatregel, natuurambitie, ANLb-zoekgebied of nabij het Natuurnetwerk; anders economische zone. Pas aan waar nodig.</p>
  ${zbalk(res)}
  <details><summary>Zone per perceel</summary><table>${zl}</table></details>
  <h3>Vier returns: nu en met het plan</h3>
  ${volg.map(kaart).join('')}
  <h3>Vragenlijst inspiratie, sociaal en inkomsten</h3>
  <p class="s" style="margin:0">Vul in voor nu en voor de situatie met het plan. Wat nu al gebeurt, telt ook mee in het plan. Blijft in deze browser.</p>
  ${likTabel()}
  <p style="margin:8px 0 2px"><b>Waarom doet u dit? Wat wilt u over 20 jaar zien in dit landschap?</b></p>
  <textarea id="rlwaarom" rows="3" placeholder="Bijvoorbeeld: weer kieviten op het land, een bedrijf dat de volgende generatie wil overnemen, samen met de buren een groene rand langs de vaart.">${esc(st.waarom)}</textarea>
  ${vinkTabel('partners')}${vinkTabel('mensen')}${vinkTabel('inkomsten')}
  <p class="s" style="margin-top:12px">Bronnen: <a href="https://www.unccd.int/sites/default/files/library/928_RSM_4Returns%2C_3Zones_20%20Years.pdf" target="_blank" rel="noopener">Ferwerda (2015), 4 Returns, 3 Zones, 20 Years</a> (RSM, IUCN CEM); <a href="https://www.unccd.int/resources/unccd-library/4-returns-framework-landscape-restoration-un-decade-ecosystem-restoration" target="_blank" rel="noopener">The 4 Returns Framework for Landscape Restoration</a> (UN Decade on Ecosystem Restoration). Indicatoren: eigen keuze NNL op basis van BRP, natuurbeheerplannen, Natuurnetwerk, RVO eco-regeling en de vragenlijst.</p></details>`;
  rolKnoppen();
  const d4=ui.querySelector('#rl4r');d4.ontoggle=()=>{open4r=d4.open};
  ui.querySelector('#rltype').onchange=e=>{st.type=e.target.value;bewaar();teken()};
  ui.querySelector('#rlgrond').onchange=e=>{st.grond=e.target.value;bewaar();teken()};
  ui.querySelectorAll('[data-nil]').forEach(el=>el.onchange=()=>{const v=st.nil[el.dataset.nil]=st.nil[el.dataset.nil]||{};v[el.dataset.w]=el.value;bewaar();teken()});
  ui.querySelectorAll('[data-vm]').forEach(el=>el.onchange=()=>{const v=st.vm[el.dataset.vm]=st.vm[el.dataset.vm]||{};v[el.dataset.w]=el.value;bewaar();teken()});
  ui.querySelectorAll('[data-pacht]').forEach(el=>el.onchange=()=>{const v=st.vm.pacht=st.vm.pacht||{};v[el.dataset.pacht]=el.value;bewaar();teken()});
  ui.querySelectorAll('select[data-z]').forEach(el=>el.onchange=()=>{const r=res.rows.find(r=>r.p.id===el.dataset.z);if(r&&el.value===r.auto) delete st.zones[el.dataset.z]; else st.zones[el.dataset.z]=el.value;bewaar();teken()});
  ui.querySelectorAll('input[data-v]').forEach(el=>el.onchange=()=>{const t=st[el.dataset.w],v=t[el.dataset.v]=t[el.dataset.v]||{};v[el.dataset.k]=el.checked;bewaar();teken()});
  ui.querySelectorAll('select[data-s]').forEach(el=>el.onchange=()=>{const t=st[el.dataset.w],v=t.stelling=t.stelling||{};v[el.dataset.s]=el.value;bewaar();teken()});
  const wa=ui.querySelector('#rlwaarom');wa.oninput=()=>{st.waarom=wa.value;bewaar()};wa.onchange=()=>teken();
  ui.querySelectorAll('button.laag').forEach(b=>b.onclick=()=>{const [id,re]=KNOP[b.dataset.k][+b.dataset.i];laagAan(id,re);if(res.rows.length) map.fitBounds(zoneLaag.getBounds(),{maxZoom:15})});
  ui.querySelector('#rlpng').onclick=async()=>{const blob=await plaat(res);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=((KT.bedrijf.data.naam||'bedrijf').replace(/[^\w\- ]+/g,'').trim()||'bedrijf')+'-renderend-landschap.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
  ui.querySelector('#rlvern').onclick=()=>{Object.keys(ligCache).forEach(k=>delete ligCache[k]);laatst=null;teken()};
}
function rolKnoppen(){ui.querySelectorAll('button[data-rol]').forEach(b=>b.onclick=()=>{st.rol=b.dataset.rol;bewaar();teken()})}

// ---------- Plaat (PNG) ----------
async function plaat(res){
  const W=1600,H=1100,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const F=(s,w=400)=>`${w} ${s}px system-ui,-apple-system,"Segoe UI",sans-serif`;
  const kort=(t,max)=>{let r=String(t);if(x.measureText(r).width<=max) return r;while(x.measureText(r+'\u2026').width>max&&r.length>4) r=r.slice(0,-1);return r.trimEnd()+'\u2026'};
  const tekst=(t,X,Y,s,w,col='#14161a',max,al='left')=>{x.font=F(s,w);x.fillStyle=col;x.textAlign=al;x.fillText(max?kort(t,max):t,X,Y);x.textAlign='left'};
  const stip=(k,X,Y)=>{if(k){x.fillStyle=NS[k][1];x.beginPath();x.arc(X,Y,7,0,7);x.fill()}else{x.strokeStyle='#bbb';x.lineWidth=1.5;x.beginPath();x.arc(X,Y,6,0,7);x.stroke()}};
  const pil=(k,X,Y)=>{const [n,bg,fg]=k?KL[k]:['n.v.t.','#eee','#666'];x.font=F(16,600);const w=x.measureText(n).width+20;x.fillStyle=bg;x.beginPath();x.roundRect(X,Y-18,w,25,12);x.fill();x.fillStyle=fg;x.fillText(n,X+10,Y);return w};
  const kader=(X,Y,w,h,t,sub)=>{x.strokeStyle='#e2e4e6';x.lineWidth=2;x.beginPath();x.roundRect(X,Y,w,h,12);x.stroke();tekst(t,X+22,Y+38,23,700);if(sub) tekst(sub,X+22,Y+64,15,400,'#5b6168',w-44)};
  tekst('Renderend landschap',40,58,32,700);
  tekst(`${KT.bedrijf.data.naam||'Mijn bedrijf'} \u00b7 ${fmt(res.tot,1)} ha \u00b7 ${new Date().toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'})}`,40,90,18,400,'#5b6168');
  // 1. NIL
  const n=res.nil,LX=40,LY=120,LW=900,LH=H-170;
  const sam=t=>t.n?`${t.d}/${t.n} drempel, ${t.s} streef`:'niet ingevuld';
  kader(LX,LY,LW,LH,'1. Natuurinclusief: KPI\'s terreinbeheerders',`Nu: ${sam(n.nu)} \u00b7 met plan: ${sam(n.plan)}`);
  const cN=LX+LW-310,cP=LX+LW-155;tekst('nu',cN,LY+92,13,600,'#5b6168');tekst('plan',cP,LY+92,13,600,'#5b6168');
  const rh=Math.min(44,(LH-120)/Math.max(n.kpi.length,1));
  n.kpi.forEach((k,i)=>{const y=LY+124+i*rh;
    tekst(k.d.naam+(k.d.eh&&k.d.eh!=='%'?' ('+k.d.eh+')':''),LX+22,y,Math.min(16,rh*.42),400,'#14161a',cN-LX-50);
    stip(k.sn,cN+2,y-5);tekst(fmtNil(k.d,k.nu),cN+16,y,15,600,'#14161a',135);stip(k.sp,cP+2,y-5);tekst(fmtNil(k.d,k.plan),cP+16,y,15,600,'#14161a',135);
    x.strokeStyle='#eef0f1';x.lineWidth=1;x.beginPath();x.moveTo(LX+22,y+rh*.4);x.lineTo(LX+LW-22,y+rh*.4);x.stroke()});
  // 2. Verdienmodel
  const v=res.vm,RX=LX+LW+20,RW=W-RX-40,RY=120,RH=500;
  kader(RX,RY,RW,RH,'2. Verdienmodel (euro per jaar)',`Verschil plan t.o.v. nu: ${v.verschil>=0?'+':''}${eur(v.verschil)} (${v.verschil>=0?'+':''}${eur(v.verschil/(res.tot||1))}/ha)`);
  const vN=RX+RW-210,vP=RX+RW-24;tekst('nu',vN,RY+92,13,600,'#5b6168',null,'right');tekst('plan',vP,RY+92,13,600,'#5b6168',null,'right');
  v.rij.forEach((r,i)=>{const y=RY+124+i*40;tekst(r.d.naam,RX+22,y,15,400,'#14161a',vN-RX-110);
    tekst(r.nu==null?'-':eur(r.nu),vN,y,15,600,'#14161a',null,'right');tekst(r.plan==null?'-':eur(r.plan),vP,y,15,600,'#14161a',null,'right')});
  const ty=RY+124+v.rij.length*40;x.strokeStyle='#14161a';x.lineWidth=1;x.beginPath();x.moveTo(RX+22,ty-26);x.lineTo(RX+RW-22,ty-26);x.stroke();
  tekst('Totaal',RX+22,ty,16,700);tekst(eur(v.nu),vN,ty,16,700,'#14161a',null,'right');tekst(eur(v.plan),vP,ty,16,700,'#14161a',null,'right');
  // 3. 4 Returns
  const QY=RY+RH+20,QH=H-50-QY;
  kader(RX,QY,RW,QH,'3. 4 Returns (Commonland)','Nu \u2192 met plan, en de drie zones');
  VOLG[st.rol].forEach((k,i)=>{const y=QY+108+i*44;tekst(RET[k].naam,RX+22,y,17,600);let px=RX+RW-230;px+=pil(res.RS[k].nu,px,y)+8;tekst('\u2192',px,y,17,600,'#5b6168');pil(res.RS[k].plan,px+26,y)});
  const zy=QY+QH-62;let zx=RX+22;const zw=RW-44;
  Object.entries(ZONE).forEach(([k,[nm,col]])=>{const w=zw*res.zha[k]/(res.tot||1);if(w>0){x.fillStyle=col;x.fillRect(zx,zy,w,18);zx+=w}});
  let lx=RX+22;Object.entries(ZONE).forEach(([k,[nm,col]])=>{x.fillStyle=col;x.fillRect(lx,zy+30,13,13);tekst(`${nm.replace(' zone','')} ${fmt(res.zha[k],1)} ha`,lx+19,zy+42,14);lx+=zw/3});
  tekst('Bronnen: KPI\'s natuurinclusieve landbouw 2023 (Staatsbosbeheer, Natuurmonumenten, LandschappenNL); 4 Returns (Ferwerda 2015, Commonland). Indicatief, Natuurondernemer NL.',40,H-16,14,400,'#5b6168');
  return await new Promise(r=>c.toBlob(r,'image/png'));
}

// ---------- Word-hoofdstuk (aangeroepen vanuit het verslag) ----------
async function word({Hd,P,PB,bullet,tabel,img,cap}){
  if(!KT.bedrijf?.data?.percelen?.length) return [];
  const res=await bereken(),B=[];
  B.push(Hd('Renderend landschap: natuurinclusief en verdienmodel'));
  B.push(P('Dit hoofdstuk toetst het bedrijf eerst aan de KPI\'s natuurinclusieve landbouw die Staatsbosbeheer, Natuurmonumenten en LandschappenNL voor pachters gebruiken, rekent daarna het verdienmodel door, en zet tot slot alles in het bredere 4 Returns-model van Commonland. "Nu" is het huidige gebruik, "plan" de maatregelen uit de simulatie en de ingevulde waarden. Indicatief.'));
  try{if(img){const blob=await plaat(res);B.push(img(new Uint8Array(await blob.arrayBuffer()),600,413));if(cap) B.push(cap('Overzicht natuurinclusief, verdienmodel en 4 Returns.'))}}catch(e){}
  const n=res.nil,st2=k=>k?NS[k][0].toLowerCase():'onbekend',sam=t=>t.n?`${t.d} van ${t.n} ingevulde KPI's boven de drempel, ${t.s} op streef`:'nog niet ingevuld';
  B.push(Hd('Natuurinclusief: KPI\'s van de terreinbeheerders',2));
  B.push(PB('Bedrijfstype:',(n.typ==='gras'?'grasland en melkvee':n.typ==='akker'?'bouwland en akkerbouw':'grasland en bouwland')+(st.grond?', grondsoort '+GROND[st.grond].toLowerCase():'')+'. Nu: '+sam(n.nu)+'. Met plan: '+sam(n.plan)+'.'));
  B.push(tabel(n.kpi.map(k=>[k.d.naam,normTxt(k.d),k.nu==null?'-':fmtNil(k.d,k.nu)+' ('+st2(k.sn)+')',k.plan==null?'-':fmtNil(k.d,k.plan)+' ('+st2(k.sp)+')']),['KPI','Norm','Nu','Plan']));
  B.push(P('Bron: KPI\'s natuurinclusieve landbouw 2023, toelichting Staatsbosbeheer, Natuurmonumenten en LandschappenNL (2024): '+BRON_NIL,{italics:true}));
  const v=res.vm;
  B.push(Hd('Verdienmodel',2));
  B.push(tabel([...v.rij.map(r=>[r.d.naam,r.nu==null?'-':eur(r.nu),r.plan==null?'-':eur(r.plan)]),['Totaal',eur(v.nu),eur(v.plan)]],['Bouwsteen (euro per jaar)','Nu','Plan']));
  B.push(PB('Verschil plan t.o.v. nu:',`${v.verschil>=0?'+':''}${eur(v.verschil)} per jaar, ${v.verschil>=0?'+':''}${eur(v.verschil/(res.tot||1))} per ha bedrijf.`));
  B.push(P('Kengetallen: pacht natuurgrond Staatsbosbeheer ca. 150 tot 200 euro/ha (De Koeijer e.a., Wageningen Economic Research 2018); Foqus Planet tot ca. 20.000 euro/jaar en meerkosten 1,95 tot 3,08 cent per liter (Veeteelt GRAS 2021).',{italics:true}));
  B.push(Hd('Breder kader: 4 Returns',2));
  B.push(P('Het 4 Returns-model van Commonland kijkt naar rendement in inspiratie, sociaal kapitaal, natuurlijk kapitaal en financieel kapitaal, verdeeld over een natuurzone, een gecombineerde zone en een economische zone, met een horizon van 20 jaar. De klassen laag, midden en hoog zijn een indicatieve indeling van Natuurondernemer NL.'));
  B.push(PB('Zones:',Object.entries(ZONE).map(([k,[n]])=>`${n} ${fmt(res.zha[k],1)} ha`).join(', ')+'.'));
  B.push(tabel(res.rows.map((r,i)=>[r.p.naam||r.p.gewas||'Perceel '+(i+1),r.b.id?r.b.naam:(r.p.gewas||'onbekend'),fmt(r.p.ha,2),ZONE[r.zone][0]+(st.zones[r.p.id]?' (aangepast)':'')]),['Perceel','Gebruik of maatregel','ha','Zone']));
  const kt=k=>k?KL[k][0].toLowerCase():'n.v.t.';
  VOLG[st.rol].forEach(k=>{const r=RET[k];
    B.push(PB(`${r.naam} (${r.en}):`,`nu ${kt(res.RS[k].nu)}, met plan ${kt(res.RS[k].plan)}. ${r.uitleg}`));
    B.push(tabel(res.IND[k].map(x=>[x.naam,x.nu==null?'-':x.f(x.nu)+' ('+kt(x.kn)+')',x.plan==null?'-':x.f(x.plan)+' ('+kt(x.kp)+')',x.bron]),['Indicator','Nu','Plan','Bron']));
  });
  if(res.bron.length) B.push(PB('Regelingen en partners in het plan:',res.bron.join(', ')+'.'));
  if(st.waarom.trim()) B.push(PB('Toekomstbeeld (20 jaar):',st.waarom.trim()));
  const lijst=(w,t)=>{const v=VRAAG[w],n=Object.keys(v.items).filter(k=>(st.nu[w]||{})[k]),p=Object.keys(v.items).filter(k=>!(st.nu[w]||{})[k]&&(st.plan[w]||{})[k]);
    if(n.length||p.length) B.push(PB(t,[n.length?'nu: '+n.map(k=>v.items[k]).join('; '):'',p.length?'erbij in het plan: '+p.map(k=>v.items[k]).join('; '):''].filter(Boolean).join('. ')+'.'))};
  lijst('partners','Samenwerking:');lijst('mensen','Mensen op het bedrijf:');lijst('inkomsten','Andere inkomsten:');
  B.push(P('Bronnen: Ferwerda, W. (2015). 4 Returns, 3 Zones, 20 Years: A Holistic Framework for Ecological Restoration by People and Business for Next Generations. RSM / IUCN CEM. The 4 Returns Framework for Landscape Restoration (UN Decade on Ecosystem Restoration, Commonland e.a.). Indicatoren op basis van BRP, natuurbeheerplannen, Natuurnetwerk, RVO eco-regeling en de vragenlijst in de tool.',{italics:true}));
  return B;
}

// Bijwerken als bedrijf of simulatie verandert
let t0=null;const later=()=>{clearTimeout(t0);t0=setTimeout(()=>{if(tab==='rl') teken()},400)};
document.addEventListener('nnl-bedrijf',()=>{Object.keys(ligCache).forEach(k=>delete ligCache[k]);laatst=null;later()});
document.getElementById('simulatie')?.addEventListener('change',later);
document.getElementById('simulatie')?.addEventListener('input',later);

KT.renderend={bereken,word,plaat,toon:()=>kies('rl')};
}
