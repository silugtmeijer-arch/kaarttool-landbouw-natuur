// Mijn bedrijf: percelen van de boer aanklikken (BRP), intekenen of importeren, bewaren in de eigen browser.
// Niets gaat naar een server: opslag in localStorage, export als GeoJSON-bestand.
{
const KT=window.KT,map=KT.map,esc=KT.esc;
const SLEUTEL='nnl-bedrijf';
const BRP='https://api.pdok.nl/rvo/gewaspercelen/ogc/v1/collections/brpgewas/items';
const ui=document.getElementById('bedrijf');
let data={naam:'',percelen:[]};
try{const s=JSON.parse(localStorage.getItem(SLEUTEL)||'null');if(s&&Array.isArray(s.percelen)) data=s}catch(e){}
const bewaar=()=>{try{localStorage.setItem(SLEUTEL,JSON.stringify({naam:data.naam,percelen:schoon()}))}catch(e){zeg('Bewaren in de browser lukt niet (opslag vol of uitgeschakeld). Exporteer je percelen als bestand.')}document.dispatchEvent(new Event('nnl-bedrijf'))};

ui.innerHTML=`<p class="s">Zet je eigen percelen in de kaart. Klik ze aan op de gewaspercelenkaart (BRP), teken ze in of laad een bestand. Alles blijft in deze browser; er gaat niets naar een server.</p>
<input type="search" id="bnaam" placeholder="Naam van het bedrijf" style="width:100%;font-size:14px;padding:6px;border:1px solid var(--line);border-radius:6px">
<div class="rij"><button type="button" id="bkies">Percelen aanklikken</button><button type="button" class="licht" id="bteken">Teken perceel</button><button type="button" class="licht" id="bklaar" hidden>Klaar</button></div>
<div class="rij"><button type="button" class="licht" id="bimp">Importeer bestand</button><button type="button" class="licht" id="bexp">Exporteer (GeoJSON)</button><button type="button" class="licht" id="bwis">Wis alles</button></div>
<input type="file" id="bfile" accept=".geojson,.json,.kml,application/geo+json,application/json,application/vnd.google-earth.kml+xml" hidden>
<p class="s" id="bstat" aria-live="polite" style="margin-top:6px"></p>
<div id="blijst"></div>`;
const $=id=>document.getElementById(id);
const zeg=t=>{$('bstat').textContent=t};
$('bnaam').value=data.naam||'';
$('bnaam').oninput=e=>{data.naam=e.target.value;bewaar()};

// Oppervlakte in ha (bolformule, nauwkeurig genoeg voor percelen)
const R=6378137,rad=Math.PI/180;
const ringM2=r=>{let s=0;for(let i=0;i<r.length-1;i++){const[a,b]=r[i],[c,d]=r[i+1];s+=(c-a)*rad*(2+Math.sin(b*rad)+Math.sin(d*rad))}return Math.abs(s*R*R/2)};
const polyM2=p=>p.reduce((s,r,i)=>s+(i?-1:1)*ringM2(r),0);
const ha=g=>!g?0:(g.type==='Polygon'?polyM2(g.coordinates):g.type==='MultiPolygon'?g.coordinates.reduce((s,p)=>s+polyM2(p),0):0)/1e4;
const fmt=(x,n=2)=>x.toLocaleString('nl-NL',{minimumFractionDigits:n,maximumFractionDigits:n});

// Punt in polygoon
const inRing=(x,y,r)=>{let o=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)o=!o}return o};
const inPoly=(x,y,p)=>inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h));
const bevat=(g,x,y)=>g.type==='Polygon'?inPoly(x,y,g.coordinates):g.type==='MultiPolygon'&&g.coordinates.some(p=>inPoly(x,y,p));

