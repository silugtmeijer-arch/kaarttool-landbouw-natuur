// Topotijdreis-laag en Word-verslag voor de percelen uit Mijn bedrijf.
// Gebruikt window.KT (gezet in index.html): LAYERS, INFO, DUID, KANS, map, esc.
(()=>{
const {LAYERS,INFO,DUID,KANS,map,esc}=window.KT;

// ---------- Aanvraag aan een kaartdienst met tijdslimiet ----------
// Antwoordt een dienst niet, dan gaat de rest door. De tijd loopt pas als de aanvraag echt start (hooguit 12 tegelijk per dienst),
// zodat wachten in de rij niet als uitval telt. Na 3 keer geen antwoord slaan we die kaartlaag 2 minuten over.
KT.haalLimiet=15000;
const TEGELIJK=12,RUST=120000,rijen={},stil=new Map();
KT.haal=(url,naam)=>new Promise((res,rej)=>{
  const u=new URL(url,location.href),laag=u.searchParams.get('layers')||'',sl=u.origin+u.pathname+'|'+laag,rij=rijen[u.origin]||(rijen[u.origin]={n:0,w:[]});
  const uit=()=>{const s=stil.get(sl);return s&&s.n>=3&&Date.now()-s.t<RUST};
  const volgende=()=>{while(rij.n<TEGELIJK&&rij.w.length) rij.w.shift()()};
  rij.w.push(()=>{
    if(uit()){const e=new Error('kaartdienst antwoordt niet');e.name='TimeoutError';return rej(e)}
    rij.n++;
    // De inhoud hoort ook binnen de tijd te komen: daarom hier al helemaal inlezen
    fetch(url,{signal:AbortSignal.timeout(KT.haalLimiet)}).then(async r=>{const b=await r.blob();stil.delete(sl);res(new Response(b,{status:r.status,headers:{'Content-Type':r.headers.get('Content-Type')||''}}))})
      .catch(e=>{if(e.name==='TimeoutError'){const s=stil.get(sl);stil.set(sl,{n:(s&&Date.now()-s.t<RUST?s.n:0)+1,t:Date.now(),naam:naam||laag||u.hostname})}rej(e)})
      .finally(()=>{rij.n--;volgende()});
  });
  volgende();
});
// Kaartlagen die de afgelopen 2 minuten geen antwoord gaven
KT.stilleLagen=()=>[...new Set([...stil.values()].filter(s=>Date.now()-s.t<RUST).map(s=>s.naam))];
KT.stilTekst=l=>l?.length?`Geen antwoord gekregen van: ${l.join(', ')}. Deze gegevens kunnen bij een deel van de percelen ontbreken. Probeer het later opnieuw.`:'';

const R=6378137,SPAN=2*Math.PI*R;
const RD='+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs';
const merc2ll=(x,y)=>[x/R*180/Math.PI,(2*Math.atan(Math.exp(y/R))-Math.PI/2)*180/Math.PI];
const ll2merc=(lon,lat)=>[lon*Math.PI/180*R,Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*R];
const toRD=(lon,lat)=>proj4(RD,[lon,lat]);
const nl=(v,d=2)=>Number(v).toLocaleString('nl-NL',{maximumFractionDigits:d});
const LUCHT=(z,x,y)=>`https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/${z}/${x}/${y}.jpeg`;

function loadImg(url,cors=true){return new Promise((res,rej)=>{const i=new Image();if(cors)i.crossOrigin='anonymous';const t=setTimeout(()=>{rej(new Error('laden duurt te lang'));i.src=''},30000);i.onload=()=>{clearTimeout(t);res(i)};i.onerror=()=>{clearTimeout(t);rej(new Error('laden mislukt'))};i.src=url})}
async function pool(items,n,fn){const out=new Array(items.length);let k=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(k<items.length){const i=k++;out[i]=await fn(items[i],i)}}));return out}

