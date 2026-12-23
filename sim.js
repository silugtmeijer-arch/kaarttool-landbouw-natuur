// Simulatie beheer: per perceel een beheertype kiezen en toetsen aan de richting van het natuurbeheerplan,
// ANLb, eco-regeling, NNN en Natura 2000. Indicatief: geen besluit, geen subsidieaanvraag.
{
const KT=window.KT,map=KT.map,esc=KT.esc;
const ui=document.getElementById('simulatie');
const PLAN='nnl-plan';

// Eco-regeling: punten, waarden en drempels per jaar staan in regels.js.
const REGELS=window.NNL_REGELS.eco,ECO=REGELS.activiteiten,DOELEN=REGELS.doelen;

// Beheertypen. lg = ANLb-leefgebied (akker, grasland, dooradering), eco = eco-activiteit, nat = omvorming naar natuur.
const BEHEER=[
  {id:'',naam:'Huidig gebruik (geen maatregel)'},
  {id:'akkerrand',groep:'Meest gebruikt',naam:'Akkerrand (kruidenrijk)',lg:'akker',eco:'bufferAkker',deel:true,
   noot:'Langs waterlopen geldt al een verplichte bufferstrook (GLMC 4). Op dat deel geen ANLb-vergoeding en geen extra eco-punten voor de verplichte breedte.'},
  {id:'braak',groep:'Meest gebruikt',naam:'Groene braak / vogelakker',lg:'akker',eco:'braak',
   noot:'Niet dubbel betalen: als ANLb hetzelfde vergoedt, krijg je via de eco-regeling alleen punten.'},
  {id:'kruidengras',groep:'Meest gebruikt',naam:'Kruidenrijk grasland',lg:'grasland',eco:'kruidengras',
   noot:'Telt mee voor blijvend grasland: na 5 jaar gras geldt de omzetregel. Bespreek dit met RVO of het collectief.'},
  {id:'extensief',groep:'Meest gebruikt',naam:'Extensief beweid grasland',lg:'grasland',eco:'langjarig',
   noot:'Lagere veebezetting en later maaien passen bij weidevogels. Eco-regeling via langjarig grasland en weidegang.'},
  {id:'landschap',groep:'Meest gebruikt',naam:'Landschapselement (houtwal, poel, haag)',lg:'dooradering',deel:true,
   noot:'Geen eco-activiteit in de tabel; vergoeding via ANLb dooradering of een provinciaal of gemeentelijk landschapsfonds.'},
  {id:'plasdras',groep:'Meest gebruikt',naam:'Plas-dras',lg:'grasland',deel:true,
   noot:'Vooral voor weidevogels in open grasland, in voorjaar. Waterpeil afstemmen met het waterschap.'},
  {id:'natuur',groep:'Meest gebruikt',naam:'Omzetting naar natuur',nat:true,
   noot:'Functiewijziging naar natuur: grond wordt minder waard en kan niet meer terug naar landbouw. Provincie heeft hiervoor eigen regelingen (SKNL) binnen het NNN.'},
  {id:'groenbedekking',groep:'Bouwland, eco-regeling',naam:'Groenbedekking na de oogst',eco:'groenbedekking'},
  {id:'rustgewas',groep:'Bouwland, eco-regeling',naam:'Rustgewas (granen, gras)',eco:'rustgewas'},
  {id:'eiwit',groep:'Bouwland, eco-regeling',naam:'Stikstofbindend gewas (bijv. veldbonen, luzerne)',eco:'eiwit'},
  {id:'bufferGras',groep:'Grasland, eco-regeling',naam:'Kruidenrijke bufferstrook langs grasland',lg:'grasland',eco:'bufferGras',deel:true},
  {id:'weide1500',groep:'Grasland, eco-regeling',naam:'Weidegang min. 1.500 uur',eco:'weide1500'},
  {id:'weide2500',groep:'Grasland, eco-regeling',naam:'Weidegang min. 2.500 uur',eco:'weide2500'},
];
const B=id=>BEHEER.find(b=>b.id===id)||BEHEER[0];
const LG={akker:'open akkerland',grasland:'open grasland',dooradering:'dooradering'};
// Doelsoorten natuurbeheerplan Flevoland 2026 (primair; secundair tussen haakjes)
const SOORT={akker:'veldleeuwerik, gele kwikstaart, graspieper (grauwe en blauwe kiekendief, velduil)',grasland:'veldleeuwerik, gele kwikstaart, graspieper (kievit)',dooradering:'zomertortel, kneu, graspieper, kleine karekiet, blauwborst (otter)'};

let plan={jaar:'2026',regio:0,p:{}};
try{const s=JSON.parse(localStorage.getItem(PLAN)||'null');if(s&&s.p) plan=Object.assign(plan,s)}catch(e){}
const bewaar=()=>{try{localStorage.setItem(PLAN,JSON.stringify(plan))}catch(e){}};
const fmt=(x,n=0)=>(+x||0).toLocaleString('nl-NL',{minimumFractionDigits:n,maximumFractionDigits:n});
const eur=x=>'\u20ac '+fmt(Math.round(x));
// Uitkomst eco-regeling voor het hele bedrijf: pt = punten per doel, waarde in euro, ha = alle hectares, r = regio (0 of 1)
function ecoUitkomst(pt,waarde,ha,r,jaar){
  const J=REGELS.jaren[jaar],perHa=pt.map(v=>ha?v/ha:0),som=perHa.reduce((a,b)=>a+b,0),gem=ha?waarde/ha:0,E=1e-9;
  const tekort=J.min[r].map((m,j)=>[DOELEN[j],m-perHa[j]]).filter(x=>x[1]>E);
  const punten=som>=REGELS.minTotaal-E&&!tekort.length;
  const niveau=J.niveaus?(J.niveaus.find(n=>gem>=n[1]-E)||null):null;
  return {perHa,som,gem,tekort,punten,niveau,premie:!punten?0:J.niveaus?(niveau?niveau[1]:0):Math.min(gem,J.maxPremie)};
}

// Ligging opvragen: GetFeatureInfo op een punt binnen het perceel
const inRing=(x,y,r)=>{let o=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)o=!o}return o};
const polys=g=>g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
const binnen=(g,x,y)=>polys(g).some(p=>inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h)));
function punt(g){
  const r=polys(g)[0]?.[0]||[];let a=0,cx=0,cy=0;
  for(let i=0;i<r.length-1;i++){const f=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];a+=f;cx+=(r[i][0]+r[i+1][0])*f;cy+=(r[i][1]+r[i+1][1])*f}
  if(a){cx/=3*a;cy/=3*a;if(binnen(g,cx,cy)) return L.latLng(cy,cx)}
  const xs=r.map(c=>c[0]),ys=r.map(c=>c[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  for(let i=1;i<10;i++)for(let j=1;j<10;j++){const x=x0+(x1-x0)*i/10,y=y0+(y1-y0)*j/10;if(binnen(g,x,y)) return L.latLng(y,x)}
  return L.latLng((y0+y1)/2,(x0+x1)/2);
}
async function gfi(url,laag,ll){
  if(!laag) return null;
  const p=map.options.crs.project(ll),m=60;
  const u=url+'?'+new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetFeatureInfo',layers:laag,query_layers:laag,styles:'',crs:'EPSG:3857',
    bbox:[p.x-m,p.y-m,p.x+m,p.y+m].join(','),width:101,height:101,i:50,j:50,info_format:'application/json',feature_count:10});
  try{const j=await (await KT.haal(u)).json();return j.features?.length?j.features.map(f=>f.properties||{}):false}catch(e){if(e.name==='TimeoutError') return null}
  // Sommige diensten (ArcGIS) geven geen JSON: probeer XML
  try{const r=await KT.haal(u.replace('info_format=application%2Fjson','info_format=text%2Fxml'));if(!r.ok) return null;const t=await r.text();
    if(/ServiceException/i.test(t)) return null;
    if(!/<FIELDS\b|featureMember|<gml:|<[a-z0-9_]+:[A-Za-z0-9_]+ [^>]*fid=/i.test(t)) return false;
    return [...t.matchAll(/agrarischNatuurType\s*(?:=\s*"|>)([^"<]*)/gi)].map(m=>({agrarischNatuurType:m[1]}))}catch(e){return null}
}
const laagVan=(id,re)=>{const d=KT.LAYERS.find(x=>x.id===id);if(!d||!d.subs?.length) return null;const s=re?d.subs.find(s=>re.test(s.name)):d.subs[0];return s?{url:d.url,naam:s.name}:null};
// Leefgebied (A11 open grasland, A12 open akkerland, A15 dooradering) uit de kenmerken van een zoekgebied: veld agrarischNatuurType (IMNa)
const leefgebieden=fs=>{
  const c=(fs||[]).flatMap(o=>Object.entries(o).filter(([k])=>/^agrarischnatuurtype$/i.test(k)).flatMap(([,v])=>String(v).match(/A1[125]/g)||[]));
  return c.length?{akker:c.includes('A12'),grasland:c.includes('A11'),dooradering:c.includes('A15')}:null};
