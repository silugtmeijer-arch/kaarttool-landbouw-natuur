// Noord-Brabant heeft geen open kaartdienst (WMS) voor het natuurbeheerplan, alleen downloads op atlas.brabant.nl.
// Daarom staan twee vereenvoudigde kaarten als bestand in data/ (gemaakt met tools/bouw_brabant.py):
// de ambitiekaart (natuurbeheertypen) en het zoekgebied agrarisch natuurbeheer (ANLb), beide ontwerp NBP 2027, april 2026.
// KT.nb.toon(aan,kaart) tekent ze; KT.nb.op(ll) geeft ambitie en zoekgebied op een punt (voor klik, simulatie en verslag).
{
const KT=window.KT,map=KT.map,esc=KT.esc;
const BRON={
  ambitie:{url:'data/nb-ambitie.geojson',titel:'Ambitiekaart (natuurbeheertypen, ontwerp 2027)'},
  anlb:{url:'data/nb-anlb.geojson',titel:'Zoekgebied agrarisch natuurbeheer (ANLb, ontwerp 2027)'}
};
const data={},laden={};
const haal=k=>laden[k]||(laden[k]=fetch(BRON[k].url).then(r=>{if(!r.ok) throw new Error('HTTP '+r.status);return r.json()}).then(j=>{
  // bbox per deelvlak voor snelle punt-in-vlak
  j.features.forEach(f=>{const g=f.geometry;f._p=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(p=>{let b=[180,90,-180,-90];p[0].forEach(([x,y])=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)});return {p,b}})});
  return data[k]=j}));
const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const raak=(f,x,y)=>f._p.some(({p,b})=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]&&inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h)));
// Kleuren: natuurtypen groen, landschapstypen bruin, N00.01 (om te vormen) oranje; ANLb per leefgebied
const kleur=c=>c==='N00.01'?'#e07b00':/^L/.test(c)?'#8d6e63':/^N1[45]/.test(c)?'#2e7d32':/^N0[1-6]/.test(c)?'#4fc3f7':/^N1[0-3]/.test(c)?'#9ccc65':/^N16|^N17/.test(c)?'#1b5e20':/^N0[7-9]/.test(c)?'#ab47bc':'#66bb6a';
const kleurA={A11:'#c0ca33',A12:'#ffb300',A15:'#6d4c41'};
let laag=null,huidig=null,ops=0.6;
async function toon(aan,k='ambitie'){
  if(laag){map.removeLayer(laag);laag=null}
  huidig=aan?k:null;
  if(!aan){document.querySelector('#legenda .lg.nb')?.remove();return}
  const j=await haal(k);
  if(huidig!==k) return;
  laag=L.geoJSON(j,{interactive:false,style:f=>({color:k==='anlb'?kleurA[f.properties.code]:kleur(f.properties.code),weight:.4,fillOpacity:ops,opacity:ops})}).addTo(map);
  legenda();
}
const zetOp=v=>{ops=+v;laag?.setStyle({fillOpacity:ops,opacity:ops})};
async function op(ll){
  const [a,z]=await Promise.all([haal('ambitie'),haal('anlb')].map(p=>p.catch(()=>null)));
  const x=ll.lng,y=ll.lat;
  const am=a?a.features.find(f=>raak(f,x,y)):null;
  const zg=z?z.features.filter(f=>raak(f,x,y)).map(f=>f.properties.code):null;
  return {ambitie:am?am.properties:null,zoek:zg,ok:!!(a&&z)};
}
function legenda(){
  const box=document.getElementById('legenda');if(!box||!huidig||!data[huidig]) return;
  const old=box.querySelector('.lg.nb');old?.remove();
  const fs=data[huidig].features;
  const rij=f=>`<div><i style="display:inline-block;width:12px;height:12px;margin-right:6px;vertical-align:-2px;background:${huidig==='anlb'?kleurA[f.properties.code]:kleur(f.properties.code)}"></i>${esc(f.properties.naam)}</div>`;
  const el=document.createElement('div');el.className='lg nb';
  el.innerHTML=`<h3>Provincie Noord-Brabant: natuurbeheerplan</h3><p class="sub">${esc(BRON[huidig].titel)}</p><p>${esc(data[huidig].bron)}. Vereenvoudigde kopie van de download (randen tot ca. 5 m verschoven); controleer details in de kaartbank van de provincie.</p><div style="font-size:12px;max-height:200px;overflow:auto">${fs.map(rij).join('')}</div>`;
  box.prepend(el);
}
// Klik: Brabant-gegevens bovenaan het paneel
map.on('click',async ev=>{
  if(!huidig||KT.drawing||KT.kiezen) return;
  const r=await op(ev.latlng);
  const info=document.getElementById('info');if(!info) return;
  const t=`<table class="nb"><tr><th colspan="2">Provincie Noord-Brabant: natuurbeheerplan (ontwerp 2027)</th></tr><tr><td>Ambitie</td><td>${esc(r.ambitie?r.ambitie.naam:'geen ambitie op dit punt')}</td></tr><tr><td>Zoekgebied ANLb</td><td>${esc(r.zoek?.length?r.zoek.join(', '):'niet in zoekgebied')}</td></tr></table>`;
  setTimeout(()=>{info.querySelector('table.nb')?.remove();info.insertAdjacentHTML('afterbegin',t)},600);
});
KT.nb={toon,op,zetOp,BRON,legenda,actief:()=>huidig};
}
