const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const spoken = [];
const preferences = new Map();
let cancellations = 0;
const french = {lang:'fr-FR',localService:true};
const remote = {lang:'fr-FR',localService:false};
const context = {
  document: {
    body:{}, documentElement:{lang:'fr'},
    querySelectorAll:()=>[],
  },
  addEventListener(){},
  localStorage:{getItem:key=>preferences.get(key)},
  MutationObserver: class {observe(){}},
  SpeechSynthesisUtterance: class {constructor(text){this.text=text;}},
  speechSynthesis:{
    getVoices:()=>[remote,french],
    speak:utterance=>spoken.push(utterance),
    cancel(){cancellations++;},
  },
};
context.window=context;
const source = fs.readFileSync('dist/echanti-voice.js','utf8');
vm.runInNewContext(source,context);

const greeting = {role:'bot',text:'Bonjour, je suis Échanti.'};
context.HorizonVoice.speakLatest([greeting]);
assert.equal(spoken.length,1);
assert.equal(spoken[0].text,greeting.text);
assert.equal(spoken[0].voice,french);
context.HorizonVoice.speakLatest([greeting]);
assert.equal(spoken.length,1);
context.HorizonVoice.speakLatest([{role:'user',text:'Mon parfum à la fraise'}]);
assert.equal(spoken.length,1);

const answer = {role:'bot',text:'Explorons une fraise fraîche.'};
context.HorizonVoice.speakLatest([greeting,answer]);
assert.equal(spoken.length,2);
assert.equal(spoken[1].text,answer.text);
context.HorizonVoice.stop();
assert.equal(cancellations,2);

preferences.set('horizon-echanti-voice','off');
const muted = {...context};
muted.window = muted;
vm.runInNewContext(source,muted);
muted.HorizonVoice.speakLatest([greeting]);
assert.equal(spoken.length,2);
console.log('PASS: assistant-only speech, de-duplication, stop, and existing mute preference.');
