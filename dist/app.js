'use strict';

const $ = selector => document.querySelector(selector);
const escapeText = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const storageKey = 'fragrance-demo-v2';
let state;
try {
  state = JSON.parse(localStorage.getItem(storageKey));
} catch {}
state ??= {
  samples: [{id: 'ECH-DEMO-042', product: 'FL-CIT-01', status: 'En préparation'}],
  support: [],
};
if (!Array.isArray(state.support)) state.support = [];

function saveSupport() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function renderSupport() {
  window.HorizonShell?.sync();
  const requests = state.support.map(request => `
    <div class="card" style="margin-bottom:15px">
      <span class="pill">Enregistrée · Simulation</span>
      <h3 style="margin-top:15px">${escapeText(request.id)}</h3>
      <p>${escapeText(request.reason)}</p>
      <span class="muted">Canal souhaité : ${escapeText(request.channel)} · Aucun envoi réel</span>
    </div>`).join('');
  $('#app').innerHTML = `
    <div class="eyebrow">L’humain reste à vos côtés</div>
    <h1>Votre accompagnement.</h1>
    <p class="muted">Pour un besoin spécifique ou une référence à préciser.</p>
    <button class="primary" id="support-contact" type="button">Préparer une demande de contact ↗</button>
    <div style="margin-top:25px">${requests || '<div class="empty">Vous n’avez pas encore de demande de contact.</div>'}</div>`;
  $('#support-contact').onclick = openSupportForm;
}

function openSupportForm() {
  const modal = $('#modal');
  modal.innerHTML = `
    <div class="eyebrow">Un relais humain</div>
    <h2>Préparer un contact commercial</h2>
    <form id="support-form">
      <label for="reason">Votre besoin</label>
      <input id="reason" required maxlength="500" value="Je souhaite être accompagné dans le choix d’une référence.">
      <label for="channel">Canal préféré</label>
      <select id="channel"><option>E-mail</option><option>Téléphone</option></select>
      <p class="notice">Cette demande sera enregistrée dans la démonstration. Aucun message ne sera envoyé à un commercial.</p>
      <div class="row"><button class="primary" type="submit">Confirmer la demande simulée</button>
        <button id="support-cancel" type="button">Annuler</button></div>
      <p id="support-error" role="status"></p>
    </form>`;
  $('#support-cancel').onclick = () => modal.close();
  $('#support-form').onsubmit = event => {
    event.preventDefault();
    const reason = $('#reason').value.trim();
    if (!reason) {
      $('#reason').value = '';
      $('#reason').reportValidity();
      return;
    }
    const request = { id: 'SUP-' + Date.now().toString().slice(-6), reason, channel: $('#channel').value };
    state.support.unshift(request);
    try {
      saveSupport();
    } catch {
      state.support.shift();
      $('#support-error').textContent = 'Impossible d’enregistrer la demande dans ce navigateur.';
      return;
    }
    modal.close();
    renderSupport();
    $('#toasts').innerHTML = '<div class="toast">Demande simulée enregistrée</div>';
    setTimeout(() => { $('#toasts').innerHTML = ''; }, 2500);
  };
  modal.showModal();
}

renderSupport();
try {
  if (!localStorage.getItem(storageKey)) saveSupport();
} catch {}
launchProfile();
