const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const legacy = { support: [{id:'SUP-1', reason:'Ancienne demande', channel:'Téléphone'}], samples: [{id:'existing-sample'}] };
const data = new Map([
  ['fragrance-demo-v2', JSON.stringify(legacy)],
  ['horizon-support-v1:second', JSON.stringify({entries: [{text:'Privé'}]})],
]);
const projects = [
  {id:'P1', idea:'Bain & douche', product:'Savon', intention:'Agrumes', market:'France'},
  {id:'P2', idea:'Bougie', intention:'Boisée'},
];
const elements = new Map();
const element = selector => {
  if (!elements.has(selector)) elements.set(selector, { innerHTML: '', value: '', setAttribute() {}, setCustomValidity() {}, reportValidity() {} });
  return elements.get(selector);
};
const projectTab = {dataset: {messageProject:'P1'}, setAttribute() {}};
const generalTab = {dataset: {messageProject:''}, setAttribute() {}};
const context = {
  Date, URLSearchParams, location:{search:''}, addEventListener() {}, launchProfile() {},
  crypto: require('node:crypto').webcrypto,
  HorizonAccount:{userId:'first', workspace:{state:{projects}}},
  localStorage: {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value)},
  document: {querySelector: element, querySelectorAll: () => [generalTab, projectTab]},
};
context.window = context;
vm.runInNewContext(fs.readFileSync('dist/support-messages.js','utf8'), context);
assert.match(element('#app').innerHTML, /Vos <em>messages/);
assert.match(element('#app').innerHTML, /Enregistrer ma demande/);
assert.equal(element('#message-brief').hidden, true);

projectTab.onclick();
assert.equal(element('#message-brief').hidden, false);
assert.match(element('#message-brief').innerHTML, /Bain &amp; douche/);
assert.match(element('#message-brief').innerHTML, /Agrumes/);
assert.equal(element('#message-project').value, 'P1');

element('#message-text').value = ' <Mon besoin> ';
element('#message-form').onsubmit({preventDefault() {}});
assert.match(element('#message-history').innerHTML, /&lt;Mon besoin&gt;/);
assert.equal(JSON.parse(data.get('horizon-support-v1:first')).entries[0].projectId, 'P1');
assert.match(element('#message-status').textContent, /Demande enregistrée/);

element('#message-project').onchange({target:{value:'P2'}});
assert.doesNotMatch(element('#message-history').innerHTML, /Mon besoin/);
generalTab.onclick();
assert.match(element('#message-history').innerHTML, /Mon besoin/);
assert.doesNotMatch(element('#message-history').innerHTML, /Ancienne demande|Privé/);

element('#message-import').onclick();
element('#message-import').onclick();
assert.equal(JSON.parse(data.get('horizon-support-v1:first')).entries.filter(entry => entry.text === 'Ancienne demande').length, 1);
assert.deepEqual(JSON.parse(data.get('fragrance-demo-v2')), legacy);
assert.equal(JSON.parse(data.get('horizon-support-v1:second')).entries[0].text, 'Privé');

projectTab.onclick();
assert.match(element('#message-brief').innerHTML, /index\.html\?project=P1#projets/);
generalTab.onclick();
element('#message-callback').checked = true;
element('#message-callback').onchange();
assert.equal(element('#message-phone').required, true);
element('#message-text').value = 'Un rappel pour en discuter';
element('#message-phone').value = '+33 6 12 34 56 78';
element('#message-form').onsubmit({preventDefault() {}});
const call = JSON.parse(data.get('horizon-support-v1:first')).entries.at(-1);
assert.deepEqual([call.channel, call.contact], ['Téléphone', '+33 6 12 34 56 78']);
element('#message-callback').checked = true;
element('#message-email-choice').checked = true;
element('#message-email-choice').onchange();
assert.equal(element('#message-email').required, true);
assert.equal(element('#message-phone').disabled, true);
element('#message-email').value = 'camille@example.test';
element('#message-text').value = 'J’aimerais recevoir une réponse par e-mail';
element('#message-form').onsubmit({preventDefault() {}});
const reply = JSON.parse(data.get('horizon-support-v1:first')).entries.at(-1);
assert.deepEqual([reply.channel, reply.contact], ['E-mail', 'camille@example.test']);
console.log('PASS: project selection, separate histories, local account isolation, and explicit one-time import.');

const emptyElements = new Map();
const emptyElement = selector => {
  if (selector === '#message-project') return null;
  if (!emptyElements.has(selector)) emptyElements.set(selector, {innerHTML:'',value:'',setCustomValidity() {},reportValidity() {}});
  return emptyElements.get(selector);
};
const empty = {
  ...context,
  HorizonAccount:{userId:'empty', workspace:{state:null}},
  document:{querySelector:emptyElement,querySelectorAll:()=>[]},
};
empty.window = empty;
vm.runInNewContext(fs.readFileSync('dist/support-messages.js','utf8'), empty);
assert.doesNotMatch(emptyElement('#app').innerHTML, /Filtrer par projet|id="message-project"|message-sidebar/);
assert.match(emptyElement('#message-history').innerHTML, /Aucun message/);
emptyElement('#message-text').value = 'Une question générale';
emptyElement('#message-form').onsubmit({preventDefault() {}});
assert.equal(JSON.parse(data.get('horizon-support-v1:empty')).entries[0].projectId,'');
assert.match(emptyElement('#message-history').innerHTML,/Une question générale/);
console.log('PASS: an empty workspace shows no project controls and can save a general request.');
