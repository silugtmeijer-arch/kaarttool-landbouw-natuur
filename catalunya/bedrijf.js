// Mijn bedrijf (GAC): percelen aanklikken uit SIGPAC, intekenen of importeren; opslag alleen in deze browser.
// SIGPAC-consultadienst (MAPA/FEGA): recinfobypoint geeft het perceel (recinto) met geometrie (wkt) en kenmerken.
{
const KT=window.KT,map=KT.map,esc=KT.esc,USO=KT.USO||{};
const SLEUTEL='gac-bedrijf';
const SIGPAC='https://sigpac-hubcloud.es/servicioconsultassigpac/query/recinfobypoint/4258/';
const ui=document.getElementById('bedrijf');
let data={naam:'',percelen:[]};
try{const s=JSON.parse(localStorage.getItem(SLEUTEL)||'null');if(s&&Array.isArray(s.percelen)) data=s}catch(e){}
const bewaar=()=>{try{localStorage.setItem(SLEUTEL,JSON.stringify({naam:data.naam,percelen:schoon()}))}catch(e){zeg(T('Bewaren in de browser lukt niet (opslag vol of uitgeschakeld). Exporteer je percelen als bestand.'))}document.dispatchEvent(new Event('gac-bedrijf'))};

ui.innerHTML=`<p class="s">${T('Zet de percelen van een bedrijf of gebied in de kaart. Klik ze aan in SIGPAC (het Spaanse perceelregister), teken ze in of laad een bestand. Een natuurgebied of bosperceel teken je gewoon in. Alles blijft in deze browser.')}</p>
<input type="search" id="bnaam" placeholder="${T('Naam van het bedrijf of gebied')}" style="width:100%;font-size:14px;padding:6px;border:1px solid var(--line);border-radius:6px">
<div class="rij"><button type="button" id="bkies">${T('Percelen aanklikken')}</button><button type="button" class="licht" id="bteken">${T('Teken perceel')}</button><button type="button" class="licht" id="bklaar" hidden>${T('Klaar')}</button></div>
<div class="rij"><button type="button" class="licht" id="bimp">${T('Importeer bestand')}</button><button type="button" class="licht" id="bexp">${T('Exporteer (GeoJSON)')}</button><button type="button" class="licht" id="bwis">${T('Wis alles')}</button></div>
<input type="file" id="bfile" accept=".geojson,.json,.kml,application/geo+json,application/json,application/vnd.google-earth.kml+xml" hidden>
<p class="s" id="bstat" aria-live="polite" style="margin-top:6px"></p>
<div id="blijst"></div>`;
const $=id=>document.getElementById(id);
const zeg=t=>{$('bstat').textContent=t};
$('bnaam').value=data.naam||'';
$('bnaam').oninput=e=>{data.naam=e.target.value;bewaar()};

const R=6378137,rad=Math.PI/180;
const ringM2=r=>{let s=0;for(let i=0;i<r.length-1;i++){const[a,b]=r[i],[c,d]=r[i+1];s+=(c-a)*rad*(2+Math.sin(b*rad)+Math.sin(d*rad))}return Math.abs(s*R*R/2)};
const polyM2=p=>p.reduce((s,r,i)=>s+(i?-1:1)*ringM2(r),0);
const ha=g=>!g?0:(g.type==='Polygon'?polyM2(g.coordinates):g.type==='MultiPolygon'?g.coordinates.reduce((s,p)=>s+polyM2(p),0):0)/1e4;
const fmt=(x,n=2)=>x.toLocaleString(KT.LOC,{minimumFractionDigits:n,maximumFractionDigits:n});
const inRing=(x,y,r)=>{let o=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)o=!o}return o};
const inPoly=(x,y,p)=>inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h));
const bevat=(g,x,y)=>g.type==='Polygon'?inPoly(x,y,g.coordinates):g.type==='MultiPolygon'&&g.coordinates.some(p=>inPoly(x,y,p));

