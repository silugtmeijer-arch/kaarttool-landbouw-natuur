// Cursusversie (HAS, ondernemen met natuur, thuisopdracht M2 en M3 2026-2027).
// 1) Reliëf uit AHN (DTM 0,5 m) met dynamische kleuren, schaduw en hoogtelijnen, berekend in de browser.
// 2) Dwarsdoorsnede: lijn tekenen, hoogteprofiel, statistieken, CSV en afbeelding voor het verslag.
// 3) Thuisopdracht: per opdracht de juiste lagen aan, bronnen uit bijlage 1 en de boorstaat (bijlage 2).
// Hoogtes komen uit de PDOK AHN WCS (GeoTIFF, float32) en worden gelezen met geotiff.js.
{
const {map,esc}=window.KT;
const WCS='https://service.pdok.nl/rws/ahn/wcs/v1_0';
const NODATA=v=>!(v>-100&&v<400);
const $=id=>document.getElementById(id);
const nl=(v,d=2)=>v==null||isNaN(v)?'-':v.toLocaleString('nl-NL',{minimumFractionDigits:d,maximumFractionDigits:d});
const MERC=L.CRS.EPSG3857;

// ---------- AHN ophalen ----------
async function dtm(b,w,h,laag){ // b = {minx,miny,maxx,maxy} in EPSG:3857
  const c='http://www.opengis.net/def/crs/EPSG/0/3857';
  const u=`${WCS}?service=WCS&version=2.0.1&request=GetCoverage&CoverageId=${laag||'dtm_05m'}&format=image/tiff&subsettingcrs=${c}&outputcrs=${c}`+
    `&subset=x(${b.minx.toFixed(2)},${b.maxx.toFixed(2)})&subset=y(${b.miny.toFixed(2)},${b.maxy.toFixed(2)})&scaleSize=x(${w}),y(${h})`;
  const r=await fetch(u);if(!r.ok) throw new Error('AHN gaf HTTP '+r.status);
  const t=await GeoTIFF.fromArrayBuffer(await r.arrayBuffer()),img=await t.getImage();
  const [d]=await img.readRasters();const W=img.getWidth(),H=img.getHeight();
  return {d,w:W,h:H,b};
}
// Hoogte op een punt (bilineair, nodata = null)
function waarde(R,x,y){
  const fx=(x-R.b.minx)/(R.b.maxx-R.b.minx)*R.w-.5,fy=(R.b.maxy-y)/(R.b.maxy-R.b.miny)*R.h-.5;
  const i=Math.floor(fx),j=Math.floor(fy);if(i<-1||j<-1||i>R.w-1||j>R.h-1) return null;
  const g=(a,b)=>{a=Math.min(R.w-1,Math.max(0,a));b=Math.min(R.h-1,Math.max(0,b));const v=R.d[b*R.w+a];return NODATA(v)?null:v};
  const v00=g(i,j),v10=g(i+1,j),v01=g(i,j+1),v11=g(i+1,j+1),s=[v00,v10,v01,v11];
  if(s.some(v=>v==null)){const ok=s.filter(v=>v!=null);if(!ok.length) return null;return g(Math.round(fx),Math.round(fy))??ok[0]}
  const ax=fx-i,ay=fy-j;return v00*(1-ax)*(1-ay)+v10*ax*(1-ay)+v01*(1-ax)*ay+v11*ax*ay;
}
function percentielen(d,p1,p2){const a=[];const st=Math.max(1,Math.floor(d.length/40000));for(let i=0;i<d.length;i+=st){const v=d[i];if(!NODATA(v)) a.push(v)}
  if(!a.length) return null;a.sort((x,y)=>x-y);return [a[Math.floor(p1*(a.length-1))],a[Math.floor(p2*(a.length-1))]]}

// ---------- kleuren (zoals de AHN-viewer: laag blauw, hoog bruinrood) ----------
const STOPS=[[0,[43,79,214]],[.18,[95,179,240]],[.38,[127,208,107]],[.58,[242,232,90]],[.78,[232,135,58]],[1,[140,45,28]]];
function kleur(t){t=Math.max(0,Math.min(1,t));for(let k=1;k<STOPS.length;k++) if(t<=STOPS[k][0]){const[a,ca]=STOPS[k-1],[b,cb]=STOPS[k],f=(t-a)/(b-a);return ca.map((v,i)=>Math.round(v+(cb[i]-v)*f))}return STOPS.at(-1)[1]}
const GRAD=`linear-gradient(90deg,${STOPS.map(([t,c])=>`rgb(${c}) ${t*100}%`).join(',')})`;
const STAPPEN=[.1,.2,.25,.5,1,2,2.5,5,10,20,25,50];
const autoStap=(lo,hi)=>STAPPEN.find(s=>(hi-lo)/s<=9)||100;

// Reliëfbeeld tekenen op een canvas: kleuren, schaduw, hoogtelijnen
function teken(R,o){
  const {w,h,d}=R,cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d'),im=ctx.createImageData(w,h),px=im.data;
  const lat=MERC.unproject(L.point((R.b.minx+R.b.maxx)/2,(R.b.miny+R.b.maxy)/2)).lat,k=Math.cos(lat*Math.PI/180);
  const cx=(R.b.maxx-R.b.minx)/w*k,cy=(R.b.maxy-R.b.miny)/h*k; // celgrootte in echte meters
  const at=(i,j)=>{i=Math.min(w-1,Math.max(0,i));j=Math.min(h-1,Math.max(0,j));const v=d[j*w+i];return NODATA(v)?null:v};
  const az=135*Math.PI/180,alt=45*Math.PI/180 /* zon uit het NW (315°), als wiskundige hoek */,zf=o.overdrijf||3;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const v=d[j*w+i],p=4*(j*w+i);if(NODATA(v)){px[p+3]=0;continue}
    let [r,g,b]=kleur((v-o.lo)/(o.hi-o.lo||1));
    if(o.schaduw){const z=x=>x==null?v:x;
      const dzdx=(z(at(i+1,j))-z(at(i-1,j)))/(2*cx)*zf,dzdy=(z(at(i,j+1))-z(at(i,j-1)))/(2*cy)*zf;
      const sl=Math.atan(Math.hypot(dzdx,dzdy)),asp=Math.atan2(dzdy,-dzdx);
      let s=Math.sin(alt)*Math.cos(sl)+Math.cos(alt)*Math.sin(sl)*Math.cos(az-asp);s=Math.max(0,s);
      const f=.45+.65*s;r=Math.min(255,r*f);g=Math.min(255,g*f);b=Math.min(255,b*f)}
    px[p]=r;px[p+1]=g;px[p+2]=b;px[p+3]=255}
  ctx.putImageData(im,0,0);
  if(o.lijnen) hoogtelijnen(ctx,R,o.stap,o.lw||1,(cx+cy)/2);
  return cv;
}
// Marching squares op een licht gladgestreken raster
function hoogtelijnen(ctx,R,stap,lw,cel){
  const {w,h,d}=R,r=Math.max(1,Math.min(6,Math.round(1.5/(cel||1))));
  const blur=(src,horiz)=>{const out=new Float32Array(w*h);
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){let t=0,n=0;for(let k=-r;k<=r;k++){const x=horiz?i+k:i,y=horiz?j:j+k;if(x<0||y<0||x>=w||y>=h) continue;const v=src[y*w+x];if(!isNaN(v)){t+=v;n++}}out[j*w+i]=n?t/n:NaN}return out};
  const s0=new Float32Array(w*h);for(let k=0;k<w*h;k++) s0[k]=NODATA(d[k])?NaN:d[k];
  const s=blur(blur(s0,true),false);
  for(let k=0;k<w*h;k++) if(isNaN(s0[k])) s[k]=NaN;
  const paden=new Map();
  for(let j=0;j<h-1;j++) for(let i=0;i<w-1;i++){
    const a=s[j*w+i],b=s[j*w+i+1],c=s[(j+1)*w+i+1],e=s[(j+1)*w+i];if(isNaN(a)||isNaN(b)||isNaN(c)||isNaN(e)) continue;
    const mn=Math.min(a,b,c,e),mx=Math.max(a,b,c,e);
    for(let L0=Math.ceil(mn/stap)*stap;L0<=mx;L0+=stap){
      const pt=[];const r=(p,q)=>(L0-p)/(q-p);
      if((a<L0)!==(b<L0)) pt.push([i+.5+r(a,b),j+.5]);
      if((b<L0)!==(c<L0)) pt.push([i+1.5,j+.5+r(b,c)]);
      if((e<L0)!==(c<L0)) pt.push([i+.5+r(e,c),j+1.5]);
      if((a<L0)!==(e<L0)) pt.push([i+.5,j+.5+r(a,e)]);
      if(pt.length<2) continue;
      const key=Math.round(L0/stap);let p=paden.get(key);if(!p){p=[];paden.set(key,p)}
      p.push(pt[0],pt[1]);if(pt.length===4) p.push(pt[2],pt[3]);
    }}
  for(const [key,p] of paden){const dik=key%5===0;ctx.strokeStyle=dik?'rgba(20,20,20,.85)':'rgba(30,30,30,.55)';ctx.lineWidth=(dik?1.6:.8)*lw;
    ctx.beginPath();for(let k=0;k<p.length;k+=2){ctx.moveTo(p[k][0],p[k][1]);ctx.lineTo(p[k+1][0],p[k+1][1])}ctx.stroke()}
}

