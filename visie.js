// Tabblad "Visie": actuele voorstellen en besluiten van de rijksoverheid over landbouw en natuur.
// Haalt live op (CORS) uit de open data van de Tweede Kamer (gegevensmagazijn, OData v4)
// en officielebekendmakingen.nl (SRU-repository: Staatsblad en Staatscourant).
(function(){
const TK='https://gegevensmagazijn.tweedekamer.nl/OData/v4/2.0/';
const SRU='https://repository.overheid.nl/sru';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Onderwerpen: herkenning op titel + korte duiding voor boer en terreinbeheerder
const THEMA=[
 {id:'stikstof',naam:'Stikstof en Natura 2000',re:/stikstof|ammoniak|natura ?2000|kritische depositie|kdw|omgevingswaarde|piekbelast|pas-meld|depositie|emissie/i,
  duid:'Raakt vergunningen, uitbreidingsruimte en de druk op bedrijven rond Natura 2000-gebieden. Voor beheerders: tempo en middelen voor natuurherstel.'},
 {id:'mest',naam:'Mest en nutriënten',re:/mest|derogatie|nitraat|fosfaat|dierrecht|productierecht|stalsysteem|emissiearm/i,
  duid:'Raakt gebruiksnormen, mestafzetkosten, dieraantallen en stalinvesteringen. Indirect ook waterkwaliteit en natuur.'},
 {id:'gebied',naam:'Gebiedsprocessen en landelijk gebied',re:/nplg|gebiedsprogramma|landelijk gebied|landbouw, natuur en stikstof|taskforce|transitie|extensiver|bufferzone|overgangsgebied|beëindiging|opkoop|lbv|ruimtelijke ordening|nota ruimte|grondbank|kavelruil/i,
  duid:'Bepaalt waar welke landbouw en natuur komt: zones rond natuur, grondruil, opkoop en geld voor omschakeling. Belangrijk voor het keukentafelgesprek tussen boer en beheerder.'},
 {id:'glb',naam:'GLB, ANLb en subsidies',re:/\bglb\b|gemeenschappelijk landbouwbeleid|ecoregeling|eco-regeling|anlb|agrarisch natuur|landschapsbeheer|subsidie|vergoeding|betaling|steunregeling/i,
  duid:'Raakt de vergoedingen voor agrarisch natuurbeheer, ecoregeling en andere steun. Vaak direct van invloed op het saldo bij omschakelen.'},
 {id:'natuur',naam:'Natuur en biodiversiteit',re:/natuur|biodiversiteit|weidevogel|natuurnetwerk|nnn|natuurherstel|vogelrichtlijn|habitatrichtlijn|faunabeheer|\bwolf|ganzen|\bbos(sen)?\b|bossenstrategie/i,
  duid:'Raakt natuurdoelen, beheer en ruimte voor natuur. Kansen voor natuurinclusieve landbouw en samenwerking met terreinbeheerders.'},
 {id:'water',naam:'Water en bodem',re:/waterkwaliteit|waterbeheer|oppervlaktewater|\bkrw\b|kaderrichtlijn water|bodem|grondwater|drinkwater|waterpeil|veenweide|droogte|klimaatadaptatie|waterschap/i,
  duid:'Raakt waterpeil, bufferstroken, uitspoeling en bodembeheer. Relevant voor teeltkeuze en voor natte natuur.'},
 {id:'gewas',naam:'Gewasbescherming',re:/gewasbescherming|bestrijdingsmiddel|glyfosaat|pesticide/i,
  duid:'Raakt welke middelen mogen en waar (bijv. rond water en natuur).'},
 {id:'dier',naam:'Dierziekten en dierenwelzijn',re:/vogelgriep|aviaire|dierziekte|blauwtong|mond-en-klauwzeer|dierenwelzijn|varkenspest|identificatie en registratie/i,
  duid:'Raakt de bedrijfsvoering van veehouders (vervoersverboden, ophokplicht, kosten).'},
 {id:'landbouw',naam:'Landbouw algemeen',re:/landbouw|boer|agrar|veehouderij|melkvee|akkerbouw|voedsel|visserij|tuinbouw/i,
  duid:'Algemeen landbouwbeleid; bekijk het stuk voor de gevolgen voor jouw bedrijf.'}
];
// Ministerienamen weghalen, anders matcht 'Natuur' / 'Landbouw' in elke titel
const schoon=t=>String(t||'').replace(/(Minister(ie)?|Staatssecretaris) van [^,]+(, [^,]+)*? en Natuur/gi,'').replace(/Landbouw, Visserij, Voedselzekerheid en Natuur/gi,'').replace(/Landbouw, Natuur en Voedselkwaliteit/gi,'');
const thema=t=>THEMA.filter(x=>x.re.test(schoon(t)));

// Wat betekent het soort stuk?
function soortDuid(s){
  s=(s||'').toLowerCase();
  if(/staatsblad|wet$|^wet|amvb|koninklijk besluit/.test(s)) return 'Vastgesteld besluit. Let op de datum van inwerkingtreding.';
  if(/ministeriële regeling|regeling|voorschrift/.test(s)) return 'Vastgestelde regeling van de minister. Geldt meestal direct of vanaf de genoemde datum.';
  if(/wetgeving|wetsvoorstel|initiatiefwet/.test(s)) return 'Wetsvoorstel: nog niet van kracht. Kamer en Senaat moeten nog instemmen.';
  if(/amendement/.test(s)) return 'Voorstel om een wetsvoorstel te wijzigen. Telt pas als de Kamer het aanneemt.';
  if(/motie/.test(s)) return 'Verzoek van de Kamer aan het kabinet. Niet bindend, wel een politiek signaal.';
  if(/brief regering|brief/.test(s)) return 'Brief van het kabinet: plannen, stand van zaken of reactie. Vaak de eerste aankondiging van nieuw beleid.';
  if(/eu-voorstel|europees/.test(s)) return 'Europees voorstel. Kan later doorwerken in Nederlandse regels.';
  if(/vragen/.test(s)) return 'Kamervragen: laat zien wat politiek speelt. Zelf geen beleid.';
  if(/debat|overleg|vergadering|hoorzitting|rondetafel/.test(s)) return 'Moment waarop de Kamer het onderwerp bespreekt. Belangenorganisaties kunnen vooraf inbreng leveren.';
  return '';
}

const fmt=d=>d?new Date(d).toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Amsterdam'}):'';
const iso=d=>d.toISOString().slice(0,10);
// Let op: de Kamer-API weigert (400) te lange filters; houd deze lijst kort (max ca. 12)
const ZOEK=['stikstof','mest','Natura 2000','natuur','landbouw','landelijk gebied','GLB','gewasbescherming','agrari','veehouderij','boeren','waterkwaliteit'];
const orf=f=>'('+ZOEK.map(k=>`contains(${f},'${k}')`).join(' or ')+')';

async function cached(key,fn){
  try{const c=JSON.parse(sessionStorage.getItem(key)||'null');if(c&&Date.now()-c.t<36e5) return c.v}catch(e){}
  const v=await fn(); try{sessionStorage.setItem(key,JSON.stringify({t:Date.now(),v}))}catch(e){} return v;
}
async function tkAgenda(){
  const u=TK+'Activiteit?$top=60&$orderby=Datum&$select=Nummer,Onderwerp,Datum,Soort,Voortouwnaam,Voortouwafkorting,Status&$filter='+encodeURIComponent(`Datum ge ${iso(new Date())} and ${orf('Onderwerp')}`);
  const r=await fetch(u); if(!r.ok) throw new Error('Tweede Kamer '+r.status);
  return (await r.json()).value.filter(a=>a.Status!=='Geannuleerd'&&a.Soort!=='Procedurevergadering').map(a=>({datum:a.Datum,titel:a.Onderwerp,soort:a.Soort,wie:a.Voortouwafkorting==='TK'?'Plenaire zaal':(a.Voortouwnaam||''),nr:a.Nummer,
    url:'https://www.tweedekamer.nl/zoeken?qry='+encodeURIComponent(a.Nummer)+'&fld_tk_categorie=vergaderingen'}));
}
async function tkStukken(dagen){
  const van=iso(new Date(Date.now()-dagen*864e5));
  const u=TK+'Zaak?$top=150&$orderby=GestartOp desc&$select=Nummer,Onderwerp,Titel,Soort,GestartOp,Afgedaan&$expand=Document($select=DocumentNummer,Soort;$top=1)&$filter='+encodeURIComponent(`GestartOp ge ${van} and ${orf('Onderwerp')}`);
  const r=await fetch(u); if(!r.ok) throw new Error('Tweede Kamer '+r.status);
  return (await r.json()).value.map(z=>{const d=(z.Document||[])[0]||{};
    return {datum:z.GestartOp,titel:z.Onderwerp||z.Titel,context:z.Titel&&z.Titel!==z.Onderwerp?z.Titel:'',soort:z.Soort,nr:z.Nummer,
      url:'https://www.tweedekamer.nl/kamerstukken/detail?id='+encodeURIComponent(z.Nummer)+(d.DocumentNummer?'&did='+encodeURIComponent(d.DocumentNummer):'')}});
}
async function sru(q,n){
  const r=await fetch(SRU+'?maximumRecords='+n+'&query='+encodeURIComponent(q)); if(!r.ok) throw new Error('Officiële bekendmakingen '+r.status);
  const x=new DOMParser().parseFromString(await r.text(),'text/xml');
  const g=(n,t)=>{const e=n.getElementsByTagNameNS('*',t)[0];return e?e.textContent:''};
  return [...x.getElementsByTagNameNS('*','record')].map(rec=>({datum:g(rec,'available')||g(rec,'date'),titel:g(rec,'title'),soort:g(rec,'type'),wie:g(rec,'creator'),
    url:g(rec,'preferredUrl')||g(rec,'url')}));
}
async function besluiten(dagen){
  const van=iso(new Date(Date.now()-dagen*864e5));
  const kw='(cql.textAndIndexes=stikstof OR cql.textAndIndexes=meststoffen OR cql.textAndIndexes=natuur OR cql.textAndIndexes=landbouw OR cql.textAndIndexes=gewasbeschermingsmiddelen OR cql.textAndIndexes=veehouderij)';
  const [a,b]=await Promise.all([
    sru(`c.product-area==officielepublicaties AND w.publicatienaam==Staatsblad AND dt.available>=${van} AND ${kw}`,80).then(l=>l.map(i=>({...i,blad:'Staatsblad'}))),
    sru(`c.product-area==officielepublicaties AND w.publicatienaam==Staatscourant AND dt.creator=="Ministerie van Landbouw, Visserij, Voedselzekerheid en Natuur" AND dt.available>=${van}`,100).then(l=>l.map(i=>({...i,blad:'Staatscourant'})))
  ]);
  return [...a,...b];
}

// ---- UI ----
const css=document.createElement('style');
css.textContent=`
#tabs{display:flex;gap:4px;margin:0 0 12px;border-bottom:1px solid var(--line)}
#tabs button{background:none;color:var(--muted);border-radius:6px 6px 0 0;padding:6px 12px;font-size:14px;border:1px solid transparent;border-bottom:0;margin-bottom:-1px}
#tabs button.on{color:var(--ink);background:#fff;border-color:var(--line);font-weight:600}
#visie{position:fixed;top:0;bottom:0;left:330px;right:0;background:#fff;z-index:1500;overflow:auto;padding:20px 28px;display:none}
#visie.open{display:block}
#visie h2{color:var(--ink);font-size:18px;margin:0 0 4px}
#visie h3{font-size:15px;margin:22px 0 8px;border-bottom:1px solid var(--line);padding-bottom:4px}
#visie .bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:12px 0}
#visie .chip{background:#fff;color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:3px 10px;font-size:12.5px}
#visie .chip.on{background:var(--acc);color:#fff;border-color:var(--acc)}
#visie select{font:inherit;font-size:13px;padding:4px}
#visie .it{border:1px solid var(--line);border-radius:8px;padding:9px 12px;margin-bottom:8px}
#visie .it .k{font-size:12px;color:var(--muted);display:flex;gap:8px;flex-wrap:wrap}
#visie .it a{font-weight:600;color:var(--ink);text-decoration:none}#visie .it a:hover{text-decoration:underline}
#visie .it .d{font-size:13px;margin-top:4px;color:#2b3a2e}
#visie .tg{font-size:11px;background:#eef4ef;color:var(--acc);border-radius:10px;padding:1px 7px}
#visie .st{font-size:13px;color:var(--muted)}
#visie .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:0 28px}
@media(max-width:1000px){#visie{left:0;top:0}}
`;
document.head.appendChild(css);

const aside=document.querySelector('aside');
const tabs=document.createElement('div');tabs.id='tabs';
tabs.innerHTML='<button type="button" class="on" data-t="kaart">Kaart</button><button type="button" data-t="visie">Visie (actueel)</button>';
aside.insertBefore(tabs,aside.querySelector('p.s')||aside.firstChild.nextSibling);
const pan=document.createElement('section');pan.id='visie';pan.setAttribute('aria-label','Visie: actuele voorstellen en besluiten');
pan.innerHTML=`<h2>Visie: wat komt eraan vanuit Den Haag?</h2>
<p class="st">Actuele voorstellen, debatten en besluiten van de rijksoverheid over landbouw en natuur. Live opgehaald uit de open data van de <a href="https://opendata.tweedekamer.nl" target="_blank" rel="noopener">Tweede Kamer</a> en <a href="https://www.officielebekendmakingen.nl" target="_blank" rel="noopener">officielebekendmakingen.nl</a> (Staatsblad en Staatscourant). De duiding is automatisch per onderwerp en soort stuk: lees altijd het stuk zelf.</p>
<div class="bar" id="vthema"></div>
<div class="bar"><label class="st">Periode <select id="vdagen"><option value="30">30 dagen</option><option value="90" selected>90 dagen</option><option value="180">180 dagen</option><option value="365">1 jaar</option></select></label>
<label class="st"><input type="checkbox" id="vvragen"> Ook Kamervragen</label>
<button type="button" id="vnu" class="chip">Ververs</button><span class="st" id="vstat"></span></div>
<div class="cols"><div><h3>Komt eraan in de Tweede Kamer</h3><div id="vagenda"></div>
<h3>Besluiten: Staatsblad en Staatscourant</h3><div id="vbesluit"></div></div>
<div><h3>Nieuw in de Tweede Kamer (voorstellen, brieven, moties)</h3><div id="vstuk"></div></div></div>
<p class="st" style="margin-top:20px">Provinciale besluiten (bijv. natuurbeheerplan, omgevingsverordening) staan niet in deze bronnen maar in de provinciale bladen; die volgen later. Bronnen: gegevensmagazijn.tweedekamer.nl en repository.overheid.nl (open data, geen account nodig).</p>`;
document.body.appendChild(pan);

let sel='alle',data=null;
const vth=pan.querySelector('#vthema');
vth.innerHTML=`<button type="button" class="chip on" data-th="alle">Alle onderwerpen</button>`+THEMA.map(t=>`<button type="button" class="chip" data-th="${t.id}">${esc(t.naam)}</button>`).join('');
vth.onclick=e=>{const b=e.target.closest('[data-th]');if(!b) return;sel=b.dataset.th;vth.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b));render()};