const cache={};
async function ligging(p){
  if(cache[p.id]) return cache[p.id];
  const ll=punt(p.geometry);
  const q=(l)=>l?gfi(l.url,l.naam,ll):Promise.resolve(null);
  // Provincie via PDOK (bestuurlijke gebieden) op een punt binnen het perceel
  const pv=KT.provincie?await KT.provincie(ll):{id:null,naam:null},prov=pv.id;
  const pd=prov&&KT.LAYERS.find(x=>x.id===prov);
  if(pd?.klaar) try{await Promise.race([pd.klaar,new Promise(r=>setTimeout(r,15000))])}catch(e){}
  // Vaste namen voor Flevoland, Groningen en Fryslân (live gecontroleerd); andere provincies op naam en titel van de kaart
  const VAST={flv:{akker:/zoekgebied_akkerland/i,grasland:/zoekgebied_grasland/i,dooradering:/zoekgebied_dooradering/i,ambitie:/^gn_imna_natuur_ambitie$/i},
    gro:{akker:/^Natuurbeheerplan2026ZoekgebiedAgrarisch-A12/,grasland:/^Natuurbeheerplan2026ZoekgebiedAgrarisch-A11/,dooradering:/^Natuurbeheerplan2026ZoekgebiedAgrarisch-A15/,ambitie:/^Natuurbeheerplan2026BeheergebiedAmbitie$/},
    fry:{ambitie:/BeheergebiedAmbitie/,agrarisch:/AgrarischZoekGebied/}};
  const AGR=/zoek.?gebied.?agrar|agrarisch.?zoek|agrarisch natuurbeheer|(^|[_ ])agz|anlb.?(openstelling|zoek|leefgebied)|leefgebied|weidevogelgrasland|\bA1[125](\.\d+)?\b/i;
  const subVan=re=>{if(!pd?.subs?.length) return null;const i=KT.kiesSub?KT.kiesSub(pd.subs,re):pd.subs.findIndex(s=>re.test(s.name));return i>=0?{url:pd.url,naam:pd.subs[i].name}:null};
  const BRON=prov&&VAST[prov]?Object.fromEntries(Object.entries(VAST[prov]).map(([k,re])=>[k,laagVan(prov,re)])):prov?{
    ambitie:subVan(/ambitie/i),
    akker:subVan(new RegExp('(?=.*('+AGR.source+'))(?=.*(A12|akker))','i')),
    grasland:subVan(new RegExp('(?=.*('+AGR.source+'))(?=.*(A11|grasland))','i')),
    dooradering:subVan(new RegExp('(?=.*('+AGR.source+'))(?=.*(A15|dooradering))','i')),
    agrarisch:subVan(AGR)}:{};
  if(BRON.akker||BRON.grasland||BRON.dooradering) delete BRON.agrarisch;
  const nnnL=laagVan('nnn'),n2kL=laagVan('n2k');
  const rond=[[300,0],[-300,0],[0,300],[0,-300]].map(([dx,dy])=>{const c=map.options.crs.project(ll);return map.options.crs.unproject(L.point(c.x+dx,c.y+dy))});
  const pl=k=>BRON[k]?q(BRON[k]):Promise.resolve(null);
  const [akker,gras,door,agr,ambitie,nnn,n2k,...nnnRond]=await Promise.all([pl('akker'),pl('grasland'),pl('dooradering'),pl('agrarisch'),pl('ambitie'),
    q(nnnL),q(n2kL),...rond.map(r=>nnnL?gfi(nnnL.url,nnnL.naam,r):Promise.resolve(null))]);
  // Eén agrarisch zoekgebied (Fryslân, Overijssel, Gelderland, Utrecht, Zuid-Holland, Zeeland, Limburg): het leefgebied staat in de kenmerken.
  // Is het leefgebied niet leesbaar, dan is het onbekend en niet 'alles mag'.
  let zg=BRON.agrarisch?(agr===null?null:agr===false?{akker:false,grasland:false,dooradering:false}:leefgebieden(agr)):([akker,gras,door].some(v=>v!==null)?{akker,grasland:gras,dooradering:door}:null);
  // Aparte kaarten per leefgebied: ook daar gaan de kenmerken voor (Groningen geeft op elke kaart alle leefgebieden terug)
  if(!BRON.agrarisch&&zg){const l=leefgebieden([akker,gras,door].filter(Array.isArray).flat());if(l) Object.keys(zg).forEach(k=>{if(zg[k]!==null||l[k]) zg[k]=l[k]})}
  // Noord-Brabant: geen kaartdienst; ambitie en zoekgebied uit de download (brabant.js)
  let amb=ambitie;
  if(prov==='nb'&&KT.nb){const r=await KT.nb.op(ll);if(r.ok){const z=c=>r.zoek.includes(c)?c:false;zg={akker:z('A12'),grasland:z('A11'),dooradering:z('A15')};amb=r.ambitie?r.ambitie.naam:null;BRON.ambitie={naam:'Brabant ambitiekaart (download)'};BRON.agrarisch={naam:'Brabant zoekgebied agrarisch (download)'}}}
  const bronnen=Object.fromEntries(Object.entries(BRON).filter(([,v])=>v).map(([k,v])=>[k,v.naam]));
  const uit={zg,ambitie:amb,nnn,n2k,nnnNabij:nnnRond.some(Boolean),prov:pv.naam||null,provId:prov,bronnen,ll};
  // Een mislukte aanvraag niet onthouden: de volgende keer opnieuw proberen
  if(zg||!Object.values(BRON).some(Boolean)) cache[p.id]=uit;
  return uit;
}

