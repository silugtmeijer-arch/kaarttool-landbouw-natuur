// Bediening rond de lagenlijst: één kaart "Natuurambitie provincie" (kiest zelf de provincie),
// groepen, plek en lagen in de link (delen), en op een telefoon de puntinformatie als paneel over de kaart.
{
const KT=window.KT,map=KT.map,esc=KT.esc,LAYERS=KT.LAYERS,HASH=KT.HASH||{};
const $=id=>document.getElementById(id);
const box=$('layers');
const mobiel=()=>matchMedia('(max-width:1000px)').matches;

// ---------- Provincie op een punt (PDOK bestuurlijke gebieden) ----------
const PROV=[['flv','Flevoland'],['fry','Fryslân'],['gro','Groningen'],['ov','Overijssel'],['gld','Gelderland'],['ut','Utrecht'],['nh','Noord-Holland'],['zh','Zuid-Holland'],['zl','Zeeland']];
const NIET_OPEN={'Drenthe':'Drenthe deelt het natuurbeheerplan alleen in een eigen kaartviewer met inlog.','Noord-Brabant':'Noord-Brabant biedt het natuurbeheerplan alleen als download en in de eigen kaartviewer.','Limburg':'Limburg heeft geen open kaartdienst voor het natuurbeheerplan die deze tool kan lezen.'};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace('friesland','fryslan');
const provId=naam=>(PROV.find(([,n])=>norm(n)===norm(naam))||[])[0]||null;
const pcache={};
KT.provincie=async ll=>{
  const k=ll.lat.toFixed(3)+','+ll.lng.toFixed(3);if(pcache[k]) return pcache[k];
  const d=0.0005,u='https://service.pdok.nl/kadaster/bestuurlijkegebieden/wms/v1_0?'+new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetFeatureInfo',
    layers:'Provinciegebied',query_layers:'Provinciegebied',styles:'',crs:'EPSG:4326',bbox:[ll.lat-d,ll.lng-d,ll.lat+d,ll.lng+d].join(','),width:11,height:11,i:5,j:5,info_format:'text/plain'});
  return pcache[k]=fetch(u).then(r=>r.text()).then(t=>{const naam=(/naam = '([^']+)'/.exec(t)||[])[1]||null;return {naam,id:provId(naam)}}).catch(()=>({naam:null,id:null}));
};
KT.PROV=PROV;KT.NIET_OPEN=NIET_OPEN;

// Ambitiekaart in de lijst van sublagen: liefst 2027, anders 2026
const tekst=s=>s.name+' '+s.title;
// Ontwerp of concept alleen als er niets anders is; wijzigingskaarten nooit
KT.kiesSub=(subs,re,uit=/wijziging|verschil/i)=>{let best=-1,sc=-1;(subs||[]).forEach((s,i)=>{const t=tekst(s);if(!re.test(t)||uit.test(t)) return;const v=(/2027/.test(t)?3:/2026/.test(t)?2:1)-(/ontwerp|concept/i.test(t)?0.5:0);if(v>sc){sc=v;best=i}});return best};
const ambitieIdx=subs=>KT.kiesSub(subs,/ambitie/i);
const laag=id=>LAYERS.find(d=>d.id===id);
const zetSub=(id,i)=>{const sel=$('s-'+id);if(!sel||i<0) return;if(![...sel.options].some(o=>o.value==i)){const s=laag(id).subs[i];sel.add(new Option(KT.INFO[s.name]?.[0]||s.title,i))}sel.value=i;sel.dispatchEvent(new Event('change'))};
// Elke provincie standaard op de ambitiekaart (tenzij de link iets anders zegt)
PROV.forEach(([id])=>{const d=laag(id);d?.klaar?.then(()=>{if(!HASH.lagen?.get(id)) zetSub(id,ambitieIdx(d.subs))}).catch(()=>{})});

