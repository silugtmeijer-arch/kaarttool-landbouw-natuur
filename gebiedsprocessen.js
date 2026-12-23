// Gebiedsprocessen: welke gebiedsprogramma's en gebiedsprocessen lopen waar, wie trekt ze en met welke doelen.
// Data: data/gebiedsprocessen.geojson (samengesteld uit pdf's en webpagina's van rijk en provincies, met bron per gebied;
// opnieuw bouwen met tools/bouw_gebiedsprocessen.py). Begrenzing is vaak een benadering (gemeentegrenzen of Natura 2000 + rand).
// Exacte begrenzing waar de provincie een open kaart heeft: Utrecht (ULG-gebieden) en Zeeland (gebiedenaanpak).
// KT.gebiedsprocessen(latlng) geeft de gebieden op een punt (voor rapport en analyse).
{
const KT=window.KT,map=KT.map,esc=KT.esc;
const KLEUR={stikstof:'#b5452b',natuur:'#2f7d32',water:'#1f6fb2',klimaat:'#7a4fa0',landbouw:'#b08a1e'};
const NIVEAU={gebied:'Gebiedsproces',provincie:'Provinciaal programma',rijk:'Rijk'};
const EXACT=[
  {naam:'Utrecht: gebieden Uitvoering Landelijk Gebied',url:'https://services.geodata-utrecht.nl/geoserver/n01_2_natuur_landschap/wms',laag:'Nationaal_Programma_Landelijk_Gebied_NPLG_Gebiedsgerichte_aanpak_GGA_gebieden'},
  {naam:'Zeeland: gebiedscontouren gebiedenaanpak',url:'https://opengeodata.zeeland.nl/geoserver/gba/wms',laag:'ext_gba_gebiedscontour'}
];
let data=null,laag=null,exact=[];
const laad=fetch('data/gebiedsprocessen.geojson?v=2').then(r=>r.json()).then(j=>data=j).catch(()=>null);

// Punt in (multi)polygoon, met gaten
function inRing(x,y,r){let b=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi) b=!b}return b}
function inGeo(x,y,g){const ps=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
  return ps.some(p=>inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h)))}
KT.gebiedsprocessen=async ll=>{await laad;if(!data) return null;
  return data.features.filter(f=>inGeo(ll.lng,ll.lat,f.geometry)).map(f=>f.properties)};

// ---------- Kaart in de lagenlijst ----------
const css=document.createElement('style');css.textContent='.gp-vlak:focus{outline:none}';document.head.appendChild(css);
const el=document.createElement('div');el.className='lay';el.id='gpkaart';
el.innerHTML=`<label><input type="checkbox" id="gp-aan"> Gebiedsprocessen: wat loopt waar <span class="grp">Beleid en visie</span></label>
<select id="gp-niv" aria-label="Welke gebieden" style="width:100%;margin-top:6px;font-size:13px;padding:4px">
 <option value="gebied,rijkp">Gebiedsprocessen en rijksprioriteiten</option><option value="gebied">Alleen gebiedsprocessen</option>
 <option value="rijkp">Alleen prioritaire gebieden van het rijk</option><option value="provincie">Provinciale programma's</option></select>
<input type="range" id="gp-op" min="0" max="1" step="0.05" value="0.35" aria-label="Transparantie" style="width:100%;margin-top:6px">
<label style="font-weight:normal;font-size:13px;margin-top:6px;display:block"><input type="checkbox" id="gp-exact"> Exacte begrenzing van de provincie (Utrecht, Zeeland)</label>
<p class="uitleg" id="gp-u" style="display:none">Gebiedsprogramma's en gebiedsprocessen van rijk en provincies (stand december 2026). Klik op de kaart: rechts staat wat hier loopt, wie het trekt, de doelen en de bron. De kleur volgt de eerste opgave: <span style="color:${KLEUR.stikstof}">stikstof</span>, <span style="color:${KLEUR.natuur}">natuur</span>, <span style="color:${KLEUR.water}">water</span>, <span style="color:${KLEUR.klimaat}">klimaat</span>, <span style="color:${KLEUR.landbouw}">landbouw</span>. Veel grenzen zijn benaderd met gemeentegrenzen of een rand om Natura 2000, omdat de provincie alleen een pdf heeft. Gestippeld = benadering.</p>
<div class="st" id="gp-st" style="color:var(--muted)"></div>`;
const box=document.getElementById('layers');
const beleid=box.querySelector('details.groep[data-g="beleid"] .gl');
const prov=document.getElementById('provkaart');
if(prov&&prov.parentNode===beleid) prov.after(el); else (beleid||box).prepend(el);
const $=id=>document.getElementById(id);
const cb=$('gp-aan'),niv=$('gp-niv'),op=$('gp-op'),ex=$('gp-exact'),st=$('gp-st');

const kies=f=>{const n=f.properties.niveau,w=niv.value.split(',');
  if(n==='rijk') return f.properties.id!=='rijk-2026'&&w.includes('rijkp');return w.includes(n)};
const stijl=f=>{const p=f.properties,c=KLEUR[p.opgaven?.[0]]||'#555',ruw=/benader/i.test(p.begrenzing||'');
  return {className:'gp-vlak',color:c,weight:p.niveau==='gebied'?2:3,dashArray:ruw?'6 5':null,fillColor:c,fillOpacity:+op.value*(p.niveau==='provincie'?.4:1),opacity:.9}};
