// Gebied tekenen en Word-verslag voor de Catalaanse kaarttool.
// Gebruikt window.KT uit app.js: LAYERS, map, gfi, esc, legUrl, val.
(()=>{
const {LAYERS,map,esc}=window.KT;
const R=6378137,SPAN=2*Math.PI*R;
const merc2ll=(x,y)=>[x/R*180/Math.PI,(2*Math.atan(Math.exp(y/R))-Math.PI/2)*180/Math.PI];
const ll2merc=(lon,lat)=>[lon*Math.PI/180*R,Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*R];
const nl=(v,d=2)=>Number(v).toLocaleString('nl-NL',{maximumFractionDigits:d});
const ORTO='https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms';
function loadImg(url){return new Promise((res,rej)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>rej(new Error('laden mislukt'));i.src=url})}
async function pool(items,n,fn){const out=new Array(items.length);let k=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(k<items.length){const i=k++;out[i]=await fn(items[i],i)}}));return out}

// ---------- Gebied aanwijzen ----------
let pts=[],poly=null,line=null;
const st=document.getElementById('vstat'),setSt=t=>st.textContent=t;
const redraw=()=>{line&&line.remove();line=null;if(pts.length&&!poly)line=L.polyline(pts,{color:'#d81b60',weight:3,dashArray:'6 4'}).addTo(map)};
function maat(ll){const lat0=ll[0].lat*Math.PI/180,p=ll.map(q=>[q.lng*Math.PI/180*R*Math.cos(lat0),q.lat*Math.PI/180*R]);let a=0,o=0;
  for(let i=0;i<p.length;i++){const j=(i+1)%p.length;a+=p[i][0]*p[j][1]-p[j][0]*p[i][1];o+=Math.hypot(p[j][0]-p[i][0],p[j][1]-p[i][1])}return {ha:Math.abs(a)/2/1e4,km:o/1000}}
document.getElementById('vteken').onclick=()=>{wis();KT.drawing=true;map.getContainer().style.cursor='crosshair';setSt('Klik de hoekpunten van het gebied op de kaart. Klik op "Klaar" (of dubbelklik) als je rond bent.');document.getElementById('vklaar').hidden=false};
const klaar=()=>{if(pts.length<3){setSt('Klik minstens 3 punten.');return}
  KT.drawing=false;map.getContainer().style.cursor='';line&&line.remove();line=null;
  poly=L.polygon(pts,{color:'#d81b60',weight:3,fill:false}).addTo(map);document.getElementById('vklaar').hidden=true;
  const m=maat(pts);setSt(`Gebied: ca. ${nl(m.ha,1)} ha, omtrek ${nl(m.km,2)} km. Klik op "Maak verslag".`)};
document.getElementById('vklaar').onclick=klaar;
document.getElementById('vbeeld').onclick=()=>{wis();const b=map.getBounds().pad(-0.2);pts=[b.getNorthWest(),b.getNorthEast(),b.getSouthEast(),b.getSouthWest()];klaar()};
function wis(){pts=[];poly&&poly.remove();poly=null;line&&line.remove();line=null;KT.drawing=false;map.getContainer().style.cursor='';document.getElementById('vklaar').hidden=true;setSt('')}
document.getElementById('vwis').onclick=wis;
map.on('click',e=>{if(!KT.drawing)return;pts.push(e.latlng);redraw()});
map.on('dblclick',e=>{if(!KT.drawing)return;e.originalEvent.preventDefault();klaar()});
map.doubleClickZoom.disable();