function item(i,metSoort=true){
  const th=thema(i.titel+' '+(i.context||''));
  const td=th[0]?th[0].duid:'';const sd=soortDuid(i.soort+' '+(i.blad||''));
  return `<div class="it"><div class="k"><span>${esc(fmt(i.datum))}</span>${metSoort?`<span>${esc(i.blad?i.blad+' · '+i.soort:i.soort)}</span>`:''}${i.wie?`<span>${esc(i.wie)}</span>`:''}${th.slice(0,2).map(t=>`<span class="tg">${esc(t.naam)}</span>`).join('')}</div>
  <a href="${esc(i.url)}" target="_blank" rel="noopener">${esc(i.titel)}</a>${i.context?`<div class="k">${esc(i.context)}</div>`:''}
  ${(sd||td)?`<div class="d">${esc([sd,td].filter(Boolean).join(' '))}</div>`:''}</div>`;
}
const pass=i=>{const th=thema(i.titel+' '+(i.context||''));return sel==='alle'?th.length>0||i.blad==='Staatscourant':th.some(t=>t.id===sel)};
function lijst(id,arr,leeg,max){
  const el=pan.querySelector('#'+id);const f=arr.filter(pass).slice(0,max);
  el.innerHTML=f.length?f.map(i=>item(i)).join(''):`<p class="st">${leeg}</p>`;
}
function render(){
  if(!data) return;
  const vr=pan.querySelector('#vvragen').checked;
  if(data.agenda) lijst('vagenda',data.agenda,'Geen geplande debatten gevonden over dit onderwerp.',25);
  if(data.stuk) lijst('vstuk',data.stuk.filter(i=>vr||!/vragen/i.test(i.soort)),'Geen nieuwe stukken in deze periode.',80);
  if(data.besluit) lijst('vbesluit',[...data.besluit].sort((a,b)=>(b.datum||'').localeCompare(a.datum||'')),'Geen besluiten gevonden in deze periode.',40);
}
async function laad(force){
  const d=+pan.querySelector('#vdagen').value,st=pan.querySelector('#vstat');
  if(force) Object.keys(sessionStorage).filter(k=>k.startsWith('kt-visie')).forEach(k=>sessionStorage.removeItem(k));
  st.textContent='Ophalen...';data={};
  ['vagenda','vstuk','vbesluit'].forEach(i=>pan.querySelector('#'+i).innerHTML='<p class="st">Laden...</p>');
  const fout=[];
  await Promise.all([
    cached('kt-visie-agenda',tkAgenda).then(v=>data.agenda=v).catch(e=>{fout.push(e.message);pan.querySelector('#vagenda').innerHTML='<p class="st">Niet bereikbaar: '+esc(e.message)+'</p>'}),
    cached('kt-visie-stuk-'+d,()=>tkStukken(d)).then(v=>data.stuk=v).catch(e=>{fout.push(e.message);pan.querySelector('#vstuk').innerHTML='<p class="st">Niet bereikbaar: '+esc(e.message)+'</p>'}),
    cached('kt-visie-besluit-'+d,()=>besluiten(d)).then(v=>data.besluit=v).catch(e=>{fout.push(e.message);pan.querySelector('#vbesluit').innerHTML='<p class="st">Niet bereikbaar: '+esc(e.message)+'</p>'})
  ]);
  render();
  st.textContent=fout.length?'Deels mislukt.':'Bijgewerkt '+new Date().toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'});
}
pan.querySelector('#vdagen').onchange=()=>laad();
pan.querySelector('#vvragen').onchange=render;
pan.querySelector('#vnu').onclick=()=>laad(true);

let geladen=false;
function toon(t){
  tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  pan.classList.toggle('open',t==='visie');
  if(t==='visie'&&!geladen){geladen=true;laad()}
  if(t==='kaart'&&window.KT?.map) setTimeout(()=>window.KT.map.invalidateSize(),50);
  try{history.replaceState(null,'',t==='visie'?'#visie':location.pathname+location.search)}catch(e){}
  if(t==='kaart') window.KT?.schrijfHash?.();
}
tabs.onclick=e=>{const b=e.target.closest('[data-t]');if(b) toon(b.dataset.t)};
if(location.hash==='#visie') toon('visie');
})();
