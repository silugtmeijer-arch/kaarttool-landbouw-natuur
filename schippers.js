// Kaartlaag "Kruidenrijk grasland": per perceel uit de gewaspercelenkaart (BRP) het huidige graslandtype,
// en bij klikken het haalbare doeltype, het beheer om er te komen en de opbrengst in droge stof.
// Graslandtypen 00-5 en beheer volgens Wim Schippers, uit de factsheet kruidenrijk grasland
// (BoerenNatuur en agrarische collectieven, 2022).
{
const KT=window.KT,map=KT.map,esc=KT.esc;
const BRP='https://api.pdok.nl/rvo/gewaspercelen/ogc/v1/collections/brpgewas/items';
const P='https://service.pdok.nl/';
const BRON='https://www.ermelo.nl/fileadmin/Site_Ermelo/documenten/nieuws/Bijlage_Factsheet_kruidenrijk_grasland.pdf';
const TYPE={
  '00':{naam:'Raaigrasakker',soort:'ingezaaid Engels raaigras',ds:'meer dan 10',kl:'#d9a441'},
  '0':{naam:'Raaigrasland',soort:'Engels raaigras, zeer intensief',ds:'meer dan 10',kl:'#9ccc65'},
  '1':{naam:'Grassenmix',soort:'soortarm',ds:'7 tot 10',kl:'#5e9e3a'},
  '2':{naam:'Grassenmix-plus',soort:'soortarm, enkele kruiden',ds:'6 tot 9',kl:'#3f7f4f'},
  '3':{naam:'Gras-kruidenmix',soort:'15 tot 25 soorten per 25 m\u00b2',ds:'5 tot 7',kl:'#b06cc8'},
  '4':{naam:'Bloemrijk grasland',soort:'20 tot 40 soorten per 25 m\u00b2',ds:'3 tot 6',kl:'#e05a9a'},
  '5':{naam:'Schraalgrasland',soort:'meer dan 30 soorten, ook mossen',ds:'minder dan 5',kl:'#8a4b2a'},
};
const tn=t=>TYPE[t].naam+' (type '+t+')';
const EERSTE={'00':'begin mei','0':'half mei','1':'eind mei','2':'eind mei'};
const GT=['Ia','Ic','IIa','IIb','IIc','IIIa','IIIb','IVu','IVc','Vao','Vad','Vbo','Vbd','VIo','VId','VIIo','VIId','VIIIo','VIIId'];
const vochtVan=gt=>!gt?null:/^I{1,2}[a-c]?$/.test(gt)?'nat':/^(III|IV)/.test(gt)?'vochtig':/^(V|VI)[a-z]/.test(gt)?'matig droog':'droog';
const bodemGroep=c=>{if(!c) return null;const s=String(c).replace(/^[a-z]+/,'');
  if(/^(V|W|aV|zV|kV|pV|hV)/.test(c)||/^V/.test(s)) return 'veen';
  if(/^(M|R|K|E|aM|kM|pM|gM|Mn|Rn)/.test(s)) return 'klei';
  if(/^(Z|H|Y|X|zE|cZ|L)/.test(s)) return 'zand';
  return null};
const startVan=pr=>{const c=(pr.category||'')+' '+(pr.gewas||'');
  if(/natuur/i.test(c)) return '3';
  if(/gras/i.test(c)) return /natuurlijk/i.test(c)?'2':'0';
  if(/bouwland|akker|mais|maïs/i.test(c)) return '00';
  return null};

// Kaartlaag
const laag=L.geoJSON(null,{bubblingMouseEvents:false,style:f=>{const t=startVan(f.properties||{});
  return t?{color:'#333',weight:.6,fillColor:TYPE[t].kl,fillOpacity:.55}:{color:'#999',weight:.4,fillOpacity:0}},
  onEachFeature:(f,l)=>l.on('click',e=>{if(KT.kiezen||KT.drawing){map.fire('click',{latlng:e.latlng});return}klik(f,e.latlng)})});
let aan=false,bezig=null;
async function laad(){
  const st=document.getElementById('kg-st');
  if(!aan) return;
  if(map.getZoom()<14){laag.clearLayers();st.textContent='Zoom verder in (tot ongeveer 1 km breed) om de percelen te kleuren.';return}
  const b=map.getBounds(),u=BRP+'?'+new URLSearchParams({f:'json',limit:'1000',bbox:[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].join(',')});
  const mijn=bezig=Symbol();st.textContent='Percelen laden...';
  try{const j=await (await fetch(u)).json();if(mijn!==bezig) return;laag.clearLayers();laag.addData(j);
    st.textContent=`${(j.features||[]).length} percelen gekleurd. Klik op een perceel voor het ontwikkelpad.`}
  catch(e){st.textContent='Gewaspercelen laden lukt nu niet.'}
}
map.on('moveend',()=>aan&&laad());

// GetFeatureInfo op een punt (EPSG:3857)
const gfi=async(url,l,p,m=5)=>{const u=url+'?'+new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetFeatureInfo',layers:l,query_layers:l,styles:'',crs:'EPSG:3857',
  bbox:[p.x-m,p.y-m,p.x+m,p.y+m].join(','),width:11,height:11,i:5,j:5,info_format:'application/json',feature_count:1});
  try{return (await (await fetch(u)).json()).features?.[0]?.properties||null}catch(e){return null}};