// ---------- paneel bovenaan de linkerkolom ----------
const aside=document.querySelector('aside'),zoek=$('hits');
const sec=document.createElement('div');sec.id='cursus';
sec.innerHTML=`<h2>Cursus: hoogte en reliëf (AHN)</h2>
<div class="lay" id="rel-box">
  <label><input type="checkbox" id="rel-aan"> Reliëf AHN (dynamische kleuren) <span class="grp">Hoogte</span></label>
  <div id="rel-opties" hidden>
    <label class="opt"><input type="radio" name="rel-laag" value="dtm_05m" checked> Maaiveld (DTM)</label>
    <label class="opt"><input type="radio" name="rel-laag" value="dsm_05m"> Met bomen en gebouwen (DSM)</label>
    <label class="opt"><input type="checkbox" id="rel-schaduw" checked> Schaduw (reliëf beter zichtbaar)</label>
    <label class="opt"><input type="checkbox" id="rel-lijnen" checked> Hoogtelijnen om de <select id="rel-stap"><option value="auto">auto</option>${STAPPEN.slice(0,9).map(s=>`<option value="${s}">${nl(s,s<1?2:0)} m</option>`).join('')}</select></label>
    <label class="opt"><input type="checkbox" id="rel-vast"> Kleurschaal vastzetten (niet aanpassen bij verschuiven)</label>
    <input type="range" id="rel-op" min="0" max="1" step="0.05" value="0.85" aria-label="Transparantie">
    <div id="rel-leg"></div>
  </div>
  <p class="s" style="margin:6px 0 0">De kleuren rekken mee met wat je in beeld hebt, net als de "dynamische stijl" in de AHN-viewer. Zo zie je ook kleine hoogteverschillen in een vlak gebied.</p>
</div>
<div class="rij"><button type="button" id="prof-knop">Teken dwarsdoorsnede</button></div>
<p class="s" id="prof-uitleg" hidden>Klik op de kaart om de lijn te zetten (meerdere punten mag). Dubbelklik op het laatste punt of druk op Klaar.</p>
<div class="rij" id="prof-rij" hidden><button type="button" id="prof-klaar">Klaar</button><button type="button" class="licht" id="prof-stop">Annuleer</button></div>
<h2>Thuisopdracht M2 en M3</h2>
<div id="opdr"></div>`;
zoek.after(sec);

