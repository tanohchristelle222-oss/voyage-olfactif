const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const savedProject = { id: 'PRJ-1', idea: 'Une bougie boisée', product: 'Bougie', intention: 'Bois', market: 'France' };
const controls = new Map();
const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, { innerHTML: '', value: '', focus() {}, showModal() {}, close() {}, querySelectorAll: () => [] });
  return elements.get(id);
};
let lastSave;
const context = {
  console, Blob, URL, URLSearchParams, setTimeout() {},
  location: { hash: '#projets', pathname: '/index.html' },
  addEventListener() {},
  activeProfile: {first: 'Camille', email: 'camille@example.test'},
  launchProfile() {},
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
run("draft = {...fresh(), idea: 'Projet à préciser dans la conversation', product: 'Savon'}");
assert.match(run('welcome()'), /placeholder="Ex\. Je veux créer un parfum qui sent la fraise\."><\/textarea>/);
element('#idea').value = '';
run('start()');
assert.equal(run('draft.product'), 'Savon');
run("draft.idea = 'Ma bougie aux agrumes'");
assert.match(run('welcome()'), />Ma bougie aux agrumes<\/textarea>/);
element('#idea').value = 'Je veux créer un parfum qui sent la fraise.';
run('start()');
assert.equal(run('draft.messages[0].role'), 'user');
assert.equal(run('draft.messages[0].text'), element('#idea').value);
assert.match(run('draft.messages[1].text'), /fraise/);
run('resumeChat()');
assert.equal(run("draft.messages.filter(message => message.role === 'user' && message.text === draft.idea).length"), 1);
