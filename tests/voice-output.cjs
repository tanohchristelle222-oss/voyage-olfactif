const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const spoken = [];
const preferences = new Map();
const attributes = new Map();
const control = {
  textContent: '',
  setAttribute(name, value) { attributes.set(name, value); },
};
let cancellations = 0;
const french = {lang:'fr-FR',localService:true};
const remote = {lang:'fr-FR',localService:false};
const context = {
  document: {
    body:{}, documentElement:{lang:'fr'},
    querySelector:()=>control, querySelectorAll:()=>[],
  },
  addEventListener(){},
  localStorage:{getItem:key=>preferences.get(key), setItem:(key,value)=>preferences.set(key,value)},
  MutationObserver: class {observe(){}},
  SpeechSynthesisUtterance: class {constructor(text){this.text=text;}},
  speechSynthesis:{
    getVoices:()=>[remote,french],
    speak:utterance=>spoken.push(utterance),
    cancel(){cancellations++;},
  },
};
context.window=context;
vm.runInNewContext(fs.readFileSync('dist/echanti-voice.js','utf8'),context);

const greeting = {role:'bot',text:'Bonjour, je suis Échanti.'};
context.HorizonVoice.speakLatest([greeting]);
assert.equal(spoken.length,1);
assert.equal(spoken[0].text,greeting.text);
assert.equal(spoken[0].voice,french);
context.HorizonVoice.speakLatest([greeting]);
assert.equal(spoken.length,1);
context.HorizonVoice.speakLatest([{role:'user',text:'Mon parfum à la fraise'}]);
assert.equal(spoken.length,1);

control.onclick();
assert.equal(cancellations,1);
assert.equal(attributes.get('aria-pressed'),'false');
assert.equal(preferences.get('horizon-echanti-voice'),'off');
const answer = {role:'bot',text:'Explorons une fraise fraîche.'};
context.HorizonVoice.speakLatest([greeting,answer]);
assert.equal(spoken.length,1);
control.onclick();
assert.equal(spoken.length,2);
assert.equal(spoken[1].text,answer.text);
context.HorizonVoice.stop();
assert.equal(cancellations,2);
console.log('PASS: assistant-only speech, local voice preference, de-duplication, mute, and replay.');