// Toets per perceel. Kleur: g (past), o (kan, met voorwaarden), r (niet via deze route), n (onbekend).
function toets(b,lig){
  const t=[];
  if(!b.id) return t;
  if(b.lg){
    if(!lig.zg||lig.zg[b.lg]==null) t.push(['n','ANLb-leefgebied','Voor deze plek is het ANLb-zoekgebied niet in de tool bekend. Kijk in het natuurbeheerplan van de provincie of vraag het collectief.']);
    else if(lig.zg[b.lg]) t.push(['g','ANLb-leefgebied',`Ligt in het zoekgebied ${LG[b.lg]}. Agrarisch natuurbeheer (ANLb) via het collectief is hier mogelijk.`]);
    else t.push([b.eco?'o':'r','ANLb-leefgebied',`Ligt buiten het zoekgebied ${LG[b.lg]}. Geen ANLb-vergoeding${b.eco?', wel de eco-regeling':'; zoek een ander fonds (provincie, gemeente, waterschap, terreinbeheerder)'}.`]);
  }
  if(b.eco) t.push(['g','Eco-regeling (GLB)',`Telt als eco-activiteit "${ECO[b.eco].naam}".`]);
  if(b.nat){
    if(lig.nnn) t.push(['g','Natuurnetwerk (NNN)','Ligt in het NNN: omvorming naar natuur past bij de provinciale richting. Vraag naar de provinciale regeling voor functieverandering.']);
    else if(lig.ambitie) t.push(['g','Ambitiekaart','Op de ambitiekaart van het natuurbeheerplan staat hier een natuurambitie.']);
    else t.push(['o','Natuurnetwerk (NNN)',`Buiten het NNN${lig.nnnNabij?', wel binnen ca. 300 m ervan':''}: weinig kans op provinciale omvormingssubsidie. Een terreinbeheerder of gebiedsproces kan wel interesse hebben.`]);
  } else if(lig.nnn) t.push(['o','Natuurnetwerk (NNN)','Ligt in het NNN: hier geldt "nee, tenzij" en natuurbeheer (SNL) ligt meer voor de hand dan ANLb.']);
  if(lig.n2k) t.push(['o','Natura 2000','Ligt in een Natura 2000-gebied: wijzigingen in gebruik kunnen een vergunning vragen.']);
  if(b.noot) t.push(['i','Let op',b.noot]);
  return t;
}
const kleur=t=>{const k=t.filter(x=>x[0]!=='i').map(x=>x[0]);return k.includes('r')?'r':k.includes('o')?'o':k.includes('n')?'n':k.length?'g':''};
const KLEUR={g:['#2f8a3a','Past'],o:['#d08a00','Kan, met voorwaarden'],r:['#b3261e','Niet via deze route'],n:['#888','Onbekend'],i:['#5b6168','Let op']};
const stip=k=>k?`<span title="${KLEUR[k][1]}" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${KLEUR[k][0]};margin-right:6px;flex:none"></span>`:'';

