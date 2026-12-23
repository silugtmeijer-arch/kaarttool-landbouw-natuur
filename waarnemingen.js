// Waarnemingen van soorten uit GBIF (open data; bevat o.a. waarneming.nl/observation.org, NDFF-deel, tellingen).
// 1) Kaartlaag: dichtheid van waarnemingen (hexagonen) per soortgroep of doelsoort.
// 2) KT.waarnemingen(geometry): tellingen per soortgroep en per doelsoort (weide- en akkervogels, erfvogels)
//    in het perceel en in een strook van ca. 500 m eromheen. Gebruikt door de perceelanalyse en het Word-verslag.
{
const KT=window.KT,map=KT.map,esc=KT.esc;
const API='https://api.gbif.org/v1/';
const JAREN='2016,2026';
const DOEL=[
  ['Weidevogel','Grutto','Limosa limosa'],['Weidevogel','Kievit','Vanellus vanellus'],['Weidevogel','Tureluur','Tringa totanus'],
  ['Weidevogel','Scholekster','Haematopus ostralegus'],['Weidevogel','Wulp','Numenius arquata'],['Weidevogel','Graspieper','Anthus pratensis'],
  ['Weidevogel','Slobeend','Spatula clypeata'],['Weidevogel','Zomertaling','Spatula querquedula'],
  ['Akkervogel','Veldleeuwerik','Alauda arvensis'],['Akkervogel','Patrijs','Perdix perdix'],['Akkervogel','Gele kwikstaart','Motacilla flava'],
  ['Akkervogel','Kwartel','Coturnix coturnix'],['Akkervogel','Geelgors','Emberiza citrinella'],['Akkervogel','Grauwe gors','Emberiza calandra'],
  ['Akkervogel','Grauwe kiekendief','Circus pygargus'],['Akkervogel','Ringmus','Passer montanus'],['Akkervogel','Kneu','Linaria cannabina'],
  ['Erfvogel','Boerenzwaluw','Hirundo rustica'],['Erfvogel','Steenuil','Athene noctua'],['Erfvogel','Kerkuil','Tyto alba'],
];
const KLASSE={212:'Vogels',216:'Insecten',359:'Zoogdieren',131:'Amfibieën',358:'Reptielen',220:'Planten (tweezaadlobbig)',196:'Planten (eenzaadlobbig)',
  367:'Spinachtigen',225:'Slakken',186:'Paddenstoelen',7228684:'Varens',204:'Vissen',137:'Bladmossen'};
const GROEPEN=[['','Alle soorten'],['212','Vogels'],['216','Insecten'],['6','Planten'],['359','Zoogdieren'],['131','Amfibieën']];

// Soortnamen naar GBIF-sleutels (eenmalig opzoeken, bewaard in de browser)
let sleutels=null;
async function keys(){
  if(sleutels) return sleutels;
  try{sleutels=JSON.parse(localStorage.getItem('nnl-gbif-keys')||'null')}catch(e){}
  if(sleutels&&Object.keys(sleutels).length===DOEL.length) return sleutels;
  sleutels={};
  await Promise.all(DOEL.map(async([,,w])=>{try{const j=await (await KT.haal(API+'species/match?'+new URLSearchParams({name:w,kingdom:'Animalia'}))).json();
    const k=j.acceptedUsageKey||j.usageKey;if(k) sleutels[w]=k}catch(e){}}));
  try{localStorage.setItem('nnl-gbif-keys',JSON.stringify(sleutels))}catch(e){}
  return sleutels;
}

// Geometrie naar WKT (tegen de klok in, vereenvoudigd), plus omhullende rechthoek met marge
const buiten=g=>{const ps=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
  return ps.map(p=>p[0]).sort((a,b)=>b.length-a.length)[0]||null};
function wkt(ring){
  let r=ring.slice(0,-1);const st=Math.ceil(r.length/60);if(st>1) r=r.filter((_,i)=>i%st===0);
  let a=0;for(let i=0;i<r.length;i++){const [x1,y1]=r[i],[x2,y2]=r[(i+1)%r.length];a+=x1*y2-x2*y1}
  if(a<0) r=r.reverse();
  const c=[...r,r[0]].map(([x,y])=>x.toFixed(5)+' '+y.toFixed(5));
  return 'POLYGON(('+c.join(',')+'))';
}
function rand(ring,m){
  const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),lat=(Math.min(...ys)+Math.max(...ys))/2;
  const dy=m/111320,dx=m/(111320*Math.cos(lat*Math.PI/180));
  const [x0,x1,y0,y1]=[Math.min(...xs)-dx,Math.max(...xs)+dx,Math.min(...ys)-dy,Math.max(...ys)+dy].map(v=>v.toFixed(5));
  return `POLYGON((${x0} ${y0},${x1} ${y0},${x1} ${y1},${x0} ${y1},${x0} ${y0}))`;
}
async function zoek(geom,extra){
  const q=new URLSearchParams({geometry:geom,year:JAREN,hasCoordinate:'true',occurrenceStatus:'PRESENT',limit:'0'});
  extra.forEach(([k,v])=>q.append(k,v));
  const j=await (await KT.haal(API+'occurrence/search?'+q)).json();
  return j;
}
const facet=(j,f)=>(j.facets||[]).find(x=>x.field===f)?.counts||[];