// Kaartlaag met eigen percelen
const laag=L.featureGroup().addTo(map);
const stijl={color:'#d9480f',weight:3,fillColor:'#d9480f',fillOpacity:.12};
function teken(){
  laag.eachLayer(l=>l.unbindTooltip());laag.clearLayers();
  data.percelen.forEach(p=>{
    const l=L.geoJSON(p.geometry,{style:stijl,bubblingMouseEvents:true});
    l.bindTooltip(esc(p.naam||p.gewas||'Perceel'),{sticky:true});
    l.addTo(laag);p._l=l;
  });
  lijst();
}
function lijst(){
  const n=data.percelen.length,tot=data.percelen.reduce((s,p)=>s+p.ha,0);
  if(!n){$('blijst').innerHTML='<p class="s">Nog geen percelen.</p>';return}
  const per={};data.percelen.forEach(p=>{const k=p.gewas||'Onbekend';per[k]=(per[k]||0)+p.ha});
  $('blijst').innerHTML=`<p style="font-size:13px;margin:4px 0 8px"><b>${n} ${n===1?'perceel':'percelen'}, ${fmt(tot)} ha</b></p>
  <table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:8px">${Object.entries(per).sort((a,b)=>b[1]-a[1]).map(([g,h])=>`<tr><td style="padding:2px 0">${esc(g)}</td><td style="text-align:right;white-space:nowrap">${fmt(h)} ha</td></tr>`).join('')}</table>`+
  data.percelen.map((p,i)=>`<div class="lay" style="font-size:13px"><input type="search" data-i="${i}" class="pnaam" value="${esc(p.naam||'')}" placeholder="Naam perceel" aria-label="Naam perceel" style="width:100%;font-size:13px;padding:4px;border:1px solid var(--line);border-radius:4px">
    <div style="display:flex;justify-content:space-between;gap:6px;margin-top:4px;color:var(--muted)"><span>${esc(p.gewas||'Gewas onbekend')}${p.jaar?' ('+esc(p.jaar)+')':''}</span><span style="white-space:nowrap">${fmt(p.ha)} ha</span></div>
    <div class="rij" style="display:flex;gap:6px;margin-top:4px"><button type="button" class="licht pzoom" data-i="${i}" style="padding:3px 8px;font-size:12px;background:#fff;color:var(--acc);border:1px solid var(--acc)">Zoom</button><button type="button" class="licht pweg" data-i="${i}" style="padding:3px 8px;font-size:12px;background:#fff;color:#a33;border:1px solid #a33">Verwijder</button><span class="s" style="margin:0 0 0 auto;align-self:center">${esc(p.bron)}</span></div></div>`).join('');
  $('blijst').querySelectorAll('.pnaam').forEach(el=>el.oninput=()=>{const p=data.percelen[+el.dataset.i];p.naam=el.value;p._l&&p._l.setTooltipContent(esc(p.naam||p.gewas||'Perceel'));bewaar()});
  $('blijst').querySelectorAll('.pzoom').forEach(el=>el.onclick=()=>{const p=data.percelen[+el.dataset.i];p._l&&map.fitBounds(p._l.getBounds(),{maxZoom:17})});
  $('blijst').querySelectorAll('.pweg').forEach(el=>el.onclick=()=>{data.percelen.splice(+el.dataset.i,1);bewaar();teken()});
}
const schoon=()=>data.percelen.map(({_l,...p})=>p);
const voegToe=p=>{p.ha=Math.round(ha(p.geometry)*100)/100;data.percelen.push(p);bewaar();teken()};

// Modus: aanklikken uit BRP of intekenen
let modus=null,pts=[],lijn=null;
function stop(){modus=null;KT.kiezen=false;pts=[];lijn&&lijn.remove();lijn=null;map.getContainer().style.cursor='';
  $('bkies').textContent='Percelen aanklikken';$('bklaar').hidden=true;$('bteken').hidden=false}
$('bkies').onclick=()=>{
  if(modus==='kies'){stop();zeg('');return}
  stop();modus='kies';KT.kiezen=true;map.getContainer().style.cursor='pointer';$('bkies').textContent='Stop met aanklikken';
  zeg(map.getZoom()<14?'Zoom verder in en klik op je percelen. Nog een keer klikken haalt een perceel weg.':'Klik op je percelen. Nog een keer klikken haalt een perceel weg.');
};
$('bteken').onclick=()=>{stop();modus='teken';KT.kiezen=true;map.getContainer().style.cursor='crosshair';$('bklaar').hidden=false;$('bteken').hidden=true;
  zeg('Klik de hoekpunten van het perceel. Klik op "Klaar" (of dubbelklik) als je rond bent.')};
const klaar=()=>{
  if(pts.length<3){zeg('Klik minstens drie hoekpunten.');return}
  const r=pts.map(p=>[+p.lng.toFixed(7),+p.lat.toFixed(7)]);r.push(r[0]);
  stop();voegToe({id:'t'+Date.now(),naam:'',gewas:'',bron:'Ingetekend',geometry:{type:'Polygon',coordinates:[r]}});zeg('Perceel toegevoegd. Geef het een naam in de lijst.');
};
$('bklaar').onclick=klaar;

async function kies(ll){
  const x=ll.lng,y=ll.lat;
  const hit=data.percelen.findIndex(p=>bevat(p.geometry,x,y));
  if(hit>=0){const p=data.percelen.splice(hit,1)[0];bewaar();teken();zeg(`${p.naam||p.gewas||'Perceel'} weggehaald.`);return}
  zeg('Perceel opzoeken...');
  const e=.0005,u=BRP+'?'+new URLSearchParams({f:'json',limit:'20',bbox:[x-e,y-e,x+e,y+e].join(',')});
  try{
    const j=await (await fetch(u)).json();
    const f=(j.features||[]).find(f=>f.geometry&&bevat(f.geometry,x,y));
    if(!f){zeg('Hier ligt geen perceel in de gewaspercelenkaart. Teken het perceel zelf in met "Teken perceel".');return}
    const pr=f.properties||{};
    voegToe({id:'b'+(f.id??Date.now()),naam:'',gewas:pr.gewas||pr.category||'',gewascode:pr.gewascode??'',jaar:pr.jaar??'',bron:'BRP',geometry:f.geometry});
    zeg(`Toegevoegd: ${pr.gewas||'perceel'}. Klik nog meer percelen aan of klik op "Stop met aanklikken".`);
  }catch(err){zeg('Opvragen van de gewaspercelen lukt niet. Probeer het later opnieuw of teken het perceel in.')}
}
map.on('click',e=>{if(modus==='kies')kies(e.latlng);else if(modus==='teken'){pts.push(e.latlng);lijn&&lijn.remove();lijn=L.polygon(pts,{...stijl,dashArray:'5 5'}).addTo(map)}});
map.on('dblclick',e=>{if(modus!=='teken')return;e.originalEvent.preventDefault();klaar()});

