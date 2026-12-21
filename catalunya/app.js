// Gebiedsanalyse Catalonië (GAC). Lagen staan hier vast (geen GetCapabilities nodig).
// fi = formaat voor GetFeatureInfo: 'json', 'plain' of null (niet opvraagbaar).
{
const ICGC='https://geoserveis.icgc.cat/servei/catalunya/',IDE='https://geoserveis.ide.cat/servei/catalunya/';
const S=(name,title,uitleg)=>({name,title,uitleg});
const LAYERS=[
 {id:'decl',name:'SIGPAC-percelen en gebruik',grp:'Landbouw',url:'https://wms.mapa.gob.es/sigpac/wms',fi:'sigpac',op:.8,on:true,
  subs:[S('AU.Sigpac:recinto','Percelen (recintos)','Officiële landbouwpercelen uit SIGPAC, het perceelregister voor de GLB-steun. Zichtbaar bij ver inzoomen. Klik op een perceel voor het gebruik (bijvoorbeeld akker, weide, struweelweide, bos), de gemiddelde helling, de hoogte en de oppervlakte.'),
        S('AU.Sigpac:e_paisaje','Landschapselementen','Heggen, bomenrijen, stenen muurtjes en poelen die als landschapselement op het perceel geregistreerd zijn. Belangrijk voor de conditionaliteit van de GLB.')]},
 {id:'lcs',name:'Landgebruik volgens SIGPAC (Catalonië)',grp:'Landbouw',url:IDE+'inspire-coberta-terrestre-sigpac/wms',fi:'json',op:.6,
  subs:[S('LC.LandCoverSurfaces','SIGPAC-landgebruik','Indeling van heel Catalonië naar SIGPAC-gebruik (akker, weide, wijngaard, olijven, bos, struweel). Handig op een lager zoomniveau dan de perceellaag.')]},
 {id:'capag',name:'Landbouwgeschiktheid bodem',grp:'Landbouw',url:ICGC+'capacitat-agrologica/wms',fi:'geojson',op:.6,
  subs:[S('capacitat-agrologica','Capacitat agrològica','Hoe geschikt de bodem is voor landbouw, in klassen van 1 (zeer geschikt, weinig beperkingen) tot 7 of 8 (ongeschikt voor akkerbouw: steil, ondiep, stenig of nat). Lage klassen zijn kansrijker voor begrazing, bos of natuur.')]},
 {id:'cat',name:'Kadastrale percelen',grp:'Landbouw',url:'https://ovc.catastro.meh.es/Cartografia/WMS/ServidorWMS.aspx',fi:null,op:.8,
  subs:[S('Catastro','Kadaster (Catastro)','Eigendomspercelen en gebouwen van het Spaanse kadaster. Alleen zichtbaar bij ver inzoomen. Perceelnummer en eigenaar zijn op te zoeken via de Sede Electrónica del Catastro (eigenaar niet openbaar).')]},
 {id:'sols',name:'Bodemkaart 1:25.000',grp:'Bodem en reliëf',url:ICGC+'edafologia/wms',fi:'json',op:.6,
  subs:[S('sols-25000','Bodemtypen (Catàleg de sòls)','Bodemseries volgens de Catalaanse bodemcatalogus. Niet overal gekarteerd; waar de 1:25.000-kaart ontbreekt, gebruik de 1:250.000-kaart.'),
        S('sols-25000-crad','Waterhoudend vermogen','Hoeveel water de bodem kan vasthouden voor het gewas. Laag = droogtegevoelig; in het mediterrane klimaat een belangrijke beperking voor akkerbouw zonder irrigatie.'),
        S('sols-25000-profunditat','Bodemdiepte','Hoe diep de bodem is tot rots of een harde laag. Ondiepe bodems passen beter bij weide, bos of extensieve teelten.'),
        S('sols-25000-drenatge','Drainage','Hoe snel water wegzakt. Slecht gedraineerde bodems zijn nat in de winter.'),
        S('sols-25000-wrb','Bodemtype (WRB)','Internationale bodemclassificatie (World Reference Base).'),
        S('12_STKC_RT','Koolstofvoorraad bodem (0-30 cm)','Organische koolstof in de bovenste 30 cm, schaal 1:500.000. Basis voor het gesprek over koolstofopbouw in de bodem.'),
        S('11_WRB_PA','Bodemkaart 1:250.000 (WRB)','Overzichtskaart voor heel Catalonië.')]},
 {id:'elev',name:'Reliëf en vegetatiehoogte (LiDAR)',grp:'Bodem en reliëf',url:ICGC+'elevacions-territorial/wms',fi:'json',op:.6,
  subs:[S('model-elevacions-terreny-ombrejat-catalunya-lidar-5m-2021-2023','Reliëfschaduw','Schaduwkaart van het terrein. Maakt dalen, terrassen, hellingen en oude akkers zichtbaar.'),
        S('model-elevacions-terreny-catalunya-lidar-5m-2021-2023','Hoogte (m)','Hoogte van het maaiveld in meters (LiDAR 2021-2023). Klik voor de waarde.'),
        S('model-alcaries-vegetacio-catalunya-lidar-1m-2021-2023','Hoogte van de vegetatie (m)','Hoe hoog struiken en bomen zijn (LiDAR 2021-2023). Doorlopende lage tot middelhoge vegetatie is brandstof die een brand van de grond naar de kronen laat overslaan. Relevant voor brandpreventie en begrazing.')]},
 {id:'cob',name:'Bodembedekking (2009 tot 2024)',grp:'Landschap',url:ICGC+'cobertes-sol/wms',fi:'plain',op:.6,pref:'cobertes_2024',
  subs:[S('cobertes_2024','Bodembedekking 2024','Kaart van wat er op de grond staat: akkers, weiden, struweel, bos, bebouwing, water. Vergelijk jaren om te zien waar akkers en weiden dichtgroeien.'),S('cobertes_2023','Bodembedekking 2023',''),S('cobertes_2019_2022','Bodembedekking 2019-2022',''),S('cobertes_2018','Bodembedekking 2018',''),S('cobertes_2009','Bodembedekking 2009','')]},
 {id:'orto',name:'Luchtfoto\'s door de tijd',grp:'Geschiedenis',url:ICGC+'orto-territorial/wms',fi:null,op:1,fmt:'image/jpeg',pref:'ortofoto_blanc_i_negre_1956-1957',
  subs:[['1945-1946','ortofoto_blanc_i_negre_1945-1946'],['1956-1957','ortofoto_blanc_i_negre_1956-1957'],['1970-1977','ortofoto_blanc_i_negre_1970-1977'],['1983-1989','ortofoto_blanc_i_negre_1983-1989'],['1994-1997','ortofoto_blanc_i_negre_1994-1997'],['2000-2003','ortofoto_color_2000-2003'],['2010','ortofoto_color_2010'],['2018','ortofoto_color_2018'],['Actueel','ortofoto_color_vigent']]
   .map(([j,n])=>S(n,T('Luchtfoto {0}',T(j)),(j==='Actueel'?T('Actuele luchtfoto (ICGC).'):T('Luchtfoto van {0} (ICGC).',j))+' '+T('De oudste foto\'s (1945-1946 en 1956-1957, Amerikaanse vluchten) laten zien hoe het landschap eruitzag toen er nog veel akkers, terrassen en weiden waren. Vergelijk met nu om te zien waar land is verlaten en bos of struweel is gegroeid.')))},
 {id:'bos',name:'Bosvoorraad en koolstof (2016-2017)',grp:'Bos en brand',url:ICGC+'variables-biofisiques-arbrat/wms',fi:'plain',op:.7,
  subs:[S('carboni_aeri_total_color_2016_2017','Koolstof bovengronds (t C/ha)','Hoeveel koolstof in stammen, takken en bladeren zit, in ton per hectare. Basis voor koolstofcredits en voor het gesprek over bosbeheer.'),
        S('biomassa_aeria_total_color_2016_2017','Biomassa bovengronds (t/ha)','Hoeveel hout en blad er staat. Veel biomassa in een dicht, jong bos betekent ook veel brandstof.'),
        S('recobriment_arbori_color_2016_2017','Kroonbedekking (%)','Welk deel van de grond door boomkronen bedekt is. Een open bos met gras eronder (bijvoorbeeld met begrazing) is minder brandgevoelig.'),
        S('alcada_mitjana_color_2016_2017','Gemiddelde boomhoogte (m)',''),
        S('densitat_peus_hectarea_color_2016_2017','Bomen per hectare','Hoge dichtheid = jong of onbeheerd bos; dunning kan brandrisico verlagen en hout of biomassa opleveren.'),
        S('carboni_aeri_total_color_2005','Koolstof bovengronds 2005 (t C/ha)','Vergelijk met 2016-2017 om te zien waar de bosvoorraad groeit.')]},
 {id:'bb',name:'Bosbeheer en jachtgebieden',grp:'Bos en brand',url:IDE+'inspire-zones-subjectes-ordenacio/wms',fi:'json',op:.5,
  subs:[S('AM.ForestManagementArea','Openbare bossen en bosbeheerplannen','Bossen met een beheerplan of in publiek bezit. Hier is een beheerder om mee te praten, en zijn begrazing of dunning vaak al in een plan opgenomen.'),
        S('AM.HuntingManagementArea','Jachtgebieden','Jachtterreinen (vedats de caça). Relevant bij herintroductie van soorten en bij wildschade.')]},
 {id:'n2k',name:'Natura 2000',grp:'Natuur',url:IDE+'inspire-natura-2000/wms',fi:'json',op:.65,on:true,
  subs:[S('PS.ProtectedSite','Natura 2000 (Catalonië)','Europees beschermde natuurgebieden (habitat- en vogelrichtlijn). Hier gelden instandhoudingsdoelen en zijn er Europese middelen (LIFE, GLB) voor beheer. Pioneers of Our Time werkt in drie Natura 2000-gebieden.')]},
 {id:'pein',name:'PEIN (Catalaans natuurplan)',grp:'Natuur',url:IDE+'inspire-pla-espais-interes-natural/wms',fi:'json',op:.45,
  subs:[S('PS.ProtectedSite','Pla d\'espais d\'interès natural','Gebieden die Catalonië zelf beschermt. Valt grotendeels samen met Natura 2000, maar heeft eigen regels voor bouwen en landgebruik.')]},
 {id:'muc',name:'Ruimtelijke plannen (bestemmingen)',grp:'Beleid',url:IDE+'inspire-us-sol/wms',fi:'json',op:.55,
  subs:[S('LU.ZoningElement','Bestemming per zone (MUC)','Mapa Urbanístic de Catalunya: de bestemming volgens de gemeentelijke plannen (POUM e.d.), zoals bebouwd gebied, uitbreidingsgebied en niet-bebouwbaar buitengebied met de subtypen agrarisch, bos of beschermd. Bepaalt wat er op een perceel gebouwd of veranderd mag worden.'),
        S('LU.SpatialPlan','Plangebieden','De omtrek van de geldende ruimtelijke plannen per gemeente.')]},
 {id:'brand',name:'Bosbranden sinds 1986',grp:'Bos en brand',vt:'https://tilemaps.icgc.cat/tileserver/tileserver.php/incendis_v3/{z}/{x}/{y}.pbf',fi:null,op:.6,
  subs:[S('incendis','Brandperimeters 1986 tot heden','Omtrek van geregistreerde bosbranden in Catalonië (Generalitat, via ICGC). Klik op een brand voor jaar, datum, gemeente en oppervlakte. Laat zien waar het landschap eerder brandde en hoe het daarna terugkwam (vergelijk met de luchtfoto\'s).')],
  leg:'<p><span style="display:inline-block;width:14px;height:10px;background:#f89210;border:1px solid #b30000"></span> '+T('kleine brand')+' &nbsp; <span style="display:inline-block;width:14px;height:10px;background:#b10026"></span> '+T('grote brand')+'</p>'},
 {id:'water',name:'Water en wetlands',grp:'Water',url:IDE+'inspire-hidrografia/wms',fi:'json',op:.7,
  subs:[S('HY.PhysicalWaters.Waterbodies','Rivieren en waterlopen','Rivieren en beken. Langs de Muga werken Pioneers of Our Time en zo\'n 40 partijen aan oeverherstel en waterkwaliteit.'),S('HY.PhysicalWaters.Wetland','Wetlands','Natte natuur zoals moerassen en lagunes.')]}
];
LAYERS.forEach(d=>{d.name=T(d.name);d.grp=T(d.grp);d.subs.forEach(s=>{s.title=T(s.title);s.uitleg=T(s.uitleg)})});
const LOC=GAC_I18N.loc;
const KT={LAYERS,LOC};window.KT=KT;
const h0=location.hash.slice(1).split(',').map(Number);
const map=L.map('map').setView(h0.length===3&&h0.every(isFinite)?[h0[0],h0[1]]:[42.306,2.72],h0.length===3?h0[2]:13); // standaard Albanyà, Muga-vallei
map.on('moveend',()=>{const c=map.getCenter();history.replaceState(null,'','#'+c.lat.toFixed(5)+','+c.lng.toFixed(5)+','+map.getZoom())});
const tile=l=>L.tileLayer(`https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/${l}/MON3857NW/{z}/{x}/{y}.${l.startsWith('orto')?'jpeg':'png'}`,{maxZoom:19,maxNativeZoom:18,attribution:'Institut Cartogràfic i Geològic de Catalunya'});
const topo=tile('topografic-gris').addTo(map);
L.control.layers({[T('Topografie (grijs)')]:topo,[T('Topografie (kleur)')]:tile('topografic'),[T('Luchtfoto actueel')]:tile('orto')},null,{position:'topright'}).addTo(map);
L.control.scale({imperial:false}).addTo(map);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const legUrl=d=>d.url+'?service=WMS&version=1.3.0&request=GetLegendGraphic&format=image/png&layer='+encodeURIComponent(d.cur.name);
const uitleg=d=>d.cur.uitleg||d.subs[0].uitleg||'';
function renderLegend(){
  const box=document.getElementById('legenda'),act=LAYERS.filter(d=>d.wms&&map.hasLayer(d.wms));
  box.innerHTML=act.length?act.map(d=>`<div class="lg"><h3>${esc(d.name)}</h3>${d.subs.length>1?`<p class="sub">${esc(d.cur.title)}</p>`:''}<p>${esc(uitleg(d))}</p>${d.leg||(d.fmt||d.vt?'':`<img alt="" src="${esc(legUrl(d))}" onerror="this.remove()">`)}</div>`).join(''):'<p class="s">'+T('Zet een kaartlaag aan om de legenda en uitleg te zien.')+'</p>';
}
function addLayer(d){
  const el=document.createElement('div');el.className='lay';
  el.innerHTML=`<label><input type="checkbox"> ${esc(d.name)} <span class="grp">${esc(d.grp)}</span></label>
  <select aria-label="${T('Onderdeel')}">${d.subs.map((s,i)=>`<option value="${i}">${esc(s.title)}</option>`).join('')}</select>
  <input type="range" min="0" max="1" step="0.05" value="${d.op}" aria-label="${T('Transparantie')}">`;
  document.getElementById('layers').appendChild(el);
  const cb=el.querySelector('input'),sel=el.querySelector('select'),rng=el.querySelector('input[type=range]');
  if(d.subs.length<2) sel.style.display='none';
  const i=d.subs.findIndex(s=>s.name===d.pref);if(i>=0) sel.value=i;
  const make=()=>{
    if(d.wms) map.removeLayer(d.wms);
    d.cur=d.subs[+sel.value];
    if(d.vt){const kl=a=>a>3e7?'#b10026':a>1e7?'#fc4908':a>1e6?'#f89210':'#f6b614';
      d.wms=L.vectorGrid.protobuf(d.vt,{interactive:true,maxNativeZoom:14,maxZoom:19,opacity:+rng.value,attribution:'Incendis: Generalitat de Catalunya / ICGC',
        vectorTileLayerStyles:{incendis_4326_poligons_v2:p=>({fill:true,fillColor:kl(+p.AREA||0),fillOpacity:.45,color:'#b30000',weight:1}),incendis_4326_centroides_v2:()=>[]}});
      d.wms.on('click',e=>{KT.fire={p:e.layer.properties,t:Date.now()}});
      if(cb.checked) d.wms.addTo(map);renderLegend();return}
    d.wms=L.tileLayer.wms(d.url,{layers:d.cur.name,format:d.fmt||'image/png',transparent:!d.fmt,version:'1.3.0',opacity:+rng.value,maxZoom:19,className:'lay-'+d.id,attribution:d.url.includes('mapa.gob')?'SIGPAC (MAPA)':d.id==='cat'?'Dirección General del Catastro':d.url.includes('ide.cat')?'IDEC / Generalitat de Catalunya':'ICGC'});
    if(cb.checked) d.wms.addTo(map);
    renderLegend();
  };
  cb.onchange=()=>{el.classList.toggle('on',cb.checked);cb.checked?d.wms.addTo(map):map.removeLayer(d.wms);renderLegend()};
  sel.onchange=make;rng.oninput=()=>d.wms.setOpacity(+rng.value);
  if(d.on){cb.checked=true;el.classList.add('on')}
  make();
}
LAYERS.forEach(addLayer);
document.getElementById('eigen').onsubmit=e=>{
  e.preventDefault();
  const u=document.getElementById('wmsurl').value.trim().split('?')[0];if(!/^https:\/\//.test(u)) return;
  fetch(u+'?service=WMS&request=GetCapabilities').then(r=>r.text()).then(t=>{
    const x=new DOMParser().parseFromString(t,'text/xml');
    const subs=[...x.getElementsByTagName('Layer')].map(l=>{const k=[...l.children],n=k.find(c=>c.localName==='Name'),tt=k.find(c=>c.localName==='Title');return n?S(n.textContent,tt?tt.textContent:n.textContent,''):null}).filter(Boolean);
    if(!subs.length) throw 0;
    const d={id:'x'+LAYERS.length,name:document.getElementById('wmsnaam').value.trim()||u.replace(/^https:\/\//,''),grp:T('Eigen'),eigen:true,url:u,fi:'json',op:.6,on:true,subs};
    LAYERS.push(d);addLayer(d);e.target.reset();
  }).catch(()=>alert(T('Deze dienst gaf geen bruikbare lagenlijst.')));
};

// GetFeatureInfo: json of plain text (key = 'waarde')
const USO={TA:'Akkerland',TH:'Moestuin',PS:'Weide (pastos)',PR:'Struweelweide (pasto arbustivo)',PA:'Weide met bomen (dehesa)',FO:'Bos',MT:'Struweel (matorral)',VI:'Wijngaard',OV:'Olijfgaard',FY:'Fruit',FS:'Noten',FF:'Fruit en noten',CI:'Citrus',IM:'Onproductief',ZU:'Bebouwd',CA:'Wegen',AG:'Water',ED:'Gebouwen',IV:'Kassen',ZC:'Concentratiezone',VO:'Wijngaard-olijf',OC:'Olijf-citrus',FL:'Fruit-noten'};
for(const k in USO) USO[k]=T(USO[k]);
async function sigpacAt(ll){const j=await (await fetch(`https://sigpac-hubcloud.es/servicioconsultassigpac/query/recinfobypoint/4258/${ll.lng.toFixed(6)}/${ll.lat.toFixed(6)}.json`)).json();
  return (j||[]).slice(0,1).map(r=>({'Gebruik':(USO[r.uso_sigpac]||'')+' ('+r.uso_sigpac+')','Oppervlakte (ha)':r.superficie,'Gemiddelde helling (%)':r.pendiente_media,'Hoogte (m)':r.altitud,'Irrigatiecoëfficiënt':r.coef_regadio,'Perceel':T('prov. {0}, gem. {1}, pol. {2}, parc. {3}, rec. {4}',r.provincia,r.municipio,r.poligono,r.parcela,r.recinto),_uso:r.uso_sigpac}))}
async function gfi(d,layer,ctx,fmt){
  fmt=fmt||d.fi;
  if(fmt==='sigpac') return sigpacAt(ctx.ll);
  const p={service:'WMS',version:'1.3.0',request:'GetFeatureInfo',layers:layer,query_layers:layer,styles:'',crs:'EPSG:3857',bbox:ctx.bbox,width:ctx.w,height:ctx.h,i:ctx.i,j:ctx.j,feature_count:3,info_format:{plain:'text/plain',html:'text/html',json:'application/json',geojson:'application/geo+json'}[fmt]};
  const t=await (await fetch(d.url+'?'+new URLSearchParams(p))).text();
  if(fmt==='plain'){
    if(/no features/i.test(t)) return [];
    const o={};t.split('\n').forEach(r=>{const m=/^\s*([\w.]+)\s*=\s*'?(.*?)'?\s*$/.exec(r);if(m&&!/^(x|y|red|green|blue|geom|the_geom)$/i.test(m[1])) o[m[1]]=m[2]});
    return Object.keys(o).length?[o]:[];
  }
  if(fmt==='html'){
    const doc=new DOMParser().parseFromString(t,'text/html'),out=[];
    doc.querySelectorAll('table').forEach(tb=>{const rows=[...tb.rows];if(!rows.length) return;
      const hd=[...rows[0].cells].map(c=>c.textContent.trim());
      if(rows.length>1&&rows[0].querySelector('th')&&rows[1].cells.length===hd.length){rows.slice(1).forEach(r=>{const o={};[...r.cells].forEach((c,i)=>o[hd[i]]=c.textContent.trim());out.push(o)})}
      else{const o={};rows.forEach(r=>{if(r.cells.length>=2) o[r.cells[0].textContent.trim()]=r.cells[1].textContent.trim()});if(Object.keys(o).length) out.push(o)}});
    return out;
  }
  try{const j=JSON.parse(t);return (j.features||[]).map(f=>f.properties||{})}
  catch(e){return gfi(d,layer,ctx,'html')}
}
const SKIP=/^(x|y|_uso|gml_id|fid|id|geom|geometry|the_geom|shape|objectid|bbox|red|green|blue|value_0|inspireid.*|beginlifespanversion|endlifespanversion|.*namespace|versionid|legalfoundation.*|localid)$/i;
const val=v=>typeof v==='number'?v.toLocaleString(LOC,{maximumFractionDigits:2,useGrouping:false}):typeof v==='object'?JSON.stringify(v):String(v);
const brandInfo=p=>({'Jaar':p.ANY,'Datum':p.DATA_INCEN,'Gemeente':p.MUNICIPI,'Oppervlakte (ha)':p.AREA?Math.round(+p.AREA/1e4*10)/10:''});
map.on('click',async ev=>{
  if(KT.drawing||KT.kiezen) return;
  const info=document.getElementById('info'),act=LAYERS.filter(d=>d.wms&&map.hasLayer(d.wms));
  if(!act.length){info.innerHTML='<p class="s">'+T('Zet eerst een of meer lagen aan.')+'</p>';return}
  info.innerHTML='<p class="s">'+T('Bezig met opvragen...')+'</p>';
  const ctx=ctxAt(ev.latlng);
  const res=await Promise.all(act.map(async d=>{if(d.vt){await new Promise(r=>setTimeout(r,30));const h=KT.fire&&Date.now()-KT.fire.t<800?KT.fire.p:null;return {d,f:h?[brandInfo(h)]:[]}}if(!d.fi||(d.fi==='sigpac'&&d.cur.name!=='AU.Sigpac:recinto')) return {d,f:[],none:1};try{return {d,f:await gfi(d,d.cur.name,ctx)}}catch(e){return {d,f:[],err:1}}}));
  info.innerHTML=res.map(({d,f,err,none})=>{
    const rows=f.flatMap(p=>Object.entries(p).filter(([k,v])=>v!==null&&v!==''&&!SKIP.test(k)).map(([k,v])=>`<tr><td>${esc(/^(GRAY_INDEX|value|Band1|pixel)$/i.test(k)?T('Waarde'):T(k))}</td><td>${esc(val(v))}</td></tr>`));
    return `<table><tr><th colspan="2">${esc(d.name+(d.subs.length>1?': '+d.cur.title:''))}</th></tr>${rows.join('')||`<tr><td colspan="2">${T(none?'Alleen beeld, geen gegevens op te vragen':err?'Kon niet opvragen':'Geen gegevens op dit punt')}</td></tr>`}</table>`;
  }).join('')+`<p class="s">${T('Punt')}: ${ev.latlng.lat.toFixed(5)}, ${ev.latlng.lng.toFixed(5)}</p>`;
  kansen(ctx);
  L.popup().setLatLng(ev.latlng).setContent(T('Zie rechts wat de lagen hier zeggen')).openOn(map);
});
function ctxAt(ll){
  const sz=map.getSize(),b=map.getBounds(),sw=map.options.crs.project(b.getSouthWest()),ne=map.options.crs.project(b.getNorthEast()),pt=map.latLngToContainerPoint(ll).round();
  return {bbox:[sw.x,sw.y,ne.x,ne.y].join(','),w:sz.x,h:sz.y,i:pt.x,j:pt.y,ll};
}

// Kansen: vraag vaste lagen op, ongeacht wat aan staat, en leid tips af
async function kansen(ctx){
  const box=document.getElementById('kansen');box.innerHTML='<p class="s">'+T('Kansen bepalen...')+'</p>';
  const L_=id=>LAYERS.find(d=>d.id===id);
  const q=async(id,layer)=>{try{return (await gfi(L_(id),layer,ctx))[0]||null}catch(e){return null}};
  const [sp,cob,cap,c,n2k,pein,bb,veg]=await Promise.all([q('decl','AU.Sigpac:recinto'),q('cob','cobertes_2024'),q('capag','capacitat-agrologica'),q('bos','carboni_aeri_total_color_2016_2017'),q('n2k','PS.ProtectedSite'),q('pein','PS.ProtectedSite'),q('bb','AM.ForestManagementArea'),q('elev','model-alcaries-vegetacio-catalunya-lidar-1m-2021-2023')]);
  const txt=o=>o?Object.values(o).map(String).join(' '):'';
  const kl=(cob&&(cob.class||txt(cob)))||'';
  const capv=cap?txt(cap):'';
  const capk=(/\b(I{1,3}|IV|V|VI{1,3}|VIII|[1-8])\b/.exec(capv)||[])[1]||'';
  const num=o=>{if(!o) return null;const e=Object.entries(o).filter(([k,v])=>!/^(x|y|objectid|fid|id)$/i.test(k)&&v!==''&&!isNaN(parseFloat(v))),v=e.find(([k])=>/value|gray|band|pixel|valor|al[cç][aà]ria|height/i.test(k))||e[0];return v?parseFloat(v[1]):null};
  const cv=num(c),vh=num(veg);
  const tips=[];
  const uso=sp?._uso||'';
  const isAgr=/conreu|cultiu|vinya|olivera|fruit|regad|secan/i.test(kl)||/^(TA|TH|VI|OV|FY|FS|FF|CI|VO|FL)$/.test(uso);
  const isBos=(!isAgr&&/bosc|arbr/i.test(kl))||uso==='FO',isMat=(!isAgr&&/matoll|brolla|prat|pastur|herbaci/i.test(kl))||/^(PS|PR|PA|MT)$/.test(uso);
  if(isMat||(isBos&&cv!==null&&cv<60)) tips.push(['Begrazing tegen brand (silvopastoralisme)','Struweel, grasland en open bos zijn geschikt voor begrazing met schapen, geiten of koeien. Dat houdt de brandstof laag en levert vlees, kaas of melk op. In Catalonië loopt hiervoor het programma Ramats de Foc (kuddes die brandgevoelige zones begrazen, met een eigen label voor de producten). Ook past dit bij het brandpreventieplan van Pioneers of Our Time.']);
  if(vh!==null&&vh>0.5&&vh<4) tips.push(['Ladderbrandstof',T('De vegetatie is hier ongeveer {0} m hoog. Struiken van 0,5 tot 4 m vormen een "ladder" waarlangs vuur naar de boomkronen klimt. Begrazing, maaien of dunnen verlaagt dat risico.',val(vh))]);
  if(isBos) tips.push(['Bosbeheer en koolstof',(cv!==null?T('Er staat ongeveer {0} ton koolstof per hectare in de bomen.',val(cv))+' ':'')+T('Gericht dunnen kan brandrisico verlagen, de groei van de overige bomen versnellen en hout of biomassa (bijvoorbeeld voor biochar) opleveren. Wie koolstof extra vastlegt of behoudt, kan via een klimaatcreditproject (zoals de pilot van Pioneers of Our Time) of het Spaanse koolstofregister inkomsten krijgen.')]);
  if(isAgr) tips.push(['Landbouw met natuurwaarde','Akkers en weiden in een bosrijk landschap zijn belangrijk als brandgang en als leefgebied voor akkervogels, bestuivers en roofvogels (zoals de gieren die Pioneers terugbrengt). Denk aan het behouden van extensieve akkers, akkerranden, heggen en stenen muurtjes. De eco-regelingen van het Spaanse GLB-plan betalen voor onder meer extensieve begrazing, rotatie en bodembedekking.']);
  if(/^(I|II|1|2)$/.test(capk)) tips.push(['Goede landbouwgrond',T('Landbouwgeschiktheid klasse {0}: weinig beperkingen. Houd deze grond bij voorkeur in productie en richt natuurmaatregelen op randen en elementen.',capk)]);
  else if(/^(VI|VII|VIII|6|7|8)$/.test(capk)) tips.push(['Beperkte landbouwgrond',T('Landbouwgeschiktheid klasse {0}: steil, ondiep of stenig. Hier zijn begrazing, bos of natuur meestal de logische keuze.',capk)]);
  const hel=sp?+sp['Gemiddelde helling (%)']:0;
  if(isAgr&&hel>15) tips.push(['Erosie op helling',T('Dit perceel heeft een gemiddelde helling van {0}%. Op akkers is dat gevoelig voor erosie bij hevige najaarsbuien. Vaste bodembedekking, terrassen en muurtjes onderhouden of omzetten naar (begraasde) weide helpen.',val(hel))]);
  if(n2k||pein) tips.push(['Beschermde natuur',T('Dit punt ligt in {0}. Beheer moet passen bij de instandhoudingsdoelen; daar tegenover staan Europese middelen (LIFE, GLB-agromilieumaatregelen, Natura 2000-vergoedingen) en een sterk verhaal voor producten uit het gebied.',n2k&&pein?T('Natura 2000 en PEIN'):n2k?'Natura 2000':'PEIN')]);
  const fh=KT.fire&&Date.now()-KT.fire.t<1500?KT.fire.p:null;
  if(fh) tips.push(['Hier heeft het gebrand',T("In {0} brandde hier {1} (gemeente {2}). Vergelijk de luchtfoto's van voor en na: groeide het terug als dicht struweel? Dan is begrazing of beheer van de nieuwe vegetatie extra waardevol om herhaling te voorkomen.",fh.ANY||T('het verleden'),fh.AREA?Math.round(+fh.AREA/1e4)+' ha':T('een gebied'),fh.MUNICIPI||T('onbekend'))]);
  if(bb) tips.push(['Bos met beheerplan of in publiek bezit','Hier is een beheerder (gemeente, Generalitat of eigenaar met plan). Een goed aanspreekpunt voor afspraken over begrazing, dunning of brandgangen.']);
  const feit=[sp&&T('SIGPAC-gebruik: {0}, helling {1}%',sp['Gebruik'],val(sp['Gemiddelde helling (%)'])),kl&&T('Bodembedekking 2024: {0}',kl),capv&&T('Landbouwgeschiktheid: {0}',capv.slice(0,80)),cv&&T('Koolstof in bomen: {0} t C/ha',val(cv)),vh&&T('Vegetatiehoogte: {0} m',val(vh))].filter(Boolean);
  box.innerHTML=(feit.length?`<p class="s">${feit.map(esc).join('<br>')}</p>`:'')+(tips.length?tips.map(([t,x])=>`<div class="tip"><b>${esc(T(t))}</b>${esc(T(x))}</div>`).join(''):'<p class="s">'+T('Geen specifieke kansen gevonden op dit punt (bijvoorbeeld bebouwing of water).')+'</p>')+'<p class="s">'+T('Deze kansen zijn afgeleid uit open kaarten met eenvoudige regels. Gebruik ze als gespreksstarter, niet als advies op perceelniveau.')+'</p>'+(window.GAC_N2K&&(n2k||pein)?window.GAC_N2K.html(n2k?[n2k]:[],pein?[pein]:[]):'');
}

// Zoeken via ICGC-geocoder
document.getElementById('zoek').onsubmit=async e=>{
  e.preventDefault();const q=document.getElementById('q').value.trim(),ul=document.getElementById('hits');if(!q) return;
  try{const j=await (await fetch('https://eines.icgc.cat/geocodificador/cerca?size=6&text='+encodeURIComponent(q))).json();
    ul.innerHTML='';(j.features||[]).forEach(f=>{const [x,y]=f.geometry.coordinates,p=f.properties;const li=document.createElement('li');li.textContent=[p.etiqueta||p.nom,p.municipi].filter(Boolean).join(', ');li.onclick=()=>{map.setView([y,x],p.layer==='address'?17:14);ul.innerHTML=''};ul.appendChild(li)});
    if(!ul.children.length) ul.innerHTML='<li>'+T('Niets gevonden')+'</li>';
  }catch(err){ul.innerHTML='<li>'+T('Zoeken mislukt')+'</li>'}
};
document.querySelectorAll('.snel').forEach(b=>b.onclick=()=>{const [a,o,z]=b.dataset.v.split(',').map(Number);map.setView([a,o],z)});
const hulp=document.getElementById('hulp');document.getElementById('hulpknop').onclick=()=>hulp.showModal();
try{if(!localStorage.getItem('ktc-hulp')){hulp.showModal();localStorage.setItem('ktc-hulp','1')}}catch(e){}
Object.assign(KT,{map,renderLegend,kansen,ctxAt,gfi,esc,legUrl,val,USO});
}