async function waarnemingen(g){
  const ring=buiten(g);if(!ring) return null;
  const k=await keys(),inv={};Object.entries(k).forEach(([w,v])=>inv[v]=w);
  const doelQ=Object.values(k).map(v=>['taxonKey',String(v)]);
  const fac=[['facet','classKey'],['facetLimit','20']],fs=[['facet','speciesKey'],['facetLimit','40']];
  const geo=[wkt(ring),rand(ring,500)];
  const [kp,ko,dp,dom]=await Promise.all([zoek(geo[0],fac),zoek(geo[1],fac),doelQ.length?zoek(geo[0],[...doelQ,...fs]):{},doelQ.length?zoek(geo[1],[...doelQ,...fs]):{}]);
  const tel=j=>Object.fromEntries(facet(j,'SPECIES_KEY').map(c=>[c.name,c.count]));
  const tp=tel(dp),to=tel(dom);
  const doel=DOEL.map(([groep,naam,w])=>({groep,naam,wet:w,perceel:tp[k[w]]||0,omgeving:to[k[w]]||0})).filter(d=>d.perceel||d.omgeving);
  const klas=j=>facet(j,'CLASS_KEY').map(c=>({naam:KLASSE[c.name]||'Overig',n:c.count}));
  const samen=a=>{const o={};a.forEach(x=>o[x.naam]=(o[x.naam]||0)+x.n);return Object.entries(o).map(([naam,n])=>({naam,n})).sort((a,b)=>b.n-a.n)};
  return {perceel:{totaal:kp.count||0,klassen:samen(klas(kp))},omgeving:{totaal:ko.count||0,klassen:samen(klas(ko))},doel,jaren:'2016 tot en met 2026',
    bron:'GBIF.org (open data, o.a. waarneming.nl/observation.org en tellingen)',
    let:'Waarnemingen van gevoelige soorten zijn vervaagd of afgeschermd. Geen waarneming betekent niet dat een soort er niet voorkomt; het hangt af van waar mensen kijken en invoeren.'};
}
KT.waarnemingen=g=>waarnemingen(g).catch(()=>null);
// Korte tekst voor rapport en venster
KT.waarnemingenTekst=w=>{
  if(!w) return ['Waarnemingen konden niet worden opgehaald.'];
  const t=[];
  t.push(`In het perceel ${w.perceel.totaal} waarnemingen (${w.jaren})`+(w.perceel.klassen.length?': '+w.perceel.klassen.slice(0,5).map(k=>k.naam.toLowerCase()+' '+k.n).join(', '):'')+`. Binnen ca. 500 m: ${w.omgeving.totaal}.`);
  const gr={};w.doel.forEach(d=>(gr[d.groep]=gr[d.groep]||[]).push(d));
  Object.entries(gr).forEach(([g,ds])=>t.push(`${g}s: `+ds.map(d=>`${d.naam} ${d.perceel} in perceel / ${d.omgeving} binnen 500 m`).join('; ')+'.'));
  if(!w.doel.length) t.push('Geen waarnemingen van weide-, akker- of erfvogels (doelsoorten) in of rond het perceel.');
  return t;
};

// Kaartlaag
let tl=null;
const el=document.createElement('div');el.className='lay';el.id='gbif';el.dataset.groep='landbouw';
el.innerHTML=`<label><input type="checkbox" id="gb-aan"> Waarnemingen van soorten (GBIF) <span class="grp">Natuur</span></label>
<select id="gb-sel" aria-label="Soortgroep">${GROEPEN.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>
<input type="range" id="gb-op" min="0" max="1" step="0.05" value="0.75" aria-label="Transparantie">
<p class="uitleg" id="gb-u" style="display:none">Hoe meer waarnemingen (2016 tot en met 2026), hoe feller de zeshoek. Kies een soortgroep of een doelsoort, zoals grutto, kievit of patrijs. Bron: GBIF, met o.a. waarneming.nl. Gevoelige soorten zijn vervaagd. Geen waarneming betekent niet dat een soort er niet is. Tellingen per perceel staan in "Analyseer mijn bedrijf" en het Word-verslag.</p>`;
const box=document.getElementById('layers');box.insertBefore(el,document.getElementById('kgras')?.nextSibling||box.firstChild);
const sel=el.querySelector('#gb-sel'),cb=el.querySelector('#gb-aan'),op=el.querySelector('#gb-op');
const url=()=>'https://api.gbif.org/v2/map/occurrence/density/{z}/{x}/{y}@1x.png?'+new URLSearchParams({srs:'EPSG:3857',bin:'hex',hexPerTile:'60',style:'classic-noborder.poly',year:JAREN,...(sel.value?{taxonKey:sel.value}:{})});
const zet=()=>{if(tl) map.removeLayer(tl);tl=L.tileLayer(url(),{opacity:+op.value,attribution:'GBIF.org'});if(cb.checked) tl.addTo(map)};
cb.onchange=()=>{el.classList.toggle('on',cb.checked);el.querySelector('#gb-u').style.display=cb.checked?'block':'none';zet()};
sel.onchange=zet;op.oninput=()=>tl&&tl.setOpacity(+op.value);
keys().then(k=>{const og=document.createElement('optgroup');og.label='Doelsoorten';
  DOEL.forEach(([g,n,w])=>{if(k[w]){const o=document.createElement('option');o.value=k[w];o.textContent=n+' ('+g.toLowerCase()+')';og.appendChild(o)}});sel.appendChild(og)});
}
