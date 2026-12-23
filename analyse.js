// Perceelanalyse: voor alle percelen in "Mijn bedrijf" een overzicht van bodem, water, ligging en beleid,
// met ontwikkeling naar kruidenrijk grasland als uitgangspunt (graslandtypen en ontwikkelbeheer volgens Wim Schippers,
// via de factsheet kruidenrijk grasland van BoerenNatuur en collectieven, 2022). Uitvoer in een venster en als Word.
{
const KT=window.KT,esc=KT.esc;
const BRON_KRG='https://www.ermelo.nl/fileadmin/Site_Ermelo/documenten/nieuws/Bijlage_Factsheet_kruidenrijk_grasland.pdf';

// Graslandtypen (Schippers): soorten per 25 m2, opbrengst ton ds/ha/jaar
const TYPE={
  '00':{naam:'Raaigrasakker (type 00)',soort:'Engels raaigras, ingezaaid',ds:'>10'},
  '0':{naam:'Raaigrasland (type 0)',soort:'Engels raaigras, zeer intensief',ds:'>10'},
  '1':{naam:'Grassenmix (type 1)',soort:'soortarm',ds:'7-10'},
  '2':{naam:'Grassenmix-plus (type 2)',soort:'soortarm, enkele kruiden',ds:'6-9'},
  '3':{naam:'Gras-kruidenmix (type 3)',soort:'15-25 soorten per 25 m\u00b2',ds:'5-7'},
  '4':{naam:'Bloemrijk grasland (type 4)',soort:'20-40 soorten per 25 m\u00b2',ds:'3-6'},
  '5':{naam:'Schraalgrasland (type 5)',soort:'meer dan 30 soorten (incl. mossen)',ds:'<5'},
};
const EERSTE={'00':'begin mei','0':'half mei','1':'eind mei','2':'eind mei'};

// Bodemcode (Bodemkaart 1:50.000): eerste letters geven de hoofdgroep
const bodemGroep=c=>{if(!c) return null;const s=String(c).replace(/^[a-z]+/,'');
  if(/^(V|W|aV|zV|kV|pV|hV)/.test(c)||/^[V]/.test(s)) return 'veen';
  if(/^(M|R|K|E|aM|kM|pM|gM|Mn|Rn)/.test(s)) return 'klei';
  if(/^(Z|H|Y|X|zE|cZ|L)/.test(s)) return 'zand';
  return null};
// BRO Gt-kaart: value_list is 1-based index in de legenda
const GT=['Ia','Ic','IIa','IIb','IIc','IIIa','IIIb','IVu','IVc','Vao','Vad','Vbo','Vbd','VIo','VId','VIIo','VIId','VIIIo','VIIId'];
const gtVocht=gt=>!gt?null:/^I{1,2}[a-c]?$/.test(gt)?'nat':/^(III|IV)/.test(gt)?'vochtig':/^(V|VI)[a-z]/.test(gt)?'matig droog':'droog';
const GVG={nat:'minder dan 40 cm',vochtig:'ca. 40 tot 80 cm','matig droog':'ca. 40 tot 140 cm',droog:'meer dan 140 cm'};

const getal=o=>{if(!o) return null;const k=Object.keys(o).find(k=>/^(value_list|GRAY_INDEX|value|waarde|Band1|pixel)$/i.test(k));const v=parseFloat(k?o[k]:Object.values(o).find(v=>!isNaN(parseFloat(v))));return isFinite(v)&&v>-999&&v<1e30?v:null};
const tekst=(o,re)=>{if(!o) return null;const k=Object.keys(o).find(k=>re.test(k));return k?o[k]:null};

async function gfiMerc(l,p){
  const m=15,u=l.url+'?'+new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetFeatureInfo',layers:l.naam,query_layers:l.naam,styles:'',crs:'EPSG:3857',
    bbox:[p[0]-m,p[1]-m,p[0]+m,p[1]+m].join(','),width:31,height:31,i:15,j:15,info_format:'application/json',feature_count:1});
  try{const j=await (await KT.haal(u,l.titel)).json();return j.features?.[0]?.properties||null}catch(e){return null}
}
// Alle ~16 meetpunten van een perceel voor één laag
async function laagPunten(id,re,pts){const l=KT.simulatie.laagVan(id,re);if(!l) return [];l.titel=KT.LAYERS.find(x=>x.id===id)?.name;
  const out=[];for(let i=0;i<pts.length;i+=6) out.push(...await Promise.all(pts.slice(i,i+6).map(p=>gfiMerc(l,p))));return out}
const modus=a=>{const c={};a.filter(x=>x!=null).forEach(x=>c[x]=(c[x]||0)+1);return Object.entries(c).sort((x,y)=>y[1]-x[1])};
const pct=(n,t)=>Math.round(100*n/t)+'%';


