// Simulatie beheer (GAC): per perceel een maatregel kiezen en toetsen aan de Spaanse eco-regelingen (PEPAC),
// de Catalaanse agromilieumaatregelen, brandpreventie-begrazing, Natura 2000/PEIN en koolstof. Indicatief.
{
const KT=window.KT,map=KT.map,esc=KT.esc,USO=KT.USO||{};
const ui=document.getElementById('simulatie');
const PLAN='gac-plan';
// Eco-regelingen (ecorregímenes) PEPAC Spanje, definitieve bedragen 2025 (FEGA), schiereiland, euro per ha.
// t1 tot de drempel (ha per bedrijf per praktijk), daarboven t2. plu = toeslag meerjarig (+25 euro/ha).
const ECO={
  pastMed:{naam:'Extensieve begrazing, mediterrane weiden (P1)',t1:35.926,t2:27.27,drempel:95},
  pastHum:{naam:'Extensieve begrazing, vochtige weiden (P1)',t1:54.543,t2:43.64,drempel:65},
  rotSec:{naam:'Rotatie met vlinderbloemigen / directzaai, droge akker (P3/P4)',t1:44.32,t2:31.024,drempel:70,plu:25},
  rotReg:{naam:'Rotatie met vlinderbloemigen / directzaai, beregend (P3/P4)',t1:141.98,t2:99.386,drempel:25,plu:25},
  cubLlano:{naam:'Bodembedekking houtige teelten, vlak (P6/P7)',t1:59.12,t2:41.384,drempel:15,plu:25},
  cubMedia:{naam:'Bodembedekking houtige teelten, matige helling (P6/P7)',t1:110.56,t2:77.392,drempel:15,plu:25},
  cubAlta:{naam:'Bodembedekking houtige teelten, steil of terrassen (P6/P7)',t1:160.39,t2:112.273,drempel:15,plu:25},
  biodiv:{naam:'Ruimte voor biodiversiteit (P5)',t1:48.111,t2:48.111,drempel:1e9},
};
// Agromilieu- en andere steun in Catalonië (PEPAC 2023-2027, interventiefiches Generalitat; indicatief, check de jaarlijkse DUN-oproep).
const AGRO={
  prats:{naam:'Pastures sostenibles (hooiland, prats de dall)',eur:166},
  avifauna:{naam:'Bescherming steppevogels in graan (ZEPA)',eur:66},
  guaret:{naam:'Vogelbraak in ZEPA (guaret)',eur:308},
  conreusH:{naam:'Conreus sostenibles, akkerbouw',eur:99.2},
  conreusL:{naam:'Conreus sostenibles, houtige teelten',eur:138.4},
  ecoPast:{naam:'Biologische productie, weiden (instandhouding)',eur:98.7},
  ecoConv:{naam:'Omschakeling biologisch, droge akkerbouw',eur:218.4},
  brand:{naam:'Begrazing strategische brandzones (Generalitat, silvopasturisme)',eur:150,schatting:true},
};
const PAST=['PS','PR','PA'],AKK=['TA','TH'],HOUT=['VI','OV','FY','FS','FF','CI','VO','FL','OF','VF','FV','OC','CV'],BOS=['FO','MT'];
// Maatregelen. uso = SIGPAC-gebruik waar het past; eco = eco-regeling; agro = Catalaanse steun; brand/kool = baten voor gebied.
const BEHEER=[
  {id:'',naam:'Huidig gebruik (geen maatregel)'},
  {id:'begrazing',groep:'Weide en begrazing',naam:'Extensieve begrazing van weide',uso:PAST,eco:'past',brand:true,
   noot:'De eco-regeling vraagt een minimum aantal dagen begrazing met eigen vee en een veebezetting binnen de grenzen van de regio. Per ha telt maar één eco-praktijk.'},
  {id:'hooiland',groep:'Weide en begrazing',naam:'Hooiland: maaien na de bloei (prats de dall)',uso:['PS','PR'],eco:'past',agro:'prats',
   noot:'Pastures sostenibles: minstens één maaibeurt per jaar na de bloei, 20% laten uitzaaien, geen bestrijdingsmiddelen op de randen, naweiden tot 1,2 UBM/ha. Vooral voor (berg)hooilanden; de hoogte uit SIGPAC bepaalt of het perceel meedoet.'},
  {id:'silvo',groep:'Weide en begrazing',naam:'Begrazing van bos en struweel tegen brand',uso:[...BOS,'PR','PA'],eco:'pastBos',agro:'brand',brand:true,kool:'behoud',
   noot:'De Generalitat betaalt kuddes die strategische brandzones begrazen (ca. 300.000 euro voor 52 kuddes en 1.500 tot 2.000 ha in 2023; nieuwe ronde 840.000 euro voor vier jaar). Het bedrag per ha is een schatting. Producten kunnen het label Ramats de Foc krijgen.'},
  {id:'mozaiek',groep:'Weide en begrazing',naam:'Struweel openmaken tot weide (mozaïek, brandgang)',uso:[...BOS,'PR'],brand:true,
   noot:'Geen vast bedrag per ha. Eenmalige kosten via bosinvesteringen van de Generalitat (paquet forestal), de gemeente of een gebiedsproject. Daarna kan begrazing de plek open houden. Kap kan een vergunning vragen.'},
  {id:'rotatie',groep:'Akker',naam:'Rotatie met vlinderbloemigen of directzaai',uso:AKK,eco:'rot',
   noot:'Meerjarige directzaai geeft 25 euro/ha extra. In ZEPA-gebieden met steppevogels kan ook de vogelmaatregel.'},
  {id:'vogelgraan',groep:'Akker',naam:'Vogelvriendelijk graan (later oogsten, stoppel laten staan)',uso:AKK,eco:'rot',agro:'avifauna',n2kNodig:true,
   noot:'Alleen in de afgebakende ZEPA-gebieden voor steppevogels (vooral het westen van Catalonië). Dit bedrag is voor het oosten.'},
  {id:'braak',groep:'Akker',naam:'Braak of bloemrijke rand (biodiversiteit)',uso:[...AKK,...HOUT],eco:'biodiv',
   noot:'Eco-regeling: een deel van het bouwland (ca. 7%) of de houtige teelt (ca. 4%) bovenop de verplichting niet productief. Het bedrag geldt per ha van het perceel. In een ZEPA kan vogelbraak (guaret) meer opleveren.'},
  {id:'duurzaam',groep:'Akker',naam:'Duurzame teelt (geïntegreerd, organische mest)',uso:[...AKK,...HOUT],agro:'conreus',
   noot:'Conreus sostenibles: certificering geïntegreerde productie (CCPI) en minstens 20% van de stikstof uit organische mest.'},
  {id:'cobertes',groep:'Wijngaard, olijf, fruit',naam:'Vaste bodembedekking tussen de rijen',uso:HOUT,eco:'cub',
   noot:'Het bedrag hangt af van de helling: vlak (tot ca. 5%), matig (5 tot 10%) of steil en terrassen (meer dan 10%). De tool gebruikt de helling uit SIGPAC.'},
  {id:'bio',groep:'Biologisch',naam:'Biologische productie (CCPAE)',agro:'bio',
   noot:'Bedrag hangt af van teelt en fase (omschakeling of instandhouding): van ca. 99 euro/ha voor weiden tot 630 euro/ha voor groente en fruit. Veehouders krijgen op weiden en akkerbouw een toeslag.'},
  {id:'bos',groep:'Bos en natuur',naam:'Bos laten ontwikkelen of herbebossen (koolstof)',kool:'opbouw',
   noot:'Geen GLB-premie. Inkomsten kunnen komen uit een koolstofproject in het Spaanse register (Registro de huella de carbono, absorptieprojecten van MITECO) of vrijwillige credits. Let op het brandrisico van dicht, jong bos.'},
  {id:'natuur',groep:'Bos en natuur',naam:'Natuurbeheer zonder productie',
   noot:'Geen vaste vergoeding. Mogelijk via afspraken met de beheerder van het natuurgebied, LIFE-projecten of een custòdia-overeenkomst (natuurbeheercontract met een stichting).'},
];
[ECO,AGRO].forEach(o=>Object.values(o).forEach(x=>x.naam=T(x.naam)));
BEHEER.forEach(b=>{b.naam=T(b.naam);if(b.groep)b.groep=T(b.groep);if(b.noot)b.noot=T(b.noot)});
const B=id=>BEHEER.find(b=>b.id===id)||BEHEER[0];
let plan={weide:'med',plu:false,p:{},ras:'',ubm:''};
try{const s=JSON.parse(localStorage.getItem(PLAN)||'null');if(s&&s.p) plan=Object.assign(plan,s)}catch(e){}
const bewaar=()=>{try{localStorage.setItem(PLAN,JSON.stringify(plan))}catch(e){}};
const fmt=(x,n=0)=>(+x||0).toLocaleString(KT.LOC,{minimumFractionDigits:n,maximumFractionDigits:n});
const eur=x=>{const n=fmt(Math.round(x)),t=GAC_I18N.taal;return t==='nl'?'\u20ac '+n:t==='en'?'\u20ac'+n:n+' \u20ac'};
// Autochtone rassen (euro per UBM per jaar; PEPAC Catalonië)
const RAS={albera:['Vaca de l\'Albera',400],pallaresa:['Vaca Pallaresa',400],ase:['Ase Català (ezel)',400],bruna:['Vaca Bruna dels Pirineus',81],ander:['Ander autochtoon ras (81 tot 400)',150]};

// Ligging: GetFeatureInfo op een punt binnen het perceel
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
const L_=id=>KT.LAYERS.find(d=>d.id===id);
async function vraag(id,laag,ll){
  const d=L_(id);if(!d) return null;
  const p=map.options.crs.project(ll),m=40;
  try{return (await KT.gfi(d,laag,{bbox:[p.x-m,p.y-m,p.x+m,p.y+m].join(','),w:81,h:81,i:40,j:40,ll}))[0]||false}catch(e){return null}
}
const laagVan=(id,re)=>{const d=L_(id);if(!d) return null;const s=re?d.subs.find(s=>re.test(s.name)):d.subs[0];return s?{d,url:d.url,naam:s.name}:null};
const cache={};
async function ligging(p){
  if(cache[p.id]) return cache[p.id];
  const ll=punt(p.geometry);
  const [n2k,pein,lcs,bb]=await Promise.all([vraag('n2k','PS.ProtectedSite',ll),vraag('pein','PS.ProtectedSite',ll),p.uso?Promise.resolve(null):vraag('lcs','LC.LandCoverSurfaces',ll),vraag('bb','AM.ForestManagementArea',ll)]);
  const codes=n2k&&window.GAC_N2K?window.GAC_N2K.codes([n2k]):[];
  let uso=p.uso||'';
  if(!uso&&lcs){const t=Object.values(lcs).join(' ');const m=/\b(TA|TH|PS|PR|PA|FO|MT|VI|OV|FY|FS|FF|CI|VO|FL|IM|ZU|CA|AG|ED)\b/.exec(t);if(m) uso=m[1]}
  return cache[p.id]={n2k:n2k===null?null:!!n2k,codes,pein:pein===null?null:!!pein,bb:!!bb,uso,usoBron:p.uso?'SIGPAC':uso?'kaart':'',helling:p.helling!==''&&p.helling!=null?+p.helling:null,regadio:+p.regadio||0,hoogte:p.hoogte,ll};
}
function ecoVan(b,lig){
  if(!b.eco) return null;
  if(b.eco==='past') return plan.weide==='hum'?'pastHum':'pastMed';
  if(b.eco==='pastBos') return PAST.includes(lig.uso)?(plan.weide==='hum'?'pastHum':'pastMed'):null;
  if(b.eco==='rot') return lig.regadio>0?'rotReg':'rotSec';
  if(b.eco==='cub'){const h=lig.helling;return h==null?'cubLlano':h>10?'cubAlta':h>5?'cubMedia':'cubLlano'}
  return b.eco;
}
function agroVan(b,lig){
  if(b.agro==='conreus') return HOUT.includes(lig.uso)?'conreusL':'conreusH';
  if(b.agro==='bio') return PAST.includes(lig.uso)?'ecoPast':AKK.includes(lig.uso)?'ecoConv':null;
  return b.agro||null;
}
// Toets: g past, o kan met voorwaarden, r niet via deze route, n onbekend, i let op
function toets(b,lig){
  const t=[];if(!b.id) return t;
  const u=lig.uso,un=u?(USO[u]||u)+' ('+u+')':'';
  if(b.uso){
    if(!u) t.push(['n',T('Gebruik'),T('Het SIGPAC-gebruik van dit perceel is niet bekend (ingetekend). Klik het perceel aan in SIGPAC om te toetsen.')]);
    else if(b.uso.includes(u)) t.push(['g',T('Gebruik'),T('Past bij het SIGPAC-gebruik {0}.',un+(lig.usoBron==='kaart'?' '+T('(afgeleid uit de landgebruikkaart)'):''))]);
    else t.push(['r',T('Gebruik'),T('Het SIGPAC-gebruik is {0}. Deze maatregel is bedoeld voor {1}. Het gebruik in SIGPAC laten wijzigen kan, maar vraagt een aanvraag.',un,b.uso.slice(0,6).map(x=>USO[x]||x).join(', ').toLowerCase())]);
  }
  const e=ecoVan(b,lig);
  if(e) t.push(['g',T('Eco-regeling (PEPAC)'),T('Telt als "{0}": {1}/ha tot {2} (bedragen 2025).',ECO[e].naam,eur(ECO[e].t1),ECO[e].drempel<1e8?T('{0} ha per bedrijf, daarboven {1}/ha',ECO[e].drempel,eur(ECO[e].t2)):T('elke ha'))]);
  else if(b.eco==='pastBos') t.push(['o',T('Eco-regeling (PEPAC)'),T('Bos en struweel (FO, MT) tellen niet mee voor de eco-regeling begrazing; struweelweide en weide met bomen (PR, PA) wel.')]);
  const a=agroVan(b,lig);
  if(a) t.push([AGRO[a].schatting?'o':'g',T('Steun Generalitat'),T(AGRO[a].schatting?'{0}: ca. {1}/ha per jaar (schatting, geen vast tarief).':'{0}: {1}/ha per jaar.',AGRO[a].naam,eur(AGRO[a].eur))]);
  else if(b.agro==='bio') t.push(['n',T('Steun Generalitat'),T('Bedrag biologisch hangt af van teelt en fase; zie de DUN-oproep.')]);
  if(b.n2kNodig&&lig.n2k===false) t.push(['r','ZEPA',T('Buiten Natura 2000: de vogelmaatregel geldt alleen in de afgebakende ZEPA-gebieden.')]);
  if(b.id==='cobertes'&&lig.helling==null) t.push(['n',T('Helling'),T('Helling onbekend: de tool rekent met het tarief voor vlakke percelen.')]);
  if(lig.n2k){
    const nm=lig.codes.map(c=>(window.GAC_N2K?.N2K[c]?.naam||'')+' '+c).join(', ').trim();
    const goed=b.brand||['hooiland','braak','vogelgraan','natuur'].includes(b.id);
    t.push([goed?'g':'o','Natura 2000',T('Ligt in Natura 2000')+(nm?' ('+nm+')':'')+'. '+T(goed?'Extensieve begrazing, maaien en open mozaïek passen bij de doelen (open habitats, roofvogels en aaseters).':'Gebruik moet passen bij de instandhoudingsdoelen; grote ingrepen vragen een beoordeling.')]);
  } else if(lig.pein) t.push(['o','PEIN',T('Ligt in een Catalaans beschermd gebied (PEIN): eigen regels voor bouwen en landgebruik.')]);
  if(b.id==='mozaiek'&&(lig.n2k||lig.pein||lig.bb)) t.push(['o',T('Vergunning'),T('Struweel of bos kappen in een beschermd gebied of beheerd bos vraagt overleg met de Generalitat (Agents Rurals, beheerder).')]);
  if(b.noot) t.push(['i',T('Let op'),b.noot]);
  return t;
}
const kleur=t=>{const k=t.filter(x=>x[0]!=='i').map(x=>x[0]);return k.includes('r')?'r':k.includes('o')?'o':k.includes('n')?'n':k.length?'g':''};
const KLEUR={g:['#2f8a3a','Past'],o:['#d08a00','Kan, met voorwaarden'],r:['#b3261e','Niet via deze route'],n:['#888','Onbekend'],i:['#5b6168','Let op']};
Object.values(KLEUR).forEach(k=>k[1]=T(k[1]));
const stip=k=>k?`<span title="${KLEUR[k][1]}" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${KLEUR[k][0]};margin-right:6px;flex:none"></span>`:'';

ui.innerHTML=`<p class="s">${T('Kies per perceel een maatregel. De tool toetst het aan het SIGPAC-gebruik, de Spaanse eco-regelingen (PEPAC), de steun van de Generalitat, Natura 2000 en PEIN, en rekent de premies en het inkomensgat uit. Indicatief: check de jaarlijkse DUN-oproep of vraag een adviesbureau (oficina comarcal).')}</p>
<div class="rij" style="flex-wrap:wrap"><label class="s" style="margin:0">${T('Type weide')} <select id="sweide"><option value="med">${T('Mediterraan (standaard)')}</option><option value="hum">${T('Vochtig (Pyreneeën, noordzijde)')}</option></select></label>
<label class="s" style="margin:0"><input type="checkbox" id="splu"> ${T('Meerjarig (+25 euro/ha)')}</label></div>
<div id="slijst" style="margin-top:8px"></div><div id="sras"></div><div id="stotaal"></div>`;
const $=id=>document.getElementById(id);
$('sweide').value=plan.weide;$('splu').checked=!!plan.plu;
$('sweide').onchange=e=>{plan.weide=e.target.value;bewaar();teken()};
$('splu').onchange=e=>{plan.plu=e.target.checked;bewaar();teken()};
const opties=sel=>{let g='',h='';BEHEER.forEach(b=>{if(b.groep&&b.groep!==g){h+=(g?'</optgroup>':'')+`<optgroup label="${esc(b.groep)}">`;g=b.groep}h+=`<option value="${b.id}"${b.id===sel?' selected':''}>${esc(b.naam)}</option>`});return h+'</optgroup>'};
const veld=(i,k,lbl,val)=>`<label style="display:flex;justify-content:space-between;gap:6px;align-items:center;margin:3px 0">${lbl}<input type="number" data-i="${i}" data-k="${k}" value="${val??''}" step="10" style="width:90px;font-size:13px;padding:2px 4px"></label>`;
const pnaam=(p,i)=>p.naam||(p.uso?(USO[p.uso]||p.uso):'')||T('Perceel')+' '+(i+1);
let open=new Set();
async function teken(){
  const per=KT.bedrijf.data.percelen;
  if(!per.length){$('slijst').innerHTML='<p class="s">'+T('Zet eerst percelen in "Mijn bedrijf".')+'</p>';$('stotaal').innerHTML='';$('sras').innerHTML='';return}
  const ligs=await Promise.all(per.map(p=>plan.p[p.id]?.b?ligging(p):Promise.resolve(null)));
  const tot={ha:0,mha:0,ecoHa:{},agro:0,gat:0,gatBekend:false,winst:[],brandHa:0,n2kHa:0,koolHa:0,regels:[]};
  const html=per.map((p,i)=>{
    const s=plan.p[p.id]||{},b=B(s.b||''),lig=ligs[i];
    tot.ha+=p.ha;
    const ha=Math.min(p.ha,s.ha>0?+s.ha:p.ha);
    const t=b.id&&lig?toets(b,lig):[],k=kleur(t);
    let geld='',perHa=0;
    if(b.id&&lig){
      tot.mha+=ha;
      const usoOk=!b.uso||!lig.uso||b.uso.includes(lig.uso);
      const e=usoOk?ecoVan(b,lig):null,a=usoOk?agroVan(b,lig):null;
      const r=[];
      if(e){tot.ecoHa[e]=(tot.ecoHa[e]||0)+ha;const v=ECO[e].t1+(plan.plu&&ECO[e].plu?ECO[e].plu:0);perHa+=v;r.push(T('eco-regeling')+' '+eur(v*ha))}
      if(a&&!(b.n2kNodig&&lig.n2k===false)){tot.agro+=AGRO[a].eur*ha;perHa+=AGRO[a].eur;r.push('Generalitat '+(AGRO[a].schatting?T('ca.')+' ':'')+eur(AGRO[a].eur*ha))}
      if(r.length) geld=`<p style="margin:6px 0 2px"><b>${T('Premies per jaar')}</b> (${fmt(ha,2)} ha): ${r.join(' + ')}</p>`;
      else if(usoOk) geld='<p class="s" style="margin:6px 0 2px">'+T('Geen vaste premie per ha voor deze maatregel (zie Let op).')+'</p>';
      const d=(+s.nu||0)-(+s.nieuw||0)-perHa-(+s.ander||0),bekend=s.nu!==undefined&&s.nu!==''&&s.nieuw!==undefined&&s.nieuw!=='';
      if(bekend){tot.gat+=d*ha;tot.gatBekend=true}
      geld+=`<details data-id="${esc(p.id)}" class="sgat" style="margin-top:6px"${open.has(p.id)?' open':''}><summary style="cursor:pointer"><b>${T('Inkomensgat')}</b>${bekend?': '+(d>0?T('{0} tekort per jaar',eur(d*ha)):T('geen tekort per jaar')):' '+T('(vul saldi in)')}</summary>
        ${veld(i,'nu',T('Saldo huidig gebruik (\u20ac/ha)'),s.nu)}${veld(i,'nieuw',T('Saldo met nieuw beheer (\u20ac/ha)'),s.nieuw)}${veld(i,'ander',T('Andere vergoeding (\u20ac/ha, bv. project, koolstof)'),s.ander)}
        <p class="s" style="margin:4px 0 0">${T('Tekort = (saldo nu \u2212 saldo nieuw \u2212 premies {0}/ha \u2212 andere vergoeding) \u00d7 {1} ha. Saldi per teelt: resultaten van de Xarxa Comptable Agrària de Catalunya (DACC) of de RECAN van het ministerie.',eur(perHa),fmt(ha,2))}</p></details>`;
      const w=[];
      if(b.brand){tot.brandHa+=ha;w.push(T('minder brandstof en een open mozaïek (brandpreventie)'))}
      if(lig.n2k){tot.n2kHa+=ha;w.push(T('draagt bij aan Natura 2000-doelen')+(lig.codes.length?' ('+lig.codes.join(', ')+')':''))}
      if(b.kool){tot.koolHa+=ha;w.push(T(b.kool==='opbouw'?'koolstofopbouw in bos':'koolstof blijft beter behouden doordat het risico op brand daalt'))}
      if(['hooiland','braak','vogelgraan'].includes(b.id)) w.push(T('bloemen, insecten en akkervogels'));
      if(w.length) tot.winst.push(`${esc(pnaam(p,i))}: ${esc(w.join('; '))}`);
    }
    const kop=`${stip(k)}<b style="flex:1">${esc(pnaam(p,i))}</b><span class="s" style="margin:0">${fmt(p.ha,2)} ha</span>`;
    return `<div class="lay" style="font-size:13px"><div style="display:flex;align-items:center;gap:4px">${kop}</div>
      <select data-i="${i}" class="sbeh" style="width:100%;margin-top:4px;font-size:13px">${opties(b.id)}</select>
      ${b.id?`<label style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:4px">${T('Oppervlakte maatregel (ha)')}<input type="number" data-i="${i}" data-k="ha" value="${(+ha).toFixed(2)}" min="0" max="${p.ha}" step="0.01" style="width:90px;font-size:13px;padding:2px 4px"></label>`:''}
      ${b.id&&!lig?'<p class="s" style="margin:4px 0 0">'+T('Ligging opvragen...')+'</p>':''}
      ${t.length?`<ul style="list-style:none;padding:0;margin:6px 0 0">${t.map(([c,n,x])=>`<li style="display:flex;gap:2px;margin-bottom:4px">${stip(c)}<span><b>${esc(n)}.</b> ${esc(x)}</span></li>`).join('')}</ul>`:''}
      ${geld}</div>`;
  }).join('');
  $('slijst').innerHTML=html;
  $('slijst').querySelectorAll('.sbeh').forEach(el=>el.onchange=()=>{const p=per[+el.dataset.i];plan.p[p.id]={...(plan.p[p.id]||{}),b:el.value};bewaar();teken()});
  $('slijst').querySelectorAll('input[data-k]').forEach(el=>el.onchange=()=>{const p=per[+el.dataset.i];plan.p[p.id]={...(plan.p[p.id]||{}),[el.dataset.k]:el.value};bewaar();teken()});
  $('slijst').querySelectorAll('details.sgat').forEach(el=>el.ontoggle=()=>{el.open?open.add(el.dataset.id):open.delete(el.dataset.id)});
  // Autochtone rassen (per dier, niet per ha)
  $('sras').innerHTML=`<div class="lay" style="font-size:13px"><b>${T('Autochtoon ras in de kudde?')}</b>
    <div class="rij" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px"><select id="sras1" style="font-size:13px"><option value="">${T('Geen')}</option>${Object.entries(RAS).map(([k,[n,v]])=>`<option value="${k}"${plan.ras===k?' selected':''}>${esc(T(n))} (${eur(v)}/${T('UBM')})</option>`).join('')}</select>
    <label>${T('UBM')} <input type="number" id="subm" value="${esc(plan.ubm||'')}" min="0" step="1" style="width:70px;font-size:13px;padding:2px 4px"></label></div>
    <p class="s" style="margin:4px 0 0">${T("Steun voor bedreigde rassen die weiden en in het stamboek staan. De Vaca de l'Albera is het runderras van de Albera, naast de Muga-vallei. UBM = grootvee-eenheid.")}</p></div>`;
  $('sras1').onchange=e=>{plan.ras=e.target.value;bewaar();teken()};$('subm').onchange=e=>{plan.ubm=e.target.value;bewaar();teken()};
  const ras=plan.ras&&+plan.ubm>0?RAS[plan.ras][1]*+plan.ubm:0;
  // Totaal: eco-regeling degressief per praktijk
  let eco=0;const ecoR=[];
  for(const [k,h] of Object.entries(tot.ecoHa)){const E=ECO[k],plu=plan.plu&&E.plu?E.plu:0,v=Math.min(h,E.drempel)*(E.t1+plu)+Math.max(0,h-E.drempel)*(E.t2+plu);eco+=v;ecoR.push(`${E.naam}: ${fmt(h,2)} ha, ${eur(v)}`)}
  const som=eco+tot.agro+ras;
  $('stotaal').innerHTML=`<div class="lg" style="border-top:1px solid var(--line)"><h3>${T('Totaal bedrijf')}</h3>
    <p style="margin:4px 0">${T('{0} van {1} ha met een maatregel ({2}%).',fmt(tot.mha,2),fmt(tot.ha,2),fmt(tot.ha?100*tot.mha/tot.ha:0,1))}</p>
    <p style="margin:4px 0"><b>${T('Eco-regelingen:')}</b> ${ecoR.length?T('{0} per jaar',eur(eco)):T('geen')}</p>${ecoR.length?`<ul style="margin:0 0 4px;padding-left:18px">${ecoR.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`:''}
    <p style="margin:4px 0"><b>${T('Steun Generalitat (agromilieu, brandzones):')}</b> ${T('{0} per jaar',eur(tot.agro))}</p>
    ${ras?`<p style="margin:4px 0"><b>${T('Autochtoon ras:')}</b> ${T('{0} per jaar',eur(ras))}</p>`:''}
    <p style="margin:4px 0">${T('<b>Samen ca. {0} per jaar</b>, plus de basisinkomenssteun (niet meegerekend) en eventueel de toeslag voor gebieden met natuurlijke beperkingen (berggebied, ca. 65 tot 91 euro/ha).',eur(som))}</p>
    <p style="margin:4px 0"><b>${T('Inkomensgat:')}</b> ${tot.gatBekend?(tot.gat>0?T('{0} per jaar te dekken uit andere bronnen (gebiedsproject, klimaatcredits, productlabel zoals Ramats de Foc, gemeente)',eur(tot.gat)):T('geen tekort op de ingevulde percelen')):T('vul bij een perceel de saldi in')}.</p>
    <p style="margin:8px 0 2px"><b>${T('Wat wint het gebied (natuur, brandpreventie, Pioneers of Our Time)?')}</b></p>${tot.winst.length?`<ul style="margin:0;padding-left:18px">${tot.winst.map(w=>`<li>${w}</li>`).join('')}</ul>`+`<p class="s" style="margin:4px 0 0">${[tot.brandHa&&T('{0} ha brandpreventie',fmt(tot.brandHa,1)),tot.n2kHa&&T('{0} ha in Natura 2000',fmt(tot.n2kHa,1)),tot.koolHa&&T('{0} ha voor koolstof',fmt(tot.koolHa,1))].filter(Boolean).join(' · ')}</p>`:'<p class="s" style="margin:0">'+T('Nog geen maatregelen die bijdragen aan brandpreventie, Natura 2000 of koolstof.')+'</p>'}
    <p class="s" style="margin:8px 0 0">${T('Bronnen:')} ${T('FEGA, definitieve bedragen eco-regelingen 2025 (schiereiland); PEPAC 2023-2027, interventiefiches FEADER Catalonië (pastures sostenibles, avifauna, conreus sostenibles, biologisch, rassen, ZLN); Generalitat, steun kuddes in strategische brandzones (2023-2028); IDEC (Natura 2000, PEIN); SIGPAC (gebruik, helling). Bedragen kunnen per jaar en bij overvraging veranderen.')}</p></div>`;
}
document.addEventListener('gac-bedrijf',()=>{clearTimeout(teken.t);teken.t=setTimeout(teken,300)});
teken();
KT.simulatie={teken,plan:()=>plan,ECO,AGRO,BEHEER,ligging,punt,laagVan,toets,zet:(id,b)=>{plan.p[id]={...(plan.p[id]||{}),b};bewaar();teken()}};
}