const st=document.createElement('style');st.textContent=`
#cursus [hidden]{display:none!important}
#cursus .opt{display:flex;gap:6px;align-items:center;font-weight:400;font-size:13px;margin-top:6px}#cursus .opt select{font-size:12px;padding:2px}
#cursus .rij{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#cursus .rij button{padding:5px 10px;font-size:13px}#cursus button.licht,#profiel button.licht{background:#fff;color:var(--acc);border:1px solid var(--acc)}
#rel-leg .bar{height:12px;border-radius:3px;margin:8px 0 2px}#rel-leg .sch{display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}
#opdr details{border:1px solid var(--line);border-radius:8px;margin-bottom:6px;padding:6px 10px;font-size:13px}#opdr summary{cursor:pointer;font-weight:600}
#opdr ol,#opdr ul{padding-left:18px;margin:6px 0}#opdr li{margin-bottom:5px}#opdr button{padding:3px 8px;font-size:12px;margin:2px 4px 2px 0}
#hoogte-uit{background:rgba(255,255,255,.92);padding:4px 8px;border-radius:6px;font:12px system-ui;box-shadow:0 1px 4px rgba(0,0,0,.25)}
#profiel{position:absolute;left:10px;right:10px;bottom:24px;z-index:1000;background:#fff;border-radius:10px;box-shadow:0 4px 20px rgba(0,0,0,.3);padding:10px 14px;max-height:62%;overflow:auto;font-size:13px}
#profiel h3{margin:0;font-size:14px}#profiel .kop{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
#profiel .stats{display:flex;gap:14px;flex-wrap:wrap;color:var(--muted);margin:4px 0}#profiel .stats b{color:var(--ink)}
#profiel svg{width:100%;height:auto;display:block}#profiel button{padding:4px 10px;font-size:13px}
#map{position:relative}`;
document.head.appendChild(st);

// ---------- reliëflaag ----------
map.createPane('relief').style.zIndex=350; // boven de kaartlagen, onder lijnen en percelen
let relOv=null,relR=null,relSchaal=null,relBezig=0;
const opt=()=>({laag:document.querySelector('input[name=rel-laag]:checked').value,schaduw:$('rel-schaduw').checked,lijnen:$('rel-lijnen').checked,stap:$('rel-stap').value,vast:$('rel-vast').checked});
async function relief(){
  if(!$('rel-aan').checked) return;
  const nr=++relBezig,leg=$('rel-leg');
  if(map.getZoom()<12){relOv&&relOv.remove();relOv=null;relR=null;leg.innerHTML='<p class="s" style="margin:6px 0 0">Zoom verder in om het reliëf te zien (gebied tot ca. 10 km breed).</p>';return}
  const sz=map.getSize(),f=Math.min(1,1100/Math.max(sz.x,sz.y)),w=Math.round(sz.x*f),h=Math.round(sz.y*f);
  const bb=map.getBounds(),p1=MERC.project(bb.getSouthWest()),p2=MERC.project(bb.getNorthEast());
  const b={minx:p1.x,miny:p1.y,maxx:p2.x,maxy:p2.y};const o=opt();
  leg.innerHTML='<p class="s" style="margin:6px 0 0">Hoogte laden...</p>';
  try{
    const R=await dtm(b,w,h,o.laag);if(nr!==relBezig) return;
    let s=percentielen(R.d,.02,.98);if(!s){leg.innerHTML='<p class="s" style="margin:6px 0 0">Geen hoogtegegevens in beeld (water of buiten Nederland).</p>';return}
    if(o.vast&&relSchaal) s=relSchaal; else relSchaal=s;
    if(s[1]-s[0]<.2){const m=(s[0]+s[1])/2;s=[m-.1,m+.1]}
    const stap=o.stap==='auto'?autoStap(s[0],s[1]):+o.stap;
    const cv=teken(R,{lo:s[0],hi:s[1],schaduw:o.schaduw,lijnen:o.lijnen,stap});
    const url=cv.toDataURL('image/png');relR=R;
    if(relOv){relOv.setUrl(url);relOv.setBounds(bb)} else relOv=L.imageOverlay(url,bb,{opacity:+$('rel-op').value,pane:'relief',interactive:false,attribution:'AHN / PDOK'}).addTo(map);
    leg.innerHTML=`<div class="bar" style="background:${GRAD}"></div><div class="sch"><span>${nl(s[0])} m</span><span>m t.o.v. NAP</span><span>${nl(s[1])} m</span></div>`+
      (o.lijnen?`<p class="s" style="margin:4px 0 0">Hoogtelijnen om de ${nl(stap,stap<1?2:0)} m; elke 5e lijn is dikker. Laagste 2% en hoogste 2% vallen buiten de schaal.</p>`:'');
  }catch(e){if(nr===relBezig) leg.innerHTML=`<p class="s" style="margin:6px 0 0;color:#a33">Hoogte laden mislukt: ${esc(e.message)}</p>`}
}
let tmo=null;const later=()=>{clearTimeout(tmo);tmo=setTimeout(relief,250)};
map.on('moveend',later);
$('rel-aan').onchange=e=>{const on=e.target.checked;$('rel-opties').hidden=!on;$('rel-box').classList.toggle('on',on);
  if(on) relief(); else{relOv&&relOv.remove();relOv=null;relR=null;relSchaal=null}};
['rel-schaduw','rel-lijnen','rel-stap'].forEach(id=>$(id).onchange=relief);
document.querySelectorAll('input[name=rel-laag]').forEach(r=>r.onchange=()=>{relSchaal=null;relief()});
$('rel-vast').onchange=e=>{if(!e.target.checked){relSchaal=null;relief()}};
$('rel-op').oninput=e=>relOv&&relOv.setOpacity(+e.target.value);

// Hoogte onder de muis
const Uit=L.Control.extend({onAdd(){const d=L.DomUtil.create('div');d.id='hoogte-uit';d.hidden=true;return d}});
new Uit({position:'bottomright'}).addTo(map);
map.on('mousemove',e=>{const el=$('hoogte-uit');if(!relR||!relOv){el.hidden=true;return}
  const p=MERC.project(e.latlng),v=waarde(relR,p.x,p.y);el.hidden=false;
  el.textContent=v==null?'Hoogte: geen data (water?)':`AHN ${opt().laag==='dsm_05m'?'DSM':'DTM'} · hoogte ${nl(v)} m NAP`});
map.on('mouseout',()=>{$('hoogte-uit').hidden=true});