// ---------- Topotijdreis (Kadaster via Esri Nederland, tegels in RD) ----------
const TT='https://tiles.arcgis.com/tiles/nSZVuSZjHpEZZbRo/arcgis/rest/services/Historische_tijdreis_';
const OX=-30515500,OY=31112400,R0=3251.206502413005;
const JAREN=[1815,1850,1870,1900,1915,1930,1940,1950,1960,1965,1970,1975,1980,1988,1990,2000,2005,2007,2012,2016];
// Teken de RD-tegels van een jaar in een canvas met een Web Mercator-uitsnede (view)
async function drawRD(ctx,view,jaar,cors=true){
  const c=[[0,0],[view.W,0],[0,view.H]].map(([px,py])=>{const mx=view.minx+px*(view.maxx-view.minx)/view.W,my=view.maxy-py*(view.maxy-view.miny)/view.H;return toRD(...merc2ll(mx,my))});
  const c3=toRD(...merc2ll(view.maxx,view.miny));
  const xs=[...c.map(p=>p[0]),c3[0]],ys=[...c.map(p=>p[1]),c3[1]];
  const mpp=Math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1])/view.W;
  const z=Math.max(0,Math.min(11,Math.round(Math.log2(R0/mpp)))),res=R0/2**z,ts=256*res;
  const c0=Math.floor((Math.min(...xs)-OX)/ts),c1=Math.floor((Math.max(...xs)-OX)/ts),r0=Math.floor((OY-Math.max(...ys))/ts),r1=Math.floor((OY-Math.min(...ys))/ts);
  if((c1-c0+1)*(r1-r0+1)>120) return 0;
  const cv=document.createElement('canvas');cv.width=(c1-c0+1)*256;cv.height=(r1-r0+1)*256;const ic=cv.getContext('2d');
  let n=0;const jobs=[];
  for(let col=c0;col<=c1;col++)for(let row=r0;row<=r1;row++)jobs.push(loadImg(`${TT}${jaar}/MapServer/tile/${z}/${row}/${col}`,cors).then(im=>{ic.drawImage(im,(col-c0)*256,(row-r0)*256);n++}).catch(()=>{}));
  await Promise.all(jobs);
  if(!n) return 0;
  // affiene transformatie tussen tussencanvas (RD-pixels) en uitvoer
  const p=c.map(([X,Y])=>[(X-OX)/res-c0*256,(OY-Y)/res-r0*256]),o=[[0,0],[view.W,0],[0,view.H]];
  const a1=p[1][0]-p[0][0],b1=p[1][1]-p[0][1],a2=p[2][0]-p[0][0],b2=p[2][1]-p[0][1],det=a1*b2-a2*b1;
  const u1=o[1][0]-o[0][0],v1=o[1][1]-o[0][1],u2=o[2][0]-o[0][0],v2=o[2][1]-o[0][1];
  const A=(u1*b2-u2*b1)/det,C=(u2*a1-u1*a2)/det,B=(v1*b2-v2*b1)/det,D=(v2*a1-v1*a2)/det;
  const E=o[0][0]-A*p[0][0]-C*p[0][1],F=o[0][1]-B*p[0][0]-D*p[0][1];
  ctx.save();ctx.setTransform(A,B,C,D,E,F);ctx.imageSmoothingQuality='high';ctx.drawImage(cv,0,0);ctx.restore();
  return n;
}
const TopoLayer=L.GridLayer.extend({createTile(co,done){
  const t=document.createElement('canvas');t.width=t.height=256;const ts=SPAN/2**co.z,minx=co.x*ts-SPAN/2,maxy=SPAN/2-co.y*ts;
  drawRD(t.getContext('2d'),{minx,maxx:minx+ts,miny:maxy-ts,maxy,W:256,H:256},this.options.jaar,false).then(()=>done(null,t),e=>done(e,t));return t}});
let topo=null;
{
  const el=document.createElement('div');el.className='lay';
  el.innerHTML=`<label><input type="checkbox" id="c-topo"> Topotijdreis (historische kaarten) <span class="grp">Geschiedenis</span></label>
  <select id="s-topo" aria-label="Jaar">${JAREN.map(j=>`<option${j===1930?' selected':''}>${j}</option>`).join('')}</select>
  <input type="range" id="o-topo" min="0" max="1" step="0.05" value="0.85" aria-label="Transparantie">`;
  document.getElementById('layers').prepend(el);
  const cb=el.querySelector('input'),sel=el.querySelector('select'),rng=el.querySelector('input[type=range]');
  const make=()=>{if(topo)map.removeLayer(topo);topo=new TopoLayer({jaar:+sel.value,opacity:+rng.value,zIndex:150,attribution:'Topotijdreis: Kadaster / Esri Nederland',maxNativeZoom:17,maxZoom:19});if(cb.checked)topo.addTo(map);KT.renderLegend()};
  cb.onchange=()=>{el.classList.toggle('on',cb.checked);cb.checked?topo.addTo(map):map.removeLayer(topo);KT.renderLegend()};
  sel.onchange=make;rng.oninput=()=>topo.setOpacity(+rng.value);make();
  KT.topoLegend=()=>topo&&map.hasLayer(topo)?`<div class="lg"><h3>Topotijdreis ${esc(sel.value)}</h3><p>Topografische kaart zoals die in ${esc(sel.value)} beschikbaar was (Kadaster, dezelfde kaarten als topotijdreis.nl). Kies een ander jaar om te zien hoe het landschap veranderde: ontginning, verkaveling, bos, bebouwing en water. Sommige jaren tonen hetzelfde kaartblad, omdat er toen geen nieuwe kaart was.</p></div>`:'';
}

