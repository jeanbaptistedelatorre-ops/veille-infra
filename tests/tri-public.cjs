// POC public : veille lue depuis un double Supabase, choix locaux sans code ni écriture distante.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {snapshot}=require('../tri-core.js');
const endpoint=new URL(process.env.VEILLE_TEST_URL||'http://127.0.0.1:8769/');endpoint.search='';
const BASE=endpoint.href,KEY='veille-tri-v1:device',ACTOR='Cet appareil';
const ROOT=path.resolve(__dirname,'..');
const OUTPUT=path.resolve(process.env.VEILLE_TEST_OUTPUT||path.join(ROOT,'test-results'));
fs.mkdirSync(OUTPUT,{recursive:true});
const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8')
 .replace(/<script\b[^>]*src="(?:https?:[^"<>]*|config\.js)"[^>]*><\/script>/g,'')
 .replace(/<link\b[^>]*href="https?:[^"<>]*"[^>]*>/g,'')
 .replace(/<link rel="manifest"[^>]*>/g,'')
 .replace('if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});','');
const oldItem={id:9,d:'2026-08-01',kind:'ao',title:'Ancienne étude conservée',countries:['RWA'],sectors:['transport'],deadline:'2026-09-01',source:'Source test',url:'https://source.invalid/9',old:true};
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});});
after(async()=>{await browser?.close();});
async function app(t,options={}){
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:1000},...options.context}),remote=[],errors=[];
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==endpoint.origin){remote.push(url.href);return route.abort();}
  if(url.pathname.endsWith('/index.html')||url.pathname===endpoint.pathname)return route.fulfill({status:200,contentType:'text/html',body:html});
  return route.continue();
 });
 await context.addInitScript(({options,KEY,oldItem})=>{
  if(options.storage!==undefined&&localStorage.getItem(KEY)===null)localStorage.setItem(KEY,options.storage);
  // Un ancien code enregistré ne doit pas réactiver le parcours partagé.
  localStorage.setItem('veille-team-code','STALE-CODE');localStorage.setItem('veille-team-name','Ancien prénom');
  const state=window.__triTest={calls:[],blockStorage:false,delayItems:false,pendingItems:0,releaseItems:()=>{},digests:[{d:'2026-12-11',data:{headline:'Synthèse du jour test',points:['Un nouveau pont à examiner.']}},{d:'2026-12-10',data:{headline:'Synthèse précédente test',points:Array.from({length:18},(_,n)=>'Point de contexte '+(n+1))}}],items:[
   {id:1,d:'2026-12-11',kind:'ao',title:'Étude de pont test',score:5,countries:['CIV'],sectors:['transport'],mission_type:'Études',deadline:'2027-01-11',buyer:'Maître d’ouvrage test',funder:'Bailleur test',summary:'Résumé complet du projet de franchissement.',why:'Mission d’ingénierie adaptée au groupe.',reference:'REF-TEST-1',budget:'Budget test',source:'Source test',url:'https://source.invalid/1'},
   {id:2,d:'2026-12-10',kind:'ao',title:'AMO programme test',score:4,countries:['CMR'],sectors:['ingenierie'],deadline:'2027-01-20',source:'Source test',url:'https://source.invalid/2'},oldItem]};
  if(options.extraKinds)state.items.push({id:3,d:'2026-12-11',kind:'actu',title:'Financement eau test',countries:['CIV'],sectors:['eau'],summary:'Un programme de financement public.',why:'Signal de futurs marchés.',source:'Source test',url:'https://source.invalid/3',score:4},{id:4,d:'2026-12-11',kind:'concurrent',title:'Contrat concurrent test',countries:['CMR'],sectors:['transport'],summary:'Un contrat publié par un bureau.',source:'Source test',url:'https://source.invalid/4',score:4});
  const originalSet=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){if(state.blockStorage&&key.startsWith('veille-tri-v1:'))throw new DOMException('Quota test','QuotaExceededError');return originalSet.call(this,key,value);};
  const sb={auth:{async signOut(){return{error:null};}},
   async rpc(name,args){state.calls.push({type:'rpc',name,args});return{data:null,error:{message:'Aucune RPC dans le POC'}};},
   from(table){let start=0,end=Infinity,ids=null,filtered=false;
    const query={select(){return query;},order(){return query;},or(){filtered=true;return query;},limit(n){end=n-1;return query;},range(a,b){start=a;end=b;return query;},in(field,values){ids=values;return query;},
     then(resolve,reject){state.calls.push({type:'query',table,ids,filtered,start,end:Number.isFinite(end)?end:null});
      let rows=table==='items'?state.items:table==='digests'?state.digests:[];if(ids)rows=rows.filter(row=>ids.includes(row.id));if(filtered)rows=rows.filter(row=>!row.old);
      const result={data:JSON.parse(JSON.stringify(rows.slice(start,end+1))),error:null};
      if(table==='items'&&filtered&&state.delayItems){state.pendingItems++;return new Promise(done=>{state.releaseItems=()=>{state.pendingItems--;state.delayItems=false;done(result);};}).then(resolve,reject);}
      return Promise.resolve(result).then(resolve,reject);
     }};return query;
   }};
  window.VEILLE_CONFIG={url:'https://supabase.invalid',key:'stub-only'};window.supabase={createClient:()=>sb};
 },{options:{storage:options.storage,extraKinds:options.extraKinds},KEY,oldItem});
 const page=await context.newPage();page.setDefaultTimeout(6000);page.on('pageerror',e=>errors.push(e.message));
 t.after(async()=>{
  const calls=await page.evaluate(()=>window.__triTest?.calls||[]);
  await context.close();assert.deepEqual(remote,[],'aucune requête distante, même interceptée');assert.deepEqual(errors,[],'aucune erreur JavaScript');
  assert.deepEqual(calls.filter(c=>c.type==='rpc'||c.table==='selection'),[],'ni RPC, ni lecture/écriture de sélection collective');
 });
 await page.goto(BASE,{waitUntil:'networkidle'});
 await page.waitForFunction(count=>typeof S!=='undefined'&&S.items.length===count&&window.VeilleTriUI&&!S.loading,options.extraKinds?4:2);
 return{page,context,state:()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),KEY)};
}
const idle=page=>page.waitForFunction(()=>!window.VeilleTriUI.isBusy());
const kept=async(page,id)=>{await page.waitForFunction(({id,KEY,ACTOR})=>JSON.parse(localStorage.getItem(KEY)||'null')?.choices?.[ACTOR]?.[id]?.action==='keep',{id,KEY,ACTOR});await idle(page);};
const passed=async(page,id)=>{await page.waitForFunction(({id,KEY,ACTOR})=>JSON.parse(localStorage.getItem(KEY)||'null')?.choices?.[ACTOR]?.[id]?.action==='pass',{id,KEY,ACTOR});await idle(page);};
const cardId=page=>page.locator('#tri-card').getAttribute('data-item');
const selection=page=>page.locator('nav [data-v="sel"]').click();

