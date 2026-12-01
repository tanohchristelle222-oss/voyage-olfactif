'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const workspace=window.HorizonAccount.workspace;const fresh=()=>({id:null,idea:'',product:'',intention:'',market:'',audience:'',volume:'',constraints:'',productDetail:'',texture:'',character:'',intensity:'',avoid:'',positioning:'',budget:'',launch:'',messages:[],submitted:false});const data=workspace.state;let draft={...fresh(),...(data?.draft||{})},projects=Array.isArray(data?.projects)?data.projects:[],screen='welcome',step=0,asked=null,editingField=null;
const fieldNames={product:'Votre produit',productDetail:'Le type de produit',texture:'La texture souhaitée',intention:'La note ou l’ambiance recherchée',character:'Le caractère souhaité',intensity:'L’intensité souhaitée',avoid:'Les odeurs à éviter',audience:'Votre clientèle',market:'Le marché',positioning:'Le positionnement',volume:'Le volume de produits finis',budget:'Le budget indicatif',launch:'Le calendrier',constraints:'Vos exigences particulières'};

function reviewField(field) {
  const label = fieldNames[field];
  if (editingField !== field) {
    return `<div class="review-item"><span class="review-label">${label}</span>
      <p>${esc(draft[field]) || 'À préciser'}</p><button data-edit="${field}">Modifier</button></div>`;
  }
  return `<div class="review-item"><form id="edit-brief-field">
    <div class="field"><label for="brief-edit-value">${label}</label>
      <textarea id="brief-edit-value" maxlength="1500">${esc(draft[field])}</textarea></div>
    <div class="actions"><button class="primary" type="submit">Appliquer</button>
      <button type="button" data-action="cancel-edit">Annuler</button></div>
  </form></div>`;
}

function openSavedProject(id) {
  const project = projects.find(candidate => candidate.id === id);
  if (!project) return false;
  draft = {...fresh(), ...JSON.parse(JSON.stringify(project))};
  screen = 'work';
  editingField = null;
  step = 3;
  persist();
  render();
  return true;
}

const automaticIdea = 'Projet à préciser dans la conversation';
const professionalExample = 'Ex. Quelle fragrance fraîche conviendrait à notre gamme de soins ?';
let chatExampleTimer;


function welcomeGreeting() {
  const name = activeProfile?.first;
  if (!name) return '';
  const greetingName = name.endsWith('.') ? name : name + '.';
  return `<span>Bonjour</span> <span class="sr-only" data-no-translate>${esc(greetingName)}</span><span data-welcome-name="${esc(greetingName)}" data-no-translate aria-hidden="true">${esc(greetingName)}</span><br>`;
}

const typedWelcomeNames = new WeakSet();

function animateWelcomeName(field) {
  const fullName = field?.dataset?.welcomeName;
  if (!fullName || typedWelcomeNames.has(field)) return;
  typedWelcomeNames.add(field);

  const letters = Array.from(fullName);
  const interval = Math.min(115, 2600 / letters.length);
  let index = 0;

  function typeLetter() {
    if (!field.isConnected) return;
    index += 1;
    field.textContent = letters.slice(0, index).join('');
    if (index < letters.length) setTimeout(typeLetter, interval);
    else field.classList.remove('welcome-name-typing');
  }

  function startAnimation() {
    if (!field.isConnected) return;
    field.textContent = '';
    field.classList.add('welcome-name-typing');
    requestAnimationFrame(() => setTimeout(typeLetter, 450));
  }

  if (document.body?.hasAttribute('data-horizon-loading')) {
    const observer = new MutationObserver(() => {
      if (document.body.hasAttribute('data-horizon-loading')) return;
      observer.disconnect();
      startAnimation();
    });
    observer.observe(document.body, {attributes: true, attributeFilter: ['data-horizon-loading']});
    return;
  }
  startAnimation();
}

function chatPrompt() {
  return window.HorizonI18n?.translate(professionalExample) ?? professionalExample;
}

