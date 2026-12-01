const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const savedProject = { id: 'PRJ-1', idea: 'Une bougie boisée', product: 'Bougie', intention: 'Bois', market: 'France' };
const controls = new Map();
const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, { innerHTML: '', value: '', isConnected: true, focus() {}, showModal() {}, close() {}, addEventListener(name, callback) { this['on'+name] = callback; }, querySelectorAll: () => [] });
  return elements.get(id);
};
let lastSave;
let latestSpoken;
let nextTimer = 0;
const timers = new Map();
const context = {
  console, Blob, URL, URLSearchParams,
  setTimeout(callback, delay) { const id = ++nextTimer; timers.set(id, {callback, delay}); return id; },
  clearTimeout(id) { timers.delete(id); },
  location: { hash: '#projets', pathname: '/index.html' },
  history: {replaceState(_state, _title, url) { context.location.hash = new URL(url, 'https://example.test').hash; }},
  addEventListener() {},
  activeProfile: {first: 'Camille', email: 'camille@example.test'},
  launchProfile() {},
  HorizonVoice: {speakLatest(messages) { latestSpoken = messages.at(-1)?.text; }, stop() {}},
  localStorage: {getItem: () => null},
  HorizonAccount: {workspace: {state: {draft: {}, projects: [savedProject]}, save: value => { lastSave = JSON.parse(JSON.stringify(value)); }}},
  document: {
    querySelector: id => id === '#edit-brief-field' && !element('#app').innerHTML.includes('id="edit-brief-field"') ? null : element(id),
    querySelectorAll: selector => controls.get(selector) ?? [],
  },
};
context.window = context;
vm.createContext(context);
const run = source => vm.runInContext(source, context);
for (const file of ['conversation.js', 'olfactory.js', 'journey-store.js', 'atelier.js', 'project-journey.js']) {
  run(fs.readFileSync('dist/' + file, 'utf8'));
}

assert.match(element('#app').innerHTML, /Mes projets/);
const load = {dataset: {load: savedProject.id}};
controls.set('[data-load]', [load]);
run('render()');
load.onclick();
assert.match(element('#app').innerHTML, /Vérifiez votre résumé/);
assert.match(element('#app').innerHTML, /Continuer avec Échanti/);
assert.match(element('#app').innerHTML, /accompagnement\.html\?project=PRJ-1/);
context.location.search = '?project=PRJ-1';
run('showRoute()');
assert.match(element('#app').innerHTML, /Vérifiez votre résumé/);
assert.doesNotMatch(element('#app').innerHTML, /mode d’accompagnement|data-mode|parcours guidé/i);

const edit = {dataset: {edit: 'market'}};
controls.set('[data-edit]', [edit]);
run('render()');
edit.onclick();
assert.match(element('#app').innerHTML, /<textarea[^>]+>France<\/textarea>/);
element('#brief-edit-value').value = 'Belgique';
element('#edit-brief-field').onsubmit({preventDefault() {}});
assert.equal(lastSave.draft.market, 'Belgique');
assert.match(element('#app').innerHTML, /Belgique/);
run('saveProject(true)');
assert.equal(lastSave.projects[0].market, 'Belgique');

run("action('resume')");
assert.match(element('#app').innerHTML, /Discuter avec Échanti/);
assert.equal(lastSave.draft.market, 'Belgique');
assert.doesNotMatch(run('welcome()'), /parcours guidé|village des senteurs|commandes\.html/);
element('#help').onclick();
assert.match(element('#modal').innerHTML, /Préparez votre projet avec Échanti/);
assert.doesNotMatch(element('#modal').innerHTML, /Deux façons|parcours visuel/);
console.log('PASS: saved project resumes, inline brief edits persist, and Échanti remains available.');
run('draft = fresh(); screen = "welcome"; render()');
assert.doesNotMatch(element('#app').innerHTML, /<textarea|chat-form|qui sent la fraise/);
assert.match(element('#app').innerHTML, /data-action="new">Discuter avec Échanti/);
assert.equal(run('draft.messages.length'), 0);

