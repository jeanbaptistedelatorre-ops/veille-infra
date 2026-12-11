// Parcours de l'application publique avec Supabase simulé : aucun compte ni secret.
// Lancer le serveur local, puis PLAYWRIGHT_PATH=/chemin/playwright node --test tests/tri-public.cjs.
// VEILLE_TEST_URL et CHROME_PATH peuvent préciser le serveur et l'exécutable du navigateur.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {snapshot}=require('../tri-core.js');
const BASE=process.env.VEILLE_TEST_URL||'http://127.0.0.1:8769/';
const KEY='veille-tri-v1:device';
const ACTOR='Cet appareil';
const ROOT=path.resolve(__dirname,'..');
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
 const context=await browser.newContext({serviceWorkers:'block'}),remote=[],errors=[];
 t.after(async()=>{await context.close();assert.deepEqual(remote,[],'aucune requête distante, même interceptée');assert.deepEqual(errors,[],'aucune erreur JavaScript');});
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==new URL(BASE).origin){remote.push(url.href);return route.abort();}
  if(url.pathname.endsWith('/index.html')||url.pathname===new URL(BASE).pathname)return route.fulfill({status:200,contentType:'text/html',body:html});
  return route.continue();
 });
 await context.addInitScript(({options,KEY,oldItem})=>{
  if(options.storage!==undefined&&localStorage.getItem(KEY)===null)localStorage.setItem(KEY,options.storage);
  if(options.code)localStorage.setItem('veille-team-code',options.code);
  if(options.name)localStorage.setItem('veille-team-name',options.name);
  const state=window.__triTest={
   calls:[],failRpc:false,blockStorage:false,delayRpc:false,pendingRpc:0,release:()=>{},failSelectionAfterWrite:false,delayItems:false,pendingItems:0,releaseItems:()=>{},
   items:[
    {id:1,d:'2026-12-11',kind:'ao',title:'Étude de pont test',countries:['CIV'],sectors:['transport'],mission_type:'Études',deadline:'2027-01-11',source:'Source test',url:'https://source.invalid/1'},
    {id:2,d:'2026-12-10',kind:'ao',title:'AMO déjà gardée par collègue',countries:['CMR'],sectors:['ingenierie'],deadline:'2027-01-20',source:'Source test',url:'https://source.invalid/2'},oldItem],
   selection:JSON.parse(sessionStorage.getItem('tri-test-shared')||'null')||[{item_id:2,by_name:'Collègue test',created_at:'2026-12-10T10:00:00Z'}]
  };
  const originalSet=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){if(state.blockStorage&&key.startsWith('veille-tri-v1:'))throw new DOMException('Quota test','QuotaExceededError');return originalSet.call(this,key,value);};
  const sb={
   auth:{async signOut(){return{error:null};}},
   async rpc(name,args){
    state.calls.push({type:'rpc',name,args});
    if(name==='check_team_code')return{data:args.p_code==='VALID-TEST',error:null};
    if(name!=='toggle_selection')throw new Error('RPC inattendue : '+name);
    if(state.delayRpc){state.pendingRpc++;await new Promise(resolve=>{state.release=()=>{state.pendingRpc--;resolve();};});}
    if(state.failRpc)return{error:{message:'Échec simulé',code:'TEST_FAILURE'}};
    if(args.p_code!=='VALID-TEST')return{error:{message:'Code incorrect',code:'TEST_CODE'}};
    if(args.p_on&&!state.selection.some(x=>x.item_id===args.p_item))state.selection.push({item_id:args.p_item,by_name:args.p_by||null,created_at:new Date().toISOString()});
    if(!args.p_on)state.selection=state.selection.filter(x=>x.item_id!==args.p_item);
    sessionStorage.setItem('tri-test-shared',JSON.stringify(state.selection));
    if(state.failSelectionAfterWrite)state.selectionReadFails=true;
    return{data:args.p_on,error:null};
   },
   from(table){
    let start=0,end=Infinity,ids=null,filtered=false;
    const query={select(){return query;},order(){return query;},or(){filtered=true;return query;},limit(n){end=n-1;return query;},range(a,b){start=a;end=b;return query;},in(field,values){ids=values;return query;},
     then(resolve,reject){
      state.calls.push({type:'query',table,ids,filtered,start,end:Number.isFinite(end)?end:null});
      if(table==='selection'&&state.selectionReadFails)return Promise.resolve({data:null,error:{message:'Lecture sélection indisponible',code:'TEST_READ'}}).then(resolve,reject);
      let rows=table==='items'?state.items:table==='selection'?state.selection:[];
      if(ids)rows=rows.filter(row=>ids.includes(row.id));if(filtered)rows=rows.filter(row=>!row.old);
      const result={data:JSON.parse(JSON.stringify(rows.slice(start,end+1))),error:null};
      if(table==='items'&&filtered&&state.delayItems){state.pendingItems++;return new Promise(done=>{state.releaseItems=()=>{state.pendingItems--;state.delayItems=false;done(result);};}).then(resolve,reject);}
      return Promise.resolve(result).then(resolve,reject);
     }};return query;
   }
  };
  window.VEILLE_CONFIG={url:'https://supabase.invalid',key:'stub-only'};window.supabase={createClient:()=>sb};
 },{options,KEY,oldItem});
 const page=await context.newPage();page.setDefaultTimeout(6000);page.on('pageerror',e=>errors.push(e.message));
 await page.goto(BASE,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof S!=='undefined'&&S.items.length===2&&window.VeilleTriUI&&!S.loading);
 await page.locator('nav [data-v="tri"]').click();
 return{page,context,state:()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),KEY),
  mutations:()=>page.evaluate(()=>__triTest.calls.filter(c=>c.type==='rpc'&&c.name==='toggle_selection')),
  rpc:()=>page.evaluate(()=>__triTest.calls.filter(c=>c.type==='rpc'))};
}
async function submitCode(page,code='VALID-TEST',name='Directeur test'){
 await page.locator('#dcode').waitFor({state:'visible'});await page.locator('#tname').fill(name);await page.locator('#tcode').fill(code);await page.locator('#f-team button[type="submit"]').click();
}
const waitSaved=page=>page.waitForFunction(()=>document.querySelector('#tri-status').textContent.includes('Gardée dans vos choix'));
const waitUnlocked=page=>page.waitForFunction(()=>!document.querySelector('#tri-person').disabled);

