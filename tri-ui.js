/* Tri quotidien intégré aux données, filtres et sélection de l'application.
 * Choix personnels : sur cet appareil, profil stable de cet appareil, sans identité vérifiée.
 * POC : aucun appel de sélection à Supabase, aucun code. Choix conservés sur ce navigateur.
 * Transfert : simulation explicite, distincte et sans requête SharePoint.
 */
(() => {
 'use strict';
 const T={store:null,scope:null,actor:'Arnaud',mode:'pending',selectionMode:'mine',busy:false,message:'',error:false,focused:null,flipped:null,opportunity:null};
 const actors=['Arnaud','Jean-Baptiste','Ihor','Thierry'];
 try{const saved=localStorage.getItem('veille-tri-demo-actor');if(actors.includes(saved))T.actor=saved}catch{}
 const choice=id=>T.cached?.choices[actor()]?.[id]||null;
 const changes=i=>window.VeilleTri.differences(i,choice(i.id));
 const pending=i=>!choice(i.id)||changes(i).length>0;
 const allItems=()=>[...new Map([...S.items,...(S.extra||[])].map(i=>[i.id,i])).values()];
 const itemById=id=>allItems().find(i=>i.id===id);
 const actor=()=>S.demo?T.actor:'Cet appareil';
 const scope=()=>S.demo?'demo':'device';
 const seed=()=>S.demo?[{item_id:-5,by_name:'Ihor',created_at:'2026-12-10T10:00:00Z'},{item_id:-6,by_name:'Jean-Baptiste',created_at:'2026-09-12T10:00:00Z'}]:[];
 function store(){
  if(!T.store||T.scope!==scope()){
   T.scope=scope();T.store=window.VeilleTri.createStore({storage:localStorage,key:'veille-tri-v1:'+T.scope,actor:actor(),seedSelection:seed()});
  }
  T.store.setActor(actor());return T.store;
 }
 function status(message,error=false){T.message=message;T.error=error;for(const id of ['tri-status','opportunity-status']){const el=$('#'+id);if(el){el.textContent=message;el.className=(id==='tri-status'?'tri-status':'opportunity-status')+(error?' error':'')}}}
 function errorText(e){return 'Enregistrement impossible. Votre choix précédent est conservé. Vérifiez le stockage du navigateur ou la connexion, puis réessayez.'}
 function goto(view){S.view=view;document.querySelectorAll('nav.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===view?'page':'false'));document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='v-'+view);render();window.scrollTo(0,0)}
 function beforeRender(){
  if(S.demo)pinDemo();
  try{T.cached=store().read();S.sel=S.demo?new Map(Object.values(T.cached.selection).map(x=>[x.item_id,x])):new Map(Object.entries(T.cached.choices[actor()]||{}).filter(([,c])=>c.action==='keep').map(([id,c])=>[Number(id),{item_id:Number(id),created_at:c.at}]));}
  catch(e){T.cached=null;status('Choix personnels indisponibles : '+e.message,true)}
 }
 let pinned=false;
 function pinDemo(){
  if(pinned)return;pinned=true;
  // Fixtures datées, stables entre deux jours : jamais de faux report d'échéance.
  DEMO.items.forEach(i=>{i.d='2026-12-11';if(i.id===-1){i.deadline='2026-12-19';i.mission_type='Supervision de travaux'}if(i.id===-2){i.deadline='2027-01-04';i.mission_type='Étude de faisabilité'}});
  DEMO.items.push(
   {id:-5,d:'2026-12-10',kind:'ao',stage:'AMI',title:'Exemple fictif : assistance à maîtrise d’ouvrage d’un programme public',countries:['CMR'],sectors:['ingenierie'],mission_type:'Assistance à maîtrise d’ouvrage',buyer:'Autorité publique (exemple)',funder:'Bailleur (exemple)',deadline:'2026-12-28',summary:'Appui à la préparation technique et contractuelle de plusieurs équipements publics.',why:'L’AMO et la gestion contractuelle correspondent aux compétences du groupe.',source:'Scénario fictif',url:'#',score:4},
   {id:-6,d:'2026-09-11',kind:'ao',stage:'AMI',title:'Exemple fictif : ancienne sélection de supervision routière',countries:['RWA'],sectors:['transport'],mission_type:'Supervision',deadline:'2026-12-07',summary:'Cette offre conservée illustre une sélection antérieure à la fenêtre de 45 jours.',why:'La présélection reste consultable malgré la date de découverte et l’échéance passée.',source:'Scénario fictif',url:'#',score:4},
   {id:-7,d:'2026-12-11',kind:'ao',stage:'AMI',title:'Exemple fictif : études de franchissements',countries:['GIN'],sectors:['transport'],mission_type:'Études techniques',deadline:null,summary:'Études de plusieurs ouvrages et de leurs accès. La date limite n’est pas encore renseignée.',why:'Les ouvrages d’art et les études routières font partie des métiers du groupe.',source:'Scénario fictif',url:'#',score:4}
  );S.items=DEMO.items;
 }
 function star(i){
  if(i.id==null)return '';
  let kept=false;try{kept=choice(i.id)?.action==='keep'}catch{}
  return `<button class="star" data-id="${esc(i.id)}" type="button" aria-pressed="${kept}" ${T.busy?'disabled':''} title="Garder pour cet essai sur cet appareil"><b>${kept?'★':'☆'}</b>${kept?'Gardé par vous':'Garder'}</button>`;
 }
 function footer(i){
  if(i.id==null)return '';
  let chosen=choice(i.id);
  return `<div class="tri-foot"><button class="tri-link" type="button" data-open-card="${esc(i.id)}">Ouvrir la carte</button>${i.kind==='ao'&&S.sel.has(i.id)?`<button class="btn" type="button" data-transfer="${esc(i.id)}">Transférer au Go/No-Go</button><span class="selby">Simulation locale</span>`:''}${chosen?`<span class="tri-personal">Mon choix : ${chosen.action==='keep'?'gardée':'passée'}</span>`:''}</div>`;
 }
 function changed(i){
  const delta=changes(i);if(!delta.length)return '';
  const val=v=>Array.isArray(v)?v.map(x=>CTY[x]||x).join(', '):String(v||'Non renseigné');
  return `<div class="tri-change"><b>Modifiée depuis votre dernier choix</b><ul>${delta.map(c=>`<li>${esc(c.label||c.field)} : ${esc(val(c.before))} → ${esc(val(c.after))}</li>`).join('')}</ul></div>`;
 }
 function due(i){if(!i.deadline)return 'Date limite non renseignée';const n=daysTo(i.deadline);return `${fmt(i.deadline,{day:'numeric',month:'long',year:'numeric'})} · ${n<0?'date passée':n===0?'aujourd’hui':n+' jours restants'}`}
 function facts(i){return `<dl class="tri-facts">${[['Type de mission',i.mission_type||i.mission||'Non précisé'],['Date limite',due(i)],['Maître d’ouvrage',i.buyer||'Non renseigné'],['Bailleur',i.funder||'Non renseigné']].map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`}
 function sourceLink(i){return /^https?:\/\//i.test(i.url||'')?`<a href="${esc(safeUrl(i.url))}" target="_blank" rel="noopener noreferrer">Ouvrir la source ↗</a>`:`<span class="selby">${S.demo?'Scénario fictif · aucune source réelle':'Lien source non renseigné'}</span>`}
 const short=(value,n)=>{const text=value||'';return text.length>n?text.slice(0,n-1).trimEnd()+'…':text};
 function triCard(i,{dialog=false}={}){
  const back=dialog?T.opportunity?.flipped:T.flipped===i.id,cardId=dialog?'opportunity-card':'tri-card',titleId=dialog?'opportunity-title':'tri-title';
  const kind={actu:'Actualité',concurrent:'Concurrents et partenaires',contexte:'Contexte pays'}[i.kind]||'';
  const meta=`<div class="meta tri-kicker">${ctyTags(i.countries)}${i.stage||kind?`<span class="tag st">${esc(i.stage||kind)}</span>`:''}${S.demo&&S.sel.has(i.id)?'<span class="tag">Sélection commune simulée</span>':''}</div>`;
  const timing=i.kind==='ao'?`<div class="tri-deadline">${esc(due(i))}</div><p class="tri-mission">${esc(i.mission_type||i.mission||'Mission à préciser')}</p>`:`<p class="tri-mission">${i.published_at||i.d?'Publié le '+esc(fmt(i.published_at||i.d,{day:'numeric',month:'long',year:'numeric'})):''}</p>`;
  const front=`${timing}<p class="tri-summary">${esc(short(i.summary||'Résumé non disponible.',180))}</p><div class="tri-interest"><strong>${i.kind==='ao'?'Pourquoi regarder cette offre':'Pourquoi suivre cette information'}</strong><p>${esc(short(i.why||'Intérêt à qualifier.',130))}</p></div>`;
  const metadata=i.kind==='ao'?facts(i):`<dl class="tri-facts">${[['Source',i.source],['Maître d’ouvrage',i.buyer],['Bailleur',i.funder]].filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const references=[['Référence',i.reference],['Budget',i.budget]].filter(([,v])=>i.kind==='ao'||v);
  const details=`${metadata}<p class="tri-summary">${esc(i.summary||'Résumé non disponible.')}</p><div class="tri-interest"><strong>Intérêt possible pour INFRAS</strong><p>${esc(i.why||'Intérêt à qualifier.')}</p></div>${references.length?`<dl class="tri-facts">${references.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v||'Non renseigné')}</dd></div>`).join('')}</dl>`:''}<div class="tri-sources">${(i.links||[]).filter(l=>/^https?:\/\//i.test(l.u||'')).map(l=>`<p><a href="${esc(safeUrl(l.u))}" target="_blank" rel="noopener noreferrer">${esc(l.s||'Document source')}</a></p>`).join('')}</div>`;
  return `<div class="tri-scene"><article class="card tri-card${back?' is-flipped':''}" id="${cardId}" data-opportunity-card data-item="${esc(i.id)}" aria-labelledby="${titleId}"><span class="tri-swipe-label" data-swipe="pass" aria-hidden="true">Passer</span><span class="tri-swipe-label" data-swipe="keep" aria-hidden="true">Garder</span><div class="tri-face ${back?'tri-back':'tri-front'}">${meta}<h3 id="${titleId}" tabindex="-1">${esc(i.title)}</h3>${changed(i)}${back?details:front}<div class="tri-foot"><button class="tri-link tri-flip" data-flip="${esc(i.id)}" aria-pressed="${back}" aria-label="${back?'Retour à la carte':'Retourner la carte pour lire les détails'}" type="button">${back?'↶ Retour à la carte':'↻ Retourner la carte'}</button>${sourceLink(i)}</div></div></article></div>`;
 }
 function flip(id,opener){
  if(T.busy)return;
  const inDialog=Boolean(opener?.closest('#opportunity-dialog'));
  if(inDialog&&T.opportunity)T.opportunity.flipped=!T.opportunity.flipped;else T.flipped=T.flipped===id?null:id;
  if(inDialog)renderOpportunity();else render();
  const c=$(inDialog?'#opportunity-card':'#tri-card');c?.classList.add('tri-turn');c?.querySelector('[data-flip]')?.focus({preventScroll:true});
 }
 function renderOpportunity(){
  const state=T.opportunity;if(!state)return;
  const i=itemById(state.id)||state.item,selected=choice(i.id),last=T.cached?.undo[actor()];
  const active=document.activeElement,attr=['data-keep','data-pass','data-undo','data-flip'].find(a=>active?.hasAttribute?.(a));
  const focusedInDialog=Boolean(active?.closest?.('#opportunity-dialog'));
  const scroll=opportunityModal.scrollTop;
  const feedback=`<div class="opportunity-feedback"><p class="opportunity-status${T.error?' error':''}" id="opportunity-status" role="status" aria-live="polite" tabindex="-1">${esc(T.message)}</p><button class="tri-link" type="button" data-undo ${!last||Number(last.item_id)!==i.id||T.busy?'disabled':''}>↶ Annuler ce choix</button></div>`;
  const actions=`<div class="opportunity-actions tri-actions"><button class="btn ghost" type="button" data-pass="${i.id}" aria-pressed="${selected?.action==='pass'}" ${T.busy?'disabled':''}>${selected?.action==='pass'?'← Passée':'← Passer'}</button><button class="btn" type="button" data-keep="${i.id}" aria-pressed="${selected?.action==='keep'}" ${T.busy?'disabled':''}>${selected?.action==='keep'?'★ Gardée':'Garder →'}</button></div>`;
  $('#opportunity-dialog-body').innerHTML=`<p class="opportunity-choice" data-choice-state="${selected?.action||'pending'}">${selected?.action==='keep'?'★ Gardée dans ma sélection d’essai':selected?.action==='pass'?'Passée pour moi · ce n’est pas un NoGo':'À examiner'}</p>${triCard(i,{dialog:true})}${feedback}${actions}`;
  opportunityModal.scrollTop=scroll;
  if(focusedInDialog&&attr)$('#opportunity-dialog-body').querySelector('['+attr+']')?.focus({preventScroll:true});
 }
 function openOpportunity(id,opener){
  const i=itemById(id);if(!i||T.busy)return;
  T.opportunity={id,item:i,flipped:false,opener,view:S.view,x:window.scrollX,y:window.scrollY,openerClass:opener?.classList.contains('card-title')?'card-title':'tri-link'};
  T.message='';T.error=false;renderOpportunity();
  opportunityModal.showModal();document.documentElement.classList.add('opportunity-open');opportunityModal.scrollTop=0;$('#opportunity-close').focus({preventScroll:true});
 }
 function closeOpportunity(){
  const state=T.opportunity;T.opportunity=null;document.documentElement.classList.remove('opportunity-open');if(!state)return;
  const original=state.opener?.isConnected?state.opener:document.querySelector(`#v-${state.view} .${state.openerClass}[data-open-card="${state.id}"]`)||document.querySelector(`#v-${state.view} [data-card-item="${state.id}"] [data-open-card]`)||document.querySelector(`nav [data-v="${state.view}"]`);
  original?.focus({preventScroll:true});window.scrollTo(state.x,state.y);
 }
 function personal(){if(!T.cached)store().read();return T.cached?.choices[actor()]||{}}
 function renderTri(){
  const offers=allItems().filter(i=>i.kind==='ao'&&pass(i));
  const queuePending=offers.filter(i=>pending(i)).sort((a,b)=>(b.d||'').localeCompare(a.d||'')||(a.deadline||'9999').localeCompare(b.deadline||'9999')||a.id-b.id);
  const passed=offers.filter(i=>choice(i.id)?.action==='pass');
  const queue=T.mode==='passed'?passed:queuePending;
  const i=queue[0],done=offers.length-queuePending.length;
  if(!T.cached)store().read();
  const undo=T.cached?.undo[actor()];
  $('#v-tri').innerHTML=`<div class="tri-intro"><div class="tri-top"><h2 class="h2">${T.mode==='passed'?'Mes opportunités passées':'À trier'}</h2><button class="tri-link" data-undo type="button" ${!undo||T.busy?'disabled':''}>↶ Annuler le dernier geste</button></div><p class="sub">Un premier choix de veille. « Passer » n’est pas un NoGo.</p><div class="tri-tabs"><button data-tri-mode="pending" aria-pressed="${T.mode==='pending'}">À examiner · ${queuePending.length}</button><button data-tri-mode="passed" aria-pressed="${T.mode==='passed'}">Passées · ${passed.length}</button><button data-goto="sel">Ma sélection</button></div><div aria-live="polite">${done} sur ${offers.length} traitées pour ces filtres · ${queuePending.length} à examiner</div><progress class="tri-progress" max="${offers.length||1}" value="${done}" aria-label="Progression du tri"></progress></div>${T.mode==='passed'? (queue.length?queue.map(x=>`<div class="card">${ctyTags(x.countries)}<h3>${esc(x.title)}</h3>${changed(x)}<p class="selby">Passée le ${esc(new Date(choice(x.id).at).toLocaleDateString('fr-FR'))}</p><button class="btn" data-keep="${x.id}">Garder</button> <button class="tri-link" data-open-card="${x.id}">Ouvrir la carte</button>${S.demo&&S.sel.has(x.id)?'<p class="selby">Toujours dans la sélection commune simulée.</p>':''}</div>`).join(''):'<div class="card tri-empty"><h3>Aucune opportunité passée</h3><p>Vos choix « Passer » seront retrouvés ici.</p></div>') : i?triCard(i)+`<div class="tri-actions"><button class="btn ghost" data-pass="${i.id}" ${T.busy?'disabled':''}>← Passer</button><button class="btn" data-keep="${i.id}" ${T.busy?'disabled':''}>Garder →</button></div><p class="tri-caption">Glissez à gauche pour passer, à droite pour garder. Les boutons font la même chose.</p>`:`<div class="card tri-empty"><h3>${offers.length?'Tout est trié pour ces filtres':'Aucune opportunité pour ces filtres'}</h3><p>${offers.length?'Vos choix sont enregistrés. Les cartes inchangées ne seront pas reproposées.':'Élargissez les pays, le secteur ou la recherche pour retrouver les autres offres.'}</p><button class="btn" data-goto="sel">Retrouver ma sélection</button> <button class="tri-link" data-clear-filters>Effacer les filtres</button></div>`}`;
 }
 function renderSelection(){
  const choices=personal(),all=allItems().filter(pass),mine=all.filter(i=>choices[i.id]?.action==='keep'),team=all.filter(i=>S.sel.has(i.id));
  const shown=(!S.demo||T.selectionMode==='mine'?mine:team).sort((a,b)=>{const past=i=>i.deadline&&i.deadline<todayISO()?1:0;return past(a)-past(b)||(a.deadline||'9999').localeCompare(b.deadline||'9999')});
  const known=new Set(allItems().map(i=>String(i.id))),missing=Object.entries(choices).filter(([id,c])=>c.action==='keep'&&!known.has(id)).length;
  $('#v-sel').innerHTML=`<h2 class="h2">Ma sélection d’essai</h2><p class="sub">${mine.length} offre(s) gardée(s) sur cet appareil. Rien n’est envoyé à l’équipe.</p>${S.demo?`<div class="tri-tabs"><button data-selection-mode="mine" aria-pressed="${T.selectionMode==='mine'}">Mes offres gardées · ${mine.length}</button><button data-selection-mode="team" aria-pressed="${T.selectionMode==='team'}">Sélection de l’équipe · ${team.length}</button></div><p class="selby">${T.selectionMode==='mine'?'Mes choix sont conservés dans ce navigateur.':'Sélection commune simulée sur ce navigateur. Les rôles ne sont pas des utilisateurs connectés.'}</p>`:''}${missing?`<p class="banner">${missing} offre(s) gardée(s) ne sont plus disponibles dans les données chargées. Vos choix sont conservés.</p>`:''}${shown.length?shown.map(i=>changed(i)+card(i)).join(''):'<div class="card tri-empty"><h3>Aucune offre gardée pour ces filtres</h3><button class="btn" data-goto="tri">Examiner les opportunités</button><button class="tri-link" data-clear-filters>Effacer les filtres</button></div>'}`;

 }
 function renderUI(){
  $('#tri-mode').hidden=false;
  $('#tri-mode-text').textContent=S.demo?'Essai · exemples fictifs · choix sur cet appareil.':'Essai libre · vos choix restent sur cet appareil.';
  $('#refresh').disabled=T.busy||S.loading;
  $('#tri-person-label').hidden=!S.demo;$('#tri-person').value=T.actor;$('#tri-person').disabled=T.busy;
  try{if(S.view==='tri')renderTri();if(S.view==='sel')renderSelection();}
  catch(e){$('#v-'+S.view).innerHTML=`<div class="card tri-empty"><h2>Choix personnels indisponibles</h2><p>${esc(e.message)}</p><p>Aucun choix n’a été remplacé. Autorisez le stockage puis rechargez la page.</p></div>`}
  if(T.opportunity)renderOpportunity();
  status(T.message,T.error);
 }
 async function decide(id,action){
  if(T.busy)return;const i=itemById(id);if(!i)return;
  T.busy=true;
  const inDialog=Boolean(T.opportunity&&Number(T.opportunity.id)===id&&opportunityModal.open);
  const current=$(inDialog?'#opportunity-card':'#tri-card');
  document.querySelectorAll('[data-keep],[data-pass],[data-undo],.star').forEach(b=>b.disabled=true);
  $('#refresh').disabled=true;
  try{
   store().decide(i,action);
   status(action==='keep'?'Gardée pour cet essai sur cet appareil. Aucun transfert déclenché.':'Passée pour vous. Ce choix ne constitue pas un NoGo.');
   if(!inDialog&&current&&Number(current.dataset.item)===id&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    current.dataset.swipe=action;current.classList.add('is-leaving');
    await new Promise(resolve=>setTimeout(resolve,180));
   }
   T.flipped=null;
  }catch(e){status(errorText(e),true)}
  finally{T.busy=false;render();if(inDialog&&T.error)focusOpportunityError();else if(inDialog)$('#opportunity-title')?.focus({preventScroll:true});else if(S.view==='tri'&&T.mode==='pending')$('#tri-title')?.focus({preventScroll:true})}
 }
 function focusOpportunityError(){if(!T.opportunity)return;const el=$('#opportunity-status');el?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest'})}
 function undo(){if(T.busy)return;try{store().undo();T.flipped=null;status(S.demo?'Dernier choix personnel annulé. La sélection commune simulée reste conservée.':'Dernier choix annulé. Votre sélection d’essai a été actualisée.');render()}catch(e){status('Annulation non enregistrée. Votre choix précédent est conservé ; réessayez.',true);focusOpportunityError()}}
 function dialog(html,opener){T.focused=opener;$('#tri-dialog-body').innerHTML=html;if(!$('#tri-dialog').open)$('#tri-dialog').showModal();$('#tri-close').focus()}
 function detail(id,opener){openOpportunity(id,opener)}
 function openTransfer(id,opener){const i=itemById(id);if(!i||!S.sel.has(id))return;let existing;try{existing=store().read().transfers[id]}catch(e){status(e.message,true);return}
  const shown=existing?{...existing,title:existing.project,url:existing.url}:i;
  dialog(`<h2>${existing?'Transfert simulé conservé':'Transférer au Go/No-Go'}</h2><p class="banner"><strong>Simulation locale : aucune ligne SharePoint réelle n’est créée.</strong></p><h3>${esc(shown.title)}</h3><p>${ctyTags(shown.countries)} · ${esc(shown.stage||'Cycle à préciser')}</p>${facts(shown)}<p>Source : ${esc(shown.source||'Non renseignée')} · ${sourceLink(shown)}</p><p>La décision Go/No-Go, l’affectation, les tâches et le suivi restent dans SharePoint.</p>${existing?`<p>Transfert simulé le ${esc(new Date(existing.created_at).toLocaleString('fr-FR'))}. Aucun lien vers une ligne réelle n’est disponible.</p>`:`<button class="btn" data-confirm-transfer="${id}">Simuler le transfert</button>`}<p class="tri-dialog-error" id="tri-dialog-error" role="alert"></p>`,opener);
 }
 function transfer(id,opener){const i=itemById(id);if(!i||!S.sel.has(id))return;try{store().transfer(i,{project:i.title,countries:i.countries,buyer:i.buyer||null,funder:i.funder||null,deadline:i.deadline||null,source:i.source||null,url:i.url||null,stage:i.stage||null,mission_type:i.mission_type||null},{selected:S.sel.has(id)});status('Transfert simulé enregistré. Aucune ligne SharePoint réelle créée.');openTransfer(id,opener);render()}catch(e){$('#tri-dialog-error').textContent='Simulation non enregistrée. Réessayez ; aucun transfert n’a été créé.'}}
 async function readPersonalItems(items,extra,sequence){
  // La fenêtre de collecte ne doit pas faire disparaître un choix ancien.
  let choices;try{choices=store().read().choices[actor()]||{}}catch(e){status('Choix personnels indisponibles : '+e.message,true);return []}
  const ids=Object.keys(choices).map(Number),known=new Set([...items,...extra].map(i=>i.id));
  const missing=ids.filter(id=>!known.has(id)),rows=[];
  for(let n=0;n<missing.length;n+=100){if(sequence!==loadSequence)return [];const r=await sb.from('items').select('*').in('id',missing.slice(n,n+100));if(r.error)throw r.error;rows.push(...(r.data||[]))}
  return rows;
 }
 const banner=document.createElement('aside');banner.id='tri-mode';banner.className='tri-mode';banner.hidden=true;banner.innerHTML='<div class="wrap"><p id="tri-mode-text"></p><label id="tri-person-label">Rôle simulé <select id="tri-person" aria-label="Rôle simulé">'+actors.map(a=>`<option>${a}</option>`).join('')+'</select></label></div>';
 $('#app').prepend(banner);
 const statusEl=document.createElement('div');statusEl.id='tri-status';statusEl.className='tri-status';statusEl.setAttribute('role','status');statusEl.setAttribute('aria-live','polite');$('main').insertBefore(statusEl,$('main').firstChild);
 const modal=document.createElement('dialog');modal.id='tri-dialog';modal.innerHTML='<button class="tri-link dialog-close" id="tri-close" type="button">Fermer</button><div id="tri-dialog-body"></div>';document.body.append(modal);
 $('#tri-close').onclick=()=>modal.close();modal.addEventListener('close',()=>T.focused?.isConnected&&T.focused.focus());
 const opportunityModal=document.createElement('dialog');opportunityModal.id='opportunity-dialog';opportunityModal.setAttribute('aria-labelledby','opportunity-title');opportunityModal.innerHTML='<div class="opportunity-head"><h2>Fiche d’opportunité</h2><button class="tri-link" id="opportunity-close" type="button" aria-label="Fermer la carte">Fermer</button></div><div id="opportunity-dialog-body"></div>';document.body.append(opportunityModal);
 function dismissOpportunity(){opportunityModal.close();closeOpportunity()}
 $('#opportunity-close').onclick=dismissOpportunity;opportunityModal.addEventListener('cancel',e=>{e.preventDefault();dismissOpportunity()});opportunityModal.addEventListener('close',()=>{if(!opportunityModal.open)closeOpportunity()});
 $('#tri-person').value=T.actor;
 $('#tri-person').onchange=e=>{if(T.busy){e.target.value=T.actor;return}try{localStorage.setItem('veille-tri-demo-actor',e.target.value);T.actor=e.target.value;T.mode='pending';T.message='';render()}catch{e.target.value=T.actor;status('Le changement de rôle n’a pas pu être enregistré.',true)}};
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b){const preview=e.target.closest('[data-card-item]');if(preview&&!e.target.closest('a,input,select,summary')&&!window.getSelection()?.toString())openOpportunity(Number(preview.dataset.cardItem),preview.querySelector('[data-open-card]'));return}
  if(b.hasAttribute('data-open-card')){openOpportunity(Number(b.dataset.openCard),b);return}
  if(b.hasAttribute('data-keep'))decide(Number(b.dataset.keep),'keep');
  else if(b.hasAttribute('data-pass'))decide(Number(b.dataset.pass),'pass');
  else if(b.hasAttribute('data-undo'))undo();
  else if(b.hasAttribute('data-flip'))flip(Number(b.dataset.flip),b);
  else if(b.dataset.triMode){T.mode=b.dataset.triMode;T.flipped=null;render()}
  else if(b.dataset.selectionMode){T.selectionMode=b.dataset.selectionMode;render()}
  else if(b.dataset.goto)goto(b.dataset.goto);
  else if(b.hasAttribute('data-clear-filters')){S.cty.clear();S.sec='';S.q='';$('#q').value='';$('#sec').value='';chips();render()}
  else if(b.hasAttribute('data-detail'))detail(Number(b.dataset.detail),b);
  else if(b.hasAttribute('data-transfer'))openTransfer(Number(b.dataset.transfer),b);
  else if(b.hasAttribute('data-confirm-transfer'))transfer(Number(b.dataset.confirmTransfer),b);
 });
 // Déplacement horizontal volontaire ; le défilement vertical et les liens restent libres.
 let gesture=null;
 function resetGesture(){if(gesture){gesture.card.style.transform='';gesture.card.classList.remove('is-dragging');delete gesture.card.dataset.swipe;}gesture=null;}
 document.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-opportunity-card]');if(!c||T.busy||e.isPrimary===false||e.button!==0||e.target.closest('button,a,input,select'))return;gesture={id:Number(c.dataset.item),pointer:e.pointerId,pointerType:e.pointerType,x:e.clientX,y:e.clientY,card:c};});
 document.addEventListener('pointermove',e=>{
  if(!gesture||e.pointerId!==gesture.pointer)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(Math.abs(dy)>32&&Math.abs(dy)>Math.abs(dx)){resetGesture();return}
  if(Math.abs(dx)>16&&Math.abs(dx)>Math.abs(dy)*1.5){
   gesture.card.classList.add('is-dragging');gesture.card.dataset.swipe=dx>0?'keep':'pass';
   gesture.card.style.transform=`translateX(${Math.max(-160,Math.min(160,dx))}px) rotate(${dx/35}deg)`;
   try{if(!gesture.card.hasPointerCapture(e.pointerId))gesture.card.setPointerCapture(e.pointerId)}catch(error){if(error.name!=='NotFoundError')throw error}
  }
 });
 document.addEventListener('pointerup',e=>{
  if(!gesture||e.pointerId!==gesture.pointer)return;const g=gesture;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  const commit=g.card.isConnected&&Math.abs(dx)>80&&Math.abs(dx)>Math.abs(dy)*1.5&&(g.pointerType==='touch'||!window.getSelection()?.toString());
  resetGesture();try{if(g.card.hasPointerCapture(e.pointerId))g.card.releasePointerCapture(e.pointerId)}catch(error){if(error.name!=='NotFoundError')throw error}
  if(commit)decide(g.id,dx>0?'keep':'pass');
 });
 document.addEventListener('pointercancel',resetGesture);
 window.addEventListener('storage',e=>{if(e.key==='veille-tri-v1:'+T.scope&&!T.busy)render()});
 // Tous les boutons de sélection utilisent le même stockage local, sans code.
 toggleSel=(id)=>decide(id,'keep');
 $('#refresh').onclick=()=>{if(!T.busy)load(true)};
 window.VeilleTriUI={beforeRender,render:renderUI,star,footer,readPersonalItems,decide,isBusy:()=>T.busy};
 if(S.demo)note('');goto('tri');if(!S.demo&&sb&&!S.loading)load();
})();
