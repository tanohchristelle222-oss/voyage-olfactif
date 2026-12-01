const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const legacy = { support: [{id:'SUP-1', reason:'Ancienne demande', channel:'Téléphone'}], samples: [{id:'existing-sample'}] };
const data = new Map([
  ['fragrance-demo-v2', JSON.stringify(legacy)],
  ['horizon-support-v1:second', JSON.stringify({entries: [{text:'Privé'}]})],
]);
const projects = [{id:'P1', idea:'Bain & douche', product:'Savon', intention:'Agrumes', market:'France'}];
const script = fs.readFileSync('dist/support-desk.js', 'utf8');

function start(userId, search, availableProjects) {
  const elements = new Map();
  const element = selector => {
    if (!elements.has(selector)) elements.set(selector, {
      innerHTML:'',value:'',checked:false,focus(){}, setCustomValidity(){}, reportValidity(){return true;}
    });
    return elements.get(selector);
  };
  const context = {
    Date, URLSearchParams, location:{search}, addEventListener(){}, launchProfile(){},
    crypto:require('node:crypto').webcrypto,
    HorizonAccount:{userId, workspace:{state:{projects:availableProjects}}},
    localStorage:{ getItem:key=>data.get(key)??null, setItem:(key,value)=>data.set(key,value) },
    document:{querySelector:element},
  };
  context.window = context;
  vm.runInNewContext(script,context);
  return element;
}

const element = start('first','?project=P1',projects);
assert.match(element('#app').innerHTML,/Parler d’un projet/);
assert.match(element('#app').innerHTML,/Être recontacté/);
assert.equal(element('#support-project-panel').hidden,false);
assert.equal(element('#support-contact-panel').hidden,true);
assert.equal(element('#support-project').value,'P1');
assert.match(element('#support-brief').innerHTML,/Bain &amp; douche/);

const submit = {preventDefault(){}};
element('#support-project-message').value = 'Une question <précise>';
element('#support-project-form').onsubmit(submit);
assert.equal(element('#support-history-panel').open,true);
assert.match(element('#support-history').innerHTML,/&lt;précise&gt;/);
assert.equal(JSON.parse(data.get('horizon-support-v1:first')).entries[0].projectId,'P1');

element('#support-open-contact').onclick();
assert.equal(element('#support-contact-panel').hidden,false);
assert.equal(element('#support-project-panel').hidden,true);
element('#support-by-phone').checked=true;
element('#support-by-phone').onchange();
assert.equal(element('#support-phone').required,true);
element('#support-phone').value='+33 6 12 34 56 78';
element('#support-contact-message').value='Un rappel';
element('#support-contact-form').onsubmit(submit);
assert.deepEqual(JSON.parse(data.get('horizon-support-v1:first')).entries[1].contact,'+33 6 12 34 56 78');

element('#support-open-contact').onclick();
element('#support-by-phone').checked=false;
element('#support-by-email').checked=true;
element('#support-by-email').onchange();
assert.equal(element('#support-phone').disabled,true);
assert.equal(element('#support-email').required,true);
element('#support-email').value='camille@example.test';
element('#support-contact-message').value='Une réponse par e-mail';
element('#support-contact-form').onsubmit(submit);
assert.deepEqual(JSON.parse(data.get('horizon-support-v1:first')).entries[2].channel,'E-mail');

element('#support-import').onclick();
element('#support-import').onclick();
assert.equal(JSON.parse(data.get('horizon-support-v1:first')).entries.filter(entry=>entry.text==='Ancienne demande').length,1);
assert.deepEqual(JSON.parse(data.get('fragrance-demo-v2')),legacy);
assert.doesNotMatch(element('#support-history').innerHTML,/Privé/);

const empty = start('empty','?project=unknown',[]);
assert.doesNotMatch(empty('#app').innerHTML,/id="support-project-form"/);
assert.match(empty('#app').innerHTML,/Ouvrir Mes projets/);
empty('#support-open-contact').onclick();
assert.equal(empty('#support-contact-panel').hidden,false);
console.log('PASS: separate flows, project deep link, phone and email contact, and preserved history.');