// Bestemmingsplan en omgevingsvisie (Wro-plannen via PDOK, bron ruimtelijkeplannen.nl) op een paar meetpunten van het perceel
const PLU='https://service.pdok.nl/kadaster/plu/wms/v1_0';
const PLU_L=[['enkelbestemming','Bestemming'],['dubbelbestemming','Dubbelbestemming'],['gebiedsaanduiding','Gebiedsaanduiding'],['bestemmingsplangebied','Bestemmingsplan'],['structuurvisiegebied_g','Gemeentelijke visie'],['structuurvisiegebied_p','Provinciale visie'],['provinciaalgebied','Provinciaal plan']];
async function pluPunt(laag,p){
  const m=5,u=PLU+'?'+new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetFeatureInfo',layers:laag,query_layers:laag,styles:'',crs:'EPSG:3857',
    bbox:[p[0]-m,p[1]-m,p[0]+m,p[1]+m].join(','),width:11,height:11,i:5,j:5,info_format:'application/json',feature_count:8});
  try{const j=await (await KT.haal(u,(PLU_L.find(x=>x[0]===laag)||[])[1])).json();return (j.features||[]).filter(f=>!f.bbox||Math.abs(f.bbox[2]-f.bbox[0])<150000).map(f=>f.properties)}catch(e){return []}
}
async function plannen(pts){
  const sel=pts.length>4?[0,1,2,3].map(k=>pts[Math.floor(k*pts.length/4+pts.length/8)]):pts;
  const uit=[],gezien=new Set();
  for(const [laag,soort] of PLU_L){
    const rs=(await Promise.all(sel.map(p=>pluPunt(laag,p)))).flat();
    rs.filter(o=>o&&String(o.historisch)!=='1').forEach(o=>{
      const naam=o.naam||o.locatienaam||'';const k=soort+'|'+naam+(/Bestemmingsplan|visie/.test(soort)?'|'+(o.dossierid||''):'');if(!naam||gezien.has(k)) return;gezien.add(k);
      const link=String(o.verwijzingnaartekst||'').split(',')[0]||null;
      uit.push({soort,naam:naam+(o.bestemmingshoofdgroep&&o.bestemmingshoofdgroep.toLowerCase()!==naam.toLowerCase()?' ('+o.bestemmingshoofdgroep+')':''),
        plan:o.naamoverheid?o.naamoverheid:(o.dossierid||'').replace(/^NL\.IMRO\.\d+\./,''),status:o.planstatus||'',link});
    });
  }
  return uit;
}
const planTxt=pl=>pl.map(x=>x.soort+': '+x.naam+(x.plan&&x.soort!=='Bestemming'?' ('+x.plan+')':'')+(x.status&&!/vastgesteld/.test(x.status)?' ['+x.status+']':''));
async function analyseer(p){
  const S=KT.simulatie,lig=await S.ligging(p);
  const pts=KT.meetpunten?KT.meetpunten(ringen(p.geometry),16):[];
  const [bod,gtv,ahv,plan,wrn]=await Promise.all([laagPunten('bodem',/soilarea/i,pts),laagPunten('gw',/-GT$/i,pts),laagPunten('ahn',/dtm/i,pts),plannen(pts),KT.waarnemingen?KT.waarnemingen(p.geometry):null]);
  const codeVan=o=>tekst(o,/soilcode|bodemcode|code/i)||Object.values(o||{}).find(v=>typeof v==='string'&&/^[a-zA-Z]{1,4}\d{1,2}[A-Za-z]*$/.test(v))||null;
  const codes=modus(bod.map(codeVan)),nb=bod.filter(codeVan).length;
  const code=codes[0]?.[0]||null;
  const naam=tekst(bod.find(o=>codeVan(o)===code),/soilname|name|omschrijving|naam/i);
  const bodemMix=codes.length>1?codes.slice(0,3).map(([c,n])=>c+' '+pct(n,nb)).join(', '):null;
  const gts=modus(gtv.map(o=>{const i=getal(o);return i?GT[Math.round(i)-1]:null})),ng=gts.reduce((s,x)=>s+x[1],0);
  const gt=gts[0]?.[0]||null,vocht=gtVocht(gt);
  const g=gt?'Gt '+gt+' ('+vocht+', GVG '+GVG[vocht]+' onder maaiveld)'+(gts.length>1?'; op de meetpunten: '+gts.slice(0,3).map(([c,n])=>c+' '+pct(n,ng)).join(', '):''):null;
  const hs=ahv.map(getal).filter(v=>v!=null);
  let h=hs.length?Math.round(hs.reduce((a,b)=>a+b,0)/hs.length*100)/100:null;
  const hRange=hs.length>1?[Math.min(...hs),Math.max(...hs)].map(v=>Math.round(v*100)/100):null;
  const groep=bodemGroep(code);
  const gras=/gras/i.test(p.gewas||''),natuur=/natuur/i.test(p.gewas||'');
  const start=natuur?'3':gras?'0':'00';
  const doel=(lig.nnn||lig.nnnNabij||lig.ambitie)&&groep!=='klei'?'4':'3';
  const duur=groep==='zand'?'2 tot 3 jaar':groep==='klei'||groep==='veen'?'3 tot 4 jaar':'2 tot 4 jaar (bodem onbekend)';
  const n=doel==='3'?(groep==='zand'?'50 kg N/ha per jaar':'50 kg N/ha per 2 jaar'):(groep==='zand'?'50 kg N/ha per 2 jaar':'50 kg N/ha per 4 jaar');
  const stappen=[];
  if(start==='00') stappen.push('Bouwland: eerst inzaaien met een kruidenrijk mengsel dat past bij bodem en vocht (zaaien bij voorkeur nazomer). Daarna verder als hieronder.');
  if(start!=='3'){
    stappen.push(`Maai 2 tot 3 keer per jaar en voer het gewas af. Eerste snede ${EERSTE[start]||'eind mei'}.`);
    stappen.push('Niet bemesten, behalve eenmalig ca. 10 ton vaste mest per ha in de nazomer.');
    stappen.push('Na twee maaibeurten mag je naweiden naar draagkracht, maximaal 1,5 GVE/ha. Niet alleen beweiden: dan blijft het steken in een soortenarme mix.');
    stappen.push('Laat het gewas niet lang de winter in gaan. Voorkom bodemverdichting.');
    if(start!=='00') stappen.push('Doorzaaien in een dichte zode lukt alleen vanaf half augustus na kort maaien. Niet scheuren, zeker geen grasland ouder dan 20 jaar of op veen.');
  } else stappen.push('Al natuurterrein: beheer gericht op instandhouding of op een hoger type.');
  stappen.push(`Instandhouden als ${TYPE[doel].naam}: ${n}, bij voorkeur strorijke vaste mest; ${doel==='3'?'weiden naar draagkracht, richtlijn 1,5 GVE/ha':'richtlijn 1 GVE/ha'}. Maaien kan later (vanaf juni) voor bloei en zaadzetting.`);
  const ligTxt=[];
  const zgN=lig.zg?Object.entries(lig.zg).filter(([,v])=>v).map(([k])=>KT.simulatie.LG[k]):[];
  if(lig.zg?.grasland) ligTxt.push(`In ANLb-zoekgebied ${zgN.join(' en ')}: kruidenrijk grasland kan via het collectief.`);
  // Dooradering: landschapselementen, randen en kruidenrijk grasland als onderdeel daarvan (Natuurbeheerplan Gelderland 2026, par. 4.5 en bijlage 1)
  else if(lig.zg?.dooradering) ligTxt.push(`In ANLb-zoekgebied ${zgN.join(' en ')}, niet in open grasland: via het collectief vooral vergoeding voor heggen, houtwallen, poelen en kruidenrijke randen. Vraag het collectief of graslandbeheer hier ook kan.`);
  else if(zgN.length) ligTxt.push(`In ANLb-zoekgebied ${zgN.join(' en ')}, niet in open grasland: vraag het collectief welk beheer hier kan. Graslandbeheer telt wel mee in de eco-regeling.`);
  else if(lig.zg&&!Object.values(lig.zg).includes(null)) ligTxt.push('Buiten de ANLb-zoekgebieden: geen ANLb-vergoeding voor graslandbeheer, wel eco-regeling.');
  else ligTxt.push((lig.prov&&KT.NIET_OPEN?.[lig.prov]?KT.NIET_OPEN[lig.prov]+' ':'')+'ANLb-zoekgebied voor deze plek niet bekend in de tool; kijk in het natuurbeheerplan van de provincie.');
  if(lig.ambitie) ligTxt.push('Ambitiekaart natuurbeheerplan: hier staat een natuurambitie.');
  else if(lig.ambitie===false) ligTxt.push('Ambitiekaart natuurbeheerplan: geen natuurambitie op dit perceel.');
  if(lig.nnn) ligTxt.push('Ligt in het Natuurnetwerk (NNN).'); else if(lig.nnnNabij) ligTxt.push('Ligt binnen ca. 300 m van het Natuurnetwerk: kansen voor buffer en verbinding.');
  if(lig.n2k) ligTxt.push('Ligt in Natura 2000.');
  return {p,lig,plan,wrn,code,naam,groep,g,vocht,h,hRange,bodemMix,n:pts.length,start,doel,duur,stappen,ligTxt};
}