function animateChatPrompt() {
  clearTimeout(chatExampleTimer);
  const field = $('#answer');
  if (!field) return;
  const prompt = chatPrompt();
  field.placeholder = prompt;
  if (field.value || draft.messages.some(message => message.role === 'user')
      || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  field.placeholder = '';
  let length = 0;
  function typeNextLetter() {
    if (!field.isConnected || field.value) return;
    field.placeholder = prompt.slice(0, ++length);
    if (length < prompt.length) chatExampleTimer = setTimeout(typeNextLetter, 34);
  }
  field.addEventListener('input', () => {
    clearTimeout(chatExampleTimer);
    field.placeholder = chatPrompt();
  }, {once: true});
  chatExampleTimer = setTimeout(typeNextLetter, 180);
}

function shownIdea() {
  return draft.idea === automaticIdea ? '' : draft.idea;
}

function restoreChatHistory() {
  const history = [];
  const resumePrefix = 'Reprenons à partir de vos réponses. ';
  for (const message of draft.messages) {
    const previous = history.at(-1);
    if (message.role === 'bot' && typeof message.text === 'string'
        && message.text.startsWith(resumePrefix)
        && previous?.role === 'bot' && typeof previous.text === 'string'
        && previous.text.endsWith(message.text.slice(resumePrefix.length))) continue;
    history.push(message);
  }
  if (history.length === draft.messages.length) return false;
  draft.messages = history;
  return true;
}

function resumeChat() {
  const missingIdea = !draft.idea;
  if (missingIdea) draft.idea = automaticIdea;
  if (!Array.isArray(draft.messages)) draft.messages = [];
  let changed = restoreChatHistory() || missingIdea;
  const idea = shownIdea();
  if (idea && !draft.messages.some(message => message.role === 'user' && message.text === idea)) {
    draft.messages.unshift({role: 'user', text: idea});
    changed = true;
  }
  screen = 'work';
  step = 0;
  editingField = null;
  asked = missing();
  if (!draft.messages.some(message => message.role === 'bot')) {
    draft.messages.push(offerDirections() || {role: 'bot', text: 'Bonjour, je suis Échanti. ' + nextQuestion()});
    changed = true;
  }
  if (changed) persist();
  render();
  animateChatPrompt();
  $('#answer')?.focus();
}
function persist(){workspace.save({draft,projects})}function notify(t){$('#toast').textContent=t;setTimeout(()=>$('#toast').textContent='',4000)}
function mascot(){return '<img class="echanti-render" src="assets/products/echanti-clear.png" alt="Échanti, votre guide fragrance" width="240" height="260">'}
function sector(){return 'Fragrances'}
function setField(k,v){if(draft[k]!==v){if(k==='product'){draft.productDetail='';draft.texture='';}draft[k]=v;draft.submitted=false}persist()}
function summary(){return `<section class="summary"><div class="eyebrow">VOS RÉPONSES, AU MÊME ENDROIT</div><h2 style="margin-top:12px">Votre idée se précise.</h2><span class="sector">${sector()}</span><dl><dt>Votre idée de départ</dt><dd>${esc(draft.idea)||'À renseigner'}</dd>${Object.keys(fieldNames).map(k=>`<dt>${fieldNames[k]}</dt><dd>${esc(draft[k])||'À préciser'}</dd>`).join('')}</dl>${inspirationGallery(false)}<hr><b style="font-size:12px">Le bon relais, au bon moment.</b><p class="smallnote">Ce résumé aide le commercial à qualifier votre demande. Les références, leur compatibilité et les échantillons nécessitent une validation Givaudan.</p><button data-action="save" style="width:100%">Enregistrer mon projet</button></section>`}
function render(){window.HorizonShell?.sync(screen);document.querySelectorAll('[data-screen]').forEach(b=>b.classList.toggle('active',b.dataset.screen===screen||(b.dataset.screen==='welcome'&&screen==='work')));$('#count').textContent=projects.length?`(${projects.length})`:'';renderScreen();if(screen==='work'&&step!==3){const box=$('#messages');if(box)box.scrollTop=box.scrollHeight;window.HorizonVoice?.speakLatest(draft.messages)}else window.HorizonVoice?.stop();bind()}
function renderScreen() {
  const previousName = screen === 'welcome' ? $('[data-welcome-name]') : null;
  $('#app').innerHTML = screen === 'welcome' ? welcome() : screen === 'saved' ? savedView() : workView();
  if (screen !== 'welcome') return;
  const name = $('[data-welcome-name]');
  if (previousName?.dataset?.welcomeName && previousName.dataset.welcomeName === name?.dataset?.welcomeName) {
    if (name !== previousName) name.replaceWith(previousName);
    animateWelcomeName(previousName);
  } else {
    animateWelcomeName(name);
  }
}
function welcome(){return `<section class="welcome"><div><div class="eyebrow">GIVAUDAN HORIZON</div><h1>${welcomeGreeting()}Quelle est votre idée ?</h1><p class="intro">Échangez avec Échanti pour préciser votre idée et préparer votre brief.</p><div class="idea-send"><button class="primary" data-start="chat">Discuter avec Échanti ↗</button></div></div><div class="scene"><span class="floating-tag a">Vos mots suffisent.</span>${mascot()}<span class="floating-tag b">Échanti vous accompagne ✧</span></div></section>${draft.product?'<button data-action="resume">Reprendre mon projet →</button>':''}${homeActivity()}`}
function homeActivity(){let business={},tracked=[];try{business=JSON.parse(localStorage.getItem('fragrance-demo-v2'))||{};tracked=JSON.parse(localStorage.getItem('horizon-samples-v1:'+(activeProfile?.email||'demo')))||[]}catch{}const sampleCount=tracked.length?tracked.filter(s=>s.phase<2).length:(business.samples||[]).length;return `<section class="home-activity"><div class="activity-heading"><h2>À retrouver dans votre espace</h2><span class="muted">Vos activités récentes</span></div><div class="activity-grid"><a href="echantillons.html" class="activity-card"><span>Échantillons en cours</span><strong>${sampleCount}</strong><small>Retrouver mes demandes et leur suivi →</small></a><a href="index.html#projets" class="activity-card"><span>Projets enregistrés</span><strong>${projects.length}</strong><small>Reprendre un projet enregistré →</small></a></div></section>`}
function workView(){return `<div class="topline"><div><div class="eyebrow">HORIZON · ${sector()}</div><h1 style="font-size:36px">Faisons avancer votre idée.</h1></div></div><div class="workspace"><section class="panel reveal">${step===3?review():chatView()}</section>${summary()}</div><div class="actions">${step===3?'<button data-action="resume">Continuer avec Échanti</button>':''}${step===3&&projects.some(project=>project.id===draft.id)?`<a class="button" href="accompagnement.html?project=${encodeURIComponent(draft.id)}">Écrire à propos de ce projet</a>`:''}<button data-screen="welcome">← Retour à l’accueil</button><button data-action="export">Télécharger mon résumé ↓</button></div>`}
function productDetailQuestion(){const p=normalized(draft.product||'');return /savon/.test(p)?'Un savon solide ou liquide ?':/bougie/.test(p)?'Quelle cire ou quel support, si vous le savez ?':/parfum/.test(p)?'Quel format envisagez-vous : spray, solide ou autre ?':/diffuseur/.test(p)?'Quel type de diffuseur envisagez-vous ?':/creme/.test(p)?'À quel usage destinez-vous cette crème : visage, corps ou mains ?':/gel|shampo|soin/.test(p)?'Souhaitez-vous préciser l’usage ou la présentation de votre produit ?':'Pouvez-vous préciser le type ou le format de votre produit ?'}

const questions={texture:'Quelle texture imaginez-vous pour cette crème : légère et fluide, ou plus riche et onctueuse ? Vous pouvez aussi laisser ce choix à explorer.',product:'Quel produit souhaitez-vous parfumer : savon, soin, bougie, parfum ou autre ? Décrivez-le avec vos mots.',productDetail:'Pouvez-vous préciser le type ou le format de votre produit ?',intention:'Quelle odeur ou quelle ambiance imaginez-vous ? Une note comme rose, vanille ou agrumes, ou simplement vos mots.',character:'Quel caractère recherchez-vous : frais, gourmand, doux, boisé, peu sucré… ?',intensity:'Préférez-vous une odeur discrète, modérée ou marquée ?',avoid:'Y a-t-il des odeurs à éviter ? Vous pouvez dire « Aucune » ou « Je ne sais pas encore ».',audience:'À qui s’adresse votre produit ? Pas besoin d’une tranche d’âge exacte.',market:'Dans quel pays ou sur quel marché souhaitez-vous commercialiser ce produit ?',positioning:'Quel positionnement imaginez-vous : accessible, premium, luxe ou encore à définir ?',volume:'Quel volume de produits finis envisagez-vous ? Par exemple 500 savons. La quantité de fragrance sera à déterminer avec Givaudan.',budget:'Avez-vous un budget indicatif ? Précisez la devise et s’il concerne la fragrance ou le produit fini. Vous pouvez répondre « Je ne sais pas encore ».',launch:'Avez-vous une date de lancement souhaitée, ou reste-t-elle à définir ?',constraints:'Avez-vous des exigences précises à vérifier : origine des ingrédients, certification souhaitée, démarche environnementale ou autre ? Vous pouvez répondre « Aucune exigence connue ».'};
function missing(){const discovery=['product','productDetail',...(/creme/.test(normalized(draft.product||''))?['texture']:[]),'intention','character','intensity','avoid'];const order=[...discovery,...(draft.assistantPhase==='brief'?['audience','market','positioning','volume',...(draft.askOptional?['budget','launch','constraints']:[])]:[])];return order.find(k=>!String(draft[k]||'').trim())}
function questionFor(k){return k==='productDetail'?productDetailQuestion():questions[k]}
function nextQuestion(){asked=missing();return asked?questionFor(asked):draft.assistantPhase==='brief'?'Votre premier brief est prêt. Vous pouvez le relire, faire étudier votre projet ou ajouter un budget, un calendrier et des exigences si vous le souhaitez.':'Votre direction se précise. Vous pouvez comparer d’autres pistes, modifier un choix ou cliquer sur « Préparer mon brief » quand vous souhaitez passer à la suite.'}

function chatView(){return `<div class="mini-mascot">${mascot()}<div><h2 style="margin:0;font-size:24px">Discuter avec Échanti</h2><span class="smallnote">Explorons votre idée, une piste à la fois.</span></div><button class="echanti-voice-toggle" type="button" data-echanti-voice data-no-translate hidden>Couper la voix</button></div><div id="messages" class="messages" aria-live="polite">${draft.messages.map(m=>`<div class="bubble ${m.role==='user'?'user':''}"><div>${esc(m.text)}</div>${m.scentGroup?scentCards(m.scentGroup):''}</div>`).join('')}${asked==='productDetail'&&/creme/.test(normalized(draft.product||''))?`<div class="bubble cream-guidance">${creamUsageCards()}</div>`:asked==='texture'?`<div class="bubble texture-guidance">${creamTextureChoices()}</div>`:''}${referenceCards((draft.matches||[]).map(id=>fragranceRefs.find(p=>p.id===id)).filter(Boolean))}</div><div class="suggestions"><button data-answer="Propose-moi des références pour mon projet">Rechercher des références</button><button data-answer="À préciser">Je ne sais pas encore</button><button data-action="explain">Expliquez-moi la question</button><button data-step="3">Voir mon résumé</button>${draft.assistantPhase==='brief'?'<button data-action="optional-brief">Ajouter des précisions (facultatif)</button>':'<button data-action="prepare-brief">Préparer mon brief →</button>'}<button data-action="compare-scents">Comparer d’autres pistes</button></div><form id="chat-form" class="composer"><label class="sr-only" for="answer">Votre message à Échanti</label><input id="answer" aria-label="Votre message" maxlength="1500" placeholder="${esc(chatPrompt())}" data-chat-example required autocomplete="off"><button class="primary">Envoyer ↗</button></form>${inspirationMarkup()}<p class="smallnote">Échanges simulés · Vous pouvez modifier votre idée à tout moment.</p>`}
function send(text){text=text.trim();if(!text)return;if(!shownIdea())draft.idea=text;draft.messages.push({role:'user',text});const previous=draft.intention;const answer=offlineAnswer(text);if(previous!==draft.intention)draft.pendingOlfactory=null;const offer=offerDirections();draft.messages.push(offer||{role:'bot',text:answer});persist();render();$('#answer')?.focus()}
function review(){const isComplete=!!draft.product&&!!draft.intention;return `${draft.submitted?'<div class="confirmation"><b>✓ Demande de contact enregistrée dans la démonstration.</b><p>Statut : en attente de qualification commerciale. Aucun message réel n’a été envoyé.</p></div>':''}<div class="eyebrow">03 · VOTRE RÉSUMÉ</div><h2>Vérifiez votre résumé.</h2><p class="muted">Vous pouvez modifier vos réponses ou demander à être accompagné.</p><div class="review-grid">${Object.keys(fieldNames).map(reviewField).join('')}</div><p class="tip" style="margin-top:20px">${isComplete?'Le commercial pourra qualifier le besoin et coordonner la validation technique. Une demande de contact ne vaut ni validation de solution ni commande.':'Précisez au minimum votre produit et votre intention pour préparer la demande de contact.'}</p><div class="actions"><button data-action="save">Enregistrer pour plus tard</button><button class="primary" data-action="contact" ${!isComplete||draft.submitted?'disabled':''}>${draft.submitted?'Demande simulée enregistrée':'Contacter un commercial →'}</button></div>`}
function saveProject(silent=false){if(!draft.idea.trim()){notify('Décrivez votre idée pour enregistrer un projet.');return}draft.id=draft.id||'PRJ-'+Date.now().toString(36).toUpperCase();const copy=JSON.parse(JSON.stringify({...draft,updated:new Date().toLocaleDateString(window.HorizonI18n?.locale||'fr-FR')}));const idx=projects.findIndex(p=>p.id===draft.id);if(idx<0)projects.unshift(copy);else projects[idx]=copy;persist();if(!silent)notify('Projet mis en file pour la synchronisation.');render()}
function savedView(){return `<div class="eyebrow">VOTRE TRAVAIL VOUS ATTEND</div><h1>Reprendre, explorer, avancer.</h1><p class="intro">Retrouvez vos projets depuis votre compte.</p><button class="primary" data-action="new">Démarrer une nouvelle idée +</button>${projects.length?projects.map(p=>`<article class="saved-card"><span class="status">${p.submitted?'Qualification demandée · Simulation':'Brouillon'}</span><h3 style="margin-top:15px">${esc(p.idea)}</h3><p class="muted">${esc(p.product)||'Produit à préciser'} · ${esc(p.market)||'Marché à préciser'} · ${p.updated}</p><div class="actions"><button data-load="${p.id}">Reprendre le projet →</button><button data-download="${p.id}">Télécharger le résumé ↓</button></div></article>`).join(''):'<div class="panel" style="margin-top:25px"><h2>Votre première idée commence ici.</h2><p class="muted">Vous pourrez sauvegarder le projet à chaque étape.</p><button data-screen="welcome">Entrer dans l’atelier →</button></div>'}`}
function openModal(html){$('#modal').innerHTML=html;$('#modal').showModal();bindModal()}
function bindModal(){$('#modal').querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$('#modal').close());const c=$('#confirm-contact');if(c)c.onclick=()=>{draft.submitted=true;saveProject(true);$('#modal').close();notify('Demande simulée enregistrée. Aucun envoi externe.')}}
function exportProject(p=draft){const text=['RÉSUMÉ DE BESOIN — démonstration GIVAUDAN',p.id||'Projet en cours','Idée : '+p.idea,...Object.keys(fieldNames).map(k=>fieldNames[k]+' : '+(p[k]||'À préciser')),'','Statut : '+(window.HorizonJourney?HorizonJourney.label(p):(p.submitted?'Qualification commerciale demandée (simulation)':'Brouillon')),...(p.request?['Demande : '+p.request.id,'Version : '+p.request.revision,'Historique (simulation) :',...p.request.events.map(e=>HorizonJourney.labels[e.stage]+' · '+e.at)]:[]),'Inspirations jointes : '+(p.inspirations||[]).map(a=>a.name).join(', '),'Ce résumé n’est pas une validation technique. Aucun contact réel ni commande générée.'].join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([window.HorizonI18n?.translate(text)||text],{type:'text/plain;charset=utf-8'}));a.download=(p.id||'mon-projet')+'-resume.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function start() {
  window.history.replaceState(null, '', window.location.pathname + '#assistant');
  resumeChat();
  document.querySelector('main').scrollIntoView?.({block: 'start', behavior: 'smooth'});
}