// ---------- Verslag voor de percelen uit Mijn bedrijf (aangeroepen via KT.verslag) ----------
let setSt=()=>{};
map.doubleClickZoom.disable();
KT.meetpunten=(rings,n)=>meetpunten(rings,n);
function maat1(ll){const p=ll.map(q=>toRD(q.lng,q.lat));let a=0,o=0;for(let i=0;i<p.length;i++){const j=(i+1)%p.length;a+=p[i][0]*p[j][1]-p[j][0]*p[i][1];o+=Math.hypot(p[j][0]-p[i][0],p[j][1]-p[i][1])}return {ha:Math.abs(a)/2/1e4,km:o/1000}}
const maat=rings=>rings.map(maat1).reduce((s,m)=>({ha:s.ha+m.ha,km:s.km+m.km}),{ha:0,km:0});

// ---------- Verslag ----------
const W=900,H=640;
function maakView(ll,pad=0.35){
  const m=ll.map(q=>ll2merc(q.lng,q.lat)),xs=m.map(p=>p[0]),ys=m.map(p=>p[1]);
  let cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const mpp=Math.max((Math.max(...xs)-Math.min(...xs))*(1+2*pad)/W,(Math.max(...ys)-Math.min(...ys))*(1+2*pad)/H,0.3);
  return {minx:cx-mpp*W/2,maxx:cx+mpp*W/2,miny:cy-mpp*H/2,maxy:cy+mpp*H/2,W,H,mpp,lat:merc2ll(cx,cy)[1]};
}
const px=(v,q)=>{const [x,y]=ll2merc(q.lng,q.lat);return [(x-v.minx)/v.mpp,(v.maxy-y)/v.mpp]};
async function drawXYZ(ctx,v,urlFn){
  const z=Math.max(0,Math.min(19,Math.round(Math.log2(SPAN/256/v.mpp)))),ts=SPAN/2**z;
  const x0=Math.floor((v.minx+SPAN/2)/ts),x1=Math.floor((v.maxx+SPAN/2)/ts),y0=Math.floor((SPAN/2-v.maxy)/ts),y1=Math.floor((SPAN/2-v.miny)/ts);
  const jobs=[];for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)jobs.push(loadImg(urlFn(z,x,y)).then(im=>ctx.drawImage(im,(x*ts-SPAN/2-v.minx)/v.mpp,(v.maxy-(SPAN/2-y*ts))/v.mpp,ts/v.mpp+0.6,ts/v.mpp+0.6)).catch(()=>{}));
  await Promise.all(jobs);
}
const wmsUrl=(url,layer,v,extra={})=>url+'?'+new URLSearchParams({service:'WMS',version:'1.3.0',styles:'',crs:'EPSG:3857',bbox:[v.minx,v.miny,v.maxx,v.maxy].join(','),width:v.W,height:v.H,layers:layer,...extra});
function afwerking(ctx,v,rings){
  ctx.save();ctx.lineJoin='round';
  for(const [c,w] of [['#fff',6],['#d81b60',3]]){ctx.strokeStyle=c;ctx.lineWidth=w;for(const ll of rings){const p=ll.map(q=>px(v,q));ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.stroke()}}
  const g=v.mpp*Math.cos(v.lat*Math.PI/180),want=W/5*g,mag=10**Math.floor(Math.log10(want)),len=[1,2,5,10].map(f=>f*mag).filter(x=>x<=want).pop()||mag,lp=len/g;
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(10,H-38,lp+20,28);ctx.fillStyle='#000';ctx.fillRect(20,H-18,lp,5);
  ctx.font='14px sans-serif';ctx.fillText(len>=1000?nl(len/1000)+' km':nl(len,0)+' m',22,H-22);
  ctx.restore();
}
async function canvasNaarPng(cv){const b=await new Promise((res,rej)=>{try{cv.toBlob(res,'image/jpeg',0.85)}catch(e){rej(e)}});return new Uint8Array(await b.arrayBuffer())}
async function kaart(v,rings,laag){
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  if(laag?.topo){ctx.globalAlpha=1;const n=await drawRD(ctx,v,laag.topo);if(!n)throw new Error('geen kaartbladen')}
  else{await drawXYZ(ctx,v,LUCHT);if(laag){ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(0,0,W,H);const im=await loadImg(wmsUrl(laag.url,laag.layer,v,{request:'GetMap',format:'image/png',transparent:'true'}));ctx.globalAlpha=0.75;ctx.drawImage(im,0,0,W,H);ctx.globalAlpha=1}}
  afwerking(ctx,v,rings);return canvasNaarPng(cv);
}
function binnen(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>p[1])!==(yj>p[1]))&&(p[0]<(xj-xi)*(p[1]-yi)/(yj-yi)+xi))c=!c}return c}
// Meetpunten in mercator binnen de ringen van één perceel (raster, ca. n punten)
function meetpunten(rings,n=16){const R=rings.map(ll=>ll.map(q=>ll2merc(q.lng,q.lat))),pp=R.flat(),xs=pp.map(p=>p[0]),ys=pp.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let best=[];
  for(let k=4;k<60;k++){const out=[];const dx=(x1-x0)/k,dy=(y1-y0)/k;
    for(let i=0;i<k;i++)for(let j=0;j<k;j++){const p=[x0+dx*(i+.5),y0+dy*(j+.5)];if(R.some(r=>binnen(p,r)))out.push(p)}
    best=out;if(out.length>=n)break}
  if(!best.length)best=[[(x0+x1)/2,(y0+y1)/2]];
  const stap=best.length/n;return best.length<=n?best:Array.from({length:n},(_,i)=>best[Math.floor(i*stap)])}