// ---------- dwarsdoorsnede ----------
let tekenPts=[],tekenLijn=null,profLijn=null,profMark=null,profiel=null;
const stijl={color:'#b0172a',weight:3};
function stopTekenen(){KT.drawing=false;map.doubleClickZoom.enable();map.getContainer().style.cursor='';$('prof-uitleg').hidden=true;$('prof-rij').hidden=true;$('prof-knop').hidden=false;tekenPts=[];tekenLijn&&tekenLijn.remove();tekenLijn=null}
$('prof-knop').onclick=()=>{stopTekenen();KT.drawing=true;map.doubleClickZoom.disable();map.getContainer().style.cursor='crosshair';$('prof-uitleg').hidden=false;$('prof-rij').hidden=false;$('prof-knop').hidden=true};
$('prof-stop').onclick=stopTekenen;
$('prof-klaar').onclick=()=>{if(tekenPts.length>=2){const p=tekenPts.slice();stopTekenen();maakProfiel(p)}};
// klik = punt erbij; tweede klik van een dubbelklik = klaar
map.on('click',e=>{if(!KT.drawing||$('prof-rij').hidden) return;
  if(e.originalEvent&&e.originalEvent.detail>=2){if(tekenPts.length>=2){const p=tekenPts.slice();stopTekenen();maakProfiel(p)}return}
  tekenPts.push(e.latlng);tekenLijn&&tekenLijn.remove();tekenLijn=L.polyline(tekenPts,{...stijl,dashArray:'6 6'}).addTo(map)});

async function maakProfiel(pts){
  profLijn&&profLijn.remove();profLijn=L.polyline(pts,stijl).addTo(map);
  const seg=[];let tot=0;for(let i=1;i<pts.length;i++){const d=map.distance(pts[i-1],pts[i]);seg.push(d);tot+=d}
  toonPaneel(`<div class="kop"><h3>Dwarsdoorsnede laden...</h3></div>`);
  const P=pts.map(p=>MERC.project(p));
  const minx=Math.min(...P.map(p=>p.x)),maxx=Math.max(...P.map(p=>p.x)),miny=Math.min(...P.map(p=>p.y)),maxy=Math.max(...P.map(p=>p.y));
  const k=Math.cos(pts[0].lat*Math.PI/180),pad=Math.max(20,tot*.03)/k;
  const b={minx:minx-pad,maxx:maxx+pad,miny:miny-pad,maxy:maxy+pad};
  // resolutie: 0,5 m als het kan, anders zo fijn als past in 1600 pixels
  const res=Math.max(.5/k,Math.max(b.maxx-b.minx,b.maxy-b.miny)/1600);
  const w=Math.max(8,Math.round((b.maxx-b.minx)/res)),h=Math.max(8,Math.round((b.maxy-b.miny)/res));
  const laag=opt().laag;
  let R;try{R=await dtm(b,w,h,laag)}catch(e){toonPaneel(`<div class="kop"><h3>Dwarsdoorsnede</h3><button type="button" class="licht" id="prof-sluit">Sluiten</button></div><p style="color:#a33">Hoogte laden mislukt: ${esc(e.message)}</p>`);$('prof-sluit').onclick=sluit;return}
  const n=Math.min(600,Math.max(60,Math.round(tot/Math.max(.5,res*k)))),rijen=[];
  for(let s=0;s<=n;s++){let afst=tot*s/n,i=0;while(i<seg.length-1&&afst>seg[i]){afst-=seg[i];i++}
    const f=seg[i]?Math.min(1,afst/seg[i]):0,x=P[i].x+(P[i+1].x-P[i].x)*f,y=P[i].y+(P[i+1].y-P[i].y)*f;
    const ll=MERC.unproject(L.point(x,y)),v=waarde(R,x,y);rijen.push({d:tot*s/n,ll,v})}
  profiel={pts,rijen,tot,R,laag,b};
  tekenProfiel();
}
function stats(r){const v=r.map(x=>x.v).filter(x=>x!=null);if(!v.length) return null;
  const mn=Math.min(...v),mx=Math.max(...v),gem=v.reduce((a,b)=>a+b,0)/v.length;return {mn,mx,gem,n:v.length,gat:r.length-v.length,
    begin:r[0].v,eind:r.at(-1).v,dmin:r.find(x=>x.v===mn).d,dmax:r.find(x=>x.v===mx).d}}