function startNewIdea() {
  const hasDetails = Object.keys(fieldNames).some(field => String(draft[field] ?? '').trim());
  if (shownIdea() || draft.id || hasDetails || draft.inspirations?.length) {
    if (!draft.idea) draft.idea = automaticIdea;
    saveProject(true);
  }
  draft = fresh();
  start();
}
function bind(){bindBriefFields();bindInspiration();bindScentCards();document.querySelectorAll('[data-reference]').forEach(b=>b.onclick=()=>{const p=fragranceRefs.find(p=>p.id===b.dataset.reference);openModal('<div class="eyebrow">RÉFÉRENCE FICTIVE · '+p.id+'</div><h2 style="margin-top:15px">'+esc(p.name)+'</h2><p>'+esc(p.description)+'</p><p class="tip">Piste d’exploration uniquement. Application, prix, disponibilité et conformité restent à valider avec Givaudan.</p><div class="actions"><button data-close>Revenir à la conversation</button></div>')});document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>{screen=b.dataset.screen;window.history.replaceState(null,'',window.location.pathname+(screen==='saved'?'#projets':''));persist();render()});document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>start());document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{editingField=null;step=3;render()});document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>send(b.dataset.answer));document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{editingField=b.dataset.edit;render();$('#brief-edit-value')?.focus()});const editor=$('#edit-brief-field');if(editor)editor.onsubmit=e=>{e.preventDefault();setField(editingField,$('#brief-edit-value').value.trim());editingField=null;render()};document.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>openSavedProject(b.dataset.load));document.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>exportProject(projects.find(p=>p.id===b.dataset.download)));document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));if($('#chat-form'))$('#chat-form').onsubmit=e=>{e.preventDefault();send($('#answer').value)};}
function action(a){if(a==='prepare-brief'){draft.assistantPhase='brief';const q=nextQuestion();draft.messages.push({role:'bot',text:'Nous avons une direction de départ. Précisons maintenant le projet pour préparer le brief. '+q});persist();render();return}if(a==='compare-scents'){draft.assistantPhase='explore';draft.pendingOlfactory=null;draft.olfactoryChoice=null;const group=draft.discoveryFamily||scentGroup(draft.intention)||'gourmand';setField('intention',scentDirections[group]?.name||'sucré');draft.messages.push(offerDirections()||{role:'bot',text:nextQuestion()});persist();render();return}if(a==='optional-brief'){draft.assistantPhase='brief';draft.askOptional=true;asked=['budget','launch','constraints'].find(k=>!String(draft[k]||'').trim());draft.messages.push({role:'bot',text:asked?questionFor(asked):'Ces précisions sont déjà renseignées. Vous pouvez les modifier dans le résumé.'});persist();render();return}if(a==='save')saveProject();if(a==='export')exportProject();if(a==='resume')resumeChat();if(a==='cancel-edit'){editingField=null;render()}if(a==='explain'){const explanations={productDetail:'Il s’agit du format ou du support à parfumer, par exemple un savon solide ou liquide. Si vous n’avez pas encore de base, dites-le simplement.',character:'Le caractère décrit l’impression souhaitée : fraîche, douce, gourmande, boisée ou peu sucrée. Il complète la note choisie.',intensity:'Décrivez si vous souhaitez une présence discrète, modérée ou marquée. La performance réelle sera à vérifier sur votre produit.',avoid:'Indiquez les odeurs que vous ne voulez pas retrouver. Il s’agit d’une préférence olfactive, pas d’une liste d’allergènes.',positioning:'Le positionnement décrit la gamme que vous visez : accessible, premium ou luxe. Vous pouvez aussi décrire votre marque avec vos mots.',budget:'Indiquez un montant et une devise si vous les connaissez, en précisant si vous parlez de la fragrance ou du produit fini.',launch:'Il s’agit de votre date de lancement souhaitée. Ce souhait ne constitue pas une date de livraison confirmée.',product:'Le produit est ce que votre entreprise souhaite proposer : un savon, une bougie, un parfum ou un produit de soin…',intention:'Décrivez ce que vous voulez faire ressentir. Vous pouvez citer une odeur, une note parfumée, une ambiance ou un exemple. Aucun mot technique n’est nécessaire.',market:'Le marché correspond aux pays où vous souhaitez vendre. Les exigences peuvent varier et devront être vérifiées par les équipes.',audience:'Il s’agit des personnes à qui votre produit est destiné. Par exemple, des familles, une clientèle premium ou une clientèle professionnelle.',volume:'Une estimation aide le commercial à comprendre votre projet. Précisez l’unité. Si vous ne savez pas encore, dites-le simplement.',constraints:'Indiquez les exigences que vous connaissez : calendrier, certifications souhaitées ou caractéristiques à vérifier. Elles restent à valider.'};draft.messages.push({role:'bot',text:explainBriefField(asked)||explanations[asked]||'Vous pouvez maintenant relire et modifier votre récapitulatif.'});persist();render()}if(a==='new'){startNewIdea();return}if(a==='contact'){openModal(`<div class="eyebrow">AVANT DE CONFIRMER</div><h2 style="margin-top:12px">Préparer le relais humain.</h2><p>Votre résumé servira à présenter votre besoin au commercial chargé de la qualification.</p><p><b>Projet :</b> ${esc(draft.idea)}</p><div class="tip">Dans ce démonstration, la transmission est simulée. Aucune personne ne sera contactée.</div><div class="actions"><button data-close>Revenir au résumé</button><button class="primary" id="confirm-contact">Confirmer la demande simulée</button></div>`)}}
$('#help').onclick=()=>openModal('<h2>Préparez votre projet avec Échanti</h2><p>Décrivez votre idée à Échanti, votre assistant. Au fil de la conversation, précisez votre produit, les notes parfumées souhaitées et le marché visé.</p><p>Relisez et modifiez votre brief avant de l’enregistrer dans Mes projets. Vous pouvez aussi télécharger le résumé.</p><button data-close>Compris</button>');function showRoute(){editingField=null;screen=window.location.hash==='#projets'?'saved':'welcome';if(screen==='saved'&&openSavedProject(new URLSearchParams(window.location.search).get('project')))return;if(window.location.hash==='#assistant'){resumeChat();return}render()}window.addEventListener('hashchange',showRoute);window.addEventListener('horizonlanguagechange',()=>{clearTimeout(chatExampleTimer);const field=$('#answer');if(field)field.placeholder=chatPrompt()});showRoute();launchProfile();

