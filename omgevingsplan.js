// Actuele plannen op een punt, via de eigen tussenserver (proxy/worker.js) die de API-sleutels geheim houdt:
//  - Ruimtelijke plannen v4 (bestemmingsplannen, structuurvisies, voorbereidingsbesluiten; actueel, incl. TAM-omgevingsplannen)
//  - DSO omgevingsdocumenten (omgevingsplan, -visie, -verordening, programma's onder de Omgevingswet)
// Tussenserver: https://nnl-proxy.silugtmeijer.workers.dev (Cloudflare-account van Sil). Ander adres testen:
// localStorage.setItem('nnl-proxy','https://...') in de browserconsole.
{
const PROXY=(()=>{try{return localStorage.getItem('nnl-proxy')||''}catch(e){return ''}})()||'https://nnl-proxy.silugtmeijer.workers.dev';
const KT=window.KT,map=KT.map,esc=KT.esc;
if(PROXY&&window.proj4){
const RD='+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs';
const toRD=ll=>proj4(RD,[ll.lng,ll.lat]).map(v=>Math.round(v*100)/100);
const status=fetch(PROXY+'/status').then(r=>r.json()).catch(()=>({}));
const post=(pad,body,crs)=>fetch(PROXY+pad,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/hal+json','Content-Crs':crs},body:JSON.stringify(body)}).then(r=>{if(!r.ok) throw new Error('HTTP '+r.status);return r.json()});
const datum=d=>d?new Date(d).toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric'}):'';

async function plannen(ll){
  const [x,y]=toRD(ll);
  const j=await post('/rp/plannen/_zoek?pageSize=50',{_geo:{intersects:{type:'Point',coordinates:[x,y]}}},'epsg:28992');
  return (j._embedded?.plannen||[]).map(p=>({id:p.id,type:p.type,naam:p.naam,overheid:p.beleidsmatigVerantwoordelijkeOverheid?.naam||'',status:p.planstatusInfo?.planstatus||'',datum:p.planstatusInfo?.datum||'',
      link:'https://www.ruimtelijkeplannen.nl/viewer/view?planidn='+encodeURIComponent(p.id)}))
    .sort((a,b)=>(b.datum||'').localeCompare(a.datum||''));
}
async function regelingen(ll){
  const [x,y]=toRD(ll);
  const j=await post('/dso/omgevingsdocumenten/api/presenteren/v8/regelingen/_zoek?size=50',{geometrie:{type:'Point',coordinates:[x,y]}},'http://www.opengis.net/def/crs/EPSG/0/28992');
  const gez=new Set();
  return (j._embedded?.regelingen||[]).filter(r=>r.aangeleverdDoorEen?.bestuurslaag!=='ministerie').map(r=>({id:r.identificatie,titel:(r.citeerTitel||r.officieleTitel||'').replace(/\s+/g,' '),
      door:r.aangeleverdDoorEen?.naam||'',link:'https://omgevingswet.overheid.nl/regels-op-de-kaart/documenten/'+encodeURIComponent(String(r.identificatie||'').replace(/\//g,'_'))}))
    .filter(r=>r.titel&&!gez.has(r.titel+r.door)&&gez.add(r.titel+r.door));
}
KT.plannenOpPunt=async ll=>{const s=await status;
  const [rp,dso]=await Promise.all([s.rp?plannen(ll).catch(()=>null):null,s.dso?regelingen(ll).catch(()=>null):null]);return {rp,dso,dsoOmgeving:s.dso}};

const paneel=document.createElement('div');paneel.id='plannen';
const na=document.getElementById('gebieden')||document.getElementById('info');na?na.after(paneel):document.getElementById('rechts')?.appendChild(paneel);
map.on('click',async ev=>{
  if(KT.drawing||KT.kiezen) return;
  paneel.innerHTML='<p class="s">Actuele plannen opvragen...</p>';
  const r=await KT.plannenOpPunt(ev.latlng);
  let h='<h3 style="margin:14px 0 6px">Plannen en regels op deze plek</h3>';
  if(r.dso) h+=`<details class="kd" open><summary><b>Omgevingswet (DSO)</b><span>${r.dso.length} documenten${r.dsoOmgeving==='pre'?' · TESTOMGEVING':''}</span></summary>`+
    (r.dsoOmgeving==='pre'?'<p class="s">Testsleutel: dit zijn oefengegevens, niet de echte plannen. Met een productiesleutel verschijnen hier de geldende omgevingsplannen.</p>':'')+
    (r.dso.map(d=>`<p>${esc(d.titel)} <span class="s">(${esc(d.door)})</span> <a href="${esc(d.link)}" target="_blank" rel="noopener">bekijk</a></p>`).join('')||'<p class="s">Niets gevonden.</p>')+'</details>';
  if(r.rp) h+=`<details class="kd" open><summary><b>Ruimtelijke plannen</b><span>${r.rp.length} plannen</span></summary>`+
    (r.rp.slice(0,15).map(p=>`<p><b>${esc(p.type)}</b>: ${esc(p.naam)} <span class="s">(${esc(p.overheid)}, ${esc(p.status)} ${esc(datum(p.datum))})</span> <a href="${esc(p.link)}" target="_blank" rel="noopener">bekijk</a></p>`).join('')||'<p class="s">Niets gevonden.</p>')+
    '<p class="s">Bron: Ruimtelijke plannen (opvragen v4), actueel. Bestemmingsplannen zijn sinds de Omgevingswet het tijdelijke deel van het omgevingsplan.</p></details>';
  paneel.innerHTML=(r.rp||r.dso)?h:'';
});
}
}