const kmm=d=>d>=1000?nl(d/1000,2)+' km':nl(d,0)+' m';
function grafiekSvg(r,tot,W=820,H=260){
  const s=stats(r);if(!s) return '<p>Geen hoogtegegevens langs deze lijn (water of buiten Nederland).</p>';
  const ml=58,mr=14,mt=12,mb=34,iw=W-ml-mr,ih=H-mt-mb;
  let lo=s.mn,hi=s.mx;if(hi-lo<.4){const m=(hi+lo)/2;lo=m-.2;hi=m+.2}const pd=(hi-lo)*.08;lo-=pd;hi+=pd;
  const X=d=>ml+d/tot*iw,Y=v=>mt+(hi-v)/(hi-lo)*ih;
  const ys=STAPPEN.find(t=>(hi-lo)/t<=6)||100,yt=[];for(let v=Math.ceil(lo/ys)*ys;v<=hi;v+=ys) yt.push(v);
  const xs=[1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000].find(t=>tot/t<=8)||10000,xt=[];for(let d=0;d<=tot;d+=xs) xt.push(d);
  let pad='',vlak='',open=false,start=0;
  r.forEach((p,i)=>{if(p.v==null){if(open){vlak+=`L${X(r[i-1].d)},${mt+ih}L${X(start)},${mt+ih}Z`;open=false}return}
    if(!open){pad+=`M${X(p.d)},${Y(p.v)}`;vlak+=`M${X(p.d)},${Y(p.v)}`;open=true;start=p.d}else{pad+=`L${X(p.d)},${Y(p.v)}`;vlak+=`L${X(p.d)},${Y(p.v)}`}});
  if(open) vlak+=`L${X(r.at(-1).d)},${mt+ih}L${X(start)},${mt+ih}Z`;
  const yd=ys<1?2:ys<10?1:0;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,Segoe UI,sans-serif" font-size="12">
  <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98a4b" stop-opacity=".55"/><stop offset="1" stop-color="#c98a4b" stop-opacity=".08"/></linearGradient></defs>
  <rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/>
  ${yt.map(v=>`<line x1="${ml}" x2="${ml+iw}" y1="${Y(v)}" y2="${Y(v)}" stroke="${Math.abs(v)<1e-9?'#3a6fb0':'#e3e5e8'}" stroke-width="${Math.abs(v)<1e-9?1.2:1}"${Math.abs(v)<1e-9?' stroke-dasharray="5 4"':''}/><text x="${ml-6}" y="${Y(v)+4}" text-anchor="end" fill="#555">${nl(v,yd)} m</text>`).join('')}
  ${xt.map(d=>`<line x1="${X(d)}" x2="${X(d)}" y1="${mt+ih}" y2="${mt+ih+4}" stroke="#888"/><text x="${X(d)}" y="${mt+ih+17}" text-anchor="middle" fill="#555">${kmm(d)}</text>`).join('')}
  <path d="${vlak}" fill="url(#pg)"/><path d="${pad}" fill="none" stroke="#7a3b12" stroke-width="1.6" stroke-linejoin="round"/>
  <line x1="${ml}" x2="${ml}" y1="${mt}" y2="${mt+ih}" stroke="#888"/><line x1="${ml}" x2="${ml+iw}" y1="${mt+ih}" y2="${mt+ih}" stroke="#888"/>
  <text x="14" y="${mt+ih/2}" transform="rotate(-90 14 ${mt+ih/2})" text-anchor="middle" fill="#555">hoogte (m NAP)</text>
  <text x="${ml+iw}" y="${H-3}" text-anchor="end" fill="#555">afstand langs de lijn</text>
  <line id="pc" x1="0" x2="0" y1="${mt}" y2="${mt+ih}" stroke="#b0172a" visibility="hidden"/><circle id="pp" r="4" fill="#b0172a" visibility="hidden"/>
  <rect id="ph" x="${ml}" y="${mt}" width="${iw}" height="${ih}" fill="transparent" data-ml="${ml}" data-iw="${iw}" data-lo="${lo}" data-hi="${hi}" data-mt="${mt}" data-ih="${ih}"/>
  </svg>`;
}
function statsHtml(s,tot){return s?`<div class="stats"><span>Lengte <b>${kmm(tot)}</b></span><span>Laagste <b>${nl(s.mn)} m NAP</b> (op ${kmm(s.dmin)})</span><span>Hoogste <b>${nl(s.mx)} m NAP</b> (op ${kmm(s.dmax)})</span><span>Verschil <b>${nl(s.mx-s.mn)} m</b></span><span>Gemiddeld <b>${nl(s.gem)} m NAP</b></span>${s.gat?`<span>${s.gat} punten zonder data (water)</span>`:''}</div>`:''}
function toonPaneel(html){if(!$('profiel')){const d=document.createElement('div');d.id='profiel';map.getContainer().appendChild(d);L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d)}$('profiel').innerHTML=html}
function sluit(){$('profiel')?.remove();profLijn&&profLijn.remove();profLijn=null;profMark&&profMark.remove();profMark=null;profiel=null}
function tekenProfiel(){
  const {rijen,tot,laag}=profiel,s=stats(rijen);
  toonPaneel(`<div class="kop"><h3>Dwarsdoorsnede · AHN ${laag==='dsm_05m'?'DSM (met bomen en gebouwen)':'DTM (maaiveld)'}</h3>
   <div class="rij" style="margin:0"><button type="button" id="prof-png">Afbeelding voor verslag</button><button type="button" class="licht" id="prof-kopie">Kopieer afbeelding</button><button type="button" class="licht" id="prof-csv">Download CSV</button><button type="button" class="licht" id="prof-nieuw">Nieuwe lijn</button><button type="button" class="licht" id="prof-sluit">Sluiten</button></div></div>
   ${statsHtml(s,tot)}<div id="prof-g">${grafiekSvg(rijen,tot)}</div><p class="s" id="prof-pos" style="margin:2px 0 0">Beweeg over de grafiek: de rode stip op de kaart laat zien waar je bent.</p>`);
  $('prof-sluit').onclick=sluit;$('prof-nieuw').onclick=()=>{sluit();$('prof-knop').click()};
  $('prof-csv').onclick=csv;$('prof-png').onclick=()=>afbeelding().then(b=>b&&download(b,`dwarsdoorsnede_${datum()}.png`));
  $('prof-kopie').onclick=async e=>{const b=await afbeelding();try{await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);e.target.textContent='Gekopieerd'}catch(err){download(b,`dwarsdoorsnede_${datum()}.png`)}};
  const svg=$('prof-g').querySelector('svg'),hit=svg.querySelector('#ph');if(!hit) return;
  const ml=+hit.dataset.ml,iw=+hit.dataset.iw,lo=+hit.dataset.lo,hi=+hit.dataset.hi,mt=+hit.dataset.mt,ih=+hit.dataset.ih;
  hit.addEventListener('mousemove',ev=>{const pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse());
    const d=Math.max(0,Math.min(tot,(q.x-ml)/iw*tot)),r=rijen[Math.round(d/tot*(rijen.length-1))];
    svg.querySelector('#pc').setAttribute('x1',q.x);svg.querySelector('#pc').setAttribute('x2',q.x);svg.querySelector('#pc').setAttribute('visibility','visible');
    const c=svg.querySelector('#pp');if(r.v!=null){c.setAttribute('cx',ml+r.d/tot*iw);c.setAttribute('cy',mt+(hi-r.v)/(hi-lo)*ih);c.setAttribute('visibility','visible')}else c.setAttribute('visibility','hidden');
    if(!profMark) profMark=L.circleMarker(r.ll,{radius:6,color:'#fff',weight:2,fillColor:'#b0172a',fillOpacity:1}).addTo(map);else profMark.setLatLng(r.ll);
    $('prof-pos').textContent=`Op ${kmm(r.d)}: ${r.v==null?'geen data (water)':nl(r.v)+' m NAP'}`});
  hit.addEventListener('mouseleave',()=>{profMark&&profMark.remove();profMark=null});
}
const datum=()=>new Date().toISOString().slice(0,10);
function download(blob,naam){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=naam;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
function csv(){const {rijen}=profiel;const rd=window.proj4?(ll=>proj4('EPSG:4326',RDDEF,[ll.lng,ll.lat])):null;
  const kop='afstand_m;hoogte_m_nap;lat;lon'+(rd?';x_rd;y_rd':'');
  const r=rijen.map(p=>{const c=rd?rd(p.ll):null;return [p.d.toFixed(2),p.v==null?'':p.v.toFixed(3),p.ll.lat.toFixed(7),p.ll.lng.toFixed(7)].concat(c?[c[0].toFixed(2),c[1].toFixed(2)]:[]).join(';').replace(/\./g,',')});
  download(new Blob(['\ufeff'+kop+'\n'+r.join('\n')],{type:'text/csv;charset=utf-8'}),`dwarsdoorsnede_${datum()}.csv`)}
const RDDEF='+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs';

// Afbeelding: grafiek links, reliëfkaartje met de lijn rechts, statistiek eronder (zoals in de AHN-viewer)
async function afbeelding(){
  const {rijen,tot,R,pts,laag}=profiel,s=stats(rijen);if(!s) return null;
  const W=1600,H=720,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#14161a';c.font='600 24px system-ui,Segoe UI,sans-serif';
  c.fillText(`Dwarsdoorsnede AHN ${laag==='dsm_05m'?'DSM':'DTM'} · ${kmm(tot)} · ${nl(s.mn)} tot ${nl(s.mx)} m NAP`,24,38);
  // grafiek
  const svg=grafiekSvg(rijen,tot,860,520).replace(/<line id="pc"[^>]*\/>|<circle id="pp"[^>]*\/>|<rect id="ph"[^>]*\/>/g,'');
  const img=await new Promise((ok,nok)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=nok;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
  c.drawImage(img,10,60,860,520);
  // kaartje
  const lo=percentielen(R.d,.02,.98),stap=autoStap(lo[0],lo[1]),kaart=teken(R,{lo:lo[0],hi:lo[1],schaduw:true,lijnen:true,stap});
  const kw=690,kh=520,sc=Math.min(kw/R.w,kh/R.h),dw=R.w*sc,dh=R.h*sc,ox=890+(kw-dw)/2,oy=60+(kh-dh)/2;
  c.drawImage(kaart,ox,oy,dw,dh);c.strokeStyle='#ccc';c.strokeRect(ox,oy,dw,dh);
  const toP=ll=>{const p=MERC.project(ll);return [ox+(p.x-R.b.minx)/(R.b.maxx-R.b.minx)*dw,oy+(R.b.maxy-p.y)/(R.b.maxy-R.b.miny)*dh]};
  c.strokeStyle='#b0172a';c.lineWidth=3;c.beginPath();pts.forEach((p,i)=>{const [x,y]=toP(p);i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke();
  [[pts[0],'A'],[pts.at(-1),'B']].forEach(([p,t])=>{const [x,y]=toP(p);c.fillStyle='#b0172a';c.beginPath();c.arc(x,y,9,0,7);c.fill();c.fillStyle='#fff';c.font='600 12px system-ui';c.textAlign='center';c.fillText(t,x,y+4);c.textAlign='left'});
  // kleurenbalk
  const g=c.createLinearGradient(890,0,890+kw,0);STOPS.forEach(([t,k])=>g.addColorStop(t,`rgb(${k})`));c.fillStyle=g;c.fillRect(890,592,kw,14);
  c.fillStyle='#555';c.font='14px system-ui,Segoe UI,sans-serif';c.fillText(`${nl(lo[0])} m`,890,626);c.textAlign='right';c.fillText(`${nl(lo[1])} m NAP`,890+kw,626);c.textAlign='left';
  c.fillText(`Hoogtelijnen om de ${nl(stap,stap<1?2:0)} m. Lijn van A naar B.`,890,648);
  // statistiek
  c.fillStyle='#14161a';c.font='16px system-ui,Segoe UI,sans-serif';
  c.fillText(`Lengte ${kmm(tot)} · laagste ${nl(s.mn)} m NAP · hoogste ${nl(s.mx)} m NAP · verschil ${nl(s.mx-s.mn)} m · gemiddeld ${nl(s.gem)} m NAP`,24,620);
  c.fillStyle='#666';c.font='13px system-ui,Segoe UI,sans-serif';
  c.fillText(`Bron: Actueel Hoogtebestand Nederland (AHN, ${laag==='dsm_05m'?'DSM':'DTM'} 0,5 m) via PDOK. Gemaakt met Natuurondernemer NL, ${new Date().toLocaleDateString('nl-NL')}.`,24,700);
  return new Promise(ok=>cv.toBlob(ok,'image/png'));
}

// ---------- thuisopdracht ----------
const LAAG=id=>{const cb=$('c-'+id);if(cb&&!cb.checked){cb.checked=true;cb.onchange&&cb.onchange()}return !!cb};
let lucht=null;
function luchtfoto(){if(!lucht) lucht=L.tileLayer('https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg',{maxZoom:19,attribution:'Luchtfoto Beeldmateriaal.nl / PDOK',zIndex:1});lucht.addTo(map);lucht.bringToBack()}
function reliefAan(){const cb=$('rel-aan');if(!cb.checked){cb.checked=true;cb.onchange({target:cb})}}
function allesUit(){document.querySelectorAll('#layers .lay input[type=checkbox]').forEach(cb=>{if(cb.checked){cb.checked=false;cb.onchange&&cb.onchange()}});
  if($('rel-aan').checked){$('rel-aan').checked=false;$('rel-aan').onchange({target:$('rel-aan')})}lucht&&lucht.remove()}
const PROV={'Flevoland':'flv','Fryslân':'fry','Friesland':'fry','Groningen':'gro','Overijssel':'ov','Gelderland':'gld','Utrecht':'ut','Noord-Holland':'nh','Zuid-Holland':'zh','Zeeland':'zl'};
const PROVLINK={'Noord-Brabant':['Kaartbank Basisapp Noord-Brabant','https://kaartbank.brabant.nl/'],'Limburg':['Provincie Limburg kaartviewer','https://portal.prvlimburg.nl/viewer/app/default'],'Drenthe':['Provincie Drenthe kaarten','https://kaartportaal.drenthe.nl/']};
async function beheertypen(knop){
  const c=map.getCenter();knop.textContent='Provincie zoeken...';
  try{const j=await (await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/reverse?lat=${c.lat}&lon=${c.lng}&type=gemeente&rows=1&fl=provincienaam,gemeentenaam`)).json();
    const p=j.response?.docs?.[0]?.provincienaam;knop.textContent='Natuurbeheerplan van mijn provincie';
    if(PROV[p]){LAAG(PROV[p]);meld(`Natuurbeheerplan ${p} staat aan. Kies in die laag de beheertypenkaart (of de ambitiekaart).`)}
    else if(PROVLINK[p]) meld(`Voor ${p} is er geen open kaartlaag die hier werkt. Gebruik <a href="${PROVLINK[p][1]}" target="_blank" rel="noopener">${PROVLINK[p][0]}</a> (zie bijlage 1).`);
    else meld('Geen provincie gevonden voor het midden van de kaart. Zoek eerst je gebied op.');
  }catch(e){knop.textContent='Natuurbeheerplan van mijn provincie';meld('Provincie zoeken mislukt; zet de laag van je provincie zelf aan onder Kaartlagen.')}}