// ---------- Kaartbeelden ----------
const W=900,H=640;
function maakView(ll,pad=0.35){
  const m=ll.map(q=>ll2merc(q.lng,q.lat)),xs=m.map(p=>p[0]),ys=m.map(p=>p[1]);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const mpp=Math.max((Math.max(...xs)-Math.min(...xs))*(1+2*pad)/W,(Math.max(...ys)-Math.min(...ys))*(1+2*pad)/H,0.3);
  return {minx:cx-mpp*W/2,maxx:cx+mpp*W/2,miny:cy-mpp*H/2,maxy:cy+mpp*H/2,W,H,mpp,lat:merc2ll(cx,cy)[1]};
}
const px=(v,q)=>{const [x,y]=ll2merc(q.lng,q.lat);return [(x-v.minx)/v.mpp,(v.maxy-y)/v.mpp]};
const wmsUrl=(url,layer,v,extra={})=>url+'?'+new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetMap',styles:'',crs:'EPSG:3857',bbox:[v.minx,v.miny,v.maxx,v.maxy].join(','),width:v.W,height:v.H,layers:layer,...extra});
function afwerking(ctx,v,ll){
  ctx.save();ctx.lineJoin='round';const p=ll.map(q=>px(v,q));
  for(const [c,w] of [['#fff',6],['#d81b60',3]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke()}
  const g=v.mpp*Math.cos(v.lat*Math.PI/180),want=W/5*g,mag=10**Math.floor(Math.log10(want)),len=[1,2,5,10].map(f=>f*mag).filter(x=>x<=want).pop()||mag,lp=len/g;
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(10,H-38,lp+20,28);ctx.fillStyle='#000';ctx.fillRect(20,H-18,lp,5);
  ctx.font='14px sans-serif';ctx.fillText(len>=1000?nl(len/1000)+' km':nl(len,0)+' m',22,H-22);
  ctx.restore();
}
async function naarJpg(cv){const b=await new Promise((res,rej)=>{try{cv.toBlob(res,'image/jpeg',0.85)}catch(e){rej(e)}});return new Uint8Array(await b.arrayBuffer())}
// laag: null = alleen luchtfoto; {orto:'laagnaam'} = historische foto; {url,layer} = WMS over luchtfoto
async function kaart(v,ll,laag){
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  const foto=await loadImg(wmsUrl(ORTO,laag?.orto||'ortofoto_color_vigent',v,{format:'image/jpeg'}));ctx.drawImage(foto,0,0,W,H);
  if(laag?.url){ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(0,0,W,H);const im=await loadImg(wmsUrl(laag.url,laag.layer,v,{format:'image/png',transparent:'true'}));ctx.globalAlpha=0.75;ctx.drawImage(im,0,0,W,H);ctx.globalAlpha=1}
  afwerking(ctx,v,ll);return naarJpg(cv);
}

// ---------- Meetpunten en samenvatting ----------
function binnen(p,pl){let c=false;for(let i=0,j=pl.length-1;i<pl.length;j=i++){const [xi,yi]=pl[i],[xj,yj]=pl[j];if(((yi>p[1])!==(yj>p[1]))&&(p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi))c=!c}return c}
function meetpunten(v,ll){const pp=ll.map(q=>px(v,q)),xs=pp.map(p=>p[0]),ys=pp.map(p=>p[1]);
  for(let n=4;n<12;n++){const out=[];const dx=(Math.max(...xs)-Math.min(...xs))/n,dy=(Math.max(...ys)-Math.min(...ys))/n;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const p=[Math.min(...xs)+dx*(i+.5),Math.min(...ys)+dy*(j+.5)];if(binnen(p,pp))out.push(p.map(Math.round))}
    if(out.length>=12)return out.slice(0,16)}
  return [pp.reduce((a,p)=>[a[0]+p[0]/pp.length,a[1]+p[1]/pp.length],[0,0]).map(Math.round)]}
const SKIP=/^(_uso|gml_id|fid|id|objectid|uuid|identifier|localid|namespace|versionid|bbox|shape|geom|geometry|the_geom|value_0|red|green|blue|inspireid.*|beginlifespanversion|endlifespanversion|legalfoundation.*|.*namespace)$/i;
const VAL=/^(GRAY_INDEX|value|value_list|waarde|Band1|pixel|PALETTE_INDEX)$/i;
const leeg=v=>v===null||v===''||v===undefined||(typeof v==='number'&&(v<=-9999||Math.abs(v)>1e20));
async function meet(d,layer,v,p){
  const [lon,lat]=merc2ll(v.minx+p[0]*v.mpp,v.maxy-p[1]*v.mpp);
  const ctx={bbox:[v.minx,v.miny,v.maxx,v.maxy].join(','),w:v.W,h:v.H,i:p[0],j:p[1],ll:L.latLng(lat,lon)};
  try{const pr=(await KT.gfi(d,layer,ctx))[0];if(!pr)return null;const o={};
    for(const [k,x] of Object.entries(pr)){if(k==='_uso'){o._uso=x;continue}if(SKIP.test(k)||leeg(x)||typeof x==='object')continue;o[VAL.test(k)?'Waarde':k]=x}
    return Object.keys(o).length?o:null}catch(e){return null}}
