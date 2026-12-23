// Voorgestelde zones rond Natura 2000 (kabinet "Weer ruimte voor boer, natuur en bouw", juni 2026):
// 500 of 1000 m rond 120 stikstofgevoelige gebieden, met regels voor extensievere landbouw (vanaf uiterlijk 2035).
// Sinds 3 november 2026 mogen provincies tot 1 september 2028 een eigen plan indienen; anders gelden de rijksregels (Kamerstuk 2026D55196).
// Data: data/n2000-zones.geojson (tools/bouw_n2000_zones.py). De lijst is voorlopig; naar verwachting vallen ca. 20 gebieden af.
// KT.n2kZone(latlng) geeft de zone(s) op een punt, voor klik en verslag.
{
const KT=window.KT,map=KT.map,esc=KT.esc;
let data=null,laag=null;
const laad=()=>data?Promise.resolve(data):fetch('data/n2000-zones.geojson?v=1').then(r=>r.json()).then(j=>{
  j.features.forEach(f=>{const g=f.geometry;f._p=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(p=>{let b=[180,90,-180,-90];p[0].forEach(([x,y])=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)});return {p,b}})});
  return data=j});
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const raak=(f,x,y)=>f._p.some(({p,b})=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]&&inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h)));
KT.n2kZone=async ll=>{try{await laad()}catch(e){return null}return data.features.filter(f=>raak(f,ll.lng,ll.lat)).map(f=>f.properties)};

const el=document.createElement('div');el.className='lay';el.id='zonekaart';el.dataset.groep='beleid';
el.innerHTML=`<label><input type="checkbox" id="zn-aan"> Zones rond Natura 2000 (kabinetsvoorstel) <span class="grp">Beleid en visie</span></label>
<p class="uitleg" id="zn-u" style="display:none">Voorstel van het kabinet uit juni 2026: een zone van <b style="color:#e0a100">500 m</b> of <b style="color:#c62828">1000 m</b> rond 120 stikstofgevoelige Natura 2000-gebieden. <b>Sinds 3 november 2026 mogen provincies per gebied een eigen plan maken.</b> Dat moet voor 1 september 2028 klaar zijn. Lukt dat niet, dan gelden de rijksregels: hooguit 1,5 GVE vee en 170 kg stikstof per hectare. Die gaan uiterlijk 1 januari 2035 in. Het kabinet wil in januari 2027 vaststellen voor welke gebieden dit geldt. De kaart toont nog de voorlopige lijst van juni. Flevoland heeft geen gebied op die lijst. Bronnen: verdiepingsbijlage bij de kabinetsbrief (Tweede Kamer, juni 2026) en <a href="https://www.tweedekamer.nl/downloads/document?id=2026D55196" target="_blank" rel="noopener">programma Landbouw, Natuur en Stikstof</a> (3 november 2026). Stand: 23 december 2026.</p>
<div class="st" id="zn-st" style="color:var(--muted)"></div>`;
const box=document.getElementById('layers');
const beleid=box.querySelector('details.groep[data-g="beleid"] .gl');
const na=document.getElementById('gpkaart')||document.getElementById('provkaart');
if(na) na.after(el); else (beleid||box).appendChild(el);
const cb=document.getElementById('zn-aan'),st=document.getElementById('zn-st'),u=document.getElementById('zn-u');
cb.onchange=async()=>{
  el.classList.toggle('on',cb.checked);u.style.display=cb.checked?'block':'none';
  if(laag){map.removeLayer(laag);laag=null}
  if(!cb.checked){KT.schrijfHash?.();return}
  st.textContent='Zones laden...';
  try{await laad()}catch(e){st.textContent='Zones konden niet worden geladen.';return}
  st.textContent='';
  laag=L.geoJSON(data,{interactive:false,style:f=>({color:f.properties.zone>=1000?'#c62828':'#e0a100',weight:1,fillOpacity:.18})}).addTo(map);
  KT.schrijfHash?.();
};
map.on('click',async ev=>{
  if(!cb.checked||KT.drawing||KT.kiezen) return;
  const z=await KT.n2kZone(ev.latlng);const info=document.getElementById('info');if(!info||!z) return;
  const t=`<table class="zn"><tr><th colspan="2">Zone rond Natura 2000 (kabinetsvoorstel juni 2026, voorlopig)</th></tr>${z.length?z.map(p=>`<tr><td>${esc(p.naam)}</td><td>zone ${p.zone} m (${esc(p.provincie)})</td></tr>`).join(''):'<tr><td colspan="2">Dit punt ligt niet in een voorgestelde zone (wel kan het in het Natura 2000-gebied zelf liggen).</td></tr>'}</table>`;
  setTimeout(()=>{info.querySelector('table.zn')?.remove();info.insertAdjacentHTML('afterbegin',t)},700);
});
if(KT.HASH?.lagen?.has('zones')){cb.checked=true;cb.dispatchEvent(new Event('change'))}
KT.zonesAan=()=>cb.checked;
}