function inspirationGallery(editable=true){return `<div class="inspiration-gallery">${(draft.inspirations||[]).filter(a=>/^data:image\/(png|jpeg|webp);base64,/.test(a.url)).map((a,i)=>`<figure><img src="${a.url}" alt="${esc(a.name)}"><figcaption>${esc(a.name)}</figcaption>${editable?`<button type="button" data-remove-inspiration="${i}" aria-label="Retirer cette image">×</button>`:''}</figure>`).join('')}</div>`}
function inspirationMarkup(){return `<section class="inspiration-upload"><button type="button" class="upload-trigger" aria-label="Ajouter une inspiration" title="Ajouter une inspiration"><span aria-hidden="true">+</span></button><input class="inspiration-file" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden aria-label="Choisir des images d’inspiration"><p class="smallnote">JPG, PNG ou WebP · 3 images maximum · 500 Ko par image. Images jointes au projet, sans analyse automatique.</p>${inspirationGallery()}</section>`}
function bindInspiration(){document.querySelectorAll('.inspiration-upload').forEach(section=>{const file=section.querySelector('input'),trigger=section.querySelector('.upload-trigger');trigger.onclick=()=>file.click();const composer=document.querySelector('#chat-form');if(composer)composer.insertBefore(trigger,composer.querySelector('#answer'));file.onchange=async()=>{const files=[...file.files];if(!files.length)return;const previous=draft.inspirations||[];if(files.length+previous.length>3){notify('Vous pouvez joindre jusqu’à 3 images.');file.value='';return}if(files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>500*1024)){notify('Choisissez des images JPG, PNG ou WebP de 500 Ko maximum.');file.value='';return}if(files.reduce((n,f)=>n+f.size,previous.reduce((n,a)=>n+(a.size||0),0))>1024*1024){notify('Les images du projet doivent totaliser moins de 1 Mo.');file.value='';return}const target=draft;const button=trigger;button.disabled=true;try{const added=await Promise.all(files.map(f=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({name:f.name,size:f.size,url:reader.result});reader.onerror=reject;reader.readAsDataURL(f)})));if(draft!==target)return;draft.inspirations=[...previous,...added];try{persist()}catch{draft.inspirations=previous;throw Error('storage')}render();notify('Images ajoutées à votre projet.')}catch{notify('Impossible d’ajouter ces images. Essayez une image plus légère.')}finally{button.disabled=false;file.value=''}};section.querySelectorAll('[data-remove-inspiration]').forEach(b=>b.onclick=()=>{draft.inspirations.splice(Number(b.dataset.removeInspiration),1);persist();render()})})}