function samenvat(rs){
  const hit=rs.filter(Boolean),keys=[...new Set(hit.flatMap(Object.keys))].filter(k=>k!=='_uso'&&k!=='Perceel').slice(0,8);
  return {n:rs.length,hit:hit.length,raw:hit,rows:keys.map(k=>{const vs=hit.map(h=>h[k]).filter(x=>!leeg(x));if(!vs.length)return null;
    const num=vs.every(x=>typeof x==='number'||(/^-?\d+([.,]\d+)?$/.test(String(x))));const nv=vs.map(x=>+String(x).replace(',','.'));
    if(num&&new Set(nv).size>3){const s=nv.reduce((a,b)=>a+b,0)/nv.length;return [k,`${nl(Math.min(...nv))} tot ${nl(Math.max(...nv))} (gemiddeld ${nl(s)})`,s]}
    const cnt={};vs.forEach(x=>cnt[x]=(cnt[x]||0)+1);const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]);
    return [k,top.slice(0,5).map(([x,c])=>`${x} (${c}×)`).join('; ')+(top.length>5?' en meer':''),num?nv.reduce((a,b)=>a+b,0)/nv.length:top[0][0]]}).filter(Boolean)};
}
async function legenda(url){try{const b=await (await fetch(url)).blob();if(!b.type.startsWith('image'))return null;const bm=await createImageBitmap(b);
  const cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,bm.width,bm.height);c.drawImage(bm,0,0);
  return {data:await naarJpg(cv),w:bm.width,h:bm.height}}catch(e){return null}}
async function plaatsnaam(ll){try{const c=ll.reduce((a,q)=>[a[0]+q.lat/ll.length,a[1]+q.lng/ll.length],[0,0]);
  const j=await (await fetch(`https://eines.icgc.cat/geocodificador/invers?lat=${c[0]}&lon=${c[1]}&size=1`)).json();const p=j.features?.[0]?.properties||{};return [p.municipi,p.comarca].filter(Boolean).join(', ')}catch(e){return ''}}

let docxLib=null;
async function laadDocx(){if(window.docx)return window.docx;if(!docxLib)docxLib=new Promise((res,rej)=>{const s=document.createElement('script');s.src='../lib/docx-8.5.0.umd.js';s.onload=()=>res(window.docx);s.onerror=()=>rej(new Error('Word-module niet geladen'));document.head.appendChild(s)});return docxLib}

document.getElementById('vmaak').onclick=async()=>{
  if(!poly){setSt('Wijs eerst een gebied aan.');return}
  const knop=document.getElementById('vmaak');knop.disabled=true;
  try{await maakVerslag(poly.getLatLngs()[0])}catch(e){console.error(e);setSt('Verslag maken mislukt: '+e.message)}finally{knop.disabled=false}
};