// Venster
const dlg=document.createElement('dialog');dlg.id='analyse';
dlg.style.cssText='max-width:820px;width:92vw;border:0;border-radius:10px;padding:20px 24px;box-shadow:0 10px 40px rgba(0,0,0,.25);font-size:14px';
document.body.appendChild(dlg);
const f2=v=>v.toLocaleString('nl-NL',{maximumFractionDigits:2});
const pnaam=(p,i)=>p.naam||p.gewas||'Perceel '+(i+1);
const vochtAdj={nat:'natte',vochtig:'vochtige','matig droog':'matig droge',droog:'droge'};
const bodemTxt=r=>([r.code,r.naam].filter(Boolean).join(', ')||'onbekend')+(r.groep?' ('+r.groep+')':'')+(r.bodemMix?'; op de meetpunten: '+r.bodemMix:'');
const hoogteTxt=r=>r.h!=null?f2(r.h)+' m NAP gemiddeld'+(r.hRange?' ('+f2(r.hRange[0])+' tot '+f2(r.hRange[1])+')':''):'onbekend';
const krgTxt=r=>`Van ${TYPE[r.start].naam} naar ${TYPE[r.doel].naam} (${TYPE[r.doel].soort}, ${TYPE[r.doel].ds} ton ds/ha). Ontwikkeltijd ${r.duur}. Zaadmengsel kiezen op ${r.groep||'bodem'}${r.vocht?' en '+vochtAdj[r.vocht]+' grond':' en vochttoestand'}.`;
function overzicht(res){
  const tot=res.reduce((s,r)=>s+r.p.ha,0),cnt=f=>res.filter(f).length;
  const per={};res.forEach(r=>{const k=r.p.gewas||'Onbekend';per[k]=(per[k]||0)+r.p.ha});
  const ligt=[];
  const nN=cnt(r=>r.lig.nnn),nB=cnt(r=>!r.lig.nnn&&r.lig.nnnNabij),nA=cnt(r=>r.lig.ambitie),nZ=cnt(r=>r.lig.zg&&Object.values(r.lig.zg).some(Boolean)),n2=cnt(r=>r.lig.n2k);
  if(nN) ligt.push(`${nN} in het Natuurnetwerk`);if(nB) ligt.push(`${nB} binnen ca. 300 m van het Natuurnetwerk`);
  if(nA) ligt.push(`${nA} met een natuurambitie in het natuurbeheerplan`);if(nZ) ligt.push(`${nZ} in een ANLb-zoekgebied`);if(n2) ligt.push(`${n2} in Natura 2000`);
  const doel={};res.forEach(r=>{doel[r.doel]=(doel[r.doel]||0)+r.p.ha});
  return {tot,per,ligt,doel};
}
function toon(res){
  const naam=KT.bedrijf.data.naam||'Mijn bedrijf',o=overzicht(res);
  dlg.innerHTML=`<h2 style="color:var(--ink);font-size:18px;margin:0 0 4px">Bedrijfsanalyse: ${esc(naam)}</h2>
  <p class="s">${res.length} ${res.length===1?'perceel':'percelen'}, ${f2(o.tot)} ha. Uitgangspunt: ontwikkeling naar kruidenrijk grasland (graslandtypen en beheer volgens Wim Schippers).</p>${res.stil?.length?`
  <p class="s"><b>Let op:</b> ${esc(KT.stilTekst(res.stil))}</p>`:''}
  <div class="lay" style="font-size:13px"><h3 style="font-size:15px;margin:0 0 6px">Het bedrijf als geheel</h3>
    <p style="margin:0 0 4px"><b>Gewassen:</b> ${Object.entries(o.per).sort((a,b)=>b[1]-a[1]).map(([g,h])=>esc(g)+' '+f2(h)+' ha').join(' · ')}</p>
    <p style="margin:0 0 4px"><b>Ligging:</b> ${o.ligt.length?esc(o.ligt.join(', '))+'.':'geen percelen in of bij Natuurnetwerk, ambitie of zoekgebied (voor zover bekend in de tool).'}</p>
    <p style="margin:0"><b>Kruidenrijk grasland haalbaar:</b> ${Object.entries(o.doel).map(([t,h])=>esc(TYPE[t].naam)+' op '+f2(h)+' ha').join(' · ')}.</p></div>
  ${res.map((r,i)=>`<details class="lay" style="font-size:13px"><summary style="cursor:pointer"><b>${esc(pnaam(r.p,i))}</b> <span class="s" style="font-weight:400">${f2(r.p.ha)} ha${r.lig.prov?' \u00b7 '+esc(r.lig.prov):''} \u00b7 naar ${esc(TYPE[r.doel].naam)}</span></summary>
    <table style="width:100%;border-collapse:collapse;margin:6px 0">
      <tr><td style="color:var(--muted);width:38%">Huidig gebruik (BRP)</td><td>${esc(r.p.gewas||'onbekend')}</td></tr>
      <tr><td style="color:var(--muted)">Bodem</td><td>${esc(bodemTxt(r))}</td></tr>
      <tr><td style="color:var(--muted)">Grondwater (Gt)</td><td>${esc(r.g||'onbekend')}</td></tr>
      <tr><td style="color:var(--muted)">Maaiveldhoogte</td><td>${esc(hoogteTxt(r))}</td></tr>
      <tr><td style="color:var(--muted)">Ligging en beleid</td><td>${r.ligTxt.map(esc).join('<br>')}</td></tr>
      <tr><td style="color:var(--muted)">Waarnemingen (GBIF)</td><td>${KT.waarnemingenTekst?KT.waarnemingenTekst(r.wrn).map(esc).join('<br>'):''}<br><span class="s">${esc(r.wrn?.let||'')}</span></td></tr>
      <tr><td style="color:var(--muted)">Bestemmingsplan en visie</td><td>${r.plan.length?r.plan.map((x,k)=>esc(planTxt([x])[0])+(x.link?` <a href="${esc(x.link)}" target="_blank" rel="noopener">regels</a>`:'')).join('<br>'):'Geen plan gevonden op dit perceel.'}<br><span class="s">Plannen uit ruimtelijkeplannen.nl (stand juli 2024). Sinds de Omgevingswet zijn ze onderdeel van het omgevingsplan; nieuwere wijzigingen staan in het <a href="https://omgevingswet.overheid.nl/regels-op-de-kaart" target="_blank" rel="noopener">Omgevingsloket</a>.</span></td></tr>
      <tr><td style="color:var(--muted)">Kruidenrijk grasland</td><td>${esc(krgTxt(r))}</td></tr>
    </table>
    <ol style="margin:0 0 6px;padding-left:20px">${r.stappen.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
    <p class="s" style="margin:0">Opbrengst daalt van meer dan 10 naar ${TYPE[r.doel].ds} ton ds/ha; voederwaarde 500-800 VEM/kg ds. Bij melkkoeien tot ca. 25% van het rantsoen blijft de melkproductie vrijwel gelijk.</p>
    <div class="rij" style="display:flex;gap:6px;margin-top:6px"><button type="button" class="licht azet" data-id="${esc(r.p.id)}" style="padding:4px 10px;font-size:12.5px;background:#fff;color:var(--acc);border:1px solid var(--acc)">Neem kruidenrijk grasland op in de simulatie</button></div></details>`).join('')}
  <p class="s">Het Word-verslag begint met een inleiding over het bedrijf, tips voor een natuurinclusieve bedrijfsvoering en hoe het bedrijf bijdraagt aan de plannen in het gebied. Daarna volgen de percelen in detail, de simulatie, per kaartlaag een kaart met legenda, de Topotijdreis en een gespreksagenda. Het maken duurt ongeveer een minuut.</p>
  <p class="s" id="astat" aria-live="polite"></p>
  <p class="s">Bronnen: <a href="${BRON_KRG}" target="_blank" rel="noopener">Factsheet kruidenrijk grasland</a> (BoerenNatuur en collectieven, graslandtypen W. Schippers, 2022); PDOK (BRP, Bodemkaart, BRO grondwater, AHN, NNN, Natura 2000, ruimtelijke plannen); natuurbeheerplannen 2026 van de provincie. Per perceel ca. 16 meetpunten op modelkaarten; indicatief, geen veldmeting.</p>
  <form method="dialog" style="justify-content:flex-end;gap:8px"><button type="button" id="aword">Maak Word-verslag</button><button class="licht" style="background:#fff;color:var(--acc);border:1px solid var(--acc)">Sluiten</button></form>`;
  dlg.querySelectorAll('.azet').forEach(b=>b.onclick=()=>{KT.simulatie.zet(b.dataset.id,'kruidengras');b.textContent='Opgenomen in de simulatie';b.disabled=true});
  dlg.querySelector('#aword').onclick=()=>word(res);
  if(!dlg.open) dlg.showModal();
}
const ringen=g=>!g?[]:(g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]).map(p=>p[0].map(([lng,lat])=>({lat,lng}))).filter(r=>r.length>=3);
async function simulatieUitDom(){
  try{await KT.simulatie.teken()}catch(e){}
  const rows=[...document.querySelectorAll('#slijst .lay')].map(el=>{const sel=el.querySelector('select');if(!sel||!sel.value) return null;
    return {naam:el.querySelector('b')?.textContent||'',beheer:sel.options[sel.selectedIndex].text,toets:[...el.querySelectorAll('li')].map(li=>li.textContent.trim()),eco:[...el.querySelectorAll(':scope > p')].map(p=>p.textContent.trim()).filter(Boolean)}}).filter(Boolean);
  const tot=[...document.querySelectorAll('#stotaal p, #stotaal li')].map(p=>p.textContent.trim()).filter(t=>t&&!/^Bronnen:/.test(t));
  return {rows,tot};
}
// ---------- Rapport: inleiding, tips en gebiedsambities (bedrijfsniveau) ----------
const ha=rs=>f2(rs.reduce((s,r)=>s+r.p.ha,0));
const namen=rs=>rs.map(r=>pnaam(r.p,r.i)).join(', ');
const isGras=r=>/gras/i.test(r.p.gewas||''),isNat=r=>/natuur/i.test(r.p.gewas||''),isBouw=r=>!isGras(r)&&!isNat(r);
const zgAan=r=>r.lig.zg&&Object.values(r.lig.zg).some(Boolean);
function richting(r){
  const l=r.lig,w=[];
  if(l.nnn) return ['Natuur of natuurbeheer','ligt in het Natuurnetwerk'];
  if(l.ambitie) return ['Natuur of natuurbeheer op termijn','natuurambitie op de ambitiekaart van de provincie'];
  if(zgAan(r)) w.push('in ANLb-zoekgebied '+Object.entries(r.lig.zg).filter(([,v])=>v).map(([k])=>KT.simulatie.LG[k]).join(', '));
  if(l.nnnNabij) w.push('binnen ca. 300 m van het Natuurnetwerk');
  if(r.vocht==='nat') w.push('natte grond');
  if(r.groep==='veen') w.push('veengrond');
  if(w.length) return ['Extensiever: agrarisch natuurbeheer, kruidenrijk grasland of randen',w.join('; ')];
  return ['Productie, natuurinclusief','geen natuurambitie of zoekgebied bekend; winst zit in randen, bodem en eco-regeling'];
}
function inleiding(res,naam,o){return async({P,PB,tabel},F)=>{
  const B=[],provs=[...new Set(res.map(r=>r.lig.prov).filter(Boolean))];
  B.push(P(`${naam} ligt${F.plaats?' bij '+F.plaats:''}${provs.length?' in de provincie '+provs.join(' en '):''}. In deze analyse ${res.length===1?'zit 1 perceel':'zitten '+res.length+' percelen'}, samen ${f2(o.tot)} ha.`));
  B.push(PB('Gebruik nu (BRP):',Object.entries(o.per).sort((a,b)=>b[1]-a[1]).map(([g,h])=>g+' '+f2(h)+' ha').join('; ')+'.'));
  const grp={};res.forEach(r=>{const k=r.groep||'onbekend';grp[k]=(grp[k]||0)+r.p.ha});
  const vo={};res.forEach(r=>{const k=r.vocht||'onbekend';vo[k]=(vo[k]||0)+r.p.ha});
  B.push(PB('Bodem en water:',`bodem ${Object.entries(grp).sort((a,b)=>b[1]-a[1]).map(([g,h])=>g+' '+f2(h)+' ha').join(', ')}; grondwater ${Object.entries(vo).sort((a,b)=>b[1]-a[1]).map(([g,h])=>g+' '+f2(h)+' ha').join(', ')}.`));
  B.push(PB('Ligging:',o.ligt.length?o.ligt.join(', ')+'.':'geen percelen in of bij Natuurnetwerk, natuurambitie of ANLb-zoekgebied (voor zover bekend in de tool).'));
  return B}}
