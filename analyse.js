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

async function gfiProps(id,re,ll){
  const l=KT.simulatie.laagVan(id,re);if(!l) return null;
  const p=KT.map.options.crs.project(ll),m=30;
  const u=l.url+'?'+new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetFeatureInfo',layers:l.naam,query_layers:l.naam,styles:'',crs:'EPSG:3857',
    bbox:[p.x-m,p.y-m,p.x+m,p.y+m].join(','),width:61,height:61,i:30,j:30,info_format:'application/json',feature_count:1});
  try{const j=await (await fetch(u)).json();return j.features?.[0]?.properties||{}}catch(e){return null}
}
const getal=o=>{if(!o) return null;const k=Object.keys(o).find(k=>/^(value_list|GRAY_INDEX|value|waarde|Band1|pixel)$/i.test(k));const v=parseFloat(k?o[k]:Object.values(o).find(v=>!isNaN(parseFloat(v))));return isFinite(v)&&v>-999&&v<1e30?v:null};
const tekst=(o,re)=>{if(!o) return null;const k=Object.keys(o).find(k=>re.test(k));return k?o[k]:null};

async function analyseer(p){
  const S=KT.simulatie,lig=await S.ligging(p),ll=lig.ll||S.punt(p.geometry);
  const [bodem,gvg,ahn]=await Promise.all([gfiProps('bodem',/soilarea/i,ll),gfiProps('gw',/-GT$/i,ll),gfiProps('ahn',/dtm/i,ll)]);
  const code=tekst(bodem,/soilcode|bodemcode|code/i)||Object.values(bodem||{}).find(v=>typeof v==='string'&&/^[a-zA-Z]{1,4}\d{1,2}[A-Za-z]*$/.test(v))||null;
  const naam=tekst(bodem,/soilname|name|omschrijving|naam/i);
  const gi=getal(gvg),gt=gi?GT[Math.round(gi)-1]:null,vocht=gtVocht(gt);
  const g=gt?'Gt '+gt+' ('+vocht+', GVG '+GVG[vocht]+' onder maaiveld)':null;
  const groep=bodemGroep(code);let h=getal(ahn);if(h!=null) h=Math.round(h*100)/100;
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
  if(lig.zg) ligTxt.push(lig.zg.grasland?'In ANLb-zoekgebied open grasland: kruidenrijk grasland kan via het collectief.':'Buiten ANLb-zoekgebied open grasland: geen ANLb-vergoeding voor graslandbeheer, wel eco-regeling.');
  else ligTxt.push('ANLb-zoekgebied voor deze plek niet bekend in de tool; kijk in het natuurbeheerplan van de provincie.');
  if(lig.ambitie) ligTxt.push('Ambitiekaart natuurbeheerplan: hier staat een natuurambitie.');
  else if(lig.ambitie===false) ligTxt.push('Ambitiekaart natuurbeheerplan: geen natuurambitie op dit perceel.');
  if(lig.nnn) ligTxt.push('Ligt in het Natuurnetwerk (NNN).'); else if(lig.nnnNabij) ligTxt.push('Ligt binnen ca. 300 m van het Natuurnetwerk: kansen voor buffer en verbinding.');
  if(lig.n2k) ligTxt.push('Ligt in Natura 2000.');
  return {p,lig,code,naam,groep,g,vocht,h,start,doel,duur,stappen,ligTxt};
}

