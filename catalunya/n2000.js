// Samenvattingen beheer Natura 2000 en PEIN (Gebiedsanalyse Catalonië).
// Bronnen: Generalitat de Catalunya, "Elements clau de la xarxa Natura 2000. Fitxes de priorització" (2024),
// Instrument de gestió de les ZEC (Acord GOV/150/2014), EEA Natura 2000-gegevens, IDEC-kaartlagen.
// Begin met de gebieden in de Muga-vallei; voeg andere gebieden toe met dezelfde opbouw.
(function(){
const FITXES='https://mediambient.gencat.cat/web/.content/home/ambits_dactuacio/patrimoni_natural/senp_catalunya/el_sistema/xarxa_natura_2000/fitxes-prioritzacio/Document_Fitxes_accessible.pdf';
const INSTR='https://mediambient.gencat.cat/ca/05_ambits_dactuacio/patrimoni_natural/senp_catalunya/xarxa_natura_2000/documents/zec/index.html';
const SDF=c=>'https://natura2000.eea.europa.eu/Natura2000/SDF.aspx?site='+c;

const N2K={
 ES5120001:{
  naam:'Alta Garrotxa-Massís de les Salines',type:'Habitatgebied (ZEC) en vogelgebied (ZEPA)',ha:38181,
  ligging:'Bergland tussen de Garrotxa en de Muga, tot aan de Franse grens. Omvat ook het Massís de les Salines en de kliffen van de Muga (Penya-segats de la Muga) bij Sant Llorenç de la Muga.',
  doelen:[
   'Bossen: beukenbossen (habitattypen 9120, 9130, 9150), kurkeikbossen (9330), steeneikbossen (9340), Iberische eikenbossen (9240), taxus (9580) en elzen-oeverbossen (91E0).',
   'Open terrein: kalkgraslanden (6210), hooilanden (6510), vochtige graslanden (6420) en droge heide (4030).',
   'Rotswanden (8210), grotten (8310) en mediterrane rivieren met grindbanken (3250).',
   'Soorten: veel vleermuizen (o.a. mopsvleermuis, Bechsteins vleermuis, hoefijzerneuzen, langvleugelvleermuis), alpenbok (beukenbos), rivierkreeft met witte poten, Pyrenese beekwatersalamander, wilde kat, dwergarend, wespendief, grauwe klauwier, ringmus, waterspreeuw, ijsvogel en Aesculaapslang.'
  ],
  maatregelen:[
   'Open graslanden en heide in stand houden met begrazing of maaien; ze verdwijnen als het landschap dichtgroeit.',
   'Geen bebossing van open habitats en geen afbranden om weide te maken; wel brandpreventie.',
   'In het bos oude en dode bomen sparen (alpenbok, vleermuizen) en grotten met vleermuizen rustig houden.',
   'Beken schoon en watervoerend houden (rivierkreeft, salamander, waterspreeuw).'
  ],
  boer:'Extensieve begrazing met schapen, geiten of koeien is hier precies wat de instandhoudingsdoelen vragen: het houdt graslanden en heide open, verlaagt het brandrisico en is goed voor de grauwe klauwier en de ringmus. Heggen, oude bomen en een mozaïek van weide en bos zijn een plus. Pas op met intensivering, nieuwe wegen of bebossing van weiden. Werk in beekdalen zonder mest of sediment in het water.',
  bronnen:[['Kernwaarden (fiche p. 30-32)',FITXES],['Beheerinstrument ZEC',INSTR],['Pla especial Alta Garrotxa','https://mediambient.gencat.cat/web/.content/home/ambits_dactuacio/patrimoni_natural/senp_catalunya/el_sistema/plans_especials_de_proteccio_del_medi_natural_i_del_paisatge/plans_aprovats_definitivament/Documentacio/pla_especial_alta-garrotxa/pla_proteccio_alta_garrotxa_aprovacio_definitiva_1_memoria.pdf'],['EEA-gebiedsformulier',SDF('ES5120001')]]
 },
 ES5120025:{
  naam:"Garriga d'Empordà",type:'Habitatgebied (ZEC) en vogelgebied (ZEPA)',ha:548,
  ligging:"Kalkheuvels tussen Avinyonet de Puigventós, Vilanant en Llers, met terrassen, droge stenen muurtjes en kermeseik-struweel. Ook PEIN-gebied.",
  doelen:[
   'Droge, steppe-achtige graslanden met eenjarigen (habitattype 6220, ruim de helft van het gebied), tijmheiden en Brachypodium-graslanden.',
   'Steeneikbos (9340), oeverbossen met populier en wilg (92A0) en smalbladige es.',
   'Rotsen en muurtjes met kenmerkende vegetatie.',
   'Soorten: havikarend (Aquila fasciata), grauwe kiekendief, kortteenleeuwerik, kuifleeuwerik, boomleeuwerik, kwartel, roodkopklauwier, Iberische klapekster, Provençaalse grasmus, zomertortel, dwergooruil, vleermuizen (hoefijzerneuzen, langvleugelvleermuis), westelijke smaragdhagedis en de beekbarbeel.'
  ],
  maatregelen:[
   'Het open, steppe-achtige landschap behouden: niet laten dichtgroeien en niet bebossen.',
   'Extensieve droge akkerbouw en begrazing voortzetten; die houden het mozaïek voor akker- en steppevogels in stand.',
   'Muurtjes en terrassen onderhouden.',
   'Rust rond broedplaatsen van roofvogels en kiekendieven in het voorjaar.'
  ],
  boer:'Dit gebied bestaat dankzij landbouw: droge graanakkers, olijven en begrazing maken het open landschap waar de vogels van afhangen. Doorgaan met extensief gebruik (late oogst of stroken laten staan voor de grauwe kiekendief, geen irrigatie of zware bemesting) past bij de doelen. Verlaten en dichtgroeien is hier de grootste bedreiging, net als intensivering. Begrazing van struweel helpt zowel natuur als brandpreventie.',
  bronnen:[['Kernwaarden (fiche p. 85)',FITXES],['Beheerinstrument ZEC',INSTR],['EEA-gebiedsformulier',SDF('ES5120025')]]
 }
};
const PEIN={
 'Penya-segats de la Muga':{ha:365,tekst:'Rode conglomeraatkliffen uit het Trias langs de Muga bij Sant Llorenç de la Muga, met bijzondere mossen en varens. Valt binnen Natura 2000-gebied ES5120001 (zie daar voor doelen en maatregelen). Vastgelegd met een Pla especial de delimitació.'},
 'Massís de les Salines':{tekst:'Bergmassief langs de Franse grens met beuken-, kurkeik- en steeneikbossen. Valt binnen Natura 2000-gebied ES5120001 (zie daar voor doelen en maatregelen).'},
 "Garriga d'Empordà":{ha:548,tekst:"Ook Natura 2000-gebied ES5120025 (zie daar). Openbaar terrein, sinds 1992 beschermd (Decreet 328/1992)."}
};
for(const g of Object.values(N2K)){g.type=T(g.type);g.ligging=T(g.ligging);g.doelen=g.doelen.map(x=>T(x));g.maatregelen=g.maatregelen.map(x=>T(x));g.boer=T(g.boer);g.bronnen=g.bronnen.map(([t,u])=>[T(t),u])}
for(const q of Object.values(PEIN)) q.tekst=T(q.tekst);
const codes=objs=>[...new Set((objs||[]).flatMap(o=>Object.values(o||{}).join(' ').match(/ES\d{7}/g)||[]))];
const peinNamen=objs=>[...new Set((objs||[]).map(o=>o&&(o.name_text||o['Name text']||o.nom||'')).filter(Boolean))];
function html(objsN,objsP){
 const e=KT.esc,out=[];
 for(const c of codes(objsN)){const s=N2K[c];
  if(!s){out.push(`<div class="tip"><b>Natura 2000 ${e(c)}</b>${T('Voor dit gebied is nog geen samenvatting gemaakt.')} <a href="${SDF(c)}" target="_blank" rel="noopener">${T('EEA-gebiedsformulier')}</a> · <a href="${INSTR}" target="_blank" rel="noopener">${T('beheerinstrument')}</a></div>`);continue}
  out.push(`<details class="kd n2kd" open><summary><b>Natura 2000: ${e(s.naam)}</b><span>${e(c)}</span></summary><p class="s">${e(s.type)}, ${s.ha.toLocaleString(KT.LOC)} ha. ${e(s.ligging)}</p><p><b>${T('Doelen')}</b></p><ul>${s.doelen.map(x=>`<li>${e(x)}</li>`).join('')}</ul><p><b>${T('Maatregelen')}</b></p><ul>${s.maatregelen.map(x=>`<li>${e(x)}</li>`).join('')}</ul><p><b>${T('Wat betekent dit voor boeren en begrazing?')}</b><br>${e(s.boer)}</p><p class="s">${s.bronnen.map(([t,u])=>`<a href="${u}" target="_blank" rel="noopener">${e(t)}</a>`).join(' · ')}</p></details>`)}
 for(const n of peinNamen(objsP)){const p=PEIN[n];if(p) out.push(`<div class="tip"><b>PEIN: ${e(n)}${p.ha?` (${p.ha} ha)`:''}</b>${e(p.tekst)}</div>`)}
 return out.join('');
}
window.GAC_N2K={N2K,PEIN,codes,peinNamen,html,FITXES,INSTR,SDF};
})();