test('POC : ouverture sur À trier, premier Garder sans code, persistance après rechargement et aucun transfert',async t=>{
 const a=await app(t),p=a.page;assert.equal(await p.locator('#v-tri').isVisible(),true);assert.equal(await cardId(p),'1');assert.equal(await p.locator('#tri-person-label').isVisible(),false,'aucun rôle fictif dans le parcours public');
 await p.locator('#v-tri [data-keep="1"]').click();await kept(p,1);assert.equal(await p.locator('dialog[open]').count(),0);assert.deepEqual((await a.state()).transfers,{});
 await p.reload({waitUntil:'networkidle'});await selection(p);assert.match(await p.locator('#v-sel').innerText(),/Étude de pont test/);
 assert.equal((await a.state()).choices[ACTOR][1].action,'keep');assert.match(await p.locator('#tri-mode-text').innerText(),/essai|démonstration/i);
});
test('POC : Passer, historique, annulation et absence de fausse sélection collective',async t=>{
 const a=await app(t),p=a.page;await p.locator('#v-tri [data-pass="1"]').click();await passed(p,1);
 await p.locator('[data-tri-mode="passed"]').click();assert.match(await p.locator('#v-tri').innerText(),/Étude de pont test/);
 await p.locator('[data-undo]').click();assert.equal((await a.state()).choices[ACTOR][1],undefined);
 await p.locator('[data-tri-mode="pending"]').click();assert.equal(await cardId(p),'1');
 await selection(p);assert.equal(await p.locator('[data-selection-mode="team"]').count(),0);
});
test('POC : annuler Garder restaure la carte et aucun transfert n’est déclenché',async t=>{
 const a=await app(t),p=a.page;await p.locator('#v-tri [data-keep="1"]').click();await kept(p,1);await p.locator('[data-undo]').click();
 assert.equal((await a.state()).choices[ACTOR][1],undefined);assert.equal(await cardId(p),'1');assert.deepEqual((await a.state()).transfers,{});
});
test('POC : stockage refusé conserve la carte, puis reprise sans code',async t=>{
 const a=await app(t),p=a.page;await p.evaluate(()=>{__triTest.blockStorage=true;});await p.locator('#v-tri [data-keep="1"]').click();
 await p.waitForFunction(()=>document.querySelector('#tri-status').classList.contains('error'));assert.equal(await cardId(p),'1');assert.equal(await a.state(),null);
 await p.evaluate(()=>{__triTest.blockStorage=false;});await p.locator('#v-tri [data-keep="1"]').click();await kept(p,1);assert.equal(await p.locator('dialog[open]').count(),0);
});
test('POC : stockage corrompu préservé, veille toujours consultable',async t=>{
 const a=await app(t,{storage:'{corrompu'}),p=a.page;await p.locator('nav [data-v="ao"]').click();assert.match(await p.locator('#v-ao').innerText(),/Étude de pont test/);
 assert.equal(await p.evaluate(key=>localStorage.getItem(key),KEY),'{corrompu');
});
test('POC : ancien choix personnel retrouvé hors fenêtre de collecte',async t=>{
 const storage=JSON.stringify({version:1,choices:{[ACTOR]:{9:{action:'keep',snapshot:snapshot(oldItem),at:'2026-08-01T12:00:00Z'}}},selection:{},transfers:{},undo:{}});
 const a=await app(t,{storage}),p=a.page;await selection(p);assert.match(await p.locator('#v-sel').innerText(),/Ancienne étude conservée/);
 assert.equal(await p.evaluate(()=>__triTest.calls.some(c=>c.type==='query'&&c.table==='items'&&c.ids?.includes(9))),true);
});
test('POC : transfert séparé, explicitement simulé et conservé sans doublon',async t=>{
 const a=await app(t),p=a.page;await p.locator('#v-tri [data-keep="1"]').click();await kept(p,1);await selection(p);await p.locator('[data-transfer="1"]').click();
 assert.match(await p.locator('#tri-dialog').innerText(),/aucune ligne SharePoint réelle/);assert.deepEqual((await a.state()).transfers,{});
 await p.locator('[data-confirm-transfer="1"]').click();assert.equal((await a.state()).transfers[1].simulated,true);assert.equal(await p.locator('[data-confirm-transfer]').count(),0);
});
test('POC : filtres, fin des cartes, reprise depuis les opportunités passées',async t=>{
 const a=await app(t),p=a.page;await p.locator('.filters summary').click();await p.locator('#sec').selectOption('eau');assert.equal(await p.locator('#tri-card').count(),0);assert.match(await p.locator('#v-tri').innerText(),/Aucune opportunité/);
 await p.locator('[data-clear-filters]').click();await p.locator('#q').fill('AMO');assert.equal(await cardId(p),'2');await p.locator('#q').fill('');
 await p.locator('#v-tri [data-pass="1"]').click();await passed(p,1);await p.locator('#v-tri [data-pass="2"]').click();await passed(p,2);
 await p.locator('#tri-card').waitFor({state:'detached'});assert.match(await p.locator('#v-tri').innerText(),/Tout est trié/);
 await p.locator('[data-tri-mode="passed"]').click();await p.locator('[data-keep="1"]').click();await kept(p,1);await selection(p);assert.match(await p.locator('#v-sel').innerText(),/Étude de pont test/);
});
test('POC : recto-verso au clavier donne les détails complets sans enregistrer de choix',async t=>{
 const a=await app(t),p=a.page;const flip=p.locator('#tri-card [data-flip]');await flip.focus();await p.keyboard.press('Enter');
 await p.waitForFunction(()=>document.querySelector('#tri-card').classList.contains('is-flipped'));
 const text=await p.locator('#tri-card').innerText();assert.match(text,/Maître d’ouvrage test/);assert.match(text,/Bailleur test/);assert.match(text,/REF-TEST-1/);assert.match(text,/Budget test/);
 assert.equal(await a.state(),null);await p.locator('#tri-card [data-flip]').press('Enter');await p.waitForFunction(()=>!document.querySelector('#tri-card').classList.contains('is-flipped'));assert.equal(await cardId(p),'1');
});
test('POC : interface claire en préférence sombre, lisible à 320, 390 et 1280 px',async t=>{
 const a=await app(t,{context:{colorScheme:'dark'}}),p=a.page;
 for(const width of [320,390,1280]){await p.setViewportSize({width,height:900});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const colors=await p.evaluate(()=>({scheme:getComputedStyle(document.documentElement).colorScheme,bg:getComputedStyle(document.body).backgroundColor,card:getComputedStyle(document.querySelector('#tri-card')).backgroundColor}));
  assert.equal(colors.scheme,'light');assert.match(colors.card,/255, 255, 255/);assert.notEqual(colors.bg,'rgb(29, 24, 22)');
  const sizes=await p.locator('.tri-actions button').evaluateAll(bs=>bs.map(b=>({width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height})));assert.ok(sizes.every(s=>s.width>=44&&s.height>=44));
  await p.locator('#tri-card [data-flip]').click();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await p.locator('#tri-card [data-flip]').click();
 }
});
test('POC : glissement horizontal choisit, mouvement vertical et toucher annulé ne choisissent pas',async t=>{
 const a=await app(t,{context:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}),p=a.page;
 const gesture=async(dx,dy,cancel=false)=>{const c=p.locator('#tri-card');await c.dispatchEvent('pointerdown',{pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:190,clientY:350});await c.dispatchEvent('pointermove',{pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:190+dx,clientY:350+dy});await p.dispatchEvent('body',cancel?'pointercancel':'pointerup',{pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:190+dx,clientY:350+dy});};
 await gesture(10,120);assert.equal(await a.state(),null);await gesture(130,0,true);assert.equal(await a.state(),null);
 await gesture(130,0);await kept(p,1);await p.waitForFunction(()=>document.querySelector('#tri-card')?.dataset.item==='2');await gesture(-130,0);await passed(p,2);
});
test('POC : actualisation en cours ne perd pas un choix local',async t=>{
 const a=await app(t),p=a.page;await p.evaluate(()=>{__triTest.delayItems=true;window.__loadFinished=false;load(true).then(()=>{window.__loadFinished=true;});});
 await p.waitForFunction(()=>__triTest.pendingItems===1);await p.locator('#v-tri [data-keep="1"]').click();await kept(p,1);
 await p.evaluate(()=>__triTest.releaseItems());await p.waitForFunction(()=>window.__loadFinished&&!S.loading);await selection(p);assert.match(await p.locator('#v-sel').innerText(),/Étude de pont test/);assert.equal((await a.state()).choices[ACTOR][1].action,'keep');
});