function bindBriefFields(){document.querySelectorAll('[data-texture-choice]').forEach(b=>b.onclick=()=>send(b.dataset.textureChoice));document.querySelectorAll('[data-cream-usage]').forEach(b=>b.onclick=()=>send(b.dataset.creamUsage));document.querySelectorAll('[data-cream-other]').forEach(b=>b.onclick=()=>{$('#answer')?.focus();notify('Décrivez l’usage que vous imaginez pour votre crème.')})}

function explainBriefField(k){const explanations={texture:'Dites simplement si vous imaginez une crème légère et fluide, ou plus riche et onctueuse. Ce souhait sera à préciser avec les équipes.',productDetail:/creme/.test(normalized(draft.product||''))?'Pour une crème, dites simplement à quel usage vous la destinez : visage, corps, mains ou autre. Vous n’avez pas besoin de connaître sa composition.': 'Le type précise le support à parfumer : par exemple un savon solide ou liquide, ou la cire d’une bougie. Vous pouvez laisser ce point à préciser.',character:'La note évoque une odeur, comme la vanille. Le caractère décrit l’impression souhaitée : douce, gourmande, fraîche ou peu sucrée.',intensity:'L’intensité décrit la présence souhaitée : discrète, modérée ou marquée. La performance réelle devra être vérifiée sur votre produit.',avoid:'Ce sont les odeurs que vous ne souhaitez pas retrouver. Une préférence olfactive ne remplace pas les vérifications sur les allergènes.',positioning:'Le positionnement correspond à la gamme visée : accessible, premium ou luxe. Vous pouvez aussi décrire votre marque avec vos mots.',budget:'Si vous le connaissez, donnez un montant et une devise, en précisant s’il concerne la fragrance ou vos produits finis. Vous pouvez répondre « Je ne sais pas encore ».',launch:'C’est la date de lancement que vous souhaitez. Elle devra être discutée avec les équipes et ne constitue pas une date de livraison confirmée.',volume:'Indiquez le nombre de produits finis envisagés, par exemple 500 savons. La quantité de fragrance à commander sera déterminée avec Givaudan.'};return explanations[k]}

