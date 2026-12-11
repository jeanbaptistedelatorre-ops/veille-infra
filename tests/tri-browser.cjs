// Tests navigateur du tri quotidien. Aucun service distant n'est sollicité.
// PLAYWRIGHT_PATH=/chemin/node_modules/playwright node --test tests/tri-browser.cjs
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const URL=process.env.VEILLE_TEST_URL||'http://127.0.0.1:8768/?demo';
const OUTPUT=path.resolve(process.env.VEILLE_TEST_OUTPUT||path.join(__dirname,'../test-results'));
const KEY='veille-tri-v1:demo';
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});fs.mkdirSync(OUTPUT,{recursive:true})});
after(async()=>{await browser?.close()});
async function app(opts={}){
 const context=await browser.newContext({viewport:{width:1280,height:1000},...opts});
 const page=await context.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!r.url().startsWith(new globalThis.URL(URL).origin+'/')&&!r.url().startsWith('data:'))external.push(r.url())});
 await page.goto(URL);await page.locator('#tri-card').waitFor();
 return{page,context,errors,external,close:async()=>{assert.deepEqual(errors,[],'aucune erreur JavaScript');assert.deepEqual(external,[],'aucune requête externe');await context.close()}};
}
const state=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),KEY);
const idle=page=>page.waitForFunction(()=>!window.VeilleTriUI.isBusy());
const cardId=page=>page.locator('#tri-card').getAttribute('data-item');
const tri=page=>page.locator('nav button[data-v="tri"]').click();
const selection=page=>page.locator('nav button[data-v="sel"]').click();
async function clear(page){await page.evaluate(()=>localStorage.clear());await page.reload();await page.locator('#tri-card').waitFor()}
async function swipe(page,dx,dy=0,cancel=false){
 await page.locator('#tri-card').dispatchEvent('pointerdown',{pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:190,clientY:350});
 await page.locator('#tri-card').dispatchEvent('pointermove',{pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:190+dx,clientY:350+dy});
 await page.dispatchEvent('body',cancel?'pointercancel':'pointerup',{pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:190+dx,clientY:350+dy});await idle(page);
}

