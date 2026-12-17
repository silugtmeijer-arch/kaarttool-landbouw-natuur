// Renderend landschap: bedrijf of gebied bekijken volgens het 4 Returns-model van Commonland
// (inspiratie, sociaal, natuurlijk en financieel kapitaal; natuurzone, gecombineerde zone, economische zone; 20 jaar).
// Bundelt Mijn bedrijf, de simulatie en de ligging uit de kaartlagen; inspiratie en sociaal via een korte vragenlijst.
// Indicatoren en klassen zijn een eigen keuze van NNL; Commonland geeft geen rekenregels.
// Bronnen: Ferwerda (2015) 4 Returns, 3 Zones, 20 Years (RSM/IUCN CEM); UN Decade-rapport The 4 Returns Framework for Landscape Restoration.
{
const KT=window.KT,map=KT.map,esc=KT.esc;
const SLEUTEL='nnl-renderend';
const fmt=(x,n=0)=>(+x||0).toLocaleString('nl-NL',{minimumFractionDigits:n,maximumFractionDigits:n});
const eur=x=>'\u20ac '+fmt(Math.round(x));
let st={rol:'boer',zones:{},nu:{},plan:{},waarom:''};
try{const s=JSON.parse(localStorage.getItem(SLEUTEL)||'null');if(s) st=Object.assign(st,s)}catch(e){}
const bewaar=()=>{try{localStorage.setItem(SLEUTEL,JSON.stringify(st))}catch(e){}};

// ---------- Tabbladen in de rechterkolom ----------
const rechts=document.getElementById('rechts');
const punt=document.createElement('div');punt.id='rpunt';
while(rechts.firstChild) punt.appendChild(rechts.firstChild);
const bar=document.createElement('div');bar.id='rtabs';bar.setAttribute('role','tablist');
bar.innerHTML='<button type="button" role="tab" data-t="punt" aria-selected="true">Op dit punt</button><button type="button" role="tab" data-t="rl" aria-selected="false">Renderend landschap</button>';
const ui=document.createElement('div');ui.id='renderend';ui.hidden=true;
rechts.append(bar,punt,ui);
const css=document.createElement('style');
css.textContent=`#rtabs{display:flex;gap:4px;margin:-4px 0 12px;border-bottom:1px solid var(--line);position:sticky;top:-16px;background:#fff;z-index:5;padding-top:4px}
#rtabs button{background:#fff;color:var(--muted);border:0;border-bottom:3px solid transparent;border-radius:0;padding:6px 8px;font-size:13.5px;font-weight:600}
#rtabs button[aria-selected=true]{color:var(--acc);border-bottom-color:var(--acc)}
body.rl{grid-template-columns:330px 1fr 470px}
#renderend{font-size:13px}#renderend h3{font-size:14px;margin:14px 0 6px}#renderend p{margin:4px 0 8px}
#renderend .rq{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin-bottom:10px}
#renderend .rq h3{margin:0 0 6px;display:flex;align-items:center;gap:8px}
#renderend table{width:100%;border-collapse:collapse}#renderend td,#renderend th{padding:3px 4px;border-bottom:1px solid var(--line);vertical-align:top;text-align:left}
#renderend th{font-weight:600;color:var(--muted);font-size:12px}#renderend td.k{white-space:nowrap;text-align:center;width:62px}
#renderend .kl{display:inline-block;min-width:52px;padding:1px 6px;border-radius:10px;font-size:11.5px;font-weight:600;text-align:center}
#renderend .rij{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#renderend .rij button{padding:5px 10px;font-size:13px}
#renderend button.licht{background:#fff;color:var(--acc);border:1px solid var(--acc)}
#renderend .zb{display:flex;height:16px;border-radius:4px;overflow:hidden;margin:4px 0}
#renderend details>summary{cursor:pointer;font-weight:600}#renderend textarea{width:100%;font:inherit;font-size:13px;padding:6px;border:1px solid var(--line);border-radius:6px}
#renderend .vl td{padding:2px 4px}#renderend .vl input{margin:0}
@media(max-width:1000px){body.rl{grid-template-columns:1fr}#rtabs{top:0}}`;
document.head.appendChild(css);
let tab='punt';
function kies(t){
  tab=t;bar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));
  punt.hidden=t!=='punt';ui.hidden=t!=='rl';document.body.classList.toggle('rl',t==='rl');
  setTimeout(()=>map.invalidateSize(),50);
  if(t==='rl') teken(); else zoneLaag.remove();
}
bar.onclick=e=>{const b=e.target.closest('button');if(b) kies(b.dataset.t)};
// Klik op de kaart (niet tijdens aanklikken/intekenen) toont weer de perceelinformatie
map.on('click',()=>{if(tab==='rl'&&!KT.kiezen) kies('punt')});

