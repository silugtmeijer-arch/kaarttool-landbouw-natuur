// Analyse van het bedrijf (GAC): per perceel ~16 meetpunten op bodem, reliëf, vegetatie en bos, plus ligging en een
// voorstel voor de richting van het beheer (brandpreventie, mozaïek, begrazing). Daarna één Word-verslag via KT.verslag.
{
const KT=window.KT,esc=KT.esc,USO=KT.USO||{};
const R=6378137,merc2ll=(x,y)=>[x/R*180/Math.PI,(2*Math.atan(Math.exp(y/R))-Math.PI/2)*180/Math.PI];
const L_=id=>KT.LAYERS.find(d=>d.id===id);
async function pool(items,n,fn){const out=new Array(items.length);let k=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(k<items.length){const i=k++;out[i]=await fn(items[i],i)}}));return out}
async function meet(id,laag,p){
  const d=L_(id);if(!d) return null;const [lon,lat]=merc2ll(p[0],p[1]),m=20;
  try{return (await KT.gfi(d,laag,{bbox:[p[0]-m,p[1]-m,p[0]+m,p[1]+m].join(','),w:41,h:41,i:20,j:20,ll:L.latLng(lat,lon)}))[0]||null}catch(e){return null}
}
const getal=o=>{if(!o) return null;const es=Object.entries(o).filter(([k,v])=>!/^(x|y|objectid|fid|id)$/i.test(k)&&v!==''&&!isNaN(parseFloat(v))),e=es.find(([k])=>/value|gray|band|pixel|valor|al[cç][aà]ria|height/i.test(k))||es[0];const v=e?parseFloat(e[1]):null;return v!=null&&isFinite(v)&&v>-999&&v<1e30?v:null};
const txt=o=>o?Object.values(o).map(String).join(' '):'';
const modus=a=>{const c={};a.filter(x=>x!=null&&x!=='').forEach(x=>c[x]=(c[x]||0)+1);return Object.entries(c).sort((x,y)=>y[1]-x[1])};
const gem=a=>{const v=a.filter(x=>x!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null};
const f1=(v,d=1)=>v==null?T('onbekend'):v.toLocaleString(KT.LOC,{maximumFractionDigits:d});
const pct=(n,t)=>Math.round(100*n/t)+'%';
const ringen=g=>!g?[]:(g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]).map(p=>p[0].map(([lng,lat])=>({lat,lng}))).filter(r=>r.length>=3);
const pnaam=(p,i)=>p.naam||(p.uso?(USO[p.uso]||p.uso):'')||T('Perceel')+' '+(i+1);
const PAST=['PS','PR','PA'],AKK=['TA','TH'],HOUT=['VI','OV','FY','FS','FF','CI','VO','FL','OF','VF','FV','OC','CV'],BOS=['FO','MT'];