// ---------- Kaart "Natuurambitie provincie" ----------
const kaart=document.createElement('div');kaart.className='lay';kaart.id='provkaart';
kaart.innerHTML=`<label><input type="checkbox" id="c-prov"> Natuurambitie provincie (natuurbeheerplan)</label>
<div class="pk-rij"><select id="pk-prov" aria-label="Provincie"><option value="auto">Provincie: automatisch (waar je kijkt)</option>${PROV.map(([id,n])=>`<option value="${id}">${esc(n)}</option>`).join('')}</select></div>
<select id="pk-sub" aria-label="Kaart uit het natuurbeheerplan" style="width:100%;margin-top:6px;font-size:13px;padding:4px"></select>
<input type="range" id="pk-op" min="0" max="1" step="0.05" value="0.6" aria-label="Transparantie" style="width:100%;margin-top:6px">
<p class="uitleg" style="display:block">Waar wil de provincie welke natuur? De ambitiekaart laat zien waar een bedrijf naartoe kan bewegen. In het menu staan ook de beheertypenkaart (natuur nu) en het zoekgebied voor agrarisch natuurbeheer (ANLb).</p>
<div class="st" id="pk-st" style="color:var(--muted)"></div>`;
const beleid=box.querySelector('details.groep[data-g="beleid"] .gl');beleid.prepend(kaart);
const cbP=$('c-prov'),selP=$('pk-prov'),selS=$('pk-sub'),opP=$('pk-op'),stP=$('pk-st');
let autoId=null,autoNaam=null;
const huidig=()=>selP.value==='auto'?autoId:selP.value;
const hashProv=PROV.map(([id])=>id).find(id=>HASH.lagen?.has(id));
cbP.checked=HASH.lagen?(!!hashProv||HASH.lagen.has('prov')):true;
kaart.classList.toggle('on',cbP.checked);
async function pas(){
  const cur=huidig();
  PROV.forEach(([id])=>{const cb=$('c-'+id);if(!cb) return;const wil=cbP.checked&&id===cur;if(cb.checked!==wil){cb.checked=wil;cb.dispatchEvent(new Event('change'))}});
  const naam=cur?PROV.find(p=>p[0]===cur)[1]:autoNaam;
  if(!cur){selS.innerHTML='';stP.textContent=naam?(NIET_OPEN[naam]||naam+': geen kaart van het natuurbeheerplan beschikbaar.')+' Zoek op de website van de provincie of voeg een WMS-link toe onder Eigen materiaal.':'Provincie bepalen...';schrijf();return}
  stP.textContent='Provincie '+naam+(selP.value==='auto'?' (automatisch)':'');
  const d=laag(cur);
  try{await d.klaar}catch(e){stP.textContent='Kaart van '+naam+' nu niet bereikbaar.';return}
  if(huidig()!==cur) return;
  selS.innerHTML=d.subs.map((s,i)=>`<option value="${i}">${esc(KT.INFO[s.name]?.[0]||s.title)}</option>`).join('');
  selS.value=Math.max(0,d.subs.indexOf(d.cur));
  const o=$('o-'+cur);if(o&&o.value!==opP.value){o.value=opP.value;o.dispatchEvent(new Event('input'))}
  schrijf();
}
cbP.onchange=()=>{kaart.classList.toggle('on',cbP.checked);pas()};
selP.onchange=pas;
selS.onchange=()=>{const cur=huidig();if(cur) zetSub(cur,+selS.value);schrijf()};
opP.oninput=()=>{const cur=huidig(),o=cur&&$('o-'+cur);if(o){o.value=opP.value;o.dispatchEvent(new Event('input'))}};
let tAuto=null;
const bepaal=()=>{clearTimeout(tAuto);tAuto=setTimeout(async()=>{const p=await KT.provincie(map.getCenter());if(p.naam&&(p.id!==autoId||p.naam!==autoNaam)){autoId=p.id;autoNaam=p.naam;if(selP.value==='auto') pas()}else if(!autoNaam&&!p.naam) stP.textContent=''},400)};
map.on('moveend',bepaal);bepaal();

// ---------- Losse kaarten (Topotijdreis, kruidenrijk grasland, latere modules) in hun groep ----------
const groepVan=el=>el.dataset.groep||(el.id==='kgras'?'landbouw':el.querySelector('#c-topo')?'geschiedenis':'meer');
function plaats(el){
  if(!el.classList?.contains('lay')) return;
  const g=box.querySelector(`details.groep[data-g="${groepVan(el)}"] .gl`)||box.querySelector('details.groep[data-g="meer"] .gl');
  const brp=$('c-brp')?.closest('.lay');
  if(el.id==='kgras'&&brp&&brp.parentElement===g) brp.after(el); else g.appendChild(el);
}
[...box.children].forEach(plaats);
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>n.nodeType===1&&n.parentElement===box&&plaats(n)))).observe(box,{childList:true});
const tel=()=>box.querySelectorAll('details.groep').forEach(g=>{const n=g.querySelectorAll('.gl>.lay.on').length;g.querySelector('.tel').textContent=n?` (${n} aan)`:''});