// ---------- Kaartlagen aanzetten ----------
function laagAan(id,re){
  const cb=document.getElementById('c-'+id),sel=document.getElementById('s-'+id);if(!cb) return;
  const d=KT.LAYERS.find(x=>x.id===id);
  if(re&&d?.subs?.length&&sel){const i=d.subs.findIndex(s=>re.test(s.name));if(i>=0&&[...sel.options].some(o=>o.value==String(i))){sel.value=i;sel.dispatchEvent(new Event('change'))}}
  if(!cb.checked){cb.checked=true;cb.dispatchEvent(new Event('change'))}
}

// ---------- Indeling en vragenlijst ----------
const ZONE={natuur:['Natuurzone','#1b7837'],comb:['Gecombineerde zone','#a6d96a'],eco:['Economische zone','#f4a261']};
const RET={
  inspiratie:{naam:'Inspiratie',en:'Return of inspiration',uitleg:'Toekomstbeeld, trots en het verhaal van het landschap.'},
  sociaal:{naam:'Sociaal kapitaal',en:'Social capital',uitleg:'Samenwerking, werk, kennis en mensen die bij het land betrokken zijn.'},
  natuurlijk:{naam:'Natuurlijk kapitaal',en:'Natural capital',uitleg:'Bodem, water, biodiversiteit en klimaat.'},
  financieel:{naam:'Financieel kapitaal',en:'Financial capital',uitleg:'Een verdienmodel dat ook over 20 jaar overeind staat.'}};
const VOLG={boer:['financieel','natuurlijk','sociaal','inspiratie'],tb:['natuurlijk','sociaal','inspiratie','financieel']};
// Vragenlijst: telkens nu en in het plan
const VRAAG={
  partners:{titel:'Met wie werkt u samen?',ret:'sociaal',items:{collectief:'Agrarisch collectief',tb:'Terreinbeheerder (bijv. Staatsbosbeheer, Natuurmonumenten, Landschapsbeheer)',ws:'Waterschap of drinkwaterbedrijf',boeren:'Andere boeren of buren',overheid:'Gemeente of provincie',burgers:'Burgers, vrijwilligers of gebiedscoöperatie',onderwijs:'Onderwijs of onderzoek',keten:'Afnemers of ketenpartijen'}},
  mensen:{titel:'Wie komt er op of bij het bedrijf?',ret:'sociaal',items:{bezoek:'Bezoekers of recreanten (wandelpad, camping, rondleiding)',educatie:'Scholen, excursies of studenten',zorg:'Zorg of dagbesteding',winkel:'Klanten voor streekproducten',vrijw:'Vrijwilligers (bijv. landschapsonderhoud, monitoring)',werk:'Extra werkgelegenheid (betaald)'}},
  inkomsten:{titel:'Welke andere inkomsten heeft het bedrijf?',ret:'financieel',items:{keten:'Ketenpremie of meerprijs voor natuurinclusief product',streek:'Streekverkoop of eigen merk',recreatie:'Recreatie of verblijf',koolstof:'Koolstof- of biodiversiteitscredits',landschap:'Landschapsfonds of groenblauwe diensten (gemeente, waterschap)',pacht:'Natuurpacht of beheer voor een terreinbeheerder'}}};
const STELLING={toekomst:'Ik zie een goede toekomst voor het bedrijf in dit landschap',trots:'Ik ben trots op hoe het land eruitziet en wat het oplevert',verhaal:'Ik ken het verhaal van dit landschap en vertel het graag',samen:'Ik voel me onderdeel van een gezamenlijke aanpak in het gebied'};

// ---------- Berekening ----------
const RE_NAT=/natuur|heide|riet|bos|houtwal|bloem|akkerrand|braak|landschapselement/i;
const RE_BEDEKT=/gras|natuur|heide|luzerne|klaver|bos|riet/i;
const BEDEKT_B=['kruidengras','extensief','natuur','braak','rustgewas','plasdras'];
const kl=(v,a,b)=>v==null||isNaN(v)?null:v<a?'l':v<b?'m':'h';
const KL={l:['Laag','#fbe3e1','#9b1c14'],m:['Midden','#fdf0cf','#7a5200'],h:['Hoog','#dcefd9','#1f6b2a']};
const pill=k=>k?`<span class="kl" style="background:${KL[k][1]};color:${KL[k][2]}">${KL[k][0]}</span>`:'<span class="kl" style="background:#eee;color:#666">n.v.t.</span>';
const gem=ks=>{const v=ks.filter(Boolean).map(k=>({l:1,m:2,h:3})[k]);if(!v.length) return null;const g=v.reduce((a,b)=>a+b,0)/v.length;return g<1.67?'l':g<2.34?'m':'h'};
const telV=(w,k)=>Object.values((st[w]||{})[k]||{}).filter(Boolean).length;
// In het plan telt alles wat nu al gebeurt mee, plus wat erbij komt
const telP=k=>{const a=st.nu[k]||{},b=st.plan[k]||{};return new Set([...Object.keys(a).filter(x=>a[x]),...Object.keys(b).filter(x=>b[x])]).size};