async function analyseer(p){
  const S=KT.simulatie,lig=await S.ligging(p);
  const pts=KT.meetpunten(ringen(p.geometry),16);
  const q=(id,l)=>pool(pts,6,x=>meet(id,l,x));
  const [cap,cob,veg,hgt,kool]=await Promise.all([q('capag','capacitat-agrologica'),q('cob','cobertes_2024'),q('elev','model-alcaries-vegetacio-catalunya-lidar-1m-2021-2023'),q('elev','model-elevacions-terreny-catalunya-lidar-5m-2021-2023'),q('bos','carboni_aeri_total_color_2016_2017')]);
  const capK=modus(cap.map(o=>(/\b(VIII|VII|VI|IV|V|I{1,3}|[1-8])\b/.exec(txt(o))||[])[1]||null));
  const cobK=modus(cob.map(o=>o?(o.class||o.classe||txt(o)).slice(0,60):null)),nc=cobK.reduce((s,x)=>s+x[1],0);
  const vh=gem(veg.map(getal)),h=gem(hgt.map(getal)),hs=hgt.map(getal).filter(x=>x!=null),kv=gem(kool.map(getal));
  const ladder=veg.map(getal).filter(x=>x!=null&&x>0.5&&x<4).length,nv=veg.map(getal).filter(x=>x!=null).length;
  const r={p,lig,n:pts.length,cap:capK[0]?.[0]||null,capMix:capK.length>1?capK.slice(0,3).map(([c,n])=>c+' '+pct(n,capK.reduce((s,x)=>s+x[1],0))).join(', '):null,
    cob:cobK.slice(0,3).map(([c,n])=>c+' '+pct(n,nc)).join(', ')||null,vh,ladder:nv?ladder/nv:null,h,hR:hs.length>1?[Math.min(...hs),Math.max(...hs)]:null,kv};
  Object.assign(r,richting(r));
  return r;
}
// Voorstel per perceel: welke maatregel uit de simulatie past het best, en waarom
function richting(r){
  const u=r.lig.uso,hel=r.lig.helling,laag=/^(VI|VII|VIII|6|7|8)$/.test(r.cap||''),goed=/^(I|II|III|1|2|3)$/.test(r.cap||'');
  const brand=r.vh!=null&&r.vh>0.5&&r.vh<4||(r.ladder!=null&&r.ladder>0.3),t=[];let id='',titel='';
  if(BOS.includes(u)||(!u&&/bosc|matoll|brolla/i.test(r.cob||''))){
    if(brand||(r.kv!=null&&r.kv<60)){id='silvo';titel='Bos of struweel begrazen tegen brand'}else{id='bos';titel='Bosbeheer en koolstof'}
    t.push(r.kv!=null?T('In de bomen staat gemiddeld {0} ton koolstof per ha (2016-2017).',f1(r.kv,0)):T('Bosvoorraad niet bekend op dit perceel.'));
    if(brand) t.push(r.ladder!=null?T('Op {0} van de meetpunten is de vegetatie 0,5 tot 4 m hoog: ladderbrandstof. Begrazing met geiten of schapen, of open plekken maken (mozaïek), verlaagt dat risico.',pct(r.ladder,1)):T('Op een deel van de meetpunten is de vegetatie 0,5 tot 4 m hoog: ladderbrandstof. Begrazing met geiten of schapen, of open plekken maken (mozaïek), verlaagt dat risico.'));
    t.push(T('Geen eco-regeling op bos en struweel (FO, MT); wel de steun voor kuddes in strategische brandzones van de Generalitat en eventueel een koolstofproject.'));
  } else if(PAST.includes(u)){
    id=r.lig.hoogte>800?'hooiland':'begrazing';titel=id==='hooiland'?'Hooiland of extensieve begrazing':'Extensieve begrazing';
    t.push(T('Weide: de eco-regeling extensieve begrazing past. Begrazing houdt de brandstof laag en het landschap open.'));
    if(brand) t.push(T('Er staat opslag van struiken: meer begrazing (ook geiten) of maaien houdt de weide open.'));
    if(r.lig.n2k) t.push(T('In Natura 2000 dragen open graslanden bij aan de doelen (habitat 6220, kiekendieven, gieren).'));
  } else if(AKK.includes(u)){
    if(laag||(hel!=null&&hel>15)){id='braak';titel='Extensiveren: braak, rand of omzetten naar weide';t.push(T('Landbouwgeschiktheid {0}: beperkte akkergrond. Braak, bloemranden of omzetten naar (begraasde) weide past beter en beperkt erosie.',(r.cap||T('laag'))+(hel!=null?', '+T('helling')+' '+f1(hel,0)+'%':'')))}
    else{id='rotatie';titel='Productie houden met rotatie en randen';t.push(T('Landbouwgeschiktheid {0}. Rotatie met vlinderbloemigen of directzaai (eco-regeling) en randen voor akkervogels en bestuivers.',(r.cap||T('onbekend'))+(goed?': '+T('goede grond, houd hem in productie'):'')))}
    t.push(T('Akkers in een bosrijk landschap werken als brandgang.'));
  } else if(HOUT.includes(u)){
    id='cobertes';titel='Vaste bodembedekking in de teelt';
    t.push(T('{0}: bodembedekking tussen de rijen (eco-regeling) beschermt tegen erosie. Begraasde wijngaarden en olijfgaarden zijn ook brandgangen.',hel!=null?T('Houtige teelt met helling {0}%',f1(hel,0)):T('Houtige teelt')));
  } else {
    titel='Eerst het gebruik vaststellen';t.push(T('Het SIGPAC-gebruik is niet bekend. Klik het perceel aan in SIGPAC of kies zelf een maatregel in de simulatie.'));
  }
  return {voorstel:id,titel:T(titel),tekst:t};
}

