// Talen voor Gebiedsanalyse Catalonië (GAC): Nederlands (bron), English, Español, Català.
// Gebruik in de code: T('Nederlandse tekst met {0}', waarde). De vertalingen staan in i18n-*.js als
// GAC_I18N.add({'Nederlandse tekst':['English','Español','Català']}). Ontbreekt een vertaling, dan blijft het Nederlands.
// Statische HTML: elementen met data-t krijgen de vertaling van hun tekst (of van de sleutel in data-t),
// data-tp vertaalt de placeholder, data-tt de title.
(function(){
const TALEN=['nl','en','es','ca'],NAAM={nl:'Nederlands',en:'English',es:'Español',ca:'Català'};
const LOC={nl:'nl-NL',en:'en-GB',es:'es-ES',ca:'ca-ES'};
const kies=()=>{
  const q=new URLSearchParams(location.search).get('lang');if(TALEN.includes(q)){try{localStorage.setItem('gac-taal',q)}catch(e){}return q}
  try{const s=localStorage.getItem('gac-taal');if(TALEN.includes(s)) return s}catch(e){}
  const b=(navigator.languages||[navigator.language||'']).map(x=>String(x).slice(0,2).toLowerCase()).find(x=>TALEN.includes(x));
  return b||'en';
};
const taal=kies(),idx=TALEN.indexOf(taal)-1,D={};
const norm=s=>String(s).replace(/\s+/g,' ').trim();
function T(s,...a){
  if(s==null) return s;
  let r=s;
  if(idx>=0){const e=D[s]||D[norm(s)];if(e&&e[idx]) r=e[idx]}
  return a.length?r.replace(/\{(\d)\}/g,(m,i)=>a[+i]??''):r;
}
function zet(t){try{localStorage.setItem('gac-taal',t)}catch(e){}const u=new URL(location.href);u.searchParams.delete('lang');location.href=u.href}
function vertaalDom(root){
  if(idx<0) return;
  root.querySelectorAll('[data-t]').forEach(el=>{const e=D[el.dataset.t||norm(el.innerHTML)];if(e&&e[idx]) el.innerHTML=e[idx]});
  root.querySelectorAll('[data-tp]').forEach(el=>{el.placeholder=T(el.placeholder)});
  root.querySelectorAll('[data-tt]').forEach(el=>{el.title=T(el.title)});
}
function kiezer(el){
  el.innerHTML=TALEN.map(t=>`<button type="button" data-taal="${t}" title="${NAAM[t]}" aria-pressed="${t===taal}">${t.toUpperCase()}</button>`).join('');
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.taal!==taal) zet(b.dataset.taal)});
}
window.T=T;
window.GAC_I18N={taal,TALEN,NAAM,loc:LOC[taal],add:o=>Object.assign(D,o),vertaalDom,kiezer,zet,D};
document.documentElement.lang=taal;
})();