ui.innerHTML=`<p class="s">Kies per perceel een beheertype. De tool toetst het aan het natuurbeheerplan, ANLb, de eco-regeling, het Natuurnetwerk en Natura 2000, en rekent het subsidiegat uit. Indicatief: check altijd bij RVO, provincie of collectief.</p>
<div class="rij"><label class="s" style="margin:0">Rekenjaar <select id="sjaar"><option value="2026">2026</option><option value="2027">GLB 2027 (nieuw)</option></select></label>
<label class="s" style="margin:0">Eco-regio <select id="sregio"><option value="0">Regio 1</option><option value="1">Regio 2</option></select></label></div>
<div id="slijst" style="margin-top:8px"></div><div id="stotaal"></div>`;
const $=id=>document.getElementById(id);
$('sjaar').value=plan.jaar;$('sregio').value=plan.regio;
$('sjaar').onchange=e=>{plan.jaar=e.target.value;bewaar();teken()};
$('sregio').onchange=e=>{plan.regio=+e.target.value;bewaar();teken()};

const opties=sel=>{let g='',h='';BEHEER.forEach(b=>{if(b.groep&&b.groep!==g){h+=(g?'</optgroup>':'')+`<optgroup label="${esc(b.groep)}">`;g=b.groep}h+=`<option value="${b.id}"${b.id===sel?' selected':''}>${esc(b.naam)}</option>`});return h+'</optgroup>'};
const veld=(i,k,lbl,val)=>`<label style="display:flex;justify-content:space-between;gap:6px;align-items:center;margin:3px 0">${lbl}<input type="number" data-i="${i}" data-k="${k}" value="${val??''}" step="10" style="width:90px;font-size:13px;padding:2px 4px"></label>`;