// Venster
const dlg=document.createElement('dialog');dlg.id='analyse';
dlg.style.cssText='max-width:820px;width:92vw;border:0;border-radius:10px;padding:20px 24px;box-shadow:0 10px 40px rgba(0,0,0,.25);font-size:14px';
document.body.appendChild(dlg);
let laatste=null;
function toon(res){
  const naam=KT.bedrijf.data.naam||'Mijn bedrijf',tot=res.reduce((s,r)=>s+r.p.ha,0);
  dlg.innerHTML=`<h2 style="color:var(--ink);font-size:18px;margin:0 0 4px">Perceelanalyse: ${esc(naam)}</h2>
  <p class="s">${res.length} ${res.length===1?'perceel':'percelen'}, ${tot.toLocaleString('nl-NL',{maximumFractionDigits:2})} ha. Uitgangspunt: ontwikkeling naar kruidenrijk grasland (graslandtypen en beheer volgens Wim Schippers).</p>
  ${res.map((r,i)=>`<div class="lay" style="font-size:13px"><h3 style="font-size:15px;margin:0 0 6px">${esc(r.p.naam||r.p.gewas||'Perceel '+(i+1))} <span class="s" style="font-weight:400">${r.p.ha.toLocaleString('nl-NL',{maximumFractionDigits:2})} ha${r.lig.prov?' \u00b7 '+esc(r.lig.prov):''}</span></h3>
    <table style="width:100%;border-collapse:collapse;margin-bottom:6px">
      <tr><td style="color:var(--muted);width:38%">Huidig gebruik (BRP)</td><td>${esc(r.p.gewas||'onbekend')}</td></tr>
      <tr><td style="color:var(--muted)">Bodem</td><td>${esc([r.code,r.naam].filter(Boolean).join(', ')||'onbekend')}${r.groep?' ('+r.groep+')':''}</td></tr>
      <tr><td style="color:var(--muted)">Grondwater (Gt)</td><td>${r.g||'onbekend'}</td></tr>
      <tr><td style="color:var(--muted)">Maaiveldhoogte</td><td>${r.h!=null?r.h.toLocaleString('nl-NL',{maximumFractionDigits:2})+' m NAP':'onbekend'}</td></tr>
      <tr><td style="color:var(--muted)">Ligging en beleid</td><td>${r.ligTxt.map(esc).join('<br>')}</td></tr>
      <tr><td style="color:var(--muted)">Kruidenrijk grasland</td><td>Van <b>${TYPE[r.start].naam}</b> naar <b>${TYPE[r.doel].naam}</b> (${TYPE[r.doel].soort}, ${TYPE[r.doel].ds} ton ds/ha). Ontwikkeltijd ${r.duur}. Zaadmengsel kiezen op ${r.groep||'bodem'}${r.vocht?' en '+{nat:'natte',vochtig:'vochtige','matig droog':'matig droge',droog:'droge'}[r.vocht]+' grond':' en vochttoestand'}.</td></tr>
    </table>
    <ol style="margin:0 0 6px;padding-left:20px">${r.stappen.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
    <p class="s" style="margin:0">Opbrengst daalt van meer dan 10 naar ${TYPE[r.doel].ds} ton ds/ha; voederwaarde 500-800 VEM/kg ds. Bij melkkoeien tot ca. 25% van het rantsoen blijft de melkproductie vrijwel gelijk.</p>
    <div class="rij" style="display:flex;gap:6px;margin-top:6px"><button type="button" class="licht azet" data-id="${esc(r.p.id)}" style="padding:4px 10px;font-size:12.5px;background:#fff;color:var(--acc);border:1px solid var(--acc)">Neem kruidenrijk grasland op in de simulatie</button></div></div>`).join('')}
  <p class="s">Bronnen: <a href="${BRON_KRG}" target="_blank" rel="noopener">Factsheet kruidenrijk grasland</a> (BoerenNatuur en collectieven, graslandtypen W. Schippers, 2022); PDOK (BRP, Bodemkaart, BRO grondwater, AHN, NNN, Natura 2000); natuurbeheerplannen 2026 van de provincie. Indicatief: modelkaarten en een punt per perceel, geen veldmeting.</p>
  <form method="dialog" style="justify-content:flex-end;gap:8px"><button type="button" id="aword" class="licht" style="background:#fff;color:var(--acc);border:1px solid var(--acc)">Download als Word</button><button>Sluiten</button></form>`;
  dlg.querySelectorAll('.azet').forEach(b=>b.onclick=()=>{KT.simulatie.zet(b.dataset.id,'kruidengras');b.textContent='Opgenomen in de simulatie';b.disabled=true});
  dlg.querySelector('#aword').onclick=()=>word(res);
  if(!dlg.open) dlg.showModal();
}
async function word(res){
  const btn=dlg.querySelector('#aword');btn.textContent='Word maken...';
  try{
    const D=window.docx||await new Promise((ok,nee)=>{const s=document.createElement('script');s.src='lib/docx-8.5.0.umd.js';s.onload=()=>ok(window.docx);s.onerror=nee;document.head.appendChild(s)});
    const {Document,Packer,Paragraph,TextRun,HeadingLevel,Table,TableRow,TableCell,WidthType}=D;
    const naam=KT.bedrijf.data.naam||'Mijn bedrijf';
    const rij=(a,b)=>new TableRow({children:[new TableCell({width:{size:30,type:WidthType.PERCENTAGE},children:[new Paragraph({children:[new TextRun({text:a,bold:true})]})]}),new TableCell({width:{size:70,type:WidthType.PERCENTAGE},children:String(b).split('\n').map(t=>new Paragraph(t))})]});
    const kids=[new Paragraph({text:'Perceelanalyse: '+naam,heading:HeadingLevel.TITLE}),
      new Paragraph('Uitgangspunt: ontwikkeling naar kruidenrijk grasland, met graslandtypen en ontwikkelbeheer volgens Wim Schippers. Gemaakt met Natuurondernemer NL. Indicatief, geen veldmeting.')];
    res.forEach((r,i)=>{
      kids.push(new Paragraph({text:`${r.p.naam||r.p.gewas||'Perceel '+(i+1)} (${r.p.ha.toLocaleString('nl-NL',{maximumFractionDigits:2})} ha)`,heading:HeadingLevel.HEADING_1}));
      kids.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[
        rij('Huidig gebruik (BRP)',r.p.gewas||'onbekend'),rij('Provincie',r.lig.prov||'onbekend'),
        rij('Bodem',[r.code,r.naam].filter(Boolean).join(', ')+(r.groep?' ('+r.groep+')':'')||'onbekend'),
        rij('Grondwater (Gt)',r.g||'onbekend'),
        rij('Maaiveldhoogte',r.h!=null?r.h.toFixed(2)+' m NAP':'onbekend'),
        rij('Ligging en beleid',r.ligTxt.join('\n')),
        rij('Kruidenrijk grasland',`Van ${TYPE[r.start].naam} naar ${TYPE[r.doel].naam} (${TYPE[r.doel].soort}, ${TYPE[r.doel].ds} ton ds/ha). Ontwikkeltijd ${r.duur}.`)]}));
      kids.push(new Paragraph({text:'Ontwikkelbeheer',heading:HeadingLevel.HEADING_2}));
      r.stappen.forEach((s,j)=>kids.push(new Paragraph(`${j+1}. ${s}`)));
    });
    kids.push(new Paragraph({text:'Bronnen',heading:HeadingLevel.HEADING_1}));
    kids.push(new Paragraph('Factsheet kruidenrijk grasland, BoerenNatuur en agrarische collectieven, met graslandtypen van W. Schippers (Aardewerk Advies), 2022: '+BRON_KRG));
    kids.push(new Paragraph('PDOK: BRP gewaspercelen, Bodemkaart 1:50.000, BRO grondwaterspiegeldiepte, AHN, Natuurnetwerk Nederland, Natura 2000. Natuurbeheerplannen 2026 van de provincies.'));
    const blob=await Packer.toBlob(new Document({sections:[{children:kids}]}));
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Perceelanalyse_'+(naam.replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'_')||'bedrijf')+'.docx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    btn.textContent='Download als Word';
  }catch(e){btn.textContent='Word maken mislukt'}
}

// Knop in Mijn bedrijf
const rij=document.createElement('div');rij.className='rij';
rij.innerHTML='<button type="button" id="banalyse">Analyseer mijn percelen</button>';
document.getElementById('bimp').parentElement.after(rij);
document.getElementById('banalyse').onclick=async e=>{
  const per=KT.bedrijf.data.percelen;
  if(!per.length){document.getElementById('bstat').textContent='Zet eerst percelen in de kaart.';return}
  const b=e.target;b.disabled=true;b.textContent='Analyseren...';
  try{laatste=await Promise.all(per.map(analyseer));toon(laatste)}
  catch(err){document.getElementById('bstat').textContent='Analyse mislukt: '+err.message}
  b.disabled=false;b.textContent='Analyseer mijn percelen';
};
}
