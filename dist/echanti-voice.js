'use strict';
(()=>{
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
const icon='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>';
const copy={fr:{start:'Dicter mon message',stop:'Arrêter la dictée',ready:'Dictez, puis relisez avant d’envoyer. La dictée est assurée par votre navigateur.',listening:'Micro activé… Parlez, puis cliquez pour arrêter.',review:'Dictée terminée. Relisez votre message avant de l’envoyer.',denied:'Accès au micro refusé. Autorisez-le dans votre navigateur ou écrivez votre message.',missing:'Aucun microphone détecté. Vous pouvez écrire votre message.',network:'La dictée est indisponible. Vérifiez la connexion ou écrivez votre message.',silent:'Aucune parole détectée. Réessayez ou écrivez votre message.',unsupported:'La dictée n’est pas disponible dans ce navigateur. Essayez Chrome ou Edge, ou écrivez votre message.',full:'La limite de caractères est atteinte.',error:'La dictée n’a pas pu démarrer. Vous pouvez écrire votre message.'},en:{start:'Dictate my message',stop:'Stop dictation',ready:'Dictate, then review before sending. Dictation is provided by your browser.',listening:'Microphone on… Speak, then click to stop.',review:'Dictation finished. Review your message before sending.',denied:'Microphone access denied. Allow it in your browser or type your message.',missing:'No microphone detected. You can type your message.',network:'Dictation is unavailable. Check your connection or type your message.',silent:'No speech detected. Try again or type your message.',unsupported:'Dictation is unavailable in this browser. Try Chrome or Edge, or type your message.',full:'The character limit has been reached.',error:'Dictation could not start. You can type your message.'}};
let active=null;
const lang=()=>document.documentElement.lang==='en'?'en':'fr';
const synthesis = window.speechSynthesis;
const Utterance = window.SpeechSynthesisUtterance;
const canSpeak = Boolean(synthesis && Utterance);
const voicePreference = 'horizon-echanti-voice';
let voiceEnabled = true;
let lastReply;
let currentUtterance;
try {
  voiceEnabled = localStorage.getItem(voicePreference) !== 'off';
} catch {}

function stopVoice() {
  if (!currentUtterance) return;
  currentUtterance = null;
  synthesis.cancel();
}

function speakReply(reply) {
  if (!canSpeak || !voiceEnabled || active || !reply?.text?.trim()) return;
  stopVoice();
  const text = window.HorizonI18n?.translate(reply.text) || reply.text;
  const utterance = new Utterance(text);
  const language = lang();
  utterance.lang = language === 'en' ? 'en-GB' : 'fr-FR';
  const localVoices = synthesis.getVoices().filter(voice => voice.localService && voice.lang.toLowerCase().startsWith(language));
  utterance.voice = localVoices.find(voice => voice.lang === utterance.lang) ?? localVoices[0] ?? null;
  utterance.rate = 0.96;
  const release = () => {
    if (currentUtterance === utterance) currentUtterance = null;
  };
  utterance.onend = release;
  utterance.onerror = release;
  currentUtterance = utterance;
  synthesis.speak(utterance);
}

function syncVoiceControl() {
  const button = document.querySelector('[data-echanti-voice]');
  if (!button) return;
  button.hidden = !canSpeak;
  const english = lang() === 'en';
  const label = english ? 'Échanti voice' : 'Voix d’Échanti';
  const text = voiceEnabled
    ? (english ? 'Mute voice' : 'Couper la voix')
    : (english ? 'Turn on voice' : 'Activer la voix');
  if (button.textContent !== text) button.textContent = text;
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-pressed', String(voiceEnabled));
  button.onclick = () => {
    voiceEnabled = !voiceEnabled;
    try {
      localStorage.setItem(voicePreference, voiceEnabled ? 'on' : 'off');
    } catch {}
    if (voiceEnabled) speakReply(lastReply);
    else stopVoice();
    syncVoiceControl();
  };
}

window.HorizonVoice = {
  speakLatest(messages) {
    const reply = messages.at(-1);
    if (reply?.role !== 'bot' || lastReply === reply) return;
    lastReply = reply;
    speakReply(reply);
  },
  stop: stopVoice,
};
function mount(input){
 if(input.dataset.voiceReady)return;input.dataset.voiceReady='true';
 const home=input.id==='idea',host=home?document.querySelector('.idea-send'):input.parentElement;if(!host)return;
 const button=document.createElement('button');button.type='button';button.className='voice-button';button.innerHTML=icon;button.setAttribute('aria-pressed','false');button.dataset.noTranslate='';
 const status=document.createElement('p');status.className='voice-status smallnote';status.dataset.noTranslate='';status.setAttribute('role','status');status.id='voice-status-'+input.id;
 button.setAttribute('aria-describedby',status.id);host.insertBefore(button,host.firstChild);host.insertAdjacentElement('afterend',status);
 let key=Speech?'ready':'unsupported',listening=false;
 const refresh=()=>{const c=copy[lang()];button.setAttribute('aria-label',listening?c.stop:c.start);button.title=listening?c.stop:c.start;status.textContent=c[key];};refresh();
 const localeObserver=new MutationObserver(refresh);localeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 button.onclick=()=>{
  if(!Speech){key='unsupported';refresh();return;}
  if(listening){active?.recognition.stop();return;}
  stopVoice();
  active?.recognition.abort();
  const recognition=new Speech();recognition.lang=lang()==='en'?'en-GB':'fr-FR';recognition.interimResults=false;recognition.continuous=true;
  let failed=false;const base=input.value.trim();let spoken='';
  recognition.onstart=()=>{listening=true;key='listening';button.classList.add('listening');button.setAttribute('aria-pressed','true');refresh();};
  recognition.onresult=e=>{if(!input.isConnected){recognition.abort();return;}for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)spoken+=(spoken?' ':'')+e.results[i][0].transcript.trim();const value=[base,spoken].filter(Boolean).join(' ');const limit=input.maxLength>0?input.maxLength:1500;input.value=value.slice(0,limit);input.dispatchEvent(new Event('input',{bubbles:true}));if(value.length>=limit){key='full';failed=true;recognition.stop();refresh();}};
  recognition.onerror=e=>{failed=true;key=({'not-allowed':'denied','service-not-allowed':'denied','audio-capture':'missing','network':'network','no-speech':'silent','aborted':'ready'})[e.error]||'error';refresh();};
  recognition.onend=()=>{listening=false;button.classList.remove('listening');button.setAttribute('aria-pressed','false');if(!failed)key=spoken?'review':'silent';if(active?.recognition===recognition)active=null;refresh();};
  active={recognition,input};try{recognition.start();}catch{active=null;key='error';refresh();}
 };
 input._voiceDispose=()=>localeObserver.disconnect();
}
function sync(){if(active&&!active.input.isConnected){active.recognition.abort();active=null;}document.querySelectorAll('#answer').forEach(mount);syncVoiceControl();}
new MutationObserver(sync).observe(document.body,{childList:true,subtree:true});sync();
window.addEventListener('horizonlanguagechange', syncVoiceControl);
window.addEventListener('pagehide',()=>{active?.recognition.abort();stopVoice();});
})();