function tips(res){return async({P,PB,bullet,tabel})=>{
  const B=[];
  B.push(P('Gebruiksmogelijkheden per perceel',{bold:true}));
  B.push(P('Een eerste richting per perceel, afgeleid uit ligging, bodem en water. Bespreek dit met de boer: bedrijfsvoering, pacht en wensen bepalen wat echt kan.'));
  B.push(tabel(res.map(r=>{const [rt,why]=richting(r);return [pnaam(r.p,r.i),f2(r.p.ha),r.p.gewas||'onbekend',rt,why]}),['Perceel','ha','Gebruik nu','Richting','Waarom']));
  B.push(P('Tips',{bold:true}));
  const T=[],m=(f)=>res.filter(f);
  const gras=m(isGras),bouw=m(isBouw),veen=m(r=>r.groep==='veen'),zand=m(r=>r.groep==='zand'&&/droog/.test(r.vocht||'')),klei=m(r=>r.groep==='klei'),nat=m(r=>r.vocht==='nat');
  const nnnB=m(r=>r.lig.nnn||r.lig.nnnNabij),amb=m(r=>r.lig.ambitie&&!r.lig.nnn),zgG=m(r=>r.lig.zg?.grasland),zgA=m(r=>r.lig.zg?.akker);
  if(gras.length) T.push(['Kruidenrijk grasland',`Op ${namen(gras)} (${ha(gras)} ha) kan het grasland stap voor stap kruidenrijker worden (zie per perceel welk type haalbaar is). Minder bemesten, later maaien en het maaisel afvoeren zijn de sleutel. Kruidenrijk grasland telt mee in de eco-regeling${zgG.length?'; in het ANLb-zoekgebied open grasland ('+namen(zgG)+') ook via het agrarisch collectief':''}.`]);
  if(gras.length) T.push(['Weidegang en later maaien','Weidegang telt mee in de eco-regeling. Later maaien en een deel van het land laten staan geeft weidevogels en insecten een kans.']);
  if(bouw.length) T.push(['Akkerranden en bufferstroken',`Langs ${namen(bouw)} kunnen kruidenrijke akkerranden of bufferstroken langs sloten. Ze tellen mee in de eco-regeling${zgA.length?', en in het ANLb-zoekgebied open akkerland ('+namen(zgA)+') kan het collectief ze vergoeden, bijvoorbeeld voor akkervogels':''}.`]);
  if(bouw.length) T.push(['Bouwplan',`Groenbedekking na de oogst, rustgewassen (granen) en stikstofbindende gewassen (veldbonen, luzerne) in de vruchtwisseling zijn goed voor de bodem en leveren eco-punten op.`]);
  if(veen.length) T.push(['Veengrond',`Op ${namen(veen)}: een hoger waterpeil remt de afbraak van veen en de uitstoot van CO2. Vraag het waterschap naar peilbeheer en vergoedingen. Niet scheuren.`]);
  if(zand.length) T.push(['Droge zandgrond',`Op ${namen(zand)}: meer organische stof (compost, vaste mest, groenbemesters) houdt water en voedingsstoffen beter vast. Bloemrijk grasland past hier goed.`]);
  if(klei.length) T.push(['Kleigrond',`Op ${namen(klei)}: alleen rijden als de grond het toelaat, lichte machines en meer organische stof houden de structuur goed.`]);
  if(nat.length) T.push(['Natte percelen',`${namen(nat)} ${nat.length===1?'is':'zijn'} van nature nat. Extensief grasland, plas-dras of natte natuur passen hier vaak beter dan intensief gebruik, en het scheelt kosten voor ontwatering.`]);
  if(nnnB.length) T.push(['Overgang naar natuur',`${namen(nnnB)} ${nnnB.length===1?'ligt':'liggen'} in of vlak bij het Natuurnetwerk. Extensiever beheer, bufferstroken en landschapselementen (houtwal, poel, haag) verbinden het natuurgebied met je land. Dat is een goed begin van een gesprek met de terreinbeheerder.`]);
  if(amb.length) T.push(['Natuurambitie',`Op ${namen(amb)} wil de provincie op termijn natuur. Denk aan langdurige beheerafspraken, ruil of functieverandering, in overleg met provincie en terreinbeheerder (zie het volgende hoofdstuk).`]);
  const doel=[...new Set(res.flatMap(r=>(r.wrn?.doel||[]).filter(d=>d.perceel||d.omgeving).map(d=>d.naam)))];
  if(doel.length) T.push(['Soorten in de buurt',`In of rond de percelen zijn doelsoorten waargenomen: ${doel.slice(0,10).join(', ')}. Maatregelen voor deze soorten (nestbescherming, later maaien, akkerranden, hagen) leveren het meest op.`]);
  T.push(['Landschapselementen','Houtwallen, hagen, poelen en natuurvriendelijke oevers geven leefgebied voor insecten en vogels en maken het landschap aantrekkelijker. Vaak zijn er provinciale of gemeentelijke regelingen of ANLb voor dooradering.']);
  T.push(['Reken het door','Kies per perceel een maatregel onder "Simulatie beheer" in de tool. Je ziet dan de eco-punten, of ANLb mogelijk is, wat de terreinbeheerder wint en hoe groot het subsidiegat is.']);
  T.forEach(([k,t])=>B.push(PB(k+'.',t)));
  return B}}
