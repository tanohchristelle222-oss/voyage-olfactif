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
      <span class="pill">Enregistrée</span>
      <h3 style="margin-top:15px">${escapeText(request.id)}</h3>
      <p>${escapeText(request.reason)}</p>
      <span class="muted">Canal souhaité : ${escapeText(request.channel)}</span>
    </div>`).join('');
  $('#app').innerHTML = `
    <h1>Votre accompagnement.</h1>
    <p class="muted">Pour une question sur votre projet, un besoin spécifique ou une référence à préciser.</p>
    <button class="primary" id="support-contact" type="button">Créer une demande</button>
    <section class="support-history" aria-labelledby="support-history-title" style="margin-top:25px">
      <h2 id="support-history-title">Mes demandes</h2>
      ${requests || '<div class="empty">Vous n’avez pas encore de demande d’accompagnement.</div>'}
    </section>`;
  $('#support-contact').onclick = openSupportForm;
}

function openSupportForm() {
  const modal = $('#modal');
  modal.innerHTML = `
    <h2>Nouvelle demande d’accompagnement</h2>
    <form id="support-form">
      <div class="field">
        <label for="reason">Motif de la demande</label>
        <textarea id="reason" required maxlength="500" rows="4" placeholder="Décrivez votre question ou le point sur lequel vous souhaitez être accompagné."></textarea>
      </div>
      <div class="field">
        <label for="channel">Canal de contact préféré</label>
        <select id="channel"><option>E-mail</option><option>Téléphone</option></select>
      </div>
      <p class="notice">Vous pourrez retrouver cette demande dans votre espace sur cet appareil.</p>
      <div class="row"><button class="primary" type="submit">Enregistrer la demande</button>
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
    $('#toasts').innerHTML = '<div class="toast">Demande enregistrée</div>';
    setTimeout(() => { $('#toasts').innerHTML = ''; }, 2500);
  };
  modal.showModal();
}

renderSupport();
try {
  if (!localStorage.getItem(storageKey)) saveSupport();
} catch {}
launchProfile();
