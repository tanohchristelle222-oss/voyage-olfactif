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
assert.match(element('#app').innerHTML, /Discuter avec Échanti/);
assert.equal(run('draft.messages.length'), 0);

const startChat = {};
controls.set('[data-start]', [startChat]);
run('render()');
startChat.onclick();
assert.match(element('#app').innerHTML, /id="chat-form"/);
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

element('#answer').value = 'Je veux créer un parfum qui sent la fraise.';
element('#chat-form').onsubmit({preventDefault() {}});
assert.equal(run('draft.idea'), element('#answer').value);
assert.equal(run('draft.messages[1].role'), 'user');
assert.equal(run('draft.messages[1].text'), element('#answer').value);
assert.match(run('draft.messages[2].text'), /fraise/);
assert.match(latestSpoken, /fraise/);
run('resumeChat()');
assert.equal(run("draft.messages.filter(message => message.role === 'user' && message.text === draft.idea).length"), 1);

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
assert.match(run('welcome()'), /aria-hidden="true">Camille<\/span>/);
const nameField = element('[data-welcome-name]');
const nameClasses = new Set();
nameField.classList = {add: name => nameClasses.add(name), remove: name => nameClasses.delete(name)};
nameField.textContent = 'gloire de merveille';
run('welcomeNamePlayed=false; animateWelcomeName()');
assert.equal(nameField.textContent,'');
assert.ok(nameClasses.has('welcome-name-typing'));
const nameStart = [...timers.entries()].find(([, timer]) => timer.delay === 240);
assert.ok(nameStart);
timers.delete(nameStart[0]);
nameStart[1].callback();
assert.equal(nameField.textContent,'g');
const nameNext = [...timers.entries()].find(([, timer]) => timer.delay === 105);
assert.ok(nameNext);
timers.delete(nameNext[0]);
nameNext[1].callback();
assert.equal(nameField.textContent,'gl');
for (const letter of 'oire de merveille') {
  const task = [...timers.entries()].find(([, timer]) => timer.delay === 105);
  assert.ok(task);
  timers.delete(task[0]);
  task[1].callback();
  assert.equal(nameField.textContent.at(-1),letter);
}
assert.equal(nameField.textContent,'gloire de merveille');
assert.equal(nameClasses.has('welcome-name-typing'),false);
nameField.textContent = 'Camille';
context.matchMedia = () => ({matches:true});
run('welcomeNamePlayed=false; animateWelcomeName()');
assert.equal(nameField.textContent,'Camille');
delete context.matchMedia;
let loading = true;
let whenVisible;
const pendingBefore = timers.size;
nameField.textContent = 'Camille';
context.document.body = {hasAttribute: () => loading};
context.MutationObserver = class {
  constructor(callback) { whenVisible = callback; }
  observe() {}
  disconnect() {}
};
run('welcomeNamePlayed=false; animateWelcomeName()');
assert.equal(timers.size,pendingBefore);
loading = false;
whenVisible();
assert.equal(timers.size,pendingBefore + 1);