function gebied(res){return async({P,PB,bullet})=>{
  const B=[];
  B.push(P('Provincie, waterschap, terreinbeheerders en agrarische collectieven werken in gebiedsprocessen aan natuur, water en stikstof. Hieronder staat waar dit bedrijf in die plannen valt en hoe het kan bijdragen.'));
  const per={};res.forEach(r=>{const k=r.lig.prov||'Onbekende provincie';(per[k]=per[k]||[]).push(r)});
  for(const [prov,rs] of Object.entries(per)){
    B.push(P('Natuurbeheerplan provincie '+prov,{bold:true}));
    if(!rs.some(r=>r.lig.zg||r.lig.ambitie!=null)){B.push(P((KT.NIET_OPEN?.[prov]||(rs[0].lig.provId?'De kaarten van het natuurbeheerplan van '+prov+' konden nu niet worden opgevraagd; probeer het later opnieuw.':'De kaarten van het natuurbeheerplan zijn voor deze plek niet in de tool beschikbaar.'))+' Kijk op de website van de provincie of vraag het agrarisch collectief in de regio.'));continue}
    const amb=rs.filter(r=>r.lig.ambitie),zg=rs.filter(zgAan);
    if(amb.length) B.push(bullet(`Natuurambitie op ${amb.length} ${amb.length===1?'perceel':'percelen'} (${ha(amb)} ha): ${namen(amb)}. Hier wil de provincie op termijn natuur. Bijdragen kan met langdurig natuurbeheer, grondruil of functieverandering naar natuur; voor functieverandering kent de provincie een vergoeding voor de waardedaling van de grond. Neem contact op met de provincie en de terreinbeheerder in het gebied.`));
    else B.push(bullet('Geen van de percelen ligt op de ambitiekaart (voor zover bekend in de tool). Bijdragen kan via agrarisch natuurbeheer, de eco-regeling en landschapselementen.'));
    if(zg.length){const lg=[...new Set(zg.flatMap(r=>Object.entries(r.lig.zg).filter(([,v])=>v).map(([k])=>KT.simulatie.LG[k])))];
      B.push(bullet(`ANLb-zoekgebied (${lg.join(', ')}) op ${zg.length} ${zg.length===1?'perceel':'percelen'} (${ha(zg)} ha): ${namen(zg)}. Je doet mee via het agrarisch collectief in de regio: het collectief heeft het contract met de provincie, maakt het gebiedsplan en sluit met jou een beheerafspraak. Een overzicht van de collectieven staat op boerennatuur.nl.`));
      if(rs[0].lig.provId==='flv') B.push(bullet('Doelsoorten in Flevoland: open akkerland '+KT.simulatie.SOORT.akker+'; open grasland '+KT.simulatie.SOORT.grasland+'; dooradering '+KT.simulatie.SOORT.dooradering+'.'))}
    else B.push(bullet('Geen van de percelen ligt in het zoekgebied voor agrarisch natuurbeheer (ANLb), voor zover bekend in de tool. Vraag het collectief of er toch mogelijkheden zijn, bijvoorbeeld voor water of klimaat.'));
  }
  const nnn=res.filter(r=>r.lig.nnn||r.lig.nnnNabij),n2k=res.filter(r=>r.lig.n2k);
  if(nnn.length) B.push(PB('Natuurnetwerk.',`${namen(nnn)} ${nnn.length===1?'ligt':'liggen'} in of binnen ca. 300 m van het Natuurnetwerk. De terreinbeheerder in de buurt (bijvoorbeeld Staatsbosbeheer, Natuurmonumenten of de Landschappen) kan een partner zijn voor begrazing, maaien, een overgangszone of bufferstroken.`));
  if(n2k.length) B.push(PB('Natura 2000.',`${namen(n2k)} ${n2k.length===1?'ligt':'liggen'} in een Natura 2000-gebied. Rond deze gebieden werkt de provincie aan natuurherstel en stikstof. Extensiveren of omschakelen kan daarin passen; vraag de provincie naar het gebiedsproces.`));
  B.push(PB('Water.','Het waterschap werkt aan waterpeil, waterkwaliteit (Kaderrichtlijn Water) en wateropvang. Natuurvriendelijke oevers, bufferstroken en een aangepast peil zijn vaak mogelijk met een vergoeding, soms via het agrarisch collectief.'));
  const visies=[...new Set(res.flatMap(r=>r.plan.filter(x=>/visie|Provinciaal plan/.test(x.soort)).map(x=>x.soort+': '+x.naam)))];
  if(visies.length) B.push(PB('Visies en plannen op de percelen.',visies.slice(0,8).join('; ')+'. Zie per perceel de links naar de regels.'));
  B.push(PB('Landelijk beleid.','Wat er vanuit Den Haag aankomt over stikstof, mest, GLB en natuur staat in het tabblad "Visie (actueel)" van de tool.'));
  return B}}