const startChat = {dataset: {action:'new'}};
controls.set('[data-action]', [startChat]);
run('render()');
startChat.onclick();
assert.match(element('#app').innerHTML, /id="chat-form"/);
assert.doesNotMatch(element('#app').innerHTML, /Couper la voix|data-echanti-voice|Échanges simulés/);
assert.match(element('#app').innerHTML, /placeholder="Ex\. Quelle fragrance fraîche conviendrait à notre gamme de soins \?"/);
assert.equal(element('#answer').placeholder,'');
const firstLetter = [...timers.entries()].find(([, timer]) => timer.delay === 180);
assert.ok(firstLetter);
timers.delete(firstLetter[0]);
firstLetter[1].callback();
assert.equal(element('#answer').placeholder,'E');
const secondLetter = [...timers.entries()].find(([, timer]) => timer.delay === 34);
assert.ok(secondLetter);
timers.delete(secondLetter[0]);
secondLetter[1].callback();
assert.equal(element('#answer').placeholder,'Ex');
assert.equal(element('#answer').value,'');
element('#answer').oninput();
assert.match(element('#answer').placeholder,/gamme de soins/);
assert.equal([...timers.values()].some(timer=>timer.delay===34),false);
context.matchMedia = () => ({matches:true});
run('animateChatPrompt()');
assert.match(element('#answer').placeholder,/gamme de soins/);
delete context.matchMedia;
assert.equal(run('draft.messages[0].role'), 'bot');
assert.doesNotMatch(run('draft.messages[0].text'), /repris votre idée/);

const greetingQuestion = run('draft.messages[0].text');
run('resumeChat(); resumeChat()');
assert.equal(run('draft.messages.length'), 1);
assert.equal(run('asked'), 'product');

run("draft.messages.push(...Array.from({length: 4}, () => ({role: 'bot', text: 'Reprenons à partir de vos réponses. ' + questions.product})))");
run('resumeChat()');
assert.deepEqual(lastSave.draft.messages, [{role: 'bot', text: greetingQuestion}]);
assert.equal(run('draft.messages.length'), 1);

element('#answer').value = 'Je veux créer un parfum qui sent la fraise.';
element('#chat-form').onsubmit({preventDefault() {}});
assert.equal(run('draft.idea'), element('#answer').value);
assert.equal(run('draft.messages[1].role'), 'user');
assert.equal(run('draft.messages[1].text'), element('#answer').value);
assert.match(run('draft.messages[2].text'), /fraise/);
assert.match(latestSpoken, /fraise/);
assert.doesNotMatch(element('#app').innerHTML, /class="summary"|Votre idée se précise/);
assert.match(element('#app').innerHTML, /data-step="3">Voir mon résumé/);
const seeSummary = {dataset: {step:'3'}};
controls.set('[data-step]', [seeSummary]);
run('render()');
seeSummary.onclick();
assert.match(element('#app').innerHTML, /class="summary"/);
assert.match(element('#app').innerHTML, /qui sent la fraise/);
assert.match(element('#app').innerHTML, /Vérifiez votre résumé/);
assert.doesNotMatch(element('#app').innerHTML, /id="chat-form"/);

const chatBeforeReturn = run('JSON.stringify(draft.messages)');
run('resumeChat()');
assert.equal(run('JSON.stringify(draft.messages)'), chatBeforeReturn);
assert.doesNotMatch(element('#app').innerHTML, /class="summary"/);
assert.equal(run("draft.messages.filter(message => message.role === 'user' && message.text === draft.idea).length"), 1);

run("screen = 'welcome'; render()");
startChat.onclick();
assert.equal(context.location.hash, '#assistant');
assert.equal(run('draft.id'), null);
assert.equal(run('draft.product'), '');
assert.equal(run('draft.messages.length'), 1);
assert.equal(run('draft.messages[0].text'), greetingQuestion);
const pausedProject = lastSave.projects.find(project => project.idea === 'Je veux créer un parfum qui sent la fraise.');
assert.ok(pausedProject?.id);
assert.equal(JSON.stringify(pausedProject.messages), chatBeforeReturn);
run('showRoute()');
assert.equal(run('draft.messages.length'), 1);
assert.equal(lastSave.projects.filter(project => project.id === pausedProject.id).length, 1);
run('screen = "welcome"; render()');
startChat.onclick();
assert.equal(lastSave.projects.length, 2);