const haVan=g=>{const R=6378137,rad=Math.PI/180;let a=0;
  const ring=r=>{let s=0;for(let i=0;i<r.length;i++){const [x1,y1]=r[i],[x2,y2]=r[(i+1)%r.length];s+=(x2-x1)*rad*(2+Math.sin(y1*rad)+Math.sin(y2*rad))}return Math.abs(s*R*R/2)};
  (g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]).forEach(p=>{a+=ring(p[0]);p.slice(1).forEach(h=>a-=ring(h))});return a/1e4};

async function klik(f,ll){
  const pr=f.properties||{},start=startVan(pr),ha=haVan(f.geometry);
  const pop=L.popup({maxWidth:380}).setLatLng(ll).setContent('Ontwikkelpad berekenen...').openOn(map);
  const p=map.options.crs.project(ll);
  const nb=[[0,0],[300,0],[-300,0],[0,300],[0,-300]];
  const [bod,gt,...nnn]=await Promise.all([gfi(P+'bzk/bro-bodemkaart/wms/v1_0','soilarea',p),gfi(P+'bzk/bro-grondwaterspiegeldiepte/wms/v2_0','bro-grondwaterspiegeldieptemetingen-GT',p),
    ...nb.map(([dx,dy])=>gfi(P+'provincies/natuurnetwerk-nederland/wms/v1_0','PS.ProtectedSite',{x:p.x+dx,y:p.y+dy}))]);
  const code=bod?.soilcode||bod?.first_soilcode||null,groep=bodemGroep(code);
  const gtc=gt?GT[Math.round(parseFloat(gt.value_list))-1]||null:null,vocht=vochtVan(gtc);
  const inN=!!nnn[0],bijN=nnn.slice(1).some(Boolean);
  if(!start){pop.setContent(`<b>${esc(pr.gewas||'Perceel')}</b><br>Dit gewas valt buiten het ontwikkelpad naar kruidenrijk grasland (geen grasland, bouwland of natuur).`);return}
  const doel=start==='3'?'4':((inN||bijN)&&groep!=='klei'?'4':'3');
  const duur=groep==='zand'?'2 tot 3 jaar':groep==='klei'||groep==='veen'?'3 tot 4 jaar':'2 tot 4 jaar';
  const n=doel==='3'?(groep==='zand'?'50 kg N/ha per jaar':'50 kg N/ha per 2 jaar'):(groep==='zand'?'50 kg N/ha per 2 jaar':'50 kg N/ha per 4 jaar');
  const st=[];
  if(start==='00') st.push('Inzaaien met een kruidenrijk mengsel dat past bij bodem en vocht, bij voorkeur in de nazomer.');
  if(start!=='3'){
    st.push(`Maai 2 tot 3 keer per jaar en voer het gewas af. Eerste snede ${EERSTE[start]||'eind mei'}.`);
    st.push('Niet bemesten, behalve eenmalig ca. 10 ton vaste mest per ha in de nazomer.');
    st.push('Naweiden na twee maaibeurten mag, maximaal 1,5 GVE/ha.');
  } else st.push('Al natuur of kruidenrijk: beheer gericht op instandhouding of een hoger type.');
  st.push(`Daarna instandhouden: ${n}, bij voorkeur strorijke vaste mest; maaien vanaf juni.`);
  const reden=doel==='4'?(start==='3'?'al kruidenrijk':inN?'ligt in het Natuurnetwerk':'ligt binnen ca. 300 m van het Natuurnetwerk')+(groep?', '+groep+'grond':''):(groep==='klei'?'op klei is type 3 het realistische doel':'buiten en ver van het Natuurnetwerk is type 3 het realistische doel');
  const r=(k,v)=>`<tr><td style="color:#666;padding-right:8px;vertical-align:top">${k}</td><td>${v}</td></tr>`;
  pop.setContent(`<div style="font-size:12.5px"><b>${esc(pr.gewas||'Perceel')}</b> <span style="color:#666">${ha.toFixed(1).replace('.',',')} ha</span>
  <table style="margin:4px 0">${r('Nu',start==='00'?'Bouwland ('+esc(pr.gewas||'akkerbouw')+'). Startpunt is type 00: eerst inzaaien.':esc(tn(start))+'<br>opbrengst '+TYPE[start].ds+' ton ds/ha per jaar')}
  ${r('Haalbaar',`<b>${esc(tn(doel))}</b>, ${esc(TYPE[doel].soort)}<br>opbrengst ${TYPE[doel].ds} ton ds/ha per jaar`)}
  ${r('Waarom',esc(reden))}
  ${r('Bodem en water',esc([code,groep,gtc?'Gt '+gtc+' ('+vocht+')':null].filter(Boolean).join(', ')||'onbekend'))}
  ${r('Ontwikkeltijd',esc(duur))}</table>
  <b>Beheer</b><ol style="margin:2px 0 4px;padding-left:18px">${st.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
  <span style="color:#666">Voederwaarde 500-800 VEM/kg ds. Indicatief, op 1 punt van de modelkaarten. Bron: <a href="${BRON}" target="_blank" rel="noopener">factsheet kruidenrijk grasland</a> (graslandtypen W. Schippers).</span></div>`);
}