function meld(h){const m=$('opdr-meld');m.innerHTML=h;m.hidden=false}
const A=(t,u)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const knop=(t,act)=>`<button type="button" data-act="${act}">${t}</button>`;
$('opdr').innerHTML=`
<p class="s">Zoek eerst je gebied (ca. 7 x 7 km rond je percelen). Met de knoppen zet je de kaarten aan die bij een opdracht horen. Klik daarna op de kaart voor uitleg per laag. Gebruik <b>Mijn bedrijf</b> voor je percelen en het Word-verslag.</p>
<div class="rij">${knop('Alle kaarten uit','uit')}</div>
<p class="s" id="opdr-meld" hidden style="background:#f3f5f3;padding:6px 8px;border-radius:6px"></p>
<details open><summary>M2: het gebied (ca. 7 x 7 km)</summary>
<ol>
<li>Kaarten van het gebied:<br>${knop('Geomorfologie','geo')}${knop('Bodem','bodem')}${knop('Grondwater (Gt)','gw')}${knop('Hoogte (reliëf)','ahn')}${knop('Historische kaarten','topo')}${knop('Luchtfoto','lucht')}</li>
<li>Interpreteer: in welke fysisch-geografische regio ligt het gebied? ${knop('Fysisch-geografische regio','fgr')} Zie ook ${A('Geologie van Nederland','https://www.geologievannederland.nl/landschap')}. Relaties hoogte, bodem en grondwater? Maak een <b>dwarsdoorsnede</b> van laag naar hoog en vergelijk met bodem en Gt. Welke gradiënten (nat-droog, hoog-laag, voedselrijk-arm)?</li>
<li>Hoe veranderde het landgebruik? ${knop('Topotijdreis','topo')} Kies verschillende jaren. Hoe liggen bossen, houtwallen, bomenrijen, water en poelen verdeeld (verbonden of geïsoleerd)?</li>
<li>Kies een beschermde soort: hoe gebruikt die zijn leefomgeving? ${A('BIJ12 kennisdocumenten','https://www.bij12.nl/onderwerpen/natuur-en-landschap/kennisdocumenten-soorten-ontheffingen-wet-natuurbescherming/')} · ${A('Soortenfiches ANLb (WUR)','https://edepot.wur.nl/326124')}</li>
<li>Relatie soort, abiotiek (bodem, water) en landschapselementen (zie 3).</li>
<li>Kaart met beheertypen; vergelijk met de abiotiek: ${knop('Natuurbeheerplan van mijn provincie','prov')}${knop('Natuurnetwerk (NNN)','nnn')}</li>
<li>Natura 2000 in de buurt? ${knop('Natura 2000','n2k')} Doelen en beheerplan: ${A('natura2000.nl','https://www.natura2000.nl/gebieden')}</li>
</ol></details>
<details><summary>M3: ingezoomd op 2 à 3 natuurpercelen</summary>
<ul>
<li><b>Landschap:</b> grondsoort, bodemtype en grondwatertrap ${knop('Bodem','bodem')}${knop('Grondwater (Gt)','gw')}, reliëf ${knop('Hoogte (reliëf)','ahn')} en een dwarsdoorsnede over je perceel. Vegetatiezones op de luchtfoto ${knop('Luchtfoto','lucht')}</li>
<li><b>Bodem:</b> profielkuiltjes tot ca. 70 cm, beschrijf in de boorstaat ${knop('Download boorstaat (Word)','boor')}. Gevaar voor verdichting, verslemping of bodemverwonding?</li>
<li><b>Water:</b> waterregime, peil en grondwaterstand zomer en winter (GHG/GLG uit de Gt). Klopt dat met roest (geoxideerd) en grijs (gereduceerd) in je kuiltjes? Kwel?</li>
<li><b>Vegetatie:</b> zones, dominante soorten, probleemkruiden. Relatie met hoogte, water en bodem.</li>
<li><b>Natuurdoel:</b> beheertypen op en rond je percelen ${knop('Natuurbeheerplan van mijn provincie','prov')} en de ${A('Index Natuur en Landschap (BIJ12)','https://www.bij12.nl/onderwerpen/natuur-en-landschap/index-natuur-en-landschap/de-index-natuur-en-landschap/')}: instandhoudings- en herstelbeheer, kwaliteitseisen. Verdieping: ${A('natuurkennis.nl','https://www.natuurkennis.nl/')}</li>
</ul>
<p class="s">Verslag: kaarten, interpretatie, foto's van veldwaarnemingen en een samenvatting met de belangrijkste conclusies per perceel. Inleveren uiterlijk 21 februari 2027 op MS Teams (bestandsnaam: voor- en achternaam + thuisopdracht M2 en M3).</p>
</details>
<details><summary>Bronnen (bijlage 1)</summary>
<ul>
<li>${A('Index Natuur en Landschap (BIJ12)','https://www.bij12.nl/onderwerpen/natuur-en-landschap/index-natuur-en-landschap/de-index-natuur-en-landschap/')}: natuurtypen en beheertypen, SNL</li>
<li>Provinciale atlas, bv. ${A('Zuid-Holland natuurbeheerplan','https://atlas.zuid-holland.nl/Geoweb56/index.html?viewer=Natuurbeheerplan')}, ${A('Kaartbank Noord-Brabant','https://kaartbank.brabant.nl/')}, ${A('Limburg','https://portal.prvlimburg.nl/viewer/app/default')}</li>
<li>${A('natura2000.nl','https://www.natura2000.nl/')} · ${A('natuurkennis.nl','https://www.natuurkennis.nl/')} · ${A('Geologie van Nederland','https://www.geologievannederland.nl/')}</li>
<li>${A('BRO Bodemkaart en boringen (bodemdata.nl)','https://bodemdata.nl/')} · ${A('AHN-viewer','https://www.ahn.nl/ahn-viewer')} · ${A('Topotijdreis','https://www.topotijdreis.nl/')}</li>
<li>${A('DINOloket (ondergrond, doorsneden)','https://www.dinoloket.nl/')} · ${A('PDOK-viewer','https://app.pdok.nl/viewer/')} · ${A('Atlas van Nederland','http://avn.geo.uu.nl/')}</li>
<li>Soorten: ${A('BIJ12 kennisdocumenten','https://www.bij12.nl/onderwerpen/natuur-en-landschap/kennisdocumenten-soorten-ontheffingen-wet-natuurbescherming/')} · ${A('Vlinderstichting','https://www.vlinderstichting.nl/vlinders/overzicht-vlinders')} · ${A('Vogelbescherming','https://www.vogelbescherming.nl/ontdek-vogels')} · ${A('Sovon','https://www.sovon.nl/')} · ${A('Zoogdiervereniging','https://www.zoogdiervereniging.nl/')} · ${A('RAVON','https://www.ravon.nl/')} · ${A('waarneming.nl','https://waarneming.nl/')}</li>
<li>Beheer en vegetatie: ${A('Ecopedia','https://www.ecopedia.be/')} · ${A('SynBioSys','https://www.wur.nl/nl/show/SynBioSys-Nederland.htm')} · ${A('Boer&Bunder','https://www.boerenbunder.nl/')}</li>
<li>Literatuur: Bodem onder het landschap (Bokhorst, 2013); LESA (Van der Molen e.a., 2010)</li>
</ul></details>`;
$('opdr').addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(!b) return;const a=b.dataset.act;$('opdr-meld').hidden=true;
  if(a==='uit') allesUit(); else if(a==='ahn') reliefAan(); else if(a==='lucht') luchtfoto(); else if(a==='prov') beheertypen(b); else if(a==='boor') boorstaat(b);
  else if(!LAAG(a)) meld('Deze laag is (nog) niet geladen.')});