// Import: GeoJSON (WGS84 of RD New) en KML
const RD='+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs';
const naarWgs=g=>{
  const rd=c=>Math.abs(c[0])>1000;
  const eerste=JSON.stringify(g.coordinates).match(/-?[\d.]+/);
  if(!eerste||Math.abs(+eerste[0])<=1000) return g;
  if(!window.proj4) throw new Error('omrekening uit RD niet beschikbaar');
  const t=c=>rd(c)?proj4(RD,'WGS84',[c[0],c[1]]):c;
  const ring=r=>r.map(t);
  return g.type==='Polygon'?{type:'Polygon',coordinates:g.coordinates.map(ring)}:{type:'MultiPolygon',coordinates:g.coordinates.map(p=>p.map(ring))};
};
const leesGeojson=j=>{
  const fs=j.type==='FeatureCollection'?j.features:j.type==='Feature'?[j]:[{type:'Feature',properties:{},geometry:j}];
  return fs.filter(f=>f&&f.geometry&&/^(Multi)?Polygon$/.test(f.geometry.type)).map(f=>{const p=f.properties||{};
    return {naam:p.naam||p.name||p.Naam||p.perceelnaam||'',gewas:p.gewas||p.Gewas||p.category||p.gewasomschrijving||'',gewascode:p.gewascode??'',jaar:p.jaar??'',geometry:naarWgs(f.geometry)}});
};
const leesKml=t=>{
  const doc=new DOMParser().parseFromString(t,'application/xml'),ring=el=>el?el.textContent.trim().split(/\s+/).map(s=>s.split(',').slice(0,2).map(Number)):null;
  return [...doc.getElementsByTagName('Placemark')].flatMap(pm=>{
    const polys=[...pm.getElementsByTagName('Polygon')].map(pg=>{
      const buiten=ring(pg.getElementsByTagName('outerBoundaryIs')[0]?.getElementsByTagName('coordinates')[0]);
      const gaten=[...pg.getElementsByTagName('innerBoundaryIs')].map(ib=>ring(ib.getElementsByTagName('coordinates')[0]));
      return [buiten,...gaten].filter(Boolean)}).filter(p=>p.length);
    if(!polys.length) return [];
    return [{naam:pm.getElementsByTagName('name')[0]?.textContent.trim()||'',gewas:'',geometry:polys.length===1?{type:'Polygon',coordinates:polys[0]}:{type:'MultiPolygon',coordinates:polys}}];
  });
};
$('bimp').onclick=()=>$('bfile').click();
$('bfile').onchange=async()=>{
  const file=$('bfile').files[0];$('bfile').value='';if(!file) return;
  try{
    const t=await file.text();
    const lijst=/\.kml$/i.test(file.name)||/^\s*<\?xml|<kml/i.test(t)?leesKml(t):leesGeojson(JSON.parse(t));
    if(!lijst.length){zeg('Geen perceelvlakken gevonden in dit bestand.');return}
    lijst.forEach((p,i)=>{p.id='i'+Date.now()+'-'+i;p.bron='Bestand';p.ha=Math.round(ha(p.geometry)*100)/100;data.percelen.push(p)});
    bewaar();teken();map.fitBounds(laag.getBounds(),{maxZoom:16});
    zeg(`${lijst.length} ${lijst.length===1?'perceel':'percelen'} geladen uit ${file.name}.`);
  }catch(err){zeg('Dit bestand kan ik niet lezen. Gebruik GeoJSON of KML. Een shapefile kun je in QGIS of je bedrijfssoftware eerst als GeoJSON opslaan.')}
};
$('bexp').onclick=()=>{
  if(!data.percelen.length){zeg('Er zijn nog geen percelen om te exporteren.');return}
  const fc={type:'FeatureCollection',name:data.naam||'Mijn bedrijf',features:schoon().map(({geometry,...p})=>({type:'Feature',properties:p,geometry}))};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(fc)],{type:'application/geo+json'}));
  a.download=((data.naam||'mijn-bedrijf').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-')||'mijn-bedrijf')+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('bwis').onclick=()=>{if(!data.percelen.length) return;if(!confirm('Alle percelen van dit bedrijf uit deze browser wissen? Exporteer ze eerst als je ze wilt bewaren.')) return;data.percelen=[];bewaar();teken();zeg('Alle percelen gewist.')};

teken();
if(data.percelen.length) zeg(`${data.percelen.length} ${data.percelen.length===1?"perceel":"percelen"} geladen uit deze browser.`);
KT.bedrijf={get data(){return {naam:data.naam,percelen:schoon()}},laag};
}