async function maakVerslag(ll){
  const D=await laadDocx();
  const {Document,Packer,Paragraph,TextRun,HeadingLevel,ImageRun,Table,TableRow,TableCell,WidthType}=D;
  const naam=document.getElementById('vnaam').value.trim()||'gebied';
  const v=maakView(ll),mp=meetpunten(v,ll),m=maat(ll);
  const plaats=await plaatsnaam(ll);
  const datum=new Date().toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'});
  const B=[];let kaartNr=0;const mislukt=[];
  const P=(t,o={})=>new Paragraph({children:[new TextRun({text:t,...o})],spacing:{after:120}});
  const PB=(label,t)=>new Paragraph({children:[new TextRun({text:label+' ',bold:true}),new TextRun(t)],spacing:{after:120}});
  const Hd=(t,l=1)=>new Paragraph({text:t,heading:[HeadingLevel.HEADING_1,HeadingLevel.HEADING_2,HeadingLevel.HEADING_3][l-1],spacing:{before:240,after:120}});
  const bullet=t=>new Paragraph({text:t,bullet:{level:0}});
  const img=(data,w,h)=>new Paragraph({children:[new ImageRun({data,transformation:{width:w,height:h}})]});
  const cap=t=>new Paragraph({children:[new TextRun({text:t,italics:true,size:18})],spacing:{after:160}});
  const tabel=(rows,kop)=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[...(kop?[new TableRow({tableHeader:true,children:kop.map(k=>new TableCell({children:[new Paragraph({children:[new TextRun({text:k,bold:true})]})],shading:{fill:'E8EFE9'}}))})]:[]),...rows.map(r=>new TableRow({children:r.map(c=>new TableCell({children:[new Paragraph(String(c))]}))}))]});
  const kaartBlok=async(laag,bijschrift)=>{try{const d=await kaart(v,ll,laag);B.push(img(d,600,Math.round(600*H/W)),cap(`Kaart ${++kaartNr}. ${bijschrift}`));return true}catch(e){mislukt.push(bijschrift.split(/[.,(]/)[0]);B.push(P(`(Kaart niet beschikbaar: ${bijschrift})`,{italics:true}));return false}};

  // 1. Lagen bemonsteren: huidige keuze per laag plus vaste lagen voor de kansen
  const L_=id=>LAYERS.find(d=>d.id===id);
  const kern=LAYERS.filter(d=>d.cur&&d.fi&&(d.grp!=='Eigen'||(d.wms&&map.hasLayer(d.wms))));
  const extra=[['cob','cobertes_2024'],['cob','cobertes_2009'],['bos','carboni_aeri_total_color_2016_2017'],['elev','model-alcaries-vegetacio-catalunya-lidar-1m-2021-2023'],['capag','capacitat-agrologica'],['decl','AU.Sigpac:recinto'],['n2k','PS.ProtectedSite'],['pein','PS.ProtectedSite'],['bb','AM.ForestManagementArea']]
    .map(([id,n])=>({d:L_(id),name:n})).filter(t=>t.d);
  const taken=[...kern.map(d=>({d,name:d.cur.name})),...extra.filter(t=>!kern.some(d=>d===t.d&&d.cur.name===t.name))];
  let klaarN=0;setSt(`Kaartlagen bevragen op ${mp.length} meetpunten (0 van ${taken.length})...`);
  const uit=await pool(taken,3,async t=>{const rs=await pool(mp,4,p=>meet(t.d,t.name,v,p));setSt(`Kaartlagen bevragen op ${mp.length} meetpunten (${++klaarN} van ${taken.length})...`);return {...t,s:samenvat(rs)}});
  const U=(id,n)=>uit.find(u=>u.d.id===id&&u.name===n)?.s;
  const gem=s=>{const r=s?.rows.find(r=>r[0]==='Waarde');return r?r[2]:undefined};
  const pct=s=>s?Math.round(100*s.hit/s.n):0;
  const top=(s,k)=>s?.rows.find(r=>r[0]===k)?.[1]||'';

  const sp=U('decl','AU.Sigpac:recinto'),c24=U('cob','cobertes_2024'),c09=U('cob','cobertes_2009'),capS=U('capag','capacitat-agrologica'),
        kool=U('bos','carboni_aeri_total_color_2016_2017'),veg=U('elev','model-alcaries-vegetacio-catalunya-lidar-1m-2021-2023'),
        n2k=U('n2k','PS.ProtectedSite'),pein=U('pein','PS.ProtectedSite'),bb=U('bb','AM.ForestManagementArea');
  const usos=(sp?.raw||[]).map(r=>r._uso).filter(Boolean),nU=c=>usos.filter(u=>c.includes(u)).length;
  const fr=(a,b)=>usos.length?Math.round(100*a/usos.length):0;
  const nAgr=nU(['TA','TH','VI','OV','FY','FS','FF','CI','VO','FL']),nWei=nU(['PS','PR','PA']),nBos=nU(['FO','MT']);
  const kv=gem(kool),vh=gem(veg),hel=sp?.rows.find(r=>/helling/i.test(r[0]))?.[2];
  const klasse=s=>(s?.raw||[]).map(r=>String(r.class||'')).filter(Boolean);
  const bos=c=>klasse(c).filter(x=>/bosc/i.test(x)).length,open=c=>klasse(c).filter(x=>/conreu|prat|herbaci/i.test(x)).length;

  // Titel en samenvatting
  B.push(new Paragraph({text:'Gebiedsanalyse '+naam,heading:HeadingLevel.TITLE}),
    P(`Kaartlagen en luchtfoto's door de tijd · ${plaats?plaats+' · ':''}ca. ${nl(m.ha,1)} ha · ${datum}`,{color:'555555'}),
    P('Automatisch gemaakt met Gebiedsanalyse Catalonië (GAC, prototype). Controleer de conclusies en vul de duiding aan.',{italics:true,color:'555555'}));
  B.push(Hd('1. Samenvatting'));
  const sam=[`Het gebied is ongeveer ${nl(m.ha,1)} ha groot (omtrek ${nl(m.km,2)} km)${plaats?` en ligt in ${plaats}`:''}.`];
  if(usos.length)sam.push(`SIGPAC-gebruik op de meetpunten: ${fr(nAgr)}% landbouw, ${fr(nWei)}% weide of struweelweide, ${fr(nBos)}% bos of struweel (${top(sp,'Gebruik')}).`);
  if(hel!==undefined)sam.push(`Gemiddelde perceelhelling ${nl(hel,0)}%.`);
  if(c24?.hit)sam.push(`Bodembedekking 2024: ${top(c24,'class')}.`);
  if(c09?.hit&&c24?.hit){const d1=bos(c24)-bos(c09),d2=open(c24)-open(c09);if(d1||d2)sam.push(`Tussen 2009 en 2024 veranderde op ${Math.abs(d1)} meetpunten de bosbedekking (${d1>0?'meer':'minder'} bos) en op ${Math.abs(d2)} het open land (${d2>0?'meer':'minder'} akker of grasland).`)}
  if(capS?.hit)sam.push(`Landbouwgeschiktheid: ${capS.rows.map(r=>r[1]).join('; ')}.`);
  if(kv!==undefined)sam.push(`Koolstof in bomen gemiddeld ${nl(kv,0)} ton C/ha (2016-2017).`);
  if(vh!==undefined)sam.push(`Vegetatiehoogte gemiddeld ${nl(vh,1)} m (LiDAR 2021-2023).`);
  sam.push(n2k?.hit?`${pct(n2k)}% van de meetpunten ligt in Natura 2000${(window.GAC_N2K?.codes(n2k.raw)||[]).length?' ('+window.GAC_N2K.codes(n2k.raw).map(c=>(window.GAC_N2K.N2K[c]?.naam||'')+' '+c).join(', ').trim()+')':''}.`:'Het gebied ligt niet in Natura 2000 (op de meetpunten).');
  if(pein?.hit)sam.push(`${pct(pein)}% ligt in het PEIN.`);
  if(bb?.hit)sam.push(`${pct(bb)}% ligt in bos met een beheerplan of in publiek bezit.`);
  sam.forEach(t=>B.push(bullet(t)));

  // 2. Gebied en werkwijze
  setSt('Kaarten maken...');
  B.push(Hd('2. Gebied en werkwijze'));
  await kaartBlok(null,'Luchtfoto (ICGC, actueel) met het gebied in roze. Schaalbalk linksonder.');
  B.push(P(`Het gebied is in de kaarttool aangewezen met ${ll.length} hoekpunten. Voor elke kaartlaag zijn ${mp.length} punten in een regelmatig raster binnen het gebied bevraagd. De tabellen hieronder vatten samen wat de lagen op die punten zeggen. Kleine afwijkingen tussen de punten kunnen gemist zijn.`));

  // 3. Per kaartlaag
  B.push(Hd('3. Analyse per kaartlaag'));
  let nr=0;
  for(const d of kern){
    const s=U(d.id,d.cur.name);setSt(`Kaart: ${d.name}...`);
    B.push(Hd(`3.${++nr} ${d.name}`,2));
    await kaartBlok({url:d.url,layer:d.cur.name},`${d.name}${d.subs.length>1?' ('+d.cur.title+')':''}, over de luchtfoto.`);
    const lg=await legenda(KT.legUrl(d));
    if(lg&&lg.h<=1400&&lg.w>20){const w=Math.min(lg.w,420),h=Math.round(lg.h*w/lg.w);B.push(P('Legenda',{bold:true}),img(lg.data,w,Math.min(h,700)))}
    const ux=d.cur.uitleg||d.subs[0].uitleg;if(ux)B.push(PB('Wat is dit?',ux));
    if(s){B.push(PB('Wat zie je?',s.hit?`Op ${s.hit} van de ${s.n} meetpunten geeft deze laag gegevens.`:'Op geen van de meetpunten geeft deze laag gegevens.'));
      if(s.rows.length)B.push(tabel(s.rows.map(r=>[r[0],r[1]]),['Kenmerk','Op de meetpunten']))}
  }

  // 4. Luchtfoto's door de tijd
  B.push(Hd("4. Luchtfoto's: het gebied door de tijd"));
  B.push(P("Luchtfoto's van het ICGC met het gebied in roze. De oudste (1945-1946 en 1956-1957) komen van Amerikaanse vluchten. Let op akkers, terrassen en weiden die later dichtgroeien, en op bosranden, paden en bebouwing. Vul bij elke foto zelf in wat je ziet."));
  const jaren=[['1945-1946','ortofoto_blanc_i_negre_1945-1946'],['1956-1957','ortofoto_blanc_i_negre_1956-1957'],['1970-1977','ortofoto_blanc_i_negre_1970-1977'],['1983-1989','ortofoto_blanc_i_negre_1983-1989'],['2000-2003','ortofoto_color_2000-2003'],['2010','ortofoto_color_2010'],['Nu','ortofoto_color_vigent']];
  let tn=0;for(const [j,n] of jaren){setSt(`Luchtfoto ${j}...`);B.push(Hd(`4.${++tn} ${j}`,2));if(await kaartBlok({orto:n},`Luchtfoto ${j} (ICGC).`))B.push(PB('Wat zie je?','(vul aan)'))}
  B.push(Hd(`4.${++tn} Tijdlijn`,2),tabel(jaren.map(([j])=>[j,'']),['Periode','Wat verandert er in het gebied?']));

  // 5. Kansen
  B.push(Hd('5. Kansen voor boer, overheid en gebiedsproject'));
  const k=[];
  if(nWei||nBos||(vh!==undefined&&vh>0.5))k.push('Begrazing tegen brand (silvopastoralisme): weiden, struweel en open bos lenen zich voor schapen, geiten of koeien. Dat houdt de brandstof laag en levert vlees, kaas of melk op. Aansluiten bij Ramats de Foc (kuddes die brandgevoelige zones begrazen, met eigen productlabel) en bij het brandpreventieplan van Pioneers of Our Time.');
  if(vh!==undefined&&vh>0.5&&vh<4)k.push(`Ladderbrandstof: de vegetatie is gemiddeld ${nl(vh,1)} m hoog. Struiken van 0,5 tot 4 m laten vuur naar de boomkronen klimmen. Begrazing, maaien of dunnen verlaagt dat risico.`);
  if(nBos||kv!==undefined)k.push(`Bosbeheer en koolstof${kv!==undefined?` (gemiddeld ${nl(kv,0)} t C/ha)`:''}: gericht dunnen verlaagt brandrisico en levert hout of biomassa (bijvoorbeeld voor biochar). Extra vastlegging of behoud kan inkomsten geven via een klimaatcreditproject of het Spaanse koolstofregister.`);
  if(nAgr)k.push('Landbouw met natuurwaarde: akkers in een bosrijk landschap werken als brandgang en als leefgebied voor akkervogels, bestuivers en aaseters. Extensieve akkers, randen, heggen en stenen muurtjes behouden; de eco-regelingen van het Spaanse GLB-plan betalen onder meer voor extensieve begrazing, rotatie en bodembedekking.');
  if(hel!==undefined&&hel>15&&nAgr)k.push(`Erosie: gemiddelde helling ${nl(hel,0)}%. Vaste bodembedekking, terrassen en muurtjes onderhouden of omzetten naar (begraasde) weide.`);
  if(c09?.hit&&c24?.hit&&bos(c24)>bos(c09))k.push('Het bos is sinds 2009 toegenomen, waarschijnlijk op verlaten akkers en weiden. Herstel van open plekken (mozaïek) maakt het landschap brandveiliger en rijker aan soorten.');
  if(n2k?.hit||pein?.hit)k.push('Beschermde natuur: beheer moet passen bij de instandhoudingsdoelen. Daartegenover staan Europese middelen (LIFE, GLB-agromilieumaatregelen) en een sterk verhaal voor producten uit het gebied.');
  if(bb?.hit)k.push('Bos met beheerplan of in publiek bezit: er is een beheerder om afspraken mee te maken over begrazing, dunning of brandgangen.');
  (k.length?k:['Geen specifieke kansen afgeleid; bespreek de kaarten met boer en beheerder.']).forEach(t=>B.push(bullet(t)));
  // 5b. Natura 2000 en PEIN: beheerdoelen per gebied
  const NK=window.GAC_N2K;
  if(NK&&(n2k?.hit||pein?.hit)){
    const cs=NK.codes(n2k?.raw),pn=NK.peinNamen(pein?.raw);
    B.push(Hd('Natura 2000 en PEIN: doelen en wat ze betekenen',2));
    for(const c of cs){const g=NK.N2K[c];
      if(!g){B.push(P(`Natura 2000-gebied ${c}: nog geen samenvatting in de tool. Zie het EEA-gebiedsformulier (${NK.SDF(c)}) en het beheerinstrument van de Generalitat.`));continue}
      B.push(Hd(`${g.naam} (${c})`,3),P(`${g.type}, ${g.ha.toLocaleString('nl-NL')} ha. ${g.ligging}`),PB('Doelen:',''));
      g.doelen.forEach(t=>B.push(bullet(t)));B.push(PB('Maatregelen:',''));g.maatregelen.forEach(t=>B.push(bullet(t)));
      B.push(PB('Wat betekent dit voor boeren en begrazing?',g.boer),P('Bronnen: '+g.bronnen.map(([t,u])=>`${t}: ${u}`).join(' · '),{size:18,color:'555555'}))}
    pn.forEach(n=>{const q=NK.PEIN[n];if(q)B.push(PB(`PEIN ${n}${q.ha?` (${q.ha} ha)`:''}:`,q.tekst))});
    B.push(P('Samenvatting gemaakt uit de kernwaardenfiches van de Generalitat (2024) en het beheerinstrument voor de ZEC (2014). Controleer bij de beheerder welke regels en subsidies nu gelden.',{italics:true,color:'555555'}));
  }

  // 6. Gespreksagenda
  B.push(Hd('6. Gespreksagenda'));
  ['Wie is eigenaar en wie gebruikt de grond? Eigenaren zijn geen open data; perceelnummers staan in SIGPAC en het kadaster.',
   'Welke percelen geeft de boer op in de verzamelaanvraag (DUN), en welke GLB-eco-regelingen gebruikt hij al?',
   'Is er belangstelling voor begrazing van bos en struweel (Ramats de Foc), en wat is daarvoor nodig: water, rasters, een herder, afzet?',
   'Hoe past het gebied in het brandpreventieplan van de gemeente en van Pioneers of Our Time? Waar liggen strategische brandgangen?',
   ...(n2k?.hit||pein?.hit?['Welke instandhoudingsdoelen gelden in het Natura 2000- of PEIN-gebied, en welk beheer draagt daaraan bij?']:[]),
   'Willen we de koolstof in bos en bodem meten (nulmeting) en is er interesse in klimaatcredits?',
   "Wat laten de oude luchtfoto's zien over vroeger gebruik, en zit daar een kans in (terrassen, weiden, waterlopen)?",
   'Welk eindbeeld hebben boer, gemeente en gebiedsproject over tien jaar?'].forEach(t=>B.push(bullet(t)));

  // 7. Bronnen
  B.push(Hd('7. Bronnen en beperkingen'));
  ['Luchtfoto\'s, bodemkaart, landbouwgeschiktheid, bodembedekking, LiDAR-hoogte en vegetatiehoogte, bosvoorraad: Institut Cartogràfic i Geològic de Catalunya (ICGC).',
   'Natura 2000, PEIN, bosbeheer, water en SIGPAC-landgebruik: Infraestructura de Dades Espacials de Catalunya (IDEC, Generalitat).',
   'SIGPAC-percelen: Ministerio de Agricultura, Pesca y Alimentación (MAPA) en de SIGPAC-consultadienst.',
   `Beperkingen: de analyse gebruikt ${mp.length} meetpunten; de bosvoorraad is van 2016-2017; de bodemkaart 1:25.000 dekt niet heel Catalonië. Gewasaangifte (DUN), brandhistorie, habitats en begrazing zitten nog niet in deze lagen. De tekst is automatisch samengesteld en vraagt om eigen duiding.`].forEach(t=>B.push(bullet(t)));

  setSt('Word-bestand maken...');
  const doc=new Document({creator:'Gebiedsanalyse Catalonië (GAC)',title:'Gebiedsanalyse '+naam,styles:{default:{document:{run:{font:'Calibri',size:22}}}},sections:[{children:B}]});
  const blob=await Packer.toBlob(doc);
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`Gebiedsanalyse_${naam.replace(/[^\w-]+/g,'_')}.docx`;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  setSt(`Klaar: ${a.download} is gedownload (${kaartNr} kaarten${mislukt.length?'; niet gelukt: '+mislukt.join(', '):''}).`);
  const pv=document.getElementById('vprev');pv.hidden=false;pv.innerHTML='<summary>Samenvatting uit het verslag</summary><ul>'+sam.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>';
}
})();
