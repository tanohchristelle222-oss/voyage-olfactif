const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const elements = new Map();
const element = selector => {
  if (!elements.has(selector)) elements.set(selector, { innerHTML: '', value: '', showModal() {}, close() {} });
  return elements.get(selector);
};
const saved = { support: [], samples: [{id:'existing-sample'}], orders: [{id:'existing-order'}] };
let persisted = JSON.stringify(saved);
const context = {
  Date, setTimeout() {}, launchProfile() {},
  localStorage: {getItem: () => persisted, setItem: (key, value) => { persisted = value; }},
  document: {querySelector: element},
};
context.window = context;
vm.runInNewContext(fs.readFileSync('dist/support-contact.js','utf8'), context);
element('#support-contact').onclick();
assert.match(element('#modal').innerHTML, /Enregistrer la demande/);
assert.doesNotMatch(element('#modal').innerHTML, /simul|démonstration/i);
element('#reason').value = ' <Mon besoin> ';
element('#channel').value = 'E-mail';
element('#support-form').onsubmit({preventDefault() {}});
assert.match(element('#app').innerHTML, /&lt;Mon besoin&gt;/);
assert.equal(JSON.parse(persisted).support[0].reason, '<Mon besoin>');
assert.deepEqual(JSON.parse(persisted).orders, saved.orders);
assert.deepEqual(JSON.parse(persisted).samples, saved.samples);
assert.doesNotMatch(element('#app').innerHTML, /Mes commandes|commandes\.html|Simulation|Aucun envoi réel/);
assert.match(element('#toasts').innerHTML, /Demande enregistrée/);
console.log('PASS: support requests still save and preserve existing local data.');