// Link herstellen voor Topotijdreis en kruidenrijk grasland
if(HASH.lagen?.has('topo')){const s=$('s-topo'),c=$('c-topo');if(s&&HASH.lagen.get('topo')){s.value=HASH.lagen.get('topo');s.dispatchEvent(new Event('change'))}if(c){c.checked=true;c.dispatchEvent(new Event('change'))}}
if(HASH.lagen?.has('kgras')){const c=$('kg-aan');if(c){c.checked=true;c.dispatchEvent(new Event('change'))}}

// ---------- Plek en lagen in de link ----------
let klaar=false;
function schrijf(){
  if(!klaar||$('tabs')?.querySelector('[data-t="visie"].on')) return;
  const c=map.getCenter(),l=[];
  LAYERS.forEach(d=>{if(d.wms&&map.hasLayer(d.wms)&&!/^x\d/.test(d.id)) l.push(d.id+'~'+encodeURIComponent(d.cur.name))});
  if(cbP.checked&&!PROV.some(([id])=>laag(id)?.wms&&map.hasLayer(laag(id).wms))) l.push('prov');
  if($('c-topo')?.checked) l.push('topo~'+$('s-topo').value);
  if($('kg-aan')?.checked) l.push('kgras');
  try{history.replaceState(null,'',`#${c.lat.toFixed(5)},${c.lng.toFixed(5)},${map.getZoom()}&lagen=${l.join(',')}`)}catch(e){}
}
KT.schrijfHash=schrijf;
map.on('moveend',schrijf);
box.addEventListener('change',()=>setTimeout(()=>{schrijf();tel()},0));
Promise.allSettled(LAYERS.map(d=>d.klaar)).then(()=>{klaar=true;tel();schrijf()});
setTimeout(()=>{klaar=true;tel();schrijf()},8000);

$('deelknop').onclick=async()=>{
  klaar=true;schrijf();const st=$('deelstat');
  try{await navigator.clipboard.writeText(location.href);st.textContent='Link gekopieerd. Je percelen zitten er niet in; die deel je met "Exporteer" onder Mijn bedrijf.'}
  catch(e){st.textContent='Kopieer deze link: '+location.href}
};

// ---------- Telefoon: puntinformatie als paneel over de kaart ----------
const rechts=$('rechts');
KT.toonPaneel=()=>{if(mobiel()){rechts.classList.add('paneel');rechts.scrollTop=0}};
$('sluitpaneel').onclick=()=>{rechts.classList.remove('paneel');map.closePopup()};
}
// TIJDELIJK: diagnose (?probe) voor de review, wordt weer verwijderd
{const KT=window.KT;if(/probe/.test(location.search)) setTimeout(async()=>{
  const pre=document.createElement('pre');pre.id='probe';pre.style.cssText='white-space:pre-wrap;font-size:11px';pre.textContent='DIAGNOSE start\n';document.getElementById('info').prepend(pre);
  const log=t=>pre.textContent+=t+'\n';
  const tijd=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms))]);
  for(const [id,n] of KT.PROV){const d=KT.LAYERS.find(x=>x.id===id);try{await tijd(d.klaar,15000);const i=KT.kiesSub(d.subs,/ambitie/i);log(`${n}: ${d.subs.length} subs; ambitie = ${d.subs[i]?.title||'-'} [${d.subs[i]?.name||''}]; cur=${d.cur?.title}`)}catch(e){log(n+': caps '+e.message)}}
  const PT=[['Flevoland',52.53,5.62],['Kampen OV',52.57,5.95],['Harderwijk GLD',52.33,5.66],['Leusden UT',52.12,5.42],['Schagen NH',52.79,4.85],['Gouda ZH',51.99,4.66],['Zeeland',51.50,3.80],['Fryslan',53.10,5.80],['Groningen',53.30,6.70],['Drenthe',52.85,6.60]];
  for(const [n,la,lo] of PT){const dd=0.0015;const g={type:'Polygon',coordinates:[[[lo-dd,la-dd],[lo+dd,la-dd],[lo+dd,la+dd],[lo-dd,la+dd],[lo-dd,la-dd]]]};
    try{const l=await tijd(KT.simulatie.ligging({id:'probe'+n,geometry:g}),30000);log(`LIG ${n}: prov=${l.prov} zg=${JSON.stringify(l.zg)} amb=${l.ambitie} nnn=${l.nnn} bronnen=${JSON.stringify(l.bronnen)}`)}catch(e){log('LIG '+n+': FOUT '+e.message)}}
  ['ut','zl','nh','fry'].forEach(id=>{const d=KT.LAYERS.find(x=>x.id===id);log('SUBS '+id+': '+d.subs.map(x=>x.name+'='+x.title).join(' || '))});
  log('DIAGNOSE klaar');
},3000);
}