const ligCache={};
async function liggingen(per){
  const S=KT.simulatie,uit=[];
  for(let i=0;i<per.length;i+=3) uit.push(...await Promise.all(per.slice(i,i+3).map(p=>ligCache[p.id]?Promise.resolve(ligCache[p.id]):S.ligging(p).then(l=>ligCache[p.id]=l).catch(()=>null))));
  return uit;
}
function zoneAuto(p,b,lig){
  if(/natuur/i.test(p.gewas||'')||b.nat||lig?.nnn) return 'natuur';
  if(b.id||lig?.ambitie||lig?.nnnNabij||(lig?.zg&&Object.values(lig.zg).some(Boolean))) return 'comb';
  return 'eco';
}
async function bereken(){
  const S=KT.simulatie,per=KT.bedrijf.data.percelen,plan=S.plan(),B=id=>S.BEHEER.find(b=>b.id===id)||S.BEHEER[0];
  const ligs=await liggingen(per);
  const tot=per.reduce((s,p)=>s+p.ha,0)||1;
  const rows=per.map((p,i)=>{const s=plan.p[p.id]||{},b=B(s.b||''),lig=ligs[i];
    const mha=b.id?Math.min(p.ha,s.ha>0?+s.ha:p.ha):0;
    const auto=zoneAuto(p,b,lig);return {p,s,b,lig,mha,auto,zone:st.zones[p.id]||auto}});
  // Natuurlijk kapitaal
  const natNu=rows.filter(r=>RE_NAT.test(r.p.gewas||'')).reduce((a,r)=>a+r.p.ha,0);
  const natPlan=rows.reduce((a,r)=>a+(RE_NAT.test(r.p.gewas||'')?r.p.ha:r.mha),0);
  const pt=[0,0,0,0,0];rows.forEach(r=>{if(r.b.eco) S.ECO[r.b.eco].p.forEach((v,j)=>pt[j]+=v*r.mha)});
  const ptHa=pt.reduce((a,b)=>a+b,0)/tot;
  const bedNu=rows.filter(r=>RE_BEDEKT.test(r.p.gewas||'')).reduce((a,r)=>a+r.p.ha,0);
  const bedPlan=rows.reduce((a,r)=>a+(RE_BEDEKT.test(r.p.gewas||'')||BEDEKT_B.includes(r.b.id)?r.p.ha:0),0);
  const draagt=r=>!!r.lig&&((r.b.lg&&r.lig.zg?.[r.b.lg])||((r.b.nat||r.b.lg)&&(r.lig.nnn||r.lig.nnnNabij))||(r.b.nat&&r.lig.ambitie));
  const doelNu=rows.filter(r=>/natuur/i.test(r.p.gewas||'')&&r.lig&&(r.lig.nnn||r.lig.ambitie)).reduce((a,r)=>a+r.p.ha,0);
  const doelPlan=doelNu+rows.filter(r=>!(/natuur/i.test(r.p.gewas||'')&&r.lig&&(r.lig.nnn||r.lig.ambitie))&&draagt(r)).reduce((a,r)=>a+r.mha,0);
  const pc=x=>100*x/tot;
  // Financieel kapitaal
  let gat=0,gatHa=0;rows.forEach(r=>{const s=r.s;if(r.b.id&&s.nu!==undefined&&s.nu!==''&&s.nieuw!==undefined&&s.nieuw!==''){gat+=((+s.nu||0)-(+s.nieuw||0)-(+s.anlb||0)-(+s.ecoP||0))*r.mha;gatHa+=r.mha}});
  const bron=new Set();
  rows.forEach(r=>{if(r.b.eco) bron.add('Eco-regeling (GLB)');if(r.b.lg&&r.lig?.zg?.[r.b.lg]) bron.add('ANLb via het collectief');
    if(r.b.nat&&(r.lig?.nnn||r.lig?.ambitie)) bron.add('Provincie (natuurbeheer of functieverandering)');if(draagt(r)&&(r.lig?.nnn||r.lig?.nnnNabij)) bron.add('Samenwerking met terreinbeheerder')});
  const inkNu=telV('nu','inkomsten'),inkPlan=telP('inkomsten');
  const gewNu=new Set(rows.map(r=>r.p.gewas||'onbekend')).size;
  const gewPlan=new Set(rows.flatMap(r=>[r.b.id&&r.mha>=r.p.ha-1e-6?null:(r.p.gewas||'onbekend'),r.b.id?r.b.naam:null]).filter(Boolean)).size;
  // Sociaal kapitaal
  const tbPerc=rows.filter(draagt).length;
  // Inspiratie
  const lik=w=>Object.keys(STELLING).map(k=>+((st[w]||{}).stelling||{})[k]||null).filter(Boolean);
  const likG=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const lNu=likG(lik('nu')),lPlan=likG(lik('plan'));
  const IND={
    natuurlijk:[
      {naam:'Areaal met natuur of natuurinclusief beheer',nu:pc(natNu),plan:pc(natPlan),f:v=>fmt(v)+'%',k:v=>kl(v,10,30),bron:'BRP-gewas en gekozen maatregelen'},
      {naam:'Eco-punten per ha bedrijf (5 doelen samen)',nu:null,plan:ptHa,f:v=>fmt(v,1),k:v=>kl(v,5,10),bron:'Simulatie, RVO-punten; GLB 2027 vraagt min. 5 per ha'},
      {naam:'Jaarrond bedekte bodem (grasland, natuur, rustgewas)',nu:pc(bedNu),plan:pc(bedPlan),f:v=>fmt(v)+'%',k:v=>kl(v,30,60),bron:'BRP-gewas en gekozen maatregelen'},
      {naam:'Areaal dat bijdraagt aan natuurdoelen van het gebied',nu:pc(doelNu),plan:pc(doelPlan),f:v=>fmt(v)+'%',k:v=>kl(v,10,30),bron:'ANLb-leefgebied, Natuurnetwerk, ambitiekaart'}],
    financieel:[
      {naam:'Subsidiegat bij omschakelen (per ha bedrijf)',nu:null,plan:gatHa?gat/tot:null,f:v=>v<=0?'geen tekort':eur(v)+'/ha',k:v=>v==null?null:v<=0?'h':v<150?'m':'l',bron:gatHa?`Saldi uit de simulatie (${fmt(gatHa,1)} ha ingevuld)`:'Vul saldi in bij Simulatie beheer'},
      {naam:'Aantal inkomstenbronnen naast de productie',nu:inkNu||null,plan:(bron.size+inkPlan)||null,f:v=>fmt(v),k:v=>v==null?'l':kl(v,2,4),bron:'Vragenlijst plus regelingen uit de simulatie'},
      {naam:'Spreiding: aantal teelten en beheervormen',nu:gewNu,plan:gewPlan,f:v=>fmt(v),k:v=>kl(v,3,6),bron:'BRP-gewas en gekozen maatregelen'}],
    sociaal:[
      {naam:'Samenwerkingspartners',nu:telV('nu','partners'),plan:telP('partners'),f:v=>fmt(v),k:v=>kl(v,2,4),bron:'Vragenlijst'},
      {naam:'Mensen op of bij het bedrijf (bezoek, educatie, zorg, werk)',nu:telV('nu','mensen'),plan:telP('mensen'),f:v=>fmt(v),k:v=>kl(v,1,3),bron:'Vragenlijst'},
      {naam:'Percelen die aansluiten op terreinbeheer of leefgebied',nu:null,plan:tbPerc,f:v=>fmt(v)+' van '+rows.length,k:v=>kl(v,1,Math.max(2,Math.ceil(rows.length/3))),bron:'Ligging (NNN, ambitie, ANLb) en simulatie'}],
    inspiratie:[
      {naam:'Gemiddelde score stellingen (1 tot 5)',nu:lNu,plan:lPlan??lNu,f:v=>fmt(v,1),k:v=>kl(v,2.5,3.75),bron:'Vragenlijst'},
      {naam:'Toekomstbeeld voor 20 jaar opgeschreven',nu:st.waarom.trim()?1:0,plan:st.waarom.trim()?1:0,f:v=>v?'ja':'nee',k:v=>v?'h':'l',bron:'Vragenlijst'}]};
  const RS={};Object.entries(IND).forEach(([k,a])=>{a.forEach(x=>{x.kn=x.nu==null?null:x.k(x.nu);x.kp=x.plan==null?null:x.k(x.plan)});RS[k]={nu:gem(a.map(x=>x.kn)),plan:gem(a.map(x=>x.kp))}});
  const zha={natuur:0,comb:0,eco:0};rows.forEach(r=>zha[r.zone]+=r.p.ha);
  return {rows,IND,RS,zha,tot:per.reduce((s,p)=>s+p.ha,0),bron:[...bron],pt};
}