// Boorstaat (bijlage 2) als Word-bestand, om in het veld in te vullen
async function boorstaat(b){
  b.textContent='Word maken...';
  try{const D=window.docx||await new Promise((ok,nok)=>{const s=document.createElement('script');s.src='lib/docx-8.5.0.umd.js';s.onload=()=>ok(window.docx);s.onerror=()=>nok(new Error('Word-module niet geladen'));document.head.appendChild(s)});
    const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,HeadingLevel,PageOrientation}=D;
    const kop=['Diepte (cm)','Kleur (nat/droog), GHG/GLG','Horizont (O, A, E, B, C, R)','Textuur (zand, leem, lutum, veen)','Org. stof (Hr, Hh, Ha)','Roest (niets/weinig/matig/veel; waar, vorm)','pH','Opvallende kenmerken'];
    const cel=(t,bold)=>new TableCell({children:[new Paragraph({children:[new TextRun({text:t,bold,size:18})]})]});
    const rij=[];for(let d=0;d<120;d+=10) rij.push(new TableRow({height:{value:560,rule:'atLeast'},children:[cel(`${d} - ${d+10}`),...kop.slice(1).map(()=>cel(''))]}));
    const tabel=()=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[new TableRow({tableHeader:true,children:kop.map(k=>cel(k,true))}),...rij]});
    const P=t=>new Paragraph({children:[new TextRun({text:t,size:20})]});
    const doc=new Document({sections:[{properties:{page:{size:{orientation:PageOrientation.LANDSCAPE}}},children:[
      new Paragraph({heading:HeadingLevel.HEADING_1,children:[new TextRun('Boorstaat (profielomschrijving)')]}),
      P('Perceel: ____________________   Boring nr.: ____   Datum: ____________   Coördinaten / locatie: ______________________   Foto nr.: ____'),
      P('Maak van elke boring een overzichtsfoto. Zet een streep waar de GHG ligt (roest: in de winter nat, in de zomer droog) en waar de GLG ligt (grijs: blijvend grondwater).'),
      tabel(),
      P(''),P('Textuur: veen (>15% plantenresten, donker, ruikt naar potgrond); klei (kleeft, je kunt een rolletje draaien: hoe dunner hoe kleiiger); leem/silt (heel fijn, verwaait als het droog is); zand (glinstert, je voelt korrels).'),
      P('Organische stof: Humusrijk (Hr), Humushoudend (Hh), Humusarm (Ha). Schat op zwartheid in de handpalm en geur; vergelijk met de rest van het gebied.')]}]});
    download(await Packer.toBlob(doc),'Boorstaat_thuisopdracht_M3.docx');
  }catch(e){meld('Boorstaat maken mislukt: '+esc(e.message))}
  b.textContent='Download boorstaat (Word)';
}
window.KT.cursus={dtm,waarde,maakProfiel,relief};
}