const dlg=document.createElement('dialog');dlg.id='analyse';
dlg.style.cssText='max-width:820px;width:92vw;border:0;border-radius:10px;padding:20px 24px;box-shadow:0 10px 40px rgba(0,0,0,.25);font-size:14px';
document.body.appendChild(dlg);
const ligTxt=r=>{const t=[];const l=r.lig;
  if(l.n2k) t.push('Natura 2000'+(l.codes.length?' ('+l.codes.map(c=>(window.GAC_N2K?.N2K[c]?.naam||'')+' '+c).join(', ').trim()+')':''));
  else if(l.n2k===false) t.push(T('niet in Natura 2000'));
  if(l.pein) t.push('PEIN');if(l.bb) t.push(T('bos met beheerplan of in publiek bezit'));return t.join('; ')||T('onbekend')};
const usoTxt=r=>r.lig.uso?(USO[r.lig.uso]||r.lig.uso)+' ('+r.lig.uso+')'+(r.lig.usoBron==='kaart'?', '+T('uit de landgebruikkaart'):''):T('onbekend');
const reliëf=r=>`${r.h!=null?T('{0} m hoog',f1(r.h,0))+(r.hR?' ('+T('{0} tot {1}',f1(r.hR[0],0),f1(r.hR[1],0))+')':''):T('hoogte onbekend')}${r.lig.helling!=null?', '+T('helling')+' '+f1(r.lig.helling,0)+'% (SIGPAC)':''}`;
function overzicht(res){
  const tot=res.reduce((s,r)=>s+r.p.ha,0),per={},vs={};
  res.forEach(r=>{const k=usoTxt(r);per[k]=(per[k]||0)+r.p.ha;vs[r.titel]=(vs[r.titel]||0)+r.p.ha});
  const n2=res.filter(r=>r.lig.n2k).length,br=res.filter(r=>r.voorstel==='silvo'||r.ladder>0.3).length;
  return {tot,per,vs,n2,br};
}
function toon(res){
  const naam=KT.bedrijf.data.naam||T('Mijn bedrijf'),o=overzicht(res);
  dlg.innerHTML=`<h2 style="color:var(--ink);font-size:18px;margin:0 0 4px">${T('Bedrijfsanalyse')}: ${esc(naam)}</h2>
  <p class="s">${T(res.length===1?'{0} perceel':'{0} percelen',res.length)}, ${f1(o.tot,2)} ha. ${T('Per perceel ca. 16 meetpunten op de kaarten van ICGC en IDEC.')}</p>
  <div class="lay" style="font-size:13px"><h3 style="font-size:15px;margin:0 0 6px">${T('Het bedrijf als geheel')}</h3>
    <p style="margin:0 0 4px"><b>${T('Gebruik (SIGPAC)')}:</b> ${Object.entries(o.per).sort((a,b)=>b[1]-a[1]).map(([g,h])=>esc(g)+' '+f1(h,2)+' ha').join(' · ')}</p>
    <p style="margin:0 0 4px"><b>${T('Ligging')}:</b> ${o.n2?T('{0} in Natura 2000',o.n2):T('geen percelen in Natura 2000')}${o.br?'; '+T('{0} met veel ladderbrandstof of struweel',o.br):''}.</p>
    <p style="margin:0"><b>${T('Richting')}:</b> ${Object.entries(o.vs).map(([t,h])=>T('{0} op {1} ha',esc(t),f1(h,2))).join(' · ')}.</p></div>
  ${res.map((r,i)=>`<details class="lay" style="font-size:13px"><summary style="cursor:pointer"><b>${esc(pnaam(r.p,i))}</b> <span class="s" style="font-weight:400">${f1(r.p.ha,2)} ha \u00b7 ${esc(r.titel)}</span></summary>
    <table style="width:100%;border-collapse:collapse;margin:6px 0">
      <tr><td style="color:var(--muted);width:38%">${T('Gebruik')}</td><td>${esc(usoTxt(r))}${r.p.ref?'<br><span class="s">'+esc(r.p.ref)+'</span>':''}</td></tr>
      <tr><td style="color:var(--muted)">${T('Bodembedekking 2024')}</td><td>${esc(r.cob||T('onbekend'))}</td></tr>
      <tr><td style="color:var(--muted)">${T('Landbouwgeschiktheid')}</td><td>${esc(r.cap?T('klasse {0}',r.cap)+(r.capMix?' ('+T('meetpunten')+': '+r.capMix+')':''):T('onbekend'))}</td></tr>
      <tr><td style="color:var(--muted)">${T('Reliëf')}</td><td>${esc(reliëf(r))}</td></tr>
      <tr><td style="color:var(--muted)">${T('Vegetatie en bos')}</td><td>${esc((r.vh!=null?T('gemiddeld {0} m hoog',f1(r.vh)):T('hoogte onbekend'))+(r.kv!=null?', '+T('{0} t C/ha in bomen',f1(r.kv,0)):''))}</td></tr>
      <tr><td style="color:var(--muted)">${T('Ligging en beleid')}</td><td>${esc(ligTxt(r))}</td></tr>
    </table>
    <ul style="margin:0 0 6px;padding-left:20px">${r.tekst.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>
    ${r.voorstel?`<div class="rij" style="display:flex;gap:6px;margin-top:6px"><button type="button" class="licht azet" data-id="${esc(r.p.id)}" data-b="${r.voorstel}" style="padding:4px 10px;font-size:12.5px;background:#fff;color:var(--acc);border:1px solid var(--acc)">${T('Neem "{0}" op in de simulatie',esc(KT.simulatie.BEHEER.find(b=>b.id===r.voorstel)?.naam||r.titel))}</button></div>`:''}</details>`).join('')}
  <p class="s">${T("Het Word-verslag bevat dit alles plus de simulatie, per kaartlaag een kaart met legenda (heel bedrijf en per perceel), luchtfoto's van 1945 tot nu, Natura 2000-doelen, kansen en een gespreksagenda. Het maken duurt een paar minuten.")}</p>
  <p class="s" id="astat" aria-live="polite"></p>
  <form method="dialog" style="justify-content:flex-end;gap:8px"><button type="button" id="aword">${T('Maak Word-verslag')}</button><button class="licht" style="background:#fff;color:var(--acc);border:1px solid var(--acc)">${T('Sluiten')}</button></form>`;
  dlg.querySelectorAll('.azet').forEach(b=>b.onclick=()=>{KT.simulatie.zet(b.dataset.id,b.dataset.b);b.textContent=T('Opgenomen in de simulatie');b.disabled=true});
  dlg.querySelector('#aword').onclick=()=>word(res);
  if(!dlg.open) dlg.showModal();
}
async function simulatieUitDom(){
  try{await KT.simulatie.teken()}catch(e){}
  const rows=[...document.querySelectorAll('#slijst .lay')].map(el=>{const sel=el.querySelector('select');if(!sel||!sel.value) return null;
    return {naam:el.querySelector('b')?.textContent||'',beheer:sel.options[sel.selectedIndex].text,toets:[...el.querySelectorAll('li')].map(li=>li.textContent.trim()),geld:[...el.querySelectorAll(':scope > p')].map(p=>p.textContent.trim()).filter(Boolean)}}).filter(Boolean);
  const tot=[...document.querySelectorAll('#stotaal p, #stotaal li')].map(p=>p.textContent.trim()).filter(t=>t&&!t.startsWith(T('Bronnen:')));
  return {rows,tot};
}
async function word(res){
  const btn=dlg.querySelector('#aword'),st=dlg.querySelector('#astat');btn.disabled=true;btn.textContent=T('Verslag maken...');
  const naam=KT.bedrijf.data.naam||T('Mijn bedrijf'),o=overzicht(res);
  const percelen=res.map((r,i)=>({naam:pnaam(r.p,i),ha:r.p.ha,rings:ringen(r.p.geometry)})).filter(x=>x.rings.length);
  try{
    const sim=await simulatieUitDom();
    const uit=await KT.verslag({percelen,naam,status:t=>st.textContent=t,extra:async({Hd,P,PB,bullet,tabel,hNr})=>{
      const B=[],n1=hNr();
      B.push(Hd(`${n1}. ${T('Percelen')}`));
      B.push(P(T(res.length===1?'{0} perceel':'{0} percelen',res.length)+', '+T('samen {0} ha. Kenmerken bepaald op ongeveer 16 meetpunten per perceel: de meest voorkomende klasse of het gemiddelde.',f1(o.tot,2))));
      B.push(tabel(res.map((r,i)=>[pnaam(r.p,i),usoTxt(r),f1(r.p.ha,2),r.cap||T('onbekend'),reliëf(r),r.vh!=null?f1(r.vh):T('onbekend'),ligTxt(r)]),[T('Perceel'),T('Gebruik (SIGPAC)'),'ha',T('Geschiktheid'),T('Reliëf'),T('Vegetatie (m)'),T('Ligging')]));
      const n2=hNr();B.push(Hd(`${n2}. ${T('Richting per perceel')}`));
      B.push(P(T('Een voorstel per perceel op basis van gebruik, landbouwgeschiktheid, helling, vegetatiehoogte en ligging. Uitgangspunt is een brandveilig mozaïek van weide, akker en bos dat ook boer en natuur iets oplevert.')));
      res.forEach((r,i)=>{B.push(Hd(`${n2}.${i+1} ${pnaam(r.p,i)} (${f1(r.p.ha,2)} ha): ${r.titel}`,2));B.push(PB(T('Bodembedekking 2024:'),r.cob||T('onbekend')));r.tekst.forEach(t=>B.push(bullet(t)))});
      const n3=hNr();B.push(Hd(`${n3}. ${T('Simulatie beheer en premies')}`));
      if(sim.rows.length){
        B.push(P(T('Gekozen maatregelen uit de simulatie, getoetst aan SIGPAC-gebruik, de Spaanse eco-regelingen, de steun van de Generalitat en Natura 2000. Bedragen 2025, indicatief.')));
        sim.rows.forEach(r=>{B.push(PB(r.naam+':',r.beheer));r.toets.forEach(t=>B.push(bullet(t)));r.geld.forEach(t=>B.push(P(t,{italics:true})))});
        if(sim.tot.length){B.push(P(T('Totaal bedrijf'),{bold:true}));sim.tot.forEach(t=>B.push(bullet(t)))}
      } else B.push(P(T('Nog geen maatregelen gekozen. Kies onder "Simulatie beheer" per perceel een maatregel en maak het verslag opnieuw.'),{italics:true}));
      return B;
    }});
    st.textContent=T('Klaar: {0} is gedownload ({1} kaarten{2}).',uit.bestand,uit.kaarten,uit.mislukt.length?'; '+T('niet gelukt')+': '+uit.mislukt.join(', '):'');
  }catch(e){console.error(e);st.textContent=T('Verslag maken mislukt')+': '+e.message}
  btn.disabled=false;btn.textContent=T('Maak Word-verslag');
}
// Knop "Maak verslag" in de balk bovenaan: analyse draaien en meteen het Word-verslag maken
document.getElementById('kverslag').onclick=async e=>{
  const b=e.currentTarget,st=document.getElementById('kstat'),per=KT.bedrijf.data.percelen;
  if(!per.length){st.textContent=T('Zet eerst percelen in de kaart: klik ze aan, teken ze in of laad een bestand.');document.getElementById('bedrijf').scrollIntoView({behavior:'smooth'});return}
  b.disabled=true;st.textContent=T('Analyseren...');
  try{const res=await pool(per,2,analyseer);toon(res);st.textContent='';await word(res)}
  catch(err){console.error(err);st.textContent=T('Analyse mislukt')+': '+err.message}
  b.disabled=false;
};
const rij=document.createElement('div');rij.className='rij';
rij.innerHTML='<button type="button" id="banalyse">'+T('Analyseer mijn bedrijf')+'</button>';
document.getElementById('bimp').parentElement.after(rij);
document.getElementById('banalyse').onclick=async e=>{
  const per=KT.bedrijf.data.percelen;
  if(!per.length){document.getElementById('bstat').textContent=T('Zet eerst percelen in de kaart: klik ze aan, teken ze in of laad een bestand.');return}
  const b=e.target;b.disabled=true;b.textContent=T('Analyseren...');
  try{toon(await pool(per,2,analyseer))}
  catch(err){console.error(err);document.getElementById('bstat').textContent=T('Analyse mislukt')+': '+err.message}
  b.disabled=false;b.textContent=T('Analyseer mijn bedrijf');
};
}