const laag=L.featureGroup().addTo(map);
const stijl={color:'#d9480f',weight:3,fillColor:'#d9480f',fillOpacity:.12};
const label=p=>p.naam||(p.uso?(USO[p.uso]||p.uso):'')||T('Perceel');
function teken(){
  laag.clearLayers();
  data.percelen.forEach(p=>{const l=L.geoJSON(p.geometry,{style:stijl,interactive:false});l.addTo(laag);p._l=l});
  lijst();
}
function lijst(){
  const n=data.percelen.length,tot=data.percelen.reduce((s,p)=>s+p.ha,0);
  if(!n){$('blijst').innerHTML='<p class="s">'+T('Nog geen percelen.')+'</p>';return}
  const per={};data.percelen.forEach(p=>{const k=p.uso?(USO[p.uso]||p.uso)+' ('+p.uso+')':T('Gebruik onbekend');per[k]=(per[k]||0)+p.ha});
  $('blijst').innerHTML=`<p style="font-size:13px;margin:4px 0 8px"><b>${T(n===1?'{0} perceel':'{0} percelen',n)}, ${fmt(tot)} ha</b></p>
  <table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:8px">${Object.entries(per).sort((a,b)=>b[1]-a[1]).map(([g,h])=>`<tr><td style="padding:2px 0">${esc(g)}</td><td style="text-align:right;white-space:nowrap">${fmt(h)} ha</td></tr>`).join('')}</table>`+
  data.percelen.map((p,i)=>`<div class="lay" style="font-size:13px"><input type="search" data-i="${i}" class="pnaam" value="${esc(p.naam||'')}" placeholder="${T('Naam perceel')}" aria-label="${T('Naam perceel')}" style="width:100%;font-size:13px;padding:4px;border:1px solid var(--line);border-radius:4px">
    <div style="display:flex;justify-content:space-between;gap:6px;margin-top:4px;color:var(--muted)"><span>${esc(p.uso?(USO[p.uso]||p.uso)+' ('+p.uso+')':T('Gebruik onbekend'))}${p.helling!=null&&p.helling!==''?', '+T('helling')+' '+esc(p.helling)+'%':''}</span><span style="white-space:nowrap">${fmt(p.ha)} ha</span></div>
    <div class="rij" style="display:flex;gap:6px;margin-top:4px"><button type="button" class="licht pzoom" data-i="${i}" style="padding:3px 8px;font-size:12px;background:#fff;color:var(--acc);border:1px solid var(--acc)">${T('Zoom')}</button><button type="button" class="licht pweg" data-i="${i}" style="padding:3px 8px;font-size:12px;background:#fff;color:#a33;border:1px solid #a33">${T('Verwijder')}</button><span class="s" style="margin:0 0 0 auto;align-self:center">${esc(T(p.bron))}</span></div></div>`).join('');
  $('blijst').querySelectorAll('.pnaam').forEach(el=>el.oninput=()=>{data.percelen[+el.dataset.i].naam=el.value;bewaar()});
  $('blijst').querySelectorAll('.pzoom').forEach(el=>el.onclick=()=>{const p=data.percelen[+el.dataset.i];p._l&&map.fitBounds(p._l.getBounds(),{maxZoom:17})});
  $('blijst').querySelectorAll('.pweg').forEach(el=>el.onclick=()=>{data.percelen.splice(+el.dataset.i,1);bewaar();teken()});
}
const schoon=()=>data.percelen.map(({_l,...p})=>p);
const voegToe=p=>{if(!p.ha) p.ha=Math.round(ha(p.geometry)*100)/100;data.percelen.push(p);bewaar();teken()};

let modus=null,pts=[],lijn=null;
function stop(){modus=null;KT.kiezen=false;pts=[];lijn&&lijn.remove();lijn=null;map.getContainer().style.cursor='';
  $('bkies').textContent=T('Percelen aanklikken');$('bklaar').hidden=true;$('bteken').hidden=false}
$('bkies').onclick=()=>{
  if(modus==='kies'){stop();zeg('');return}
  stop();modus='kies';KT.kiezen=true;map.getContainer().style.cursor='pointer';$('bkies').textContent=T('Stop met aanklikken');
  zeg(T(map.getZoom()<15?'Zoom verder in (de SIGPAC-laag toont percelen vanaf ca. zoom 15) en klik op je percelen.':'Klik op je percelen.')+' '+T('Nog een keer klikken haalt een perceel weg.'));
};
$('bteken').onclick=()=>{stop();modus='teken';KT.kiezen=true;map.getContainer().style.cursor='crosshair';$('bklaar').hidden=false;$('bteken').hidden=true;
  zeg(T('Klik de hoekpunten van het perceel. Klik op "Klaar" (of dubbelklik) als je rond bent.'))};