const SKIP=/(^|_)(gml_id|fid|id|objectid|uuid|identifier|localid|namespace|versionid|bbox|shape|geom|the_geom|beginlifespan|endlifespan|inspireid)$/i;
const VAL=/^(value_list|GRAY_INDEX|value|waarde|Band1|pixel|PALETTE_INDEX)$/i;
const leeg=v=>v===null||v===''||v===undefined||(typeof v==='number'&&(v<=-9999||Math.abs(v)>1e20));
async function gfi(url,layer,p){
  const m=15,v={minx:p[0]-m,maxx:p[0]+m,miny:p[1]-m,maxy:p[1]+m,W:31,H:31};
  try{const j=await (await KT.haal(wmsUrl(url,layer,v,{request:'GetFeatureInfo',query_layers:layer,i:15,j:15,info_format:'application/json',feature_count:1}))).json();
    const pr=j.features?.[0]?.properties;if(!pr)return null;const o={};for(const [k,x] of Object.entries(pr)){if(SKIP.test(k)||leeg(x)||typeof x==='object')continue;o[VAL.test(k)?'Waarde':k]=x}return Object.keys(o).length?o:null}catch(e){return null}}
function samenvat(rs){
  const hit=rs.filter(Boolean),keys=[...new Set(hit.flatMap(Object.keys))].slice(0,8);
  return {n:rs.length,hit:hit.length,rows:keys.map(k=>{const vs=hit.map(h=>h[k]).filter(x=>!leeg(x));if(!vs.length)return null;
    const num=vs.every(x=>typeof x==='number'||(/^-?\d+([.,]\d+)?$/.test(String(x))));const nv=vs.map(x=>+String(x).replace(',','.'));
    if(num&&new Set(nv).size>3){const s=nv.reduce((a,b)=>a+b,0)/nv.length;return [k,`${nl(Math.min(...nv))} tot ${nl(Math.max(...nv))} (gemiddeld ${nl(s)})`,s]}
    const cnt={};vs.forEach(x=>cnt[x]=(cnt[x]||0)+1);const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]);
    return [k,top.slice(0,5).map(([x,c])=>`${typeof x==='number'?nl(x):x} (${c}×)`).join('; ')+(top.length>5?' en meer':''),num?nv.reduce((a,b)=>a+b,0)/nv.length:top[0][0]]}).filter(Boolean)};
}
async function legenda(url){try{const b=await (await KT.haal(url)).blob();if(!b.type.startsWith('image'))return null;const bm=await createImageBitmap(b);
  const cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,bm.width,bm.height);c.drawImage(bm,0,0);
  return {data:await canvasNaarPng(cv),w:bm.width,h:bm.height}}catch(e){return null}}