async function teken(){
  if(laag){map.removeLayer(laag);laag=null}
  if(!cb.checked) return;
  st.textContent='Laden...';await laad;
  if(!data){st.textContent='Gegevens konden niet worden geladen.';return}
  const vlg={rijk:0,provincie:1,gebied:2},fc={type:'FeatureCollection',features:[...data.features].sort((a,b)=>vlg[a.properties.niveau]-vlg[b.properties.niveau])};
  laag=L.geoJSON(fc,{filter:kies,style:stijl,onEachFeature:(f,l)=>l.bindTooltip(esc(f.properties.naam),{sticky:true})}).addTo(map);
  laag.bringToBack();
  st.textContent=`${laag.getLayers().length} gebieden op de kaart · bijgewerkt ${data.gecheckt||''}`;
}
function zetExact(){
  exact.forEach(l=>map.removeLayer(l));exact=[];
  if(!ex.checked) return;
  exact=EXACT.map(e=>L.tileLayer.wms(e.url,{layers:e.laag,format:'image/png',transparent:true,opacity:.7,attribution:e.naam}).addTo(map));
}
cb.onchange=()=>{el.classList.toggle('on',cb.checked);$('gp-u').style.display=cb.checked?'block':'none';teken()};
niv.onchange=teken;op.oninput=()=>laag&&laag.setStyle(stijl);ex.onchange=zetExact;

// ---------- Paneel "Gebiedsprocessen op dit punt" ----------
const paneel=document.createElement('div');paneel.id='gebieden';
const info=$('info');(info?info.after(paneel):$('rechts')?.appendChild(paneel));
const lijst=p=>`<details class="kd"${p.niveau==='gebied'?' open':''}><summary><b>${esc(p.naam)}</b><span>${esc(NIVEAU[p.niveau]||'')}</span></summary>
  <p><b>Programma:</b> ${esc(p.programma||'')}</p>
  ${p.trekker?`<p><b>Wie trekt het:</b> ${esc(p.trekker)}</p>`:''}
  ${p.status?`<p><b>Stand:</b> ${esc(p.status)}</p>`:''}
  ${p.opgaven?.length?`<p><b>Opgaven:</b> ${p.opgaven.map(o=>`<span style="color:${KLEUR[o]||'inherit'}">${esc(o)}</span>`).join(', ')}</p>`:''}
  ${p.doelen?`<p><b>Doelen:</b> ${esc(p.doelen)}</p>`:''}
  ${p.geld?`<p><b>Geld:</b> ${esc(p.geld)}</p>`:''}
  <p class="s">Begrenzing: ${esc(p.begrenzing||'')}${p.ha?` (ca. ${p.ha.toLocaleString('nl-NL')} ha)`:''}</p>
  <p class="s">Bron: ${(p.bronnen||[]).map(b=>`<a href="${esc(b.u)}" target="_blank" rel="noopener">${esc(b.t)}</a>`).join(' · ')}</p></details>`;
map.on('click',async ev=>{
  if(KT.drawing||KT.kiezen) return;
  const r=await KT.gebiedsprocessen(ev.latlng);
  if(!r){paneel.innerHTML='';return}
  const vlg={gebied:0,provincie:1,rijk:2};r.sort((a,b)=>vlg[a.niveau]-vlg[b.niveau]);
  paneel.innerHTML=`<h3 style="margin:14px 0 6px">Gebiedsprocessen op deze plek</h3>`+
    (r.filter(p=>p.niveau==='gebied').length?'':'<p class="s">Geen apart gebiedsproces gevonden op deze plek; hieronder het programma van provincie en rijk.</p>')+
    r.map(lijst).join('')+
    `<p class="s">Samengesteld uit pdf's en websites van rijk en provincies (bijgewerkt ${esc(data?.gecheckt||'')}). Controleer de bron: plannen veranderen snel.</p>`;
});

// Word-hoofdstuk voor het bedrijfsverslag: gebiedsprocessen op de plek van de percelen (rings = [[{lat,lng}]])
KT.gebiedsprocessenWord=async({Hd,P,PB,bullet},rings)=>{
  const pts=(rings||[]).map(r=>({lat:r.reduce((s,p)=>s+p.lat,0)/r.length,lng:r.reduce((s,p)=>s+p.lng,0)/r.length}));
  if(!pts.length) return [];
  const gez=new Map();for(const pt of pts) for(const p of (await KT.gebiedsprocessen(pt))||[]) gez.set(p.id,p);
  if(!gez.size) return [];
  const vlg={gebied:0,provincie:1,rijk:2},lijst=[...gez.values()].sort((a,b)=>vlg[a.niveau]-vlg[b.niveau]);
  const B=[Hd('Gebiedsprocessen rond het bedrijf'),
    P('Welke gebiedsprogramma\'s en gebiedsprocessen van provincie en rijk spelen op de plek van de percelen. Een gebiedsproces is de plek om mee te praten over zonering, omschakeling, grondruil en geld. Samengesteld uit pdf\'s en websites (bijgewerkt '+(data?.gecheckt||'')+'); begrenzing is vaak een benadering.')];
  lijst.forEach(p=>{
    B.push(PB(p.naam+' ('+(NIVEAU[p.niveau]||'')+'):',p.programma||''));
    if(p.trekker) B.push(bullet('Wie trekt het: '+p.trekker));
    if(p.status) B.push(bullet('Stand: '+p.status));
    if(p.doelen) B.push(bullet('Doelen: '+p.doelen));
    if(p.geld) B.push(bullet('Geld: '+p.geld));
    (p.bronnen||[]).forEach(b=>B.push(P('Bron: '+b.t+': '+b.u,{italics:true})));
  });
  return B;
};
}