function creamUsageCards(){const choices=[['Pour le visage','Pour le visage','creme-visage.png'],['Pour le corps','Pour le corps','creme-corps.png'],['Pour les mains','Pour les mains','creme-mains.png']];return `<div class="cream-usage-choices" role="group" aria-label="Choisir l’usage de la crème">${choices.map(([label,value,image])=>`<button type="button" class="cream-usage-choice ${draft.productDetail===value?'selected':''}" data-cream-usage="${value}" aria-pressed="${draft.productDetail===value}"><img src="assets/products/${image}" alt="${label}" width="220" height="160"><span>${label}</span></button>`).join('')}</div><div class="cream-usage-actions"><button type="button" data-cream-other>Autre usage</button><button type="button" data-answer="À préciser">Je ne sais pas encore</button></div><p class="smallnote">Ces images illustrent les usages. Nous choisirons l’odeur ensuite. Vous n’avez pas besoin de connaître la composition de la crème.</p>`}

function creamTextureChoices(){return `<div class="texture-choices" role="group" aria-label="Choisir la texture souhaitée">${['Légère & fluide','Riche & onctueuse','À explorer'].map(v=>`<button type="button" data-texture-choice="${v}" aria-pressed="${draft.texture===v}">${v==='À explorer'?'Je ne sais pas encore':v}</button>`).join('')}</div>`}