// ---------- Zones op de kaart ----------
const zoneLaag=L.featureGroup();
function zonesKaart(res){
  zoneLaag.clearLayers();
  res.rows.forEach(r=>L.geoJSON(r.p.geometry,{interactive:false,style:{color:ZONE[r.zone][1],weight:1,fillColor:ZONE[r.zone][1],fillOpacity:.55}}).addTo(zoneLaag));
  if(tab==='rl') zoneLaag.addTo(map);
}

// ---------- Weergave ----------
let laatst=null,bezig=0,gezoomd=false;
const zbalk=res=>`<div class="zb">${Object.entries(ZONE).map(([k,[n,c]])=>res.zha[k]>0?`<span title="${n}: ${fmt(res.zha[k],1)} ha" style="background:${c};width:${100*res.zha[k]/(res.tot||1)}%"></span>`:'').join('')}</div>
  <p class="s" style="margin:0 0 6px">${Object.entries(ZONE).map(([k,[n,c]])=>`<span style="display:inline-block;width:10px;height:10px;background:${c};border-radius:2px;margin-right:4px"></span>${n} ${fmt(res.zha[k],1)} ha`).join(' &nbsp; ')}</p>`;
const vinkTabel=w=>{const v=VRAAG[w];return `<p style="margin:8px 0 2px"><b>${esc(v.titel)}</b></p><table class="vl"><tr><th></th><th style="width:40px">Nu</th><th style="width:48px">In plan</th></tr>${Object.entries(v.items).map(([k,n])=>`<tr><td>${esc(n)}</td>${['nu','plan'].map(t=>`<td style="text-align:center"><input type="checkbox" data-w="${t}" data-v="${w}" data-k="${k}"${(st[t][w]||{})[k]?' checked':''} aria-label="${esc(n)} (${t==='nu'?'nu':'in plan'})"></td>`).join('')}</tr>`).join('')}</table>`};
const likTabel=()=>`<p style="margin:8px 0 2px"><b>In hoeverre bent u het eens? (1 = helemaal oneens, 5 = helemaal eens)</b></p><table class="vl"><tr><th></th><th style="width:58px">Nu</th><th style="width:58px">Met plan</th></tr>${Object.entries(STELLING).map(([k,n])=>`<tr><td>${esc(n)}</td>${['nu','plan'].map(t=>`<td><select data-w="${t}" data-s="${k}" aria-label="${esc(n)} (${t})" style="font-size:12.5px"><option value="">-</option>${[1,2,3,4,5].map(i=>`<option${+((st[t].stelling||{})[k])===i?' selected':''}>${i}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}</table>`;
const KNOP={natuurlijk:[['ank',/bodemcbalans/,'Bodemkoolstof'],['ank',/bestuivers/,'Bestuivers'],['ndep',null,'Stikstofdepositie'],['nnn',null,'Natuurnetwerk']],
  financieel:[['brp',null,'Gewaspercelen']],sociaal:[['ank',/landbeleving/,'Landbeleving'],['dw',null,'Drinkwaterbescherming']],
  inspiratie:[['topo',null,'Topotijdreis'],['plb',null,'Landschapsbeleid'],['fgr',null,'Landschapstypen']]};

async function teken(){
  if(ui.hidden) return;
  const per=KT.bedrijf?.data?.percelen||[];
  const kop=`<h2 style="margin-top:0">Renderend landschap</h2>
  <p class="s">Wat levert dit bedrijf of gebied op, nu en met het plan uit "Simulatie beheer"? Ingedeeld volgens het <a href="https://www.unccd.int/resources/unccd-library/4-returns-framework-landscape-restoration-un-decade-ecosystem-restoration" target="_blank" rel="noopener">4 Returns-model van Commonland</a>: vier rendementen, drie zones, 20 jaar. De klassen laag, midden en hoog zijn een eigen, indicatieve indeling van deze tool.</p>
  <div class="rij" role="group" aria-label="Weergave"><button type="button" class="${st.rol==='boer'?'':'licht'}" data-rol="boer">Bekijk als boer</button><button type="button" class="${st.rol==='tb'?'':'licht'}" data-rol="tb">Bekijk als terreinbeheerder</button></div>`;
  if(!per.length){ui.innerHTML=kop+'<p class="s">Zet eerst percelen in "Mijn bedrijf" (links). Een natuurgebied kun je intekenen als perceel. Kies daarna maatregelen onder "Simulatie beheer".</p>';rolKnoppen();zoneLaag.clearLayers();return}
  const mijn=++bezig;
  if(!laatst) ui.innerHTML=kop+'<p class="s">Ligging van de percelen opvragen...</p>';
  const res=await bereken();if(mijn!==bezig) return;laatst=res;
  zonesKaart(res);
  if(!gezoomd&&res.rows.length){gezoomd=true;try{map.fitBounds(zoneLaag.getBounds(),{maxZoom:15,padding:[20,20]})}catch(e){}}
  const volg=VOLG[st.rol];
  const kaart=k=>{const r=RET[k],a=res.IND[k];
    return `<div class="rq"><h3>${esc(r.naam)} <span class="s" style="margin:0;font-weight:400">${esc(r.en)}</span><span style="margin-left:auto">${pill(res.RS[k].nu)} &rarr; ${pill(res.RS[k].plan)}</span></h3>
    <p class="s" style="margin:0 0 4px">${esc(r.uitleg)}</p>
    <table><tr><th>Indicator</th><th style="text-align:center">Nu</th><th style="text-align:center">Plan</th></tr>${a.map(x=>`<tr><td>${esc(x.naam)}<div class="s" style="font-size:11.5px">${esc(x.bron)}</div></td>
      <td class="k">${x.nu==null?'<span class="s">-</span>':esc(x.f(x.nu))+'<br>'+pill(x.kn)}</td><td class="k">${x.plan==null?'<span class="s">-</span>':esc(x.f(x.plan))+'<br>'+pill(x.kp)}</td></tr>`).join('')}</table>
    ${k==='financieel'&&res.bron.length?`<p style="margin:6px 0 0">Regelingen en partners in het plan: ${esc(res.bron.join(', '))}.</p>`:''}
    <div class="rij">${KNOP[k].map(([id,re,n],i)=>`<button type="button" class="licht laag" data-k="${k}" data-i="${i}" style="padding:3px 8px;font-size:12px">${esc(n)} op kaart</button>`).join('')}</div></div>`};
  const zl=res.rows.map((r,i)=>`<tr><td>${esc(r.p.naam||r.p.gewas||'Perceel '+(i+1))}<div class="s" style="font-size:11.5px">${esc(r.b.id?r.b.naam:(r.p.gewas||''))} · ${fmt(r.p.ha,2)} ha</div></td>
    <td><select data-z="${esc(r.p.id)}" style="font-size:12.5px" aria-label="Zone">${Object.entries(ZONE).map(([k,[n]])=>`<option value="${k}"${r.zone===k?' selected':''}>${n}${r.auto===k?' (voorstel)':''}</option>`).join('')}</select></td></tr>`).join('');
  ui.innerHTML=kop+`
  <h3>Drie zones</h3>
  <p class="s" style="margin:0 0 4px">Voorstel per perceel: natuurzone bij natuurterrein, omzetting naar natuur of ligging in het Natuurnetwerk; gecombineerde zone bij een maatregel, natuurambitie, ANLb-zoekgebied of nabij het Natuurnetwerk; anders economische zone. Pas aan waar nodig.</p>
  ${zbalk(res)}
  <details><summary>Zone per perceel</summary><table>${zl}</table></details>
  <h3>Vier returns: nu en met het plan</h3>
  ${volg.map(kaart).join('')}
  <div class="rij"><button type="button" id="rlpng">Download plaat (PNG)</button><button type="button" class="licht" id="rlvern">Vernieuw</button></div>
  <p class="s">In het Word-verslag ("Analyseer mijn bedrijf") komt deze analyse als apart hoofdstuk.</p>
  <h3>Vragenlijst inspiratie, sociaal en inkomsten</h3>
  <p class="s" style="margin:0">Vul in voor nu en voor de situatie met het plan. Wat nu al gebeurt, telt ook mee in het plan. Blijft in deze browser.</p>
  ${likTabel()}
  <p style="margin:8px 0 2px"><b>Waarom doet u dit? Wat wilt u over 20 jaar zien in dit landschap?</b></p>
  <textarea id="rlwaarom" rows="3" placeholder="Bijvoorbeeld: weer kieviten op het land, een bedrijf dat de volgende generatie wil overnemen, samen met de buren een groene rand langs de vaart.">${esc(st.waarom)}</textarea>
  ${vinkTabel('partners')}${vinkTabel('mensen')}${vinkTabel('inkomsten')}
  <p class="s" style="margin-top:12px">Bronnen: <a href="https://www.unccd.int/sites/default/files/library/928_RSM_4Returns%2C_3Zones_20%20Years.pdf" target="_blank" rel="noopener">Ferwerda (2015), 4 Returns, 3 Zones, 20 Years</a> (RSM, IUCN CEM); <a href="https://www.unccd.int/resources/unccd-library/4-returns-framework-landscape-restoration-un-decade-ecosystem-restoration" target="_blank" rel="noopener">The 4 Returns Framework for Landscape Restoration</a> (UN Decade on Ecosystem Restoration). Indicatoren: eigen keuze NNL op basis van BRP, natuurbeheerplannen, Natuurnetwerk, RVO eco-regeling en de vragenlijst.</p>`;
  rolKnoppen();
  ui.querySelectorAll('select[data-z]').forEach(el=>el.onchange=()=>{const r=res.rows.find(r=>r.p.id===el.dataset.z);if(r&&el.value===r.auto) delete st.zones[el.dataset.z]; else st.zones[el.dataset.z]=el.value;bewaar();teken()});
  ui.querySelectorAll('input[data-v]').forEach(el=>el.onchange=()=>{const t=st[el.dataset.w],v=t[el.dataset.v]=t[el.dataset.v]||{};v[el.dataset.k]=el.checked;bewaar();teken()});
  ui.querySelectorAll('select[data-s]').forEach(el=>el.onchange=()=>{const t=st[el.dataset.w],v=t.stelling=t.stelling||{};v[el.dataset.s]=el.value;bewaar();teken()});
  const wa=ui.querySelector('#rlwaarom');wa.oninput=()=>{st.waarom=wa.value;bewaar()};wa.onchange=()=>teken();
  ui.querySelectorAll('button.laag').forEach(b=>b.onclick=()=>{const [id,re]=KNOP[b.dataset.k][+b.dataset.i];laagAan(id,re);if(res.rows.length) map.fitBounds(zoneLaag.getBounds(),{maxZoom:15})});
  ui.querySelector('#rlpng').onclick=async()=>{const blob=await plaat(res);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=((KT.bedrijf.data.naam||'bedrijf').replace(/[^\w\- ]+/g,'').trim()||'bedrijf')+'-renderend-landschap.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
  ui.querySelector('#rlvern').onclick=()=>{Object.keys(ligCache).forEach(k=>delete ligCache[k]);laatst=null;teken()};
}
function rolKnoppen(){ui.querySelectorAll('button[data-rol]').forEach(b=>b.onclick=()=>{st.rol=b.dataset.rol;bewaar();teken()})}

// ---------- Plaat (PNG) ----------
async function plaat(res){
  const W=1600,H=1000,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const F=(s,w=400)=>`${w} ${s}px system-ui,-apple-system,"Segoe UI",sans-serif`;
  const tekst=(t,X,Y,s,w,col='#14161a',max)=>{x.font=F(s,w);x.fillStyle=col;if(max){let r=String(t);while(x.measureText(r).width>max&&r.length>4) r=r.slice(0,-2);if(r!==String(t)) r=r.trimEnd()+'\u2026';t=r}x.fillText(t,X,Y)};
  const pil=(k,X,Y)=>{const [n,bg,fg]=k?KL[k]:['n.v.t.','#eee','#666'];x.font=F(17,600);const w=x.measureText(n).width+22;x.fillStyle=bg;x.beginPath();x.roundRect(X,Y-19,w,26,13);x.fill();x.fillStyle=fg;x.fillText(n,X+11,Y);return w};
  tekst('Renderend landschap',40,62,34,700);
  tekst(`${KT.bedrijf.data.naam||'Mijn bedrijf'} · ${fmt(res.tot,1)} ha · ${new Date().toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:'numeric'})}`,40,96,19,400,'#5b6168');
  // zonebalk
  let zx=40;const zw=W-80;Object.entries(ZONE).forEach(([k,[n,col]])=>{const w=zw*res.zha[k]/(res.tot||1);if(w>0){x.fillStyle=col;x.fillRect(zx,118,w,22);zx+=w}});
  let lx=40;Object.entries(ZONE).forEach(([k,[n,col]])=>{x.fillStyle=col;x.fillRect(lx,154,16,16);tekst(`${n} ${fmt(res.zha[k],1)} ha`,lx+24,168,17,400,'#14161a');lx+=330});
  const volg=VOLG[st.rol],qw=(W-100)/2,qh=(H-250)/2;
  volg.forEach((k,i)=>{const X=40+(i%2)*(qw+20),Y=200+Math.floor(i/2)*(qh+20),r=RET[k],a=res.IND[k];
    x.strokeStyle='#e2e4e6';x.lineWidth=2;x.beginPath();x.roundRect(X,Y,qw,qh,12);x.stroke();
    tekst(r.naam,X+22,Y+40,24,700);tekst(r.en,X+22,Y+66,15,400,'#5b6168');
    const pw=k=>{x.font=F(17,600);return x.measureText(k?KL[k][0]:'n.v.t.').width+22};
    let px=X+qw-22-pw(res.RS[k].plan);pil(res.RS[k].plan,px,Y+42);x.font=F(15);px-=x.measureText('plan').width+8;tekst('plan',px,Y+40,15,400,'#5b6168');
    px-=pw(res.RS[k].nu)+18;pil(res.RS[k].nu,px,Y+42);x.font=F(15);px-=x.measureText('nu').width+8;tekst('nu',px,Y+40,15,400,'#5b6168');
    a.slice(0,4).forEach((ind,j)=>{const y=Y+108+j*58;
      tekst(ind.naam,X+22,y,16,400,'#14161a',qw-310);
      const stip=(kk,sx)=>{if(!kk) return;x.fillStyle=({l:'#c0392b',m:'#e0a100',h:'#2f8a3a'})[kk];x.beginPath();x.arc(sx,y-6,6,0,7);x.fill()};
      stip(ind.kn,X+qw-262);stip(ind.kp,X+qw-132);
      tekst(ind.nu==null?'-':ind.f(ind.nu),X+qw-248,y,16,600,'#14161a',105);tekst(ind.plan==null?'-':ind.f(ind.plan),X+qw-118,y,16,600,'#14161a',100);
      x.strokeStyle='#eef0f1';x.lineWidth=1;x.beginPath();x.moveTo(X+22,y+18);x.lineTo(X+qw-22,y+18);x.stroke()});
    tekst('nu',X+qw-268,Y+84,13,600,'#5b6168');tekst('plan',X+qw-138,Y+84,13,600,'#5b6168');
  });
  tekst('Indeling volgens het 4 Returns-model van Commonland (Ferwerda 2015; UN Decade on Ecosystem Restoration). Stip: rood laag, oranje midden, groen hoog. Klassen en indicatoren: indicatief, Natuurondernemer NL.',40,H-18,14,400,'#5b6168');
  return await new Promise(r=>c.toBlob(r,'image/png'));
}

// ---------- Word-hoofdstuk (aangeroepen vanuit het verslag) ----------
async function word({Hd,P,PB,bullet,tabel,img,cap}){
  if(!KT.bedrijf?.data?.percelen?.length) return [];
  const res=await bereken(),B=[];
  B.push(Hd('Renderend landschap (4 Returns)'));
  B.push(P('Dit hoofdstuk ordent de uitkomsten volgens het 4 Returns-model van Commonland: rendement in inspiratie, sociaal kapitaal, natuurlijk kapitaal en financieel kapitaal, verdeeld over een natuurzone, een gecombineerde zone en een economische zone, met een horizon van 20 jaar. "Nu" is het huidige gebruik, "plan" de maatregelen uit de simulatie. De klassen laag, midden en hoog zijn een indicatieve indeling van Natuurondernemer NL.'));
  try{if(img){const blob=await plaat(res);B.push(img(new Uint8Array(await blob.arrayBuffer()),600,375));if(cap) B.push(cap('Overzicht vier returns en zones.'))}}catch(e){}
  B.push(PB('Zones:',Object.entries(ZONE).map(([k,[n]])=>`${n} ${fmt(res.zha[k],1)} ha`).join(', ')+'.'));
  B.push(tabel(res.rows.map((r,i)=>[r.p.naam||r.p.gewas||'Perceel '+(i+1),r.b.id?r.b.naam:(r.p.gewas||'onbekend'),fmt(r.p.ha,2),ZONE[r.zone][0]+(st.zones[r.p.id]?' (aangepast)':'')]),['Perceel','Gebruik of maatregel','ha','Zone']));
  const kt=k=>k?KL[k][0].toLowerCase():'n.v.t.';
  VOLG[st.rol].forEach(k=>{const r=RET[k];
    B.push(PB(`${r.naam} (${r.en}):`,`nu ${kt(res.RS[k].nu)}, met plan ${kt(res.RS[k].plan)}. ${r.uitleg}`));
    B.push(tabel(res.IND[k].map(x=>[x.naam,x.nu==null?'-':x.f(x.nu)+' ('+kt(x.kn)+')',x.plan==null?'-':x.f(x.plan)+' ('+kt(x.kp)+')',x.bron]),['Indicator','Nu','Plan','Bron']));
  });
  if(res.bron.length) B.push(PB('Regelingen en partners in het plan:',res.bron.join(', ')+'.'));
  if(st.waarom.trim()) B.push(PB('Toekomstbeeld (20 jaar):',st.waarom.trim()));
  const lijst=(w,t)=>{const v=VRAAG[w],n=Object.keys(v.items).filter(k=>(st.nu[w]||{})[k]),p=Object.keys(v.items).filter(k=>!(st.nu[w]||{})[k]&&(st.plan[w]||{})[k]);
    if(n.length||p.length) B.push(PB(t,[n.length?'nu: '+n.map(k=>v.items[k]).join('; '):'',p.length?'erbij in het plan: '+p.map(k=>v.items[k]).join('; '):''].filter(Boolean).join('. ')+'.'))};
  lijst('partners','Samenwerking:');lijst('mensen','Mensen op het bedrijf:');lijst('inkomsten','Andere inkomsten:');
  B.push(P('Bronnen: Ferwerda, W. (2015). 4 Returns, 3 Zones, 20 Years: A Holistic Framework for Ecological Restoration by People and Business for Next Generations. RSM / IUCN CEM. The 4 Returns Framework for Landscape Restoration (UN Decade on Ecosystem Restoration, Commonland e.a.). Indicatoren op basis van BRP, natuurbeheerplannen, Natuurnetwerk, RVO eco-regeling en de vragenlijst in de tool.',{italics:true}));
  return B;
}

// Bijwerken als bedrijf of simulatie verandert
let t0=null;const later=()=>{clearTimeout(t0);t0=setTimeout(()=>{if(tab==='rl') teken()},400)};
document.addEventListener('nnl-bedrijf',()=>{Object.keys(ligCache).forEach(k=>delete ligCache[k]);laatst=null;later()});
document.getElementById('simulatie')?.addEventListener('change',later);
document.getElementById('simulatie')?.addEventListener('input',later);

KT.renderend={bereken,word,plaat,toon:()=>kies('rl')};
}
