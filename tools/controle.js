#!/usr/bin/env node
// Controle vóór live zetten: node tools/controle.js .   (een paar seconden)
// 1. syntaxis van alle eigen scripts, 2. resten van testcode en sleutels,
// 3. NNL, GAC en cursus openen op desktop en mobiel, een perceel analyseren en kijken of het venster gevuld is.
// Alle kaartdiensten staan hierbij uit: de kaart moet ook dan blijven werken.
// 4. een kaartdienst die niet antwoordt houdt de analyse niet op, en het juiste ANLb-leefgebied staat erin.
// 5. de eco-regeling narekenen met enkele met de hand berekende voorbeelden.
// Alleen de cursusversie mag Leaflet van unpkg halen; is dat geblokkeerd, dan uit LEAFLET_DIR (map met het uitgepakte npm-pakket leaflet).
const fs=require('fs'),path=require('path'),http=require('http'),{execFileSync}=require('child_process');
const root=path.resolve(process.argv[2]||'.'),LEAFLET=process.env.LEAFLET_DIR;
const fouten=[],fout=(w,t)=>fouten.push(`${w}: ${t}`);

const bestanden=execFileSync('git',['-C',root,'ls-files'],{encoding:'utf8'}).split('\n').filter(Boolean);
for(const f of bestanden){
  if(f.includes('lib/')||!/\.(js|html|json|geojson|md|py)$/.test(f)) continue;
  const vol=path.join(root,f),t=fs.readFileSync(vol,'utf8');
  if(f.endsWith('.js')&&f!=='proxy/worker.js') try{execFileSync(process.execPath,['--check',vol],{stdio:'pipe'})}catch(e){fout(f,'syntaxfout')}
  if(/\.(js|html)$/.test(f)&&f!=='tools/controle.js'&&/\bdebugger\b|console\.(log|debug)\(/.test(t)) fout(f,'testcode (console.log of debugger)');
  if(/sk-[A-Za-z0-9_-]{20,}|sk_(live|test)_\w{10,}|ghp_\w{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY/.test(t)) fout(f,'lijkt een sleutel te bevatten');
}

const TYPE={'.html':'text/html','.js':'text/javascript','.json':'application/json','.geojson':'application/json','.css':'text/css'};
const server=http.createServer((q,r)=>{
  let p=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));
  if(p.endsWith(path.sep)) p+='index.html';
  if(!p.startsWith(root)||!fs.existsSync(p)) return r.writeHead(404).end();
  r.writeHead(200,{'Content-Type':TYPE[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);
});

const vierkant=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+.004,y],[x+.004,y+.003],[x,y+.003],[x,y]]]});
const PAGINAS=[['NNL','/','nnl-bedrijf',5.66,52.45],['GAC','/catalunya/?lang=nl','gac-bedrijf',2.70,42.30],['Cursus','/cursus/','nnl-bedrijf',5.66,52.45]];

// [activiteit, hectares van een bedrijf van 10 ha, regio (0 of 1), jaar, verwachte premie per ha]
const ECO=[['rustgewas',10,0,'2026',100],['bufferAkker',10,0,'2026',200],['kruidengras',10,0,'2026',0],['kruidengras',10,0,'2027',184],['langjarig',10,1,'2027',115],
  ['kruidengras',3,0,'2027',0],['weide2500',10,0,'2027',0],['braak',10,0,'2027',0],['rustgewas',10,1,'2026',60]];