const klaar=()=>{
  if(pts.length<3){zeg(T('Klik minstens drie hoekpunten.'));return}
  const r=pts.map(p=>[+p.lng.toFixed(7),+p.lat.toFixed(7)]);r.push(r[0]);
  stop();voegToe({id:'t'+Date.now(),naam:'',uso:'',bron:'Ingetekend',geometry:{type:'Polygon',coordinates:[r]}});zeg(T('Perceel toegevoegd. Geef het een naam in de lijst.'));
};
$('bklaar').onclick=klaar;

// WKT (POLYGON / MULTIPOLYGON) naar GeoJSON; coördinaten lon lat (EPSG:4258), zo nodig omgedraaid
function wkt(s){
  if(!s) return null;const multi=/^\s*MULTIPOLYGON/i.test(s);
  const body=s.slice(s.indexOf('(')),json=body.replace(/\(/g,'[').replace(/\)/g,']').replace(/(-?[\d.]+)\s+(-?[\d.]+)/g,'[$1,$2]');
  let c;try{c=JSON.parse(json)}catch(e){return null}
  const fix=r=>r.map(([a,b])=>Math.abs(a)>30&&Math.abs(b)<30?[b,a]:[a,b]);
  return multi?{type:'MultiPolygon',coordinates:c.map(p=>p.map(fix))}:{type:'Polygon',coordinates:c.map(fix)};
}
async function kies(ll){
  const x=ll.lng,y=ll.lat;
  const hit=data.percelen.findIndex(p=>bevat(p.geometry,x,y));
  if(hit>=0){const p=data.percelen.splice(hit,1)[0];bewaar();teken();zeg(T('{0} weggehaald.',label(p)));return}
  zeg(T('Perceel opzoeken in SIGPAC...'));
  try{
    const j=await (await fetch(SIGPAC+x.toFixed(6)+'/'+y.toFixed(6)+'.json')).json();
    const r=(j||[])[0];const g=r&&wkt(r.wkt);
    if(!r||!g){zeg(T('Hier ligt geen SIGPAC-perceel (of de dienst gaf geen vorm terug). Teken het perceel zelf in met "Teken perceel".'));return}
    const code=[r.provincia,r.municipio,r.agregado,r.zona,r.poligono,r.parcela,r.recinto].join(':');
    if(data.percelen.some(p=>p.code===code)){zeg(T('Dit perceel staat al in de lijst.'));return}
    const opp=parseFloat(r.superficie);
    voegToe({id:'s'+code,code,naam:'',uso:r.uso_sigpac||'',helling:r.pendiente_media??'',hoogte:r.altitud??'',regadio:r.coef_regadio??'',
      admisibilidad:r.admisibilidad??r.coef_admisibilidad??'',region:r.region??'',incidencias:r.incidencias??'',
      ref:T('prov. {0}, gem. {1}, pol. {2}, parc. {3}, rec. {4}',r.provincia,r.municipio,r.poligono,r.parcela,r.recinto),
      bron:'SIGPAC',geometry:g,ha:isFinite(opp)&&opp>0?Math.round((opp>500?opp/1e4:opp)*100)/100:undefined});
    zeg(T('Toegevoegd: {0}. Klik nog meer percelen aan of klik op "Stop met aanklikken".',USO[r.uso_sigpac]||r.uso_sigpac||T('perceel')));
  }catch(err){zeg(T('SIGPAC opvragen lukt nu niet. Probeer het later opnieuw of teken het perceel in.'))}
}
map.on('click',e=>{if(modus==='kies')kies(e.latlng);else if(modus==='teken'){pts.push(e.latlng);lijn&&lijn.remove();lijn=L.polygon(pts,{...stijl,dashArray:'5 5'}).addTo(map)}});
map.on('dblclick',e=>{if(modus!=='teken')return;e.originalEvent.preventDefault();klaar()});