let open=new Set();
async function teken(){
  const per=KT.bedrijf.data.percelen;
  if(!per.length){$('slijst').innerHTML='<p class="s">Zet eerst percelen in "Mijn bedrijf".</p>';$('stotaal').innerHTML='';return}
  const ligs=await Promise.all(per.map(p=>plan.p[p.id]?.b?ligging(p):Promise.resolve(null)));
  const r=plan.regio,tot={ha:0,mha:0,pt:[0,0,0,0,0],waarde:0,gat:0,gatBekend:false,winst:[]};
  const html=per.map((p,i)=>{
    const s=plan.p[p.id]||{},b=B(s.b||''),lig=ligs[i];
    tot.ha+=p.ha;
    const ha=Math.min(p.ha,s.ha>0?+s.ha:p.ha);
    const t=b.id&&lig?toets(b,lig):[],k=kleur(t);
    let eco='';
    if(b.eco){const e=ECO[b.eco];e.p.forEach((v,j)=>tot.pt[j]+=v*ha);const w=REGELS.jaren[plan.jaar].waarde[b.eco][r];tot.waarde+=w*ha;
      eco=`<p style="margin:6px 0 2px"><b>Eco-punten</b> (${fmt(ha,2)} ha): ${e.p.map((v,j)=>`${DOELEN[j]} ${fmt(v*ha,1)}`).join(' · ')}</p>`+
        `<p class="s" style="margin:0">Waarde: ${eur(w*ha)} (${eur(w)}/ha, RVO ${plan.jaar}). Telt mee voor het gemiddelde van het hele bedrijf; het is niet het uitbetaalde bedrag.</p>`}
    if(b.id) tot.mha+=ha;
    let gat='';
    if(b.id){
      const d=(+s.nu||0)-(+s.nieuw||0)-(+s.anlb||0)-(+s.ecoP||0),bekend=s.nu!==undefined&&s.nu!==''&&s.nieuw!==undefined&&s.nieuw!=='';
      if(bekend){tot.gat+=d*ha;tot.gatBekend=true}
      gat=`<details data-id="${esc(p.id)}" class="sgat" style="margin-top:6px"${open.has(p.id)?' open':''}><summary style="cursor:pointer"><b>Subsidiegat</b>${bekend?`: ${d>0?eur(d*ha)+' tekort':'geen tekort'} per jaar`:' (vul saldi in)'}</summary>
        ${veld(i,'nu','Saldo huidig gebruik (\u20ac/ha)',s.nu)}${veld(i,'nieuw','Saldo met nieuw beheer (\u20ac/ha)',s.nieuw)}${veld(i,'anlb','ANLb-vergoeding (\u20ac/ha, collectief)',s.anlb)}${veld(i,'ecoP','Eco-premie toegerekend (\u20ac/ha)',s.ecoP)}
        <p class="s" style="margin:4px 0 0">Tekort = (saldo nu \u2212 saldo nieuw \u2212 ANLb \u2212 eco-premie) \u00d7 ${fmt(ha,2)} ha. Standaardsaldi per gewas: KWIN-AGV (WUR). ANLb-bedragen: vraag het collectief.</p></details>`;
      if(lig){
        const w=[];
        if(b.lg&&lig.zg?.[b.lg]) w.push(`leefgebied ${LG[b.lg]}${lig.prov==="Flevoland"?" ("+SOORT[b.lg]+")":""}`);
        if((b.nat||b.lg)&&(lig.nnn||lig.nnnNabij)) w.push(lig.nnn?'ligt in het Natuurnetwerk':'buffer en verbinding met het Natuurnetwerk (binnen ca. 300 m)');
        if(lig.n2k&&b.id) w.push('ligt in Natura 2000');
        if(w.length) tot.winst.push(`${esc(p.naam||p.gewas||'Perceel '+(i+1))}: ${esc(w.join('; '))}`);
      }
    }
    const kop=`${stip(k)}<b style="flex:1">${esc(p.naam||p.gewas||'Perceel '+(i+1))}</b><span class="s" style="margin:0">${fmt(p.ha,2)} ha</span>`;
    return `<div class="lay" style="font-size:13px"><div style="display:flex;align-items:center;gap:4px">${kop}</div>
      <select data-i="${i}" class="sbeh" style="width:100%;margin-top:4px;font-size:13px">${opties(b.id)}</select>
      ${b.id?`<label style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:4px">Oppervlakte maatregel (ha)<input type="number" data-i="${i}" data-k="ha" value="${(+ha).toFixed(2)}" min="0" max="${p.ha}" step="0.01" style="width:90px;font-size:13px;padding:2px 4px"></label>`:''}
      ${b.id&&!lig?'<p class="s" style="margin:4px 0 0">Ligging opvragen...</p>':''}
      ${t.length?`<ul style="list-style:none;padding:0;margin:6px 0 0">${t.map(([c,n,x])=>`<li style="display:flex;gap:2px;margin-bottom:4px">${stip(c)}<span><b>${esc(n)}.</b> ${esc(x)}</span></li>`).join('')}</ul>`:''}
      ${eco}${gat}</div>`;
  }).join('');
  $('slijst').innerHTML=html;
  $('slijst').querySelectorAll('.sbeh').forEach(el=>el.onchange=()=>{const p=per[+el.dataset.i];plan.p[p.id]={...(plan.p[p.id]||{}),b:el.value};bewaar();teken()});
  $('slijst').querySelectorAll('input[data-k]').forEach(el=>el.onchange=()=>{const p=per[+el.dataset.i];plan.p[p.id]={...(plan.p[p.id]||{}),[el.dataset.k]:el.value};bewaar();teken()});
  $('slijst').querySelectorAll('details.sgat').forEach(el=>el.ontoggle=()=>{el.open?open.add(el.dataset.id):open.delete(el.dataset.id)});
  // Totaal bedrijf
  const u=ecoUitkomst(tot.pt,tot.waarde,tot.ha,r,plan.jaar),J=REGELS.jaren[plan.jaar],perHa=u.perHa;
  const mist=u.tekort.map(([d,x])=>`${d.toLowerCase()} ${fmt(Math.ceil(x*100)/100,2)}`).join(', ');
  const jaar=`<p style="margin:4px 0"><b>Eco-regeling ${plan.jaar}:</b> ${stip(u.punten?'g':'o')}${fmt(u.som,1)} van minimaal ${REGELS.minTotaal} punten per ha${u.punten?', en genoeg op elk doel':mist?`. Nog tekort per ha: ${mist}`:''}.</p>
    <p style="margin:4px 0">Gemiddelde waarde: <b>${eur(u.gem)}/ha</b>. `+(!u.punten?'Zonder genoeg punten is er geen premie. ':plan.jaar==='2026'?(u.niveau?`Dat is niveau ${u.niveau[0]}: ${eur(u.premie)}/ha, samen ca. ${eur(u.premie*tot.ha)}. `:'Dat is te weinig voor brons (\u20ac 60/ha). '):`Premie ca. ${eur(u.premie)}/ha (gepland bedrag, maximaal ${eur(J.maxPremie)}), samen ca. ${eur(u.premie*tot.ha)}; lager als het landelijke budget op is. `)+`Alleen de maatregelen in dit plan tellen hier mee; andere eco-activiteiten van je bedrijf komen er nog bij.</p>`;
  $('stotaal').innerHTML=`<div class="lg" style="border-top:1px solid var(--line)"><h3>Totaal bedrijf</h3>
    <p style="margin:4px 0">${fmt(tot.mha,2)} van ${fmt(tot.ha,2)} ha in beheer (${fmt(tot.ha?100*tot.mha/tot.ha:0,1)}%).</p>
    <p style="margin:4px 0"><b>Eco-punten per ha bedrijf:</b> ${perHa.map((v,j)=>`${DOELEN[j]} ${fmt(v,2)}`).join(' · ')}</p>${jaar}
    <p style="margin:4px 0"><b>Subsidiegat:</b> ${tot.gatBekend?(tot.gat>0?eur(tot.gat)+' per jaar te dekken uit andere bronnen (provincie, terreinbeheerder, gebiedsfonds, ketenpremie)':'geen tekort op de ingevulde percelen'):'vul bij een perceel de saldi in'}.</p>
    <p style="margin:8px 0 2px"><b>Wat wint de terreinbeheerder?</b></p>${tot.winst.length?`<ul style="margin:0;padding-left:18px">${tot.winst.map(w=>`<li>${w}</li>`).join('')}</ul>`:'<p class="s" style="margin:0">Nog geen maatregelen die aansluiten op leefgebied, Natuurnetwerk of Natura 2000.</p>'}
    <p class="s" style="margin:8px 0 0">Bronnen: natuurbeheerplannen 2026 en 2027 van Flevoland, Fryslân, Groningen, Overijssel, Gelderland, Utrecht, Noord-Holland, Zuid-Holland, Zeeland, Limburg en Noord-Brabant (Drenthe is niet open) (doelsoorten: Flevoland), <a href="${J.url}" target="_blank" rel="noopener">${J.bron}</a>, PDOK (provinciegrenzen, NNN, Natura 2000).</p></div>`;
}
document.addEventListener('nnl-bedrijf',()=>{clearTimeout(teken.t);teken.t=setTimeout(teken,300)});
// Wacht tot de kaartlagen hun sublagen kennen (nodig voor de ligging)
let n=0;const start=()=>{const ok=['nnn','n2k','flv'].every(id=>KT.LAYERS.find(d=>d.id===id)?.subs?.length);if(ok||n++>40) teken(); else setTimeout(start,250)};start();
KT.simulatie={teken,ecoUitkomst,plan:()=>plan,ECO,BEHEER,ligging,punt,gfi,laagVan,zet:(id,b)=>{plan.p[id]={...(plan.p[id]||{}),b};bewaar();teken()},LG,SOORT};
}