(async()=>{
  await new Promise(k=>server.listen(0,k));
  const basis='http://localhost:'+server.address().port;
  const {chromium}=require('playwright'),b=await chromium.launch();
  await Promise.all(PAGINAS.flatMap(([naam,url,sleutel,x,y])=>[['desktop',1280,800],['mobiel',390,800]].map(async([maat,width,height])=>{
    const wie=`${naam} ${maat}`,p=await b.newPage({viewport:{width,height}});
    p.on('pageerror',e=>fout(wie,'scriptfout: '+e.message));
    await p.route(u=>u.hostname!=='localhost',async r=>{
      const u=new URL(r.request().url());
      if(u.hostname!=='unpkg.com'||naam!=='Cursus') return r.abort();
      if(!LEAFLET) return r.continue();
      const f=path.join(LEAFLET,u.pathname.split('/')[1].split('@')[0],u.pathname.split('/').slice(2).join('/'));
      return fs.existsSync(f)?r.fulfill({path:f,headers:{'access-control-allow-origin':'*'}}):r.abort();
    });
    await p.addInitScript(([s,g])=>localStorage.setItem(s,JSON.stringify({naam:'Test',percelen:[{naam:'Testperceel',gewas:'Grasland, blijvend',ha:9,geometry:g}]})),[sleutel,vierkant(x,y)]);
    try{
      await p.goto(basis+url);
      await p.waitForFunction(()=>window.KT&&document.getElementById('banalyse'),null,{timeout:10000});
      await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
      const lijst=await p.evaluate(()=>[...document.querySelectorAll('#blijst .lay .rij')].filter(e=>getComputedStyle(e).display!=='none').length);
      if(!lijst) fout(wie,'percelenlijst is leeg of verborgen');
      await p.evaluate(()=>document.getElementById('banalyse').click());
      await p.waitForSelector('dialog#analyse[open]',{timeout:25000});
      const leeg=await p.evaluate(()=>[...document.querySelectorAll('dialog#analyse .lay')].filter(l=>[...l.children].every(c=>getComputedStyle(c).display==='none'||!c.getBoundingClientRect().height)||[...l.children].filter(c=>getComputedStyle(c).display==='none'&&!c.hidden).length>0).length);
      const tekst=await p.evaluate(()=>document.querySelector('dialog#analyse').innerText.length);
      if(leeg) fout(wie,`${leeg} verborgen blok(ken) in het analysevenster`);
      if(tekst<200) fout(wie,'analysevenster is bijna leeg');
      if(naam==='NNL') for(const [id,ha,r,jaar,premie] of ECO){
        const uit=await p.evaluate(([id,ha,r,jaar])=>{const e=NNL_REGELS.eco;return KT.simulatie.ecoUitkomst(e.activiteiten[id].p.map(v=>v*ha),e.jaren[jaar].waarde[id][r]*ha,10,r,jaar).premie},[id,ha,r,jaar]);
        if(Math.abs(uit-premie)>.01) fout(wie,`eco-regeling ${jaar}, ${ha} van 10 ha ${id}: premie ${uit}, verwacht ${premie}`);
      }
    }catch(e){fout(wie,e.message.split('\n')[0])}
  })));
  // Een kaartdienst die nooit antwoordt mag de analyse niet ophouden, en het leefgebied komt uit de kenmerken van het zoekgebied
  {
    const wie='NNL trage kaartdienst',p=await b.newPage(),json=(r,j)=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(j)}),
      tekst=(r,body)=>r.fulfill({contentType:'text/xml',headers:{'access-control-allow-origin':'*'},body});
    await p.route(u=>u.hostname!=='localhost',r=>{
      const u=new URL(r.request().url()),q=k=>u.searchParams.get(k)||'';
      if(/bestuurlijkegebieden/.test(u.pathname)&&q('request')==='GetFeatureInfo') return tekst(r,"naam = 'Gelderland'");
      if(u.hostname==='geoserver.gelderland.nl'&&q('request')==='GetCapabilities') return tekst(r,'<WMS_Capabilities><Capability><Layer><Layer><Name>PN27_ZoekGebiedAgrarisch</Name><Title>2027 Zoekgebied agrarisch</Title></Layer></Layer></Capability></WMS_Capabilities>');
      if(u.hostname==='geoserver.gelderland.nl'&&q('request')==='GetFeatureInfo') return json(r,{features:[{properties:{agrarischnatuurtype:'A15'}}]});
      if(q('layers')==='structuurvisiegebied_p') return; // antwoordt nooit
      return r.abort();
    });
    await p.addInitScript(g=>localStorage.setItem('nnl-bedrijf',JSON.stringify({naam:'Test',percelen:[1,2].map(i=>({id:'t'+i,naam:'Test '+i,gewas:'Grasland, blijvend',ha:9,geometry:g}))})),vierkant(6.4,52.1));
    try{
      await p.goto(basis+'/');await p.waitForFunction(()=>window.KT&&document.getElementById('banalyse'),null,{timeout:10000});
      await p.evaluate(()=>{KT.haalLimiet=1000;document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.getElementById('banalyse').click()});
      await p.waitForSelector('dialog#analyse[open]',{timeout:20000});
      const t=await p.evaluate(()=>document.querySelector('dialog#analyse').textContent);
      if(!/Geen antwoord gekregen van: [^.]*Provinciale visie/.test(t)) fout(wie,'uitgevallen kaartlaag wordt niet gemeld');
      if(!/zoekgebied dooradering/.test(t)||/zoekgebied open grasland:/.test(t)) fout(wie,'verkeerd ANLb-leefgebied (verwacht: dooradering)');
    }catch(e){fout(wie,e.message.split('\n')[0])}
  }
  await b.close();server.close();
  if(fouten.length){console.error('NIET KLAAR VOOR LIVE\n- '+[...new Set(fouten)].join('\n- '));process.exit(1)}
  console.log('In orde: scripts, testcode, sleutels, en NNL, GAC en cursus op desktop en mobiel.');
})();