async function word(res){
  const btn=dlg.querySelector('#aword'),st=dlg.querySelector('#astat');btn.disabled=true;btn.textContent='Verslag maken...';
  const naam=KT.bedrijf.data.naam||'Mijn bedrijf',o=overzicht(res);
  const percelen=res.map((r,i)=>({naam:pnaam(r.p,i),rings:ringen(r.p.geometry)})).filter(x=>x.rings.length),rings=percelen.flatMap(x=>x.rings);
  try{
    const sim=await simulatieUitDom();
    res.forEach((r,i)=>r.i=i);
    const provIds=[...new Set(res.map(r=>r.lig.provId).filter(Boolean))];
    const uit=await KT.verslag({rings,percelen,naam,provIds,status:t=>st.textContent=t,inleiding:inleiding(res,naam,o),tips:tips(res),gebied:gebied(res),extra:async({Hd,P,PB,bullet,tabel,img,cap,hNr})=>{
      const B=[];
      B.push(Hd('Percelen in detail'));
      B.push(P(`${res.length} ${res.length===1?'perceel':'percelen'}, samen ${f2(o.tot)} ha. Bodem, grondwater en hoogte zijn bepaald op ongeveer 16 meetpunten binnen elk perceel: de meest voorkomende bodem en grondwatertrap, en de gemiddelde hoogte.`));
      if(res.stil?.length) B.push(P('Let op: '+KT.stilTekst(res.stil)));
      B.push(tabel(res.map((r,i)=>[pnaam(r.p,i),r.p.gewas||'onbekend',f2(r.p.ha),bodemTxt(r),r.g||'onbekend',r.h!=null?f2(r.h):'onbekend']),['Perceel','Huidig gebruik (BRP)','ha','Bodem','Grondwater','Maaiveld (m NAP)']));
      B.push(PB('Ligging:',o.ligt.length?o.ligt.join(', ')+'.':'geen percelen in of bij Natuurnetwerk, ambitie of zoekgebied (voor zover bekend in de tool).'));
      B.push(Hd('Kruidenrijk grasland per perceel'));
      B.push(P('Uitgangspunt is de ontwikkeling naar kruidenrijk grasland, met de graslandtypen en het ontwikkelbeheer van Wim Schippers (factsheet BoerenNatuur en agrarische collectieven, 2022). Type 00 is ingezaaide raaigrasakker, 0 raaigrasland, 3 gras-kruidenmix en 4 bloemrijk grasland.'));
      res.forEach((r,i)=>{
        B.push(Hd(`${hNr()}.${i+1} ${pnaam(r.p,i)} (${f2(r.p.ha)} ha)`,2));
        B.push(PB('Ligging en beleid:',r.ligTxt.join(' ')));
        if(KT.waarnemingenTekst) B.push(PB('Waarnemingen (GBIF):',KT.waarnemingenTekst(r.wrn).join(' ')));
        B.push(PB('Bestemmingsplan en visie:',r.plan.length?planTxt(r.plan).join('; ')+'.':'geen plan gevonden op dit perceel.'));
        r.plan.filter(x=>x.link&&/Bestemming|visie/.test(x.soort)).forEach(x=>B.push(P(x.soort+' '+x.naam+': '+x.link,{italics:true})));
        B.push(PB('Ontwikkeling:',krgTxt(r)));
        r.stappen.forEach((s,j)=>B.push(P(`${j+1}. ${s}`)));
        B.push(P(`Opbrengst daalt van meer dan 10 naar ${TYPE[r.doel].ds} ton ds/ha; voederwaarde 500-800 VEM/kg ds.`,{italics:true}));
      });
      B.push(P('Waarnemingen komen uit GBIF.org (open data, o.a. waarneming.nl/observation.org en tellingen), 2016 tot en met 2026, in het perceel en in een rechthoek van ca. 500 m eromheen. Gevoelige soorten zijn vervaagd of afgeschermd. Geen waarneming betekent niet dat een soort er niet voorkomt.',{italics:true}));
      B.push(P('Bestemmingsplannen en structuurvisies komen uit ruimtelijkeplannen.nl via PDOK (stand juli 2024). Sinds de Omgevingswet (1 januari 2024) zijn bestemmingsplannen het tijdelijke deel van het omgevingsplan van de gemeente; nieuwere wijzigingen staan in het Omgevingsloket (Regels op de kaart).',{italics:true}));
      B.push(Hd('Simulatie beheer'));
      if(sim.rows.length){
        B.push(P('Gekozen maatregelen uit de simulatie in Natuurondernemer NL, getoetst aan natuurbeheerplan, ANLb, eco-regeling, Natuurnetwerk en Natura 2000. Indicatief.'));
        sim.rows.forEach(r=>{B.push(PB(r.naam+':',r.beheer));r.toets.forEach(t=>B.push(bullet(t)));r.eco.forEach(t=>B.push(P(t,{italics:true})))});
        if(sim.tot.length){B.push(P('Totaal bedrijf',{bold:true}));sim.tot.forEach(t=>B.push(bullet(t)))}
      } else B.push(P('Nog geen maatregelen gekozen. Kies onder "Simulatie beheer" per perceel een maatregel en maak het verslag opnieuw.',{italics:true}));
      if(KT.gebiedsprocessenWord) try{B.push(...await KT.gebiedsprocessenWord({Hd,P,PB,bullet},rings))}catch(e){}
      if(KT.renderend) try{B.push(...await KT.renderend.word({Hd,P,PB,bullet,tabel,img,cap}))}catch(e){}
      return B;
    }});
    st.textContent=`Klaar: ${uit.bestand} is gedownload (${uit.kaarten} kaarten${uit.mislukt.length?'; niet gelukt: '+uit.mislukt.join(', '):''}).`;
  }catch(e){console.error(e);st.textContent='Verslag maken mislukt: '+e.message}
  btn.disabled=false;btn.textContent='Maak Word-verslag';
}

// Knop in Mijn bedrijf
const rij=document.createElement('div');rij.className='rij';
rij.innerHTML='<button type="button" id="banalyse">Analyseer mijn bedrijf</button>';
document.getElementById('bimp').parentElement.after(rij);
document.getElementById('banalyse').onclick=async e=>{
  const per=KT.bedrijf.data.percelen;
  if(!per.length){document.getElementById('bstat').textContent='Zet eerst percelen in de kaart: klik ze aan, teken ze in of laad een bestand.';return}
  const b=e.target;b.disabled=true;b.textContent='Analyseren...';
  try{const res=await Promise.all(per.map(analyseer));res.stil=KT.stilleLagen();toon(res)}
  catch(err){document.getElementById('bstat').textContent='Analyse mislukt: '+err.message}
  b.disabled=false;b.textContent='Analyseer mijn bedrijf';
};
}