const newIdea = {dataset: {action:'new'}};
controls.set('[data-action]', [newIdea]);
run("draft = {...fresh(), idea: 'Un parfum déjà commencé', product: 'Parfum'}; screen = 'saved'; render()");
newIdea.onclick();
assert.equal(context.location.hash, '#assistant');
assert.match(element('#app').innerHTML, /id="chat-form"/);
assert.equal(run('draft.id'), null);
assert.equal(run('draft.messages.some(message => message.role === "user")'), false);
assert.equal(lastSave.projects.some(project => project.idea === 'Un parfum déjà commencé'), true);
assert.equal(lastSave.projects.some(project => project.id === savedProject.id), true);
const savedCount=lastSave.projects.length;
run("screen = 'saved'; render()");
newIdea.onclick();
assert.equal(lastSave.projects.length,savedCount);
run('draft = fresh(); resumeChat(); send("Bonjour")');
assert.equal(run('shownIdea()'), '');
run('send("Je veux créer un savon solide, avec une odeur gourmande.")');
assert.equal(lastSave.draft.product,'Savon');
assert.match(element('#app').innerHTML, /Pistache gourmande/);
assert.match(element('#app').innerHTML, /assets\/olfactory\/pistache-cremeuse\.png/);
assert.doesNotMatch(element('#app').innerHTML, /data-answer|data-scent|data-reference|compare-scents|prepare-brief/);

run('send("Je préfère le caramel.")');
assert.equal(lastSave.draft.intention,'caramel');
assert.match(element('#app').innerHTML, /Doux &amp; crémeux/);
run('send("Un caramel doux et crémeux")');
assert.match(lastSave.draft.intention,/caramel — Doux & crémeux/);
assert.equal(lastSave.draft.character,'Doux & crémeux');

run('send("Propose une référence à la fraise")');
assert.equal(lastSave.draft.messages.at(-1).referenceIds[0], 'DEMO-FRA-01');
assert.match(run('scentMessageText(draft.messages.at(-1))'),/Fraise tendre/);
assert.match(element('#app').innerHTML, /note-top-left/);
assert.doesNotMatch(element('#app').innerHTML, /data-reference/);
run('send("Parlons du budget")');
assert.equal(run('asked'),'budget');
run('send("Budget de 2000 euros")');
assert.match(lastSave.draft.budget,/2000 euros/);

run('send("Voir mon résumé")');
assert.match(element('#app').innerHTML, /Vérifiez votre résumé/);
assert.match(element('#app').innerHTML, /caramel/);
run('resumeChat()');
assert.doesNotMatch(element('#app').innerHTML, /class="summary"/);

const greeting = run('welcomeGreeting()');
assert.match(greeting,/class="sr-only" data-no-translate>Camille\.<\/span>/);
assert.match(greeting,/aria-hidden="true">Camille\.<\/span><br>/);
context.activeProfile.first='gloire de merveille';
assert.match(run('welcomeGreeting()'),/aria-hidden="true">gloire de merveille\.<\/span><br>/);
context.activeProfile.first='Camille.';
assert.match(run('welcomeGreeting()'),/aria-hidden="true">Camille\.<\/span><br>/);
const fullName = 'gloire de merveille.';
const classes = new Set();
context.nameField = {
  isConnected: true,
  dataset: {welcomeName: fullName},
  textContent: fullName,
  classList: {add: value => classes.add(value), remove: value => classes.delete(value)},
};
function advance(delay) {
  const next = [...timers.entries()].find(([, timer]) => timer.delay === delay);
  assert.ok(next, 'Expected a timer at ' + delay + ' ms');
  timers.delete(next[0]);
  next[1].callback();
}
let paint;
context.requestAnimationFrame = callback => { paint = callback; };
let hydration = true;
let whenVisible;
context.document.body = {hasAttribute: () => hydration};
context.MutationObserver = class {
  constructor(callback) { whenVisible = callback; }
  observe() {}
  disconnect() {}
};
run('animateWelcomeName(nameField)');
assert.equal(context.nameField.textContent,fullName);
hydration = false;
whenVisible();
assert.equal(context.nameField.textContent,'');
assert.ok(classes.has('welcome-name-typing'));
paint();
advance(450);
assert.equal(context.nameField.textContent,'g');
run('animateWelcomeName(nameField)');
assert.equal(context.nameField.textContent,'g');
for (let index = 1; index < fullName.length; index++) {
  advance(115);
  assert.equal(context.nameField.textContent,fullName.slice(0,index + 1));
}
assert.equal(classes.has('welcome-name-typing'),false);