test('public : premier Garder demande le code équipe, ajoute sans transfert et persiste après rechargement',async t=>{
 const a=await app(t);await a.page.locator('#v-tri [data-keep="1"]').click();assert.equal((await a.mutations()).length,0);
 await submitCode(a.page);await waitSaved(a.page);
 assert.deepEqual((await a.mutations()).map(c=>c.args),[{p_item:1,p_on:true,p_code:'VALID-TEST',p_by:'Directeur test'}]);
 assert.equal((await a.state()).choices[ACTOR][1].action,'keep');assert.deepEqual((await a.state()).transfers,{});
 await a.page.reload({waitUntil:'networkidle'});await a.page.locator('nav [data-v="sel"]').click();assert.match(await a.page.locator('#v-sel').innerText(),/Étude de pont test/);
 assert.equal((await a.state()).choices[ACTOR][1].action,'keep');
});
test('public : Passer protège la sélection du collègue et ne sollicite aucun code',async t=>{
 const a=await app(t);await a.page.locator('#q').fill('AMO');await a.page.locator('#v-tri [data-pass="2"]').click();
 assert.equal((await a.state()).choices[ACTOR][2].action,'pass');assert.deepEqual(await a.rpc(),[]);
 assert.deepEqual(await a.page.evaluate(()=>__triTest.selection),[{item_id:2,by_name:'Collègue test',created_at:'2026-12-10T10:00:00Z'}]);
});
test('public : prénom déclaré avec le code ne remplace pas les choix déjà passés sur cet appareil',async t=>{
 const a=await app(t);await a.page.locator('#v-tri [data-pass="1"]').click();await a.page.locator('#v-tri [data-keep="2"]').click();
 await submitCode(a.page,'VALID-TEST','Nouveau prénom');await waitSaved(a.page);
 const saved=await a.state();assert.deepEqual(Object.keys(saved.choices),[ACTOR]);assert.equal(saved.choices[ACTOR][1].action,'pass');assert.equal(saved.choices[ACTOR][2].action,'keep');
 assert.equal(await a.page.evaluate(()=>__triTest.selection[0].by_name),'Collègue test');
});
for(const how of ['Annuler','Échap'])test(`public : ${how} ferme le dialogue de code sans consommer la carte ni bloquer le tri`,async t=>{
 const a=await app(t);await a.page.locator('#v-tri [data-keep="1"]').click();await a.page.locator('#dcode').waitFor({state:'visible'});
 if(how==='Annuler')await a.page.locator('#tcancel').click();else await a.page.keyboard.press('Escape');
 await a.page.locator('#dcode').waitFor({state:'hidden'});await waitUnlocked(a.page);
 assert.equal(await a.page.locator('#tri-card').getAttribute('data-item'),'1');assert.equal((await a.state())?.choices?.[ACTOR]?.[1],undefined);assert.deepEqual(await a.mutations(),[]);
 await a.page.locator('#v-tri [data-pass="1"]').click();assert.equal((await a.state()).choices[ACTOR][1].action,'pass');
});
test('public : code refusé puis correction, aucune sélection avant validation',async t=>{
 const a=await app(t);await a.page.locator('#v-tri [data-keep="1"]').click();await submitCode(a.page,'WRONG-TEST');
 await a.page.waitForFunction(()=>/incorrect/i.test(document.querySelector('#tmsg').textContent));assert.deepEqual(await a.mutations(),[]);
 assert.equal((await a.state())?.choices?.[ACTOR]?.[1],undefined);
 await submitCode(a.page);await waitSaved(a.page);assert.equal((await a.mutations()).length,1);
});
test('public : erreur RPC garde la carte, puis permet une reprise sans doublon',async t=>{
 const a=await app(t,{code:'VALID-TEST',name:'Directeur test'});await a.page.evaluate(()=>{__triTest.failRpc=true;});
 await a.page.locator('#v-tri [data-keep="1"]').click();await a.page.waitForFunction(()=>document.querySelector('#tri-status').classList.contains('error'));await waitUnlocked(a.page);
 assert.equal(await a.page.locator('#tri-card').getAttribute('data-item'),'1');assert.equal((await a.state())?.choices?.[ACTOR]?.[1],undefined);
 await a.page.evaluate(()=>{__triTest.failRpc=false;});await a.page.locator('#v-tri [data-keep="1"]').click();await waitSaved(a.page);
 assert.equal(await a.page.evaluate(()=>__triTest.selection.filter(x=>x.item_id===1).length),1);
});
test('public : stockage refusé bloque le code et toute RPC de sélection',async t=>{
 const a=await app(t);await a.page.evaluate(()=>{__triTest.blockStorage=true;});await a.page.locator('#v-tri [data-keep="1"]').click();
 await a.page.waitForFunction(()=>document.querySelector('#tri-status').classList.contains('error'));assert.deepEqual(await a.rpc(),[]);
 assert.equal(await a.page.locator('#tri-card').getAttribute('data-item'),'1');assert.equal(await a.state(),null);
});
test('public : stockage corrompu préservé, lecture des appels d’offres toujours possible',async t=>{
 const a=await app(t,{storage:'{corrompu'});await a.page.locator('nav [data-v="ao"]').click();assert.match(await a.page.locator('#v-ao').innerText(),/Étude de pont test/);
 assert.equal(await a.page.evaluate(key=>localStorage.getItem(key),KEY),'{corrompu');assert.deepEqual(await a.rpc(),[]);
});
test('public : ancien choix personnel retrouvé hors fenêtre de collecte',async t=>{
 const storage=JSON.stringify({version:1,choices:{[ACTOR]:{9:{action:'keep',snapshot:snapshot(oldItem),at:'2026-08-01T12:00:00Z'}}},selection:{},transfers:{},undo:{}});
 const a=await app(t,{storage});await a.page.locator('nav [data-v="sel"]').click();assert.match(await a.page.locator('#v-sel').innerText(),/Ancienne étude conservée/);
 assert.equal(await a.page.evaluate(()=>__triTest.calls.some(c=>c.type==='query'&&c.table==='items'&&c.ids?.includes(9))),true);
});
test('public : transfert d’une sélection de collègue reste une simulation séparée sans choix personnel',async t=>{
 const a=await app(t);await a.page.locator('nav [data-v="sel"]').click();await a.page.locator('[data-selection-mode="team"]').click();await a.page.locator('[data-transfer="2"]').click();
 assert.equal((await a.state())?.transfers?.[2],undefined);await a.page.locator('[data-confirm-transfer="2"]').click();
 assert.match(await a.page.locator('#tri-dialog-body').innerText(),/Transfert simulé conservé/);const saved=await a.state();assert.equal(saved.transfers[2].simulated,true);
 assert.equal(saved.choices[ACTOR]?.[2],undefined);assert.deepEqual(saved.selection,{});assert.deepEqual(await a.rpc(),[]);
});
test('public : annulation et double action neutralisées pendant l’enregistrement',async t=>{
 const a=await app(t,{code:'VALID-TEST',name:'Directeur test'});await a.page.locator('#v-tri [data-pass="1"]').click();
 await a.page.evaluate(()=>{__triTest.delayRpc=true;});await a.page.locator('#v-tri [data-keep="2"]').click();await a.page.waitForFunction(()=>__triTest.pendingRpc===1);
 assert.equal(await a.page.locator('[data-undo]').isDisabled(),true);
 await a.page.evaluate(()=>{document.querySelector('[data-undo]').dispatchEvent(new MouseEvent('click',{bubbles:true}));document.querySelector('[data-keep="2"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));});
 assert.equal((await a.state()).choices[ACTOR][1].action,'pass');assert.equal((await a.mutations()).length,1);
 await a.page.evaluate(()=>__triTest.release());await waitSaved(a.page);assert.equal((await a.state()).choices[ACTOR][2].action,'keep');
});
test('public : succès collectif mais relecture échouée ne confirme pas le choix personnel',async t=>{
 const a=await app(t,{code:'VALID-TEST',name:'Directeur test'});await a.page.evaluate(()=>{__triTest.failSelectionAfterWrite=true;});
 await a.page.locator('#v-tri [data-keep="1"]').click();await a.page.waitForFunction(()=>document.querySelector('#tri-status').classList.contains('error'));await waitUnlocked(a.page);
 assert.equal(await a.page.evaluate(()=>__triTest.selection.some(x=>x.item_id===1)),true);assert.equal((await a.state())?.choices?.[ACTOR]?.[1],undefined);
 assert.equal(await a.page.locator('#tri-card').getAttribute('data-item'),'1');assert.match(await a.page.locator('#tri-status').innerText(),/sélection commune|collecti/i);
});


test('public : actualisation terminée pendant le dialogue puis la RPC ne réactive pas Actualiser avant la fin du geste',async t=>{
 const a=await app(t),p=a.page;
 await p.evaluate(()=>{__triTest.delayItems=true;__triTest.delayRpc=true;window.__loadFinished=false;load(true).then(()=>{window.__loadFinished=true;});});
 await p.waitForFunction(()=>__triTest.pendingItems===1);assert.equal(await p.locator('#refresh').isDisabled(),true);
 await p.locator('#v-tri [data-keep="1"]').click();await p.locator('#dcode').waitFor({state:'visible'});
 await p.evaluate(()=>__triTest.releaseItems());await p.waitForFunction(()=>window.__loadFinished&&!S.loading);
 assert.equal(await p.locator('#refresh').isDisabled(),true,'dialogue de code toujours en cours');
 await submitCode(p);await p.waitForFunction(()=>__triTest.pendingRpc===1);
 assert.equal(await p.locator('#refresh').isDisabled(),true,'ajout collectif encore en cours');
 await p.evaluate(()=>__triTest.release());await waitSaved(p);await waitUnlocked(p);
 assert.equal(await p.locator('#refresh').isEnabled(),true);assert.equal((await a.state()).choices[ACTOR][1].action,'keep');
});
test('public : Garder invalide une ancienne actualisation et réactive Actualiser sans perdre la sélection',async t=>{
 const a=await app(t,{code:'VALID-TEST',name:'Directeur test'}),p=a.page;
 await p.evaluate(()=>{__triTest.delayItems=true;window.__loadFinished=false;load(true).then(()=>{window.__loadFinished=true;});});
 await p.waitForFunction(()=>__triTest.pendingItems===1);assert.equal(await p.locator('#refresh').isDisabled(),true);
 await p.locator('#v-tri [data-keep="1"]').click();await waitSaved(p);await waitUnlocked(p);
 assert.equal(await p.locator('#refresh').isEnabled(),true,'ancien load invalidé');
 assert.equal(await p.evaluate(()=>S.sel.has(1)),true);
 await p.evaluate(()=>__triTest.releaseItems());await p.waitForFunction(()=>window.__loadFinished);
 assert.equal(await p.locator('#refresh').isEnabled(),true);assert.equal(await p.evaluate(()=>S.sel.has(1)),true);
 assert.equal((await a.state()).choices[ACTOR][1].action,'keep');assert.equal((await a.mutations()).length,1);
});