// Kaart in de lagenlijst
const el=document.createElement('div');el.className='lay';el.id='kgras';el.dataset.groep='landbouw';
el.innerHTML=`<label><input type="checkbox" id="kg-aan"> Kruidenrijk grasland: ontwikkelpad (Wim Schippers) <span class="grp">Kansen</span></label>
<p class="uitleg" style="display:none" id="kg-u">Kleurt elk perceel naar het huidige graslandtype. Klik op een perceel: je ziet welk type kruidenrijk grasland haalbaar is, met welk beheer, hoe lang het duurt en hoeveel droge stof het dan oplevert.</p>
<div id="kg-leg" style="display:none;font-size:12px;margin-top:4px">${['00','0','2','3'].map(t=>`<div><span style="display:inline-block;width:12px;height:12px;background:${TYPE[t].kl};opacity:.8;margin-right:6px;vertical-align:-2px"></span>Nu: ${t==='00'?'bouwland (start type 00, eerst inzaaien)':esc(tn(t))}</div>`).join('')}
<table style="margin-top:6px;border-collapse:collapse;width:100%"><tr><th style="text-align:left">Type</th><th style="text-align:left">ton ds/ha/jaar</th></tr>${['00','0','1','2','3','4','5'].map(t=>`<tr><td>${t} ${esc(TYPE[t].naam)}</td><td>${TYPE[t].ds}</td></tr>`).join('')}</table>
<p class="s" style="margin:4px 0 0">Bron: <a href="${BRON}" target="_blank" rel="noopener">factsheet kruidenrijk grasland</a>, BoerenNatuur en collectieven 2022, graslandtypen W. Schippers.</p></div>
<p class="s" id="kg-st" style="margin:4px 0 0"></p>`;
const box=document.getElementById('layers');box.insertBefore(el,box.firstChild);
document.getElementById('kg-aan').onchange=e=>{aan=e.target.checked;el.classList.toggle('on',aan);
  ['kg-u','kg-leg'].forEach(id=>document.getElementById(id).style.display=aan?'block':'none');
  if(aan){laag.addTo(map);laad()}else{map.removeLayer(laag);laag.clearLayers();document.getElementById('kg-st').textContent=''}};
}