test('ordinateur : garder, recharger, retrouver sa sélection sans transfert automatique',async()=>{
 const a=await app();const p=a.page,id=await cardId(p);
 await p.locator('#v-tri [data-keep]').click();await idle(p);let s=await state(p);
 assert.equal(s.choices.Arnaud[id].action,'keep');assert.ok(s.selection[id]);assert.deepEqual(s.transfers,{});
 assert.notEqual(await cardId(p),id);await p.reload();assert.notEqual(await cardId(p),id);
 await selection(p);assert.equal(await p.locator(`#v-sel [data-transfer="${id}"]`).count(),1);
 assert.match(await p.locator('#v-sel').innerText(),/Ma sélection d’essai/);
 await a.close();
});
test('passer préserve la sélection d’un collègue ; passées et annulation restent personnelles',async()=>{
 const a=await app(),p=a.page;
 await p.locator('.filters summary').click();await p.locator('#q').fill('assistance à maîtrise');assert.equal(await cardId(p),'-5');
 await p.locator('#v-tri [data-pass]').click();await idle(p);let s=await state(p);assert.equal(s.choices.Arnaud['-5'].action,'pass');assert.equal(s.selection['-5'].by_name,'Ihor');
 await p.locator('[data-tri-mode="passed"]').click();assert.match(await p.locator('#v-tri').innerText(),/Toujours dans la sélection commune simulée/);
 await p.locator('[data-undo]').click();s=await state(p);assert.equal(s.choices.Arnaud['-5'],undefined);assert.equal(s.selection['-5'].by_name,'Ihor');
 await p.locator('[data-tri-mode="pending"]').click();assert.equal(await cardId(p),'-5');await a.close();
});
test('annuler Garder restaure la carte et conserve explicitement la sélection commune',async()=>{
 const a=await app(),p=a.page,id=await cardId(p);await p.locator('#v-tri [data-keep]').click();await idle(p);await p.locator('[data-undo]').click();
 assert.equal(await cardId(p),id);const s=await state(p);assert.equal(s.choices.Arnaud[id],undefined);assert.ok(s.selection[id]);assert.match(await p.locator('#tri-status').innerText(),/sélection commune simulée reste conservée/);await a.close();
});
test('rôle conservé au rechargement ; choix séparés et ancienne sélection accessible',async()=>{
 const a=await app(),p=a.page;await p.locator('#tri-person').selectOption('Thierry');const id=await cardId(p);await p.locator('#v-tri [data-keep]').click();await idle(p);await p.reload();
 assert.equal(await p.locator('#tri-person').inputValue(),'Thierry');assert.notEqual(await cardId(p),id);
 await p.locator('#tri-person').selectOption('Arnaud');assert.equal(await cardId(p),id);await selection(p);assert.match(await p.locator('#v-sel').innerText(),/Mes offres gardées · 0/);
 await p.locator('[data-selection-mode="team"]').click();assert.equal(await p.locator('#v-sel [data-transfer="-6"]').count(),1);assert.match(await p.locator('#v-sel').innerText(),/ancienne sélection de supervision routière/);await a.close();
});
test('filtres pays/secteur/recherche, aucun résultat et fin des cartes',async()=>{
 const a=await app(),p=a.page;await p.locator('.filters summary').click();await p.locator('#cty [data-c="CIV"]').click();assert.equal(await cardId(p),'-1');await p.locator('#sec').selectOption('eau');assert.equal(await p.locator('#tri-card').count(),0);assert.match(await p.locator('#v-tri').innerText(),/Aucune opportunité pour ces filtres/);
 await p.locator('#v-tri [data-clear-filters]').click();await p.locator('#q').fill('franchissements');assert.equal(await cardId(p),'-7');await p.locator('#q').fill('');
 let n=0;while(await p.locator('#tri-card').count()){await p.locator('#v-tri [data-pass]').click();await idle(p);if(++n>8)throw Error('boucle cartes')}
 assert.equal(n,5);assert.match(await p.locator('#v-tri').innerText(),/Tout est trié pour ces filtres/);await p.reload();assert.equal(await p.locator('#tri-card').count(),0);assert.match(await p.locator('#v-tri').innerText(),/5 sur 5 traitées/);await a.close();
});
test('échec d’enregistrement : la carte et les choix restent inchangés, reprise réussie',async()=>{
 const a=await app(),p=a.page,id=await cardId(p);
 await p.evaluate(()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('veille-tri-v1:'))throw new DOMException('Quota','QuotaExceededError');return window.originalSetItem.call(this,k,v)}});
 await p.locator('#v-tri [data-keep]').click();await idle(p);assert.equal(await cardId(p),id);assert.equal(await state(p),null);assert.match(await p.locator('#tri-status').innerText(),/Enregistrement impossible/);
 await p.evaluate(()=>Storage.prototype.setItem=window.originalSetItem);await p.locator('#v-tri [data-keep]').click();await idle(p);assert.equal((await state(p)).choices.Arnaud[id].action,'keep');await a.close();
});
test('transfert distinct, simulé, sans doublon et reçu figé',async()=>{
 const a=await app(),p=a.page,id=await cardId(p);await p.locator('#v-tri [data-keep]').click();await idle(p);await selection(p);assert.deepEqual((await state(p)).transfers,{});
 await p.locator(`#v-sel [data-transfer="${id}"]`).click();assert.match(await p.locator('#tri-dialog').innerText(),/aucune ligne SharePoint réelle n’est créée/);assert.deepEqual((await state(p)).transfers,{});
 await p.locator('[data-confirm-transfer]').click();const receipt=(await state(p)).transfers[id];assert.equal(receipt.simulated,true);assert.equal(await p.locator('[data-confirm-transfer]').count(),0);
 await p.locator('#tri-close').click();await p.evaluate(id=>{S.items.find(x=>String(x.id)===id).deadline='2027-02-10';render()},id);
 await p.locator(`#v-sel [data-transfer="${id}"]`).click();assert.ok((await p.locator('#tri-dialog').innerText()).includes('19 décembre 2026'));assert.deepEqual((await state(p)).transfers[id],receipt);await p.locator('#tri-close').click();await a.close();
});
test('report constaté repropose une carte ; résumé/score/date de découverte seuls ne le font pas',async()=>{
 const a=await app(),p=a.page,id=await cardId(p);await p.locator('#v-tri [data-pass]').click();await idle(p);
 await p.evaluate(id=>{const i=S.items.find(x=>String(x.id)===id);i.summary='Texte reformulé';i.score=1;i.d='2026-12-12';render()},id);assert.notEqual(await cardId(p),id);
 await p.evaluate(id=>{S.items.find(x=>String(x.id)===id).deadline='2027-01-10';render()},id);assert.equal(await cardId(p),id);const txt=await p.locator('.tri-change').innerText();assert.match(txt,/2026-12-19 → 2027-01-10/);await a.close();
});
test('retourner la carte au clavier affiche les détails sans trier',async()=>{
 const a=await app(),p=a.page;await p.locator('#tri-card [data-flip]').focus();await p.keyboard.press('Enter');
 assert.equal(await p.locator('#tri-card').evaluate(e=>e.classList.contains('is-flipped')),true);assert.match(await p.locator('#tri-card').innerText(),/Maître d’ouvrage/);assert.match(await p.locator('#tri-card').innerText(),/aucune source réelle/);assert.equal(await state(p),null);
 await p.locator('#tri-card [data-flip]').press('Enter');assert.equal(await p.locator('#tri-card').evaluate(e=>e.classList.contains('is-flipped')),false);assert.equal(await p.locator('#tri-card [data-flip]').evaluate(e=>e===document.activeElement),true);await a.close();
});
test('téléphone : gestes horizontaux, lecture verticale et annulation du toucher',async()=>{
 const a=await app({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=a.page;const id=await cardId(p);
 await swipe(p,10,130);assert.equal(await cardId(p),id);assert.equal(await state(p),null);
 await swipe(p,130,0,true);assert.equal(await cardId(p),id);assert.equal(await state(p),null);
 await swipe(p,130);assert.equal((await state(p)).choices.Arnaud[id].action,'keep');const next=await cardId(p);await swipe(p,-130);assert.equal((await state(p)).choices.Arnaud[next].action,'pass');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await a.close();
});
test('captures ordinateur et téléphone, boutons tactiles et autonomie réseau',async()=>{
 const a=await app(),p=a.page;await p.screenshot({path:path.join(OUTPUT,'tri-desktop.png'),fullPage:true});
 await p.setViewportSize({width:390,height:844});await p.screenshot({path:path.join(OUTPUT,'tri-mobile.png'),fullPage:true});
 const sizes=await p.locator('.tri-actions button').evaluateAll(bs=>bs.map(b=>({width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height})));assert.ok(sizes.every(s=>s.width>=44&&s.height>=44));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await p.setViewportSize({width:320,height:740});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await p.screenshot({path:path.join(OUTPUT,'tri-mobile-320.png'),fullPage:true});await a.close();
});

test('téléphone : glissement tactile réel CDP et défilement vertical',async()=>{
 const a=await app({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=a.page;
 const cdp=await a.context.newCDPSession(p);
 await p.locator('#tri-card').scrollIntoViewIfNeeded();
 const box=await p.locator('#tri-card').boundingBox(),x=180,y=Math.max(140,Math.min(680,box.y+35));
 const touch=async(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const initial=await cardId(p);
 await touch('touchStart',[{x,y}]);
 for(let n=1;n<=5;n++)await touch('touchMove',[{x:x+n*24,y:y+2}]);
 await touch('touchEnd',[]);
 await p.waitForFunction(id=>JSON.parse(localStorage.getItem('veille-tri-v1:demo')||'null')?.choices?.Arnaud?.[id]?.action==='keep',initial);
 await idle(p);assert.notEqual(await cardId(p),initial);
 const next=await cardId(p),before=await state(p);
 await p.locator('#tri-card').scrollIntoViewIfNeeded();
 const b2=await p.locator('#tri-card').boundingBox(),y2=Math.max(140,Math.min(600,b2.y+35));
 await touch('touchStart',[{x:180,y:y2}]);
 for(let n=1;n<=5;n++)await touch('touchMove',[{x:182,y:y2+n*25}]);
 await touch('touchEnd',[]);
 assert.equal(await cardId(p),next);assert.deepEqual(await state(p),before);
 await cdp.detach();await a.close();
});