// Import: GeoJSON (WGS84/ETRS89 of UTM 31N, EPSG:25831) en KML
const UTM31='+proj=utm +zone=31 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs';
const naarWgs=g=>{
  const eerste=JSON.stringify(g.coordinates).match(/-?[\d.]+/);
  if(!eerste||Math.abs(+eerste[0])<=1000) return g;
  if(!window.proj4) throw new Error('omrekening uit UTM niet beschikbaar');
  const ring=r=>r.map(c=>Math.abs(c[0])>1000?proj4(UTM31,'WGS84',[c[0],c[1]]):c);
  return g.type==='Polygon'?{type:'Polygon',coordinates:g.coordinates.map(ring)}:{type:'MultiPolygon',coordinates:g.coordinates.map(p=>p.map(ring))};
};
const leesGeojson=j=>{
  const fs=j.type==='FeatureCollection'?j.features:j.type==='Feature'?[j]:[{type:'Feature',properties:{},geometry:j}];
  return fs.filter(f=>f&&f.geometry&&/^(Multi)?Polygon$/.test(f.geometry.type)).map(f=>{const p=f.properties||{};
    return {naam:p.naam||p.name||p.nom||p.nombre||'',uso:p.uso||p.uso_sigpac||'',helling:p.helling??p.pendiente_media??'',code:p.code||'',ref:p.ref||'',geometry:naarWgs(f.geometry)}});
};
const leesKml=t=>{
  const doc=new DOMParser().parseFromString(t,'application/xml'),ring=el=>el?el.textContent.trim().split(/\s+/).map(s=>s.split(',').slice(0,2).map(Number)):null;
  return [...doc.getElementsByTagName('Placemark')].flatMap(pm=>{
    const polys=[...pm.getElementsByTagName('Polygon')].map(pg=>{
      const buiten=ring(pg.getElementsByTagName('outerBoundaryIs')[0]?.getElementsByTagName('coordinates')[0]);
      const gaten=[...pg.getElementsByTagName('innerBoundaryIs')].map(ib=>ring(ib.getElementsByTagName('coordinates')[0]));
      return [buiten,...gaten].filter(Boolean)}).filter(p=>p.length);
    if(!polys.length) return [];
    return [{naam:pm.getElementsByTagName('name')[0]?.textContent.trim()||'',uso:'',geometry:polys.length===1?{type:'Polygon',coordinates:polys[0]}:{type:'MultiPolygon',coordinates:polys}}];
  });
};
$('bimp').onclick=()=>$('bfile').click();
$('bfile').onchange=async()=>{
  const file=$('bfile').files[0];$('bfile').value='';if(!file) return;
  try{
    const t=await file.text();
    const lijst=/\.kml$/i.test(file.name)||/^\s*<\?xml|<kml/i.test(t)?leesKml(t):leesGeojson(JSON.parse(t));
    if(!lijst.length){zeg(T('Geen perceelvlakken gevonden in dit bestand.'));return}
    lijst.forEach((p,i)=>{p.id='i'+Date.now()+'-'+i;p.bron='Bestand';p.ha=Math.round(ha(p.geometry)*100)/100;data.percelen.push(p)});
    bewaar();teken();map.fitBounds(laag.getBounds(),{maxZoom:16});
    zeg(T(lijst.length===1?'{0} perceel geladen uit {1}.':'{0} percelen geladen uit {1}.',lijst.length,file.name));
  }catch(err){zeg(T('Dit bestand kan ik niet lezen. Gebruik GeoJSON of KML. Een shapefile kun je in QGIS eerst als GeoJSON opslaan.'))}
};
$('bexp').onclick=()=>{
  if(!data.percelen.length){zeg(T('Er zijn nog geen percelen om te exporteren.'));return}
  const fc={type:'FeatureCollection',name:data.naam||T('Mijn bedrijf'),features:schoon().map(({geometry,...p})=>({type:'Feature',properties:p,geometry}))};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(fc)],{type:'application/geo+json'}));
  a.download=((data.naam||'mijn-bedrijf').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-')||'mijn-bedrijf')+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('bwis').onclick=()=>{if(!data.percelen.length) return;if(!confirm(T('Alle percelen uit deze browser wissen? Exporteer ze eerst als je ze wilt bewaren.'))) return;data.percelen=[];bewaar();teken();zeg(T('Alle percelen gewist.'))};

teken();
if(data.percelen.length) zeg(T(data.percelen.length===1?'{0} perceel geladen uit deze browser.':'{0} percelen geladen uit deze browser.',data.percelen.length));
KT.bedrijf={get data(){return {naam:data.naam,percelen:schoon()}},laag,label};
}