async function plaatsnaam(ll){ll=ll.flat();try{const c=ll.reduce((a,q)=>[a[0]+q.lat/ll.length,a[1]+q.lng/ll.length],[0,0]);
  const j=await (await KT.haal(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/reverse?lat=${c[0]}&lon=${c[1]}&rows=1&type=woonplaats`)).json();return j.response?.docs?.[0]?.weergavenaam||''}catch(e){return ''}}

let docxLib=null;
async function laadDocx(){if(window.docx)return window.docx;if(!docxLib)docxLib=new Promise((res,rej)=>{const s=document.createElement('script');s.src='lib/docx-8.5.0.umd.js';s.onload=()=>res(window.docx);s.onerror=()=>rej(new Error('Word-module niet geladen'));document.head.appendChild(s)});return docxLib}

// opts: {rings:[[{lat,lng}...]], naam, status:fn(tekst), percelen:n, extra:async(H)=>{} (eigen hoofdstukken na 'Bedrijf en werkwijze')}
KT.verslag=async opts=>{setSt=opts.status||(()=>{});try{return await maakVerslag(opts)}finally{setSt=()=>{}}};

async function maakVerslag(opts){
  const rings=opts.rings,ll=rings.flat();
  const D=await laadDocx();
  const {Document,Packer,Paragraph,TextRun,HeadingLevel,ImageRun,Table,TableRow,TableCell,WidthType,AlignmentType}=D;
  const naam=opts.naam||'Mijn bedrijf';
  const v=maakView(ll),m=maat(rings);
  const percelen=opts.percelen||rings.map((r,i)=>({naam:'Perceel '+(i+1),rings:[r]}));
  const mp=percelen.flatMap((pc,pi)=>meetpunten(pc.rings,16).map(p=>({p,pi})));
  const plaats=await plaatsnaam(ll);
  const datum=new Date().toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'});
  const B=[];let kaartNr=0,hNr=0;const mislukt=[];
  const P=(t,o={})=>new Paragraph({children:[new TextRun({text:t,...o})],spacing:{after:120}});
  const PB=(label,t)=>new Paragraph({children:[new TextRun({text:label+' ',bold:true}),new TextRun(t)],spacing:{after:120}});
  const Hd=(t,l=1)=>new Paragraph({text:l===1&&!/^\d/.test(t)?(++hNr)+'. '+t:t,heading:[HeadingLevel.HEADING_1,HeadingLevel.HEADING_2,HeadingLevel.HEADING_3][l-1],spacing:{before:240,after:120}});
  const bullet=t=>new Paragraph({text:t,bullet:{level:0}});
  const img=(data,w,h)=>new Paragraph({children:[new ImageRun({data,transformation:{width:w,height:h}})]});
  const cap=t=>new Paragraph({children:[new TextRun({text:t,italics:true,size:18})],spacing:{after:160}});
  const tabel=(rows,kop)=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[...(kop?[new TableRow({tableHeader:true,children:kop.map(k=>new TableCell({children:[new Paragraph({children:[new TextRun({text:k,bold:true})]})],shading:{fill:'E8EFE9'}}))})]:[]),...rows.map(r=>new TableRow({children:r.map(c=>new TableCell({children:[new Paragraph(String(c))]}))}))]});
  const kaartBlok=async(laag,bijschrift)=>{try{const d=await kaart(v,rings,laag);B.push(img(d,600,Math.round(600*H/W)),cap(`Kaart ${++kaartNr}. ${bijschrift}`));return true}catch(e){mislukt.push(bijschrift.split(/[.,(]/)[0]);B.push(P(`(Kaart niet beschikbaar: ${bijschrift})`,{italics:true}));return false}};

  // 1. lagen bemonsteren
  const kern=LAYERS.filter(d=>d.cur&&!['ank','bodem2','dw','ndep'].includes(d.id)&&(!d.verborgen||(opts.provIds||[]).includes(d.id))&&(d.grp!=='Eigen'||(d.wms&&map.hasLayer(d.wms))));
  const ankLagen=['ndep','ank','bodem2','dw'].map(id=>LAYERS.find(d=>d.id===id)).filter(d=>d&&d.subs?.length);
  const taken=[...kern.map(d=>({d,sub:d.cur})),...ankLagen.flatMap(d=>d.subs.map(sub=>({d,sub})))];
  let klaarN=0;setSt(`Kaartlagen bevragen op ${mp.length} meetpunten (0 van ${taken.length})...`);
  const uit=await pool(taken,3,async t=>{const rs=await pool(mp,6,q=>gfi(t.d.url,t.sub.name,q.p));t.per=percelen.map((_,pi)=>samenvat(rs.filter((x,k)=>mp[k].pi===pi)));setSt(`Kaartlagen bevragen op ${mp.length} meetpunten (${++klaarN} van ${taken.length})...`);return {...t,s:samenvat(rs)}});
  const R_=id=>uit.find(u=>u.d.id===id&&u.sub===u.d.cur);
  const ank=uit.filter(u=>ankLagen.includes(u.d));
  const waarde=s=>s.rows.find(r=>r[0]==='Waarde')?.[2];

  // feiten voor samenvatting en agenda
  const brp=R_('brp')?.s,nnn=R_('nnn')?.s,n2k=R_('n2k')?.s,bod=R_('bodem')?.s,gw=R_('gw')?.s,ahn=R_('ahn')?.s;
  const dwIn=ank.filter(u=>u.d.id==='dw'&&u.s.hit>0).map(u=>INFO[u.sub.name]?.[0]||u.sub.title);
  const cbal=ank.find(u=>u.sub.name==='altr_a06_ri_bodemcbalans');const cb=cbal&&waarde(cbal.s);
  const gewas=brp?.rows.find(r=>r[0]==='gewas')?.[1]||'';const cat=brp?.rows.find(r=>r[0]==='category')?.[1]||'';
  const pct=s=>s?Math.round(100*s.hit/s.n):0;

  // Titel
  B.push(new Paragraph({text:'Bedrijfsanalyse '+naam,heading:HeadingLevel.TITLE}),
    P(`Natuurinclusief ondernemen · ${plaats?plaats+' · ':''}ca. ${nl(m.ha,1)} ha · ${datum}`,{color:'555555'}),
    P('Automatisch gemaakt met Natuurondernemer NL (NNL, prototype). Controleer de conclusies en vul de duiding aan.',{italics:true,color:'555555'}));
  const sam=[`Het bedrijf heeft ${rings.length} ${rings.length===1?'perceel':'percelen'} in de analyse, samen ongeveer ${nl(m.ha,1)} ha${plaats?`, bij ${plaats}`:''}.`];
  if(brp)sam.push(brp.hit?`${pct(brp)}% van de meetpunten ligt op een opgegeven landbouwperceel (BRP). Gewassen: ${gewas||cat}.`:'Op de meetpunten liggen geen opgegeven landbouwpercelen (BRP).');
  if(bod&&bod.hit)sam.push(`Bodem: ${(bod.rows.find(r=>/name|naam|omschrijving/i.test(r[0]))||bod.rows[0])[1]}.`);
  if(gw&&gw.hit&&/[a-z]/i.test((gw.rows.find(r=>/gt|trap|klasse/i.test(r[0]))||gw.rows[0])[1].replace(/\(\d+×\)/g,'')))sam.push(`Grondwatertrap: ${(gw.rows.find(r=>/gt|trap|klasse/i.test(r[0]))||gw.rows[0])[1]}.`);
  if(ahn&&waarde(ahn)!==undefined)sam.push(`Maaiveldhoogte gemiddeld ${nl(waarde(ahn))} m ten opzichte van NAP.`);
  if(nnn)sam.push(nnn.hit?`${pct(nnn)}% van de meetpunten ligt in het Natuurnetwerk Nederland (NNN).`:'De percelen liggen niet in het Natuurnetwerk Nederland (op de meetpunten).');
  if(n2k)sam.push(n2k.hit?`${pct(n2k)}% van de meetpunten ligt in een Natura 2000-gebied.`:'De percelen liggen niet in Natura 2000.');
  if(dwIn.length)sam.push(`Drinkwaterbescherming: (deels) in ${dwIn.join(', ').toLowerCase()}.`);
  if(cb!==undefined)sam.push(`Koolstofbalans landbouwgrond gemiddeld ${nl(cb)} ton C/ha/jaar: ${DUID.altr_a06_ri_bodemcbalans(cb).toLowerCase()}.`);
  const H={Hd,P,PB,bullet,tabel,img,cap,hNr:()=>hNr};
  const feiten={plaats,ha:m.ha,brp,nnn,n2k,dwIn,cb,pct,gewas,cat};
  // 1. Inleiding: het bedrijf
  B.push(Hd('Inleiding: het bedrijf'));
  B.push(P('Dit verslag geeft een eerste beeld van wat dit bedrijf kan bijdragen aan natuur en landschap in het gebied, en wat dat kan opleveren. Het is bedoeld als basis voor het gesprek tussen boer, adviseur, terreinbeheerder, agrarisch collectief en provincie. Eerst komen het bedrijf als geheel, tips voor een natuurinclusieve bedrijfsvoering en de plannen in het gebied. Daarna volgen de details per perceel en per kaart.'));
  if(opts.inleiding){const ex=await opts.inleiding(H,feiten);if(ex)B.push(...ex)}
  B.push(P('In het kort',{bold:true}));
  (opts.inleiding?sam.slice(1):sam).forEach(t=>B.push(bullet(t)));
  setSt('Kaarten maken...');
  await kaartBlok(null,'Luchtfoto (PDOK, actueel) met de percelen in roze. Schaalbalk linksonder.');

  // 2. Tips natuurinclusief
  B.push(Hd('Tips voor een natuurinclusieve bedrijfsvoering'));
  if(opts.tips){const ex=await opts.tips(H,feiten);if(ex)B.push(...ex)}
  const kansen=[];
  if(/natuur|gras/i.test(gewas+cat))kansen.push('Er is grasland of natuurterrein opgegeven: begrazing, maaien en afzet van maaisel (voer, strooisel, bodemverbeteraar) zijn concrete samenwerkingskansen met een terreinbeheerder.');
  ank.filter(u=>u.d.id==='ank'&&u.s.hit&&KANS[u.sub.name]).forEach(u=>{const w=waarde(u.s);kansen.push(`${INFO[u.sub.name]?.[0]||u.sub.title}${w!==undefined?` (gemiddeld ${nl(w)}${DUID[u.sub.name]?', '+DUID[u.sub.name](w).toLowerCase():''})`:''}: ${KANS[u.sub.name]}`)});
  if(kansen.length){B.push(P('Kansen uit de landelijke kaarten (RIVM, Atlas Natuurlijk Kapitaal)',{bold:true}));kansen.forEach(t=>B.push(bullet(t)))}

  // 3. Gebiedsambities en gebiedsprocessen
  B.push(Hd('Gebiedsambities en gebiedsprocessen: zo draag je bij'));
  if(opts.gebied){const ex=await opts.gebied(H,feiten);if(ex)B.push(...ex)}
  if(dwIn.length)B.push(PB('Drinkwater.',`Het bedrijf ligt (deels) in ${dwIn.join(', ').toLowerCase()}. Extensieve teelten, minder bemesting en natuurinclusieve randen zijn hier extra waardevol. Vraag het drinkwaterbedrijf en de provincie naar het gebiedsdossier en vergoedingen.`));

  if(opts.extra){setSt('Percelen, kruidenrijk grasland en simulatie...');const ex=await opts.extra(H);if(ex)B.push(...ex)}

  // Per kaartlaag
  B.push(Hd('Analyse per kaartlaag'));
  let nr=0;
  for(const d of kern){
    const u=R_(d.id);setSt(`Kaart: ${d.name}...`);
    B.push(Hd(`${hNr}.${++nr} ${d.name}`,2));
    await kaartBlok({url:d.url,layer:d.cur.name},`${d.name}${d.subs.length>1?' ('+(INFO[d.cur.name]?.[0]||d.cur.title)+')':''}, over de luchtfoto.`);
    const lg=await legenda(KT.legUrl(d));
    if(lg&&lg.h<=1400){const w=Math.min(lg.w,420),h=Math.round(lg.h*w/lg.w);B.push(P('Legenda',{bold:true}),img(lg.data,w,Math.min(h,700)))}
    else B.push(P('Legenda: te groot voor dit verslag; bekijk hem in Natuurondernemer NL.',{italics:true}));
    if(d.uitleg||INFO[d.cur.name])B.push(PB('Wat is dit?',INFO[d.cur.name]?.[1]||d.uitleg));
    if(u){B.push(PB('Wat zie je?',u.s.hit?`Op ${u.s.hit} van de ${u.s.n} meetpunten geeft deze laag gegevens.`:'Op geen van de meetpunten geeft deze laag gegevens.'));
      if(u.s.rows.length)B.push(P('Hele bedrijf',{bold:true}),tabel(u.s.rows.map(r=>[r[0],r[1]]),['Kenmerk','Op de meetpunten']));
      if(percelen.length>1&&u.s.hit)B.push(P('Per perceel',{bold:true}),tabel(percelen.map((pc,pi)=>{const ps=u.per[pi];return [pc.naam,ps.hit?ps.rows.slice(0,3).map(r=>(r[0]==='Waarde'?'':r[0]+': ')+r[1]).join(' | '):'geen gegevens']}),['Perceel','Op de meetpunten in het perceel']));}
  }
  // ecosysteemdiensten
  B.push(Hd(`${hNr}.${++nr} Stikstof, bodem en ecosysteemdiensten (RIVM)`,2));
  const ankKaart=LAYERS.find(d=>d.id==='ank');
  if(ankKaart?.cur)await kaartBlok({url:ankKaart.url,layer:ankKaart.cur.name},`${INFO[ankKaart.cur.name]?.[0]||ankKaart.cur.title} (RIVM, Atlas Natuurlijk Kapitaal).`);
  B.push(P('Gemiddelde waarde op de meetpunten per kaart. Het zijn landelijke modelkaarten: gebruik ze als startpunt voor het gesprek, niet als meting op het perceel.'));
  B.push(tabel(ank.map(u=>{const w=waarde(u.s);const naamS=INFO[u.sub.name]?.[0]||u.sub.title;
    const txt=u.s.hit?(w!==undefined?(u.s.rows.find(r=>r[0]==='Waarde')[1]):u.s.rows.map(r=>r[1]).join('; ')):'geen data / niet in zone';
    return [naamS,txt,w!==undefined&&DUID[u.sub.name]?DUID[u.sub.name](w):'']}),['Kaart','Op de meetpunten (hele bedrijf)','Duiding']));
  if(percelen.length>1){const num=ank.filter(u=>waarde(u.s)!==undefined);if(num.length){B.push(P('Gemiddelde per perceel',{bold:true}));
    B.push(tabel(num.map(u=>[INFO[u.sub.name]?.[0]||u.sub.title,...percelen.map((_,pi)=>{const w=waarde(u.per[pi]);return w!==undefined?nl(w):'-'})]),['Kaart',...percelen.map(pc=>pc.naam)]))}}

  // 4. Topotijdreis
  B.push(Hd('Topotijdreis: het bedrijf door de tijd'));
  B.push(P('Historische topografische kaarten van het Kadaster (dezelfde kaarten als topotijdreis.nl), met de percelen in roze. Per jaar staat de meest recente kaart die toen beschikbaar was; daarom lijken sommige jaren op elkaar. Vul bij elke kaart zelf in wat je ziet.'));
  const tj=[1900,1930,1950,1965,1975,1988,2000,2012,2016];let tn=0;
  for(const j of tj){setSt(`Topotijdreis ${j}...`);B.push(Hd(`${hNr}.${++tn} ${j}`,2));if(await kaartBlok({topo:j},`Topotijdreis ${j}.`))B.push(PB('Wat zie je?','(vul aan)'))}
  B.push(Hd(`${hNr}.${++tn} Nu: luchtfoto`,2),P('Zie kaart 1.'));
  B.push(Hd(`${hNr}.${++tn} Tijdlijn`,2),tabel(tj.map(j=>[String(j),'']),['Jaar','Wat verandert er in het gebied?']));

  // 6. Gespreksagenda
  B.push(Hd('Gespreksagenda boer en terreinbeheerder'));
  const ag=['Wie is eigenaar en wie is gebruiker van de grond? Eigendom is geen open data; controleer dit bij het Kadaster of de beheerder.'];
  if(nnn?.hit)ag.push('Welke natuurdoelen en beheertypen gelden volgens het natuurbeheerplan van de provincie, en past begrazing of maaibeheer daarbij?');
  if(brp?.hit)ag.push('Wie geeft de percelen nu op in het BRP, en is er ruimte voor andere afspraken (pacht, beheerovereenkomst, seizoenscontract)?');
  ag.push('Is er belangstelling voor agrarisch natuurbeheer (ANLb) via het agrarisch collectief, zoals bloemrijke randen of overgangszones?');
  if(dwIn.length)ag.push('Hoe spelen het drinkwaterbedrijf en het waterschap mee in afspraken over bemesting en peil?');
  if(cb!==undefined)ag.push('Willen we de bodemkoolstof meten (nulmeting) en is er interesse in koolstofcertificaten?');
  ag.push('Welk eindbeeld heeft de beheerder voor ogen, en wat wil de boer over tien jaar met het bedrijf?','Wat laat de Topotijdreis zien over vroeger gebruik, en zit daar een kans in (oude kavels, water, houtwallen)?');
  ag.forEach(t=>B.push(bullet(t)));

  // Bronnen en werkwijze
  B.push(Hd('Werkwijze, bronnen en beperkingen'));
  B.push(P(`De percelen zijn in Natuurondernemer NL onder "Mijn bedrijf" aangeklikt, ingetekend of ingelezen. Elke kaartlaag is per perceel bevraagd op ongeveer 16 punten in een regelmatig raster binnen het perceel, samen ${mp.length} punten. Kleine afwijkingen tussen de punten kunnen gemist zijn.`));
  ['Gewaspercelen: RVO, BRP, via PDOK. Bodemkaart, grondwaterspiegeldiepte en geomorfologische kaart: Basisregistratie Ondergrond (BRO), via PDOK.','Hoogte: AHN, via PDOK. Luchtfoto: Beeldmateriaal Nederland, via PDOK. NNN: provincies, via PDOK. Natura 2000: RVO, via PDOK.','Stikstof, bodem, ecosysteemdiensten en drinkwater: RIVM, Atlas Natuurlijk Kapitaal.','Historische kaarten: Kadaster, via de Historische tijdreis-diensten van Esri Nederland (dezelfde kaarten als topotijdreis.nl).',
   `Beperkingen: de analyse gebruikt ongeveer 16 meetpunten per perceel (${mp.length} in totaal); RIVM-lagen zijn landelijke modelkaarten; de stikstofkaart is oud (voor actuele cijfers: AERIUS). Eigendom van grond is geen open data. De kaarten van het natuurbeheerplan komen van de provincie en kunnen per jaar veranderen. De tekst is automatisch samengesteld en vraagt om eigen duiding.`].forEach(t=>B.push(bullet(t)));

  setSt('Word-bestand maken...');
  const doc=new Document({creator:'Natuurondernemer NL (NNL)',title:'Bedrijfsanalyse '+naam,styles:{default:{document:{run:{font:'Calibri',size:22}}}},sections:[{children:B}]});
  const blob=await Packer.toBlob(doc);
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`Bedrijfsanalyse_${naam.replace(/[^\w-]+/g,'_')}.docx`;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  setSt(`Klaar: ${a.download} is gedownload (${kaartNr} kaarten${mislukt.length?'; niet gelukt: '+mislukt.join(', '):''}).`);
  return {bestand:a.download,kaarten:kaartNr,mislukt,samenvatting:sam};
}
})();