// Une même carte et un même choix, quelle que soit la rubrique de départ.
const rubrique=(p,view)=>p.locator(`nav [data-v="${view}"]`).click();
const shared=p=>p.locator('#opportunity-dialog');
const openCard=async(p,view,id)=>{await p.locator(`#v-${view} h3 [data-open-card="${id}"]`).click();await shared(p).waitFor({state:'visible'});};
const closeCard=async p=>{await p.locator('#opportunity-close').click();await shared(p).waitFor({state:'hidden'});};

test('carte commune : synthèse, garder, retour au contexte, cohérence AO/sélection/tri et rechargement',async t=>{
 const a=await app(t),p=a.page;
 await rubrique(p,'syn');await p.locator('[data-d="2026-12-10"]').click();await p.locator('.filters summary').click();
 await p.locator('#cty [data-c="CMR"]').click();await p.locator('#sec').selectOption('ingenierie');await p.locator('#q').fill('AMO');
 const opener=p.locator('#v-syn h3 [data-open-card="2"]');await opener.scrollIntoViewIfNeeded();await opener.focus();
 const context=await p.evaluate(()=>({day:S.day,q:S.q,sec:S.sec,cty:[...S.cty],y:scrollY}));
 await p.keyboard.press('Enter');await shared(p).waitFor({state:'visible'});
 assert.equal(await p.locator('#opportunity-card').getAttribute('data-item'),'2');assert.match(await p.locator('#opportunity-title').innerText(),/AMO programme test/);
 await shared(p).locator('[data-flip]').click();assert.match(await shared(p).innerText(),/Maître d’ouvrage/);
 await shared(p).locator('[data-keep="2"]').click();await kept(p,2);
 assert.equal(await shared(p).isVisible(),true);assert.match(await shared(p).innerText(),/Gardée|Gardé/);assert.deepEqual((await a.state()).transfers,{});
 await p.keyboard.press('Escape');await shared(p).waitFor({state:'hidden'});
 // Le navigateur masque le dialog avant de livrer son événement close.
 await p.waitForFunction(()=>document.activeElement?.matches('#v-syn h3 [data-open-card="2"]'));
 const back=await p.evaluate(()=>({view:S.view,day:S.day,q:S.q,sec:S.sec,cty:[...S.cty],y:scrollY}));
 assert.equal(back.view,'syn');assert.equal(back.day,context.day);assert.equal(back.q,context.q);assert.equal(back.sec,context.sec);assert.deepEqual(back.cty,context.cty);assert.ok(Math.abs(back.y-context.y)<=3,`position de lecture conservée : ${context.y} → ${back.y}`);
 assert.equal(await opener.evaluate(e=>e===document.activeElement),true,'focus rendu au titre remplacé par le rendu');
 assert.equal(await p.locator('#v-syn .star[data-id="2"]').getAttribute('aria-pressed'),'true');
 await rubrique(p,'ao');assert.equal(await p.locator('#v-ao .star[data-id="2"]').getAttribute('aria-pressed'),'true');
 await selection(p);assert.equal(await p.locator('#v-sel [data-card-item="2"]').count(),1);
 await rubrique(p,'tri');assert.equal(await p.locator('#tri-card').count(),0,'offre gardée retirée de la pile filtrée');
 await p.reload({waitUntil:'networkidle'});await selection(p);assert.equal(await p.locator('#v-sel [data-card-item="2"]').count(),1);
});
test('carte commune : clic sur une carte AO, passer, annuler et retrouver les passées',async t=>{
 const a=await app(t),p=a.page;await rubrique(p,'ao');
 await p.locator('#v-ao [data-card-item="1"] p').first().click();await shared(p).waitFor({state:'visible'});
 await shared(p).locator('[data-pass="1"]').click();await passed(p,1);assert.equal(await shared(p).isVisible(),true);
 await shared(p).locator('[data-undo]').click();assert.equal((await a.state()).choices[ACTOR][1],undefined);
 await shared(p).locator('[data-pass="1"]').click();await passed(p,1);await closeCard(p);
 await rubrique(p,'tri');assert.notEqual(await cardId(p),'1');await p.locator('[data-tri-mode="passed"]').click();assert.match(await p.locator('#v-tri').innerText(),/Étude de pont test/);
 assert.deepEqual((await a.state()).transfers,{});
});
test('carte commune : depuis la sélection déjà gardée, annulation met à jour la liste sans fermer la fiche',async t=>{
 const a=await app(t),p=a.page;await rubrique(p,'ao');await p.locator('#v-ao .star[data-id="1"]').click();await kept(p,1);
 await selection(p);await openCard(p,'sel',1);assert.match(await shared(p).innerText(),/Gardée|Gardé/);
 await shared(p).locator('[data-undo]').click();assert.equal((await a.state()).choices[ACTOR][1],undefined);assert.equal(await shared(p).isVisible(),true);
 await closeCard(p);assert.equal(await p.locator('#v-sel [data-card-item="1"]').count(),0);assert.match(await p.locator('#v-sel').innerText(),/Aucune offre gardée/);
 assert.deepEqual((await a.state()).transfers,{});
});
test('carte commune : les liens source restent des liens externes et ne déclenchent aucun geste',async t=>{
 const a=await app(t),p=a.page;await rubrique(p,'ao');
 await p.evaluate(()=>{window.__sourceClicks=0;document.addEventListener('click',e=>{if(e.target.closest('a[href^="https://source.invalid/"]')){window.__sourceClicks++;e.preventDefault();}},true);});
 const source=p.locator('#v-ao [data-card-item="1"] a[href="https://source.invalid/1"]').first();assert.equal(await source.getAttribute('target'),'_blank');await source.click();
 assert.equal(await shared(p).isVisible(),false);assert.equal(await a.state(),null);assert.equal(await p.evaluate(()=>__sourceClicks),1);
 await openCard(p,'ao',1);await p.screenshot({animations:'disabled',path:path.join(OUTPUT,'carte-commune-desktop.png')});
 await shared(p).locator('a[href="https://source.invalid/1"]').first().click();
 assert.equal(await shared(p).isVisible(),true);assert.equal(await a.state(),null);assert.equal(await p.evaluate(()=>__sourceClicks),2);
});
test('carte commune : erreur de stockage visible dans la fiche, puis reprise sans code',async t=>{
 const a=await app(t),p=a.page;await rubrique(p,'syn');await openCard(p,'syn',1);await p.evaluate(()=>{__triTest.blockStorage=true;});
 await shared(p).locator('[data-keep="1"]').click();await idle(p);
 assert.equal(await shared(p).isVisible(),true);assert.match(await p.locator('#opportunity-status').innerText(),/Enregistrement impossible/);assert.equal(await a.state(),null);
 assert.equal(await p.locator('#opportunity-card').getAttribute('data-item'),'1');await p.evaluate(()=>{__triTest.blockStorage=false;});
 await shared(p).locator('[data-keep="1"]').click();await kept(p,1);assert.match(await p.locator('#opportunity-status').innerText(),/Gardée/);assert.deepEqual((await a.state()).transfers,{});
});
test('carte commune : mobile 320/390, recto-verso clavier, fermeture et focus',async t=>{
 const a=await app(t,{context:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'}}),p=a.page;
 await rubrique(p,'ao');const opener=p.locator('#v-ao h3 [data-open-card="1"]');
 for(const width of [320,390]){
  await p.setViewportSize({width,height:844});await opener.focus();await p.keyboard.press('Enter');await shared(p).waitFor({state:'visible'});
  assert.equal(await p.locator('#opportunity-card').getAttribute('data-item'),'1');await p.screenshot({animations:'disabled',path:path.join(OUTPUT,`carte-commune-mobile-${width}-recto.png`)});
  await shared(p).locator('[data-flip]').press('Enter');await p.screenshot({animations:'disabled',path:path.join(OUTPUT,`carte-commune-mobile-${width}-verso.png`)});
  assert.match(await shared(p).innerText(),/Maître d’ouvrage test/);assert.equal(await shared(p).evaluate(e=>e.scrollWidth<=e.clientWidth),true,'dialogue sans débordement horizontal');
  const sizes=await shared(p).locator('[data-keep],[data-pass]').evaluateAll(bs=>bs.map(b=>({w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height})));assert.ok(sizes.every(s=>s.w>=44&&s.h>=44));
  await shared(p).locator('[data-flip]').press('Enter');await p.keyboard.press('Escape');await shared(p).waitFor({state:'hidden'});assert.equal(await opener.evaluate(e=>e===document.activeElement),true);
 }
 assert.equal(await a.state(),null);
});
test('carte commune : glissement tactile réel dans la fiche garde sans quitter la rubrique',async t=>{
 const a=await app(t,{context:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}),p=a.page;await rubrique(p,'ao');await openCard(p,'ao',1);
 const cdp=await a.context.newCDPSession(p);await p.locator('#opportunity-card').scrollIntoViewIfNeeded();const box=await p.locator('#opportunity-card').boundingBox();
 const x=box.x+Math.min(150,box.width/2),y=Math.max(90,Math.min(550,box.y+65));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(let n=1;n<=5;n++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+n*24,y:y+2}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await kept(p,1);
 assert.equal(await shared(p).isVisible(),true);assert.equal(await p.evaluate(()=>S.view),'ao');assert.deepEqual((await a.state()).transfers,{});await cdp.detach();
});
test('carte commune : actualités et concurrents ouvrent une fiche sélectionnable sans fausse échéance',async t=>{
 const a=await app(t,{extraKinds:true}),p=a.page;
 for(const [view,id] of [['actu',3],['conc',4]]){
  await rubrique(p,view);await openCard(p,view,id);const text=await shared(p).innerText();assert.doesNotMatch(text,/Date limite non renseignée|Mission à préciser/);
  await shared(p).locator('[data-flip]').click();assert.doesNotMatch(await shared(p).innerText(),/Type de mission|Date limite/);
  await shared(p).locator(`[data-keep="${id}"]`).click();await kept(p,id);await closeCard(p);
 }
 await selection(p);assert.equal(await p.locator('#v-sel [data-card-item="3"]').count(),1);assert.equal(await p.locator('#v-sel [data-card-item="4"]').count(),1);assert.deepEqual((await a.state()).transfers,{});
});
