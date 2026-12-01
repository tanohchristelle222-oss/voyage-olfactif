'use strict';

const $ = selector => document.querySelector(selector);
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const { userId, workspace, profile = {} } = window.HorizonAccount;
const storageKey = 'horizon-support-v1:' + userId;
const legacyKey = 'fragrance-demo-v2';
const projects = (workspace.state?.projects ?? []).filter(project => project && typeof project.id === 'string' && project.id);
const projectById = new Map(projects.map(project => [project.id, project]));
const initialProject = new URLSearchParams(location.search).get('project');

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function readMessages() {
  const data = readStorage(storageKey);
  return {
    entries: Array.isArray(data?.entries) ? data.entries : [],
    legacyImported: data?.legacyImported === true,
  };
}

function readLegacy() {
  const records = readStorage(legacyKey)?.support;
  return Array.isArray(records) ? records.filter(record => record && typeof record.reason === 'string' && record.reason.trim()) : [];
}

function projectName(project) {
  return project.idea || project.product || project.id;
}

function renderBrief() {
  const project = projectById.get($('#support-project').value);
  const target = $('#support-brief');
  target.hidden = !project;
  if (!project) return;

  const details = [
    ['Produit', project.product], ['Notes souhaitées', project.intention], ['Marché', project.market],
  ].filter(([, value]) => value);
  target.innerHTML = `
    <h3>${escapeText(projectName(project))}</h3>
    ${details.length ? `<dl>${details.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeText(value)}</dd></div>`).join('')}</dl>` : ''}
    <a href="index.html?project=${encodeURIComponent(project.id)}#projets">Ouvrir le brief complet</a>`;
}

function renderHistory() {
  const { entries, legacyImported } = readMessages();
  $('#support-history').innerHTML = entries.length ? entries.slice().reverse().map(entry => {
    const project = projectById.get(entry.projectId);
    const subject = project ? projectName(project) : entry.projectId ? 'Projet archivé' : entry.channel ? 'Demande de contact' : 'Question générale';
    const date = entry.createdAt ? new Date(entry.createdAt) : null;
    const time = date && !Number.isNaN(date.getTime()) ? date.toLocaleString(window.HorizonI18n?.locale || 'fr-FR') : '';
    return `
      <article class="support-record">
        <div><h3>${escapeText(subject)}</h3><span>Enregistrée</span></div>
        <p data-no-translate>${escapeText(entry.text)}</p>
        ${entry.channel || time ? `<div class="support-record-meta">${entry.channel ? `<span>${escapeText(entry.channel)}</span>` : ''}${time ? `<time datetime="${escapeText(entry.createdAt)}">${escapeText(time)}</time>` : ''}</div>` : ''}
      </article>`;
  }).join('') : '<p>Aucune demande pour le moment.</p>';
  $('#support-import').hidden = legacyImported || !readLegacy().length;
}

function setMode(mode) {
  $('#support-choices').hidden = Boolean(mode);
  for (const name of ['project', 'contact']) {
    $('#support-' + name + '-panel').hidden = name !== mode;
  }
  $(mode ? '#support-' + mode + '-title' : '#support-title').focus();
}

function syncContactOptions() {
  const usePhone = $('#support-by-phone').checked;
  const useEmail = $('#support-by-email').checked;
  $('#support-phone-field').hidden = !usePhone;
  $('#support-email-field').hidden = !useEmail;
  $('#support-phone').disabled = !usePhone;
  $('#support-email').disabled = !useEmail;
  $('#support-phone').required = usePhone;
  $('#support-email').required = useEmail;
  $('#support-phone').setCustomValidity('');
}

function saveRequest(event, mode) {
  event.preventDefault();
  const field = $(mode === 'project' ? '#support-project-message' : '#support-contact-message');
  const text = field.value.trim();
  if (!text) {
    field.value = '';
    field.reportValidity();
    return;
  }

  const projectId = mode === 'project' ? $('#support-project').value : '';
  if (mode === 'project' && !projectById.has(projectId)) {
    $('#support-project').reportValidity();
    return;
  }

  const entry = { id: crypto.randomUUID(), projectId, text, createdAt: new Date().toISOString() };
  if (mode === 'contact') {
    const byEmail = $('#support-by-email').checked;
    const contactField = $(byEmail ? '#support-email' : '#support-phone');
    if (!$('#support-by-phone').checked && !byEmail) {
      $('#support-by-phone').reportValidity();
      return;
    }
    if (!byEmail && contactField.value.replace(/\D/g, '').length < 6) {
      contactField.setCustomValidity('Indiquez un numéro de téléphone valide.');
      contactField.reportValidity();
      return;
    }
    if (!contactField.reportValidity()) return;
    entry.channel = byEmail ? 'E-mail' : 'Téléphone';
    entry.contact = contactField.value.trim();
  }

  const current = readMessages();
  try {
    localStorage.setItem(storageKey, JSON.stringify({...current, entries: [...current.entries, entry]}));
  } catch {
    $('#support-status').textContent = 'Impossible d’enregistrer la demande sur cet appareil.';
    return;
  }
  field.value = '';
  renderHistory();
  setMode('');
  $('#support-history-panel').open = true;
  $('#support-status').textContent = 'Demande enregistrée.';
}

function importRequests() {
  const current = readMessages();
  if (current.legacyImported) return;
  const legacy = readLegacy().slice().reverse().map(record => ({
    id: crypto.randomUUID(), projectId: '', text: record.reason, channel: record.channel,
  }));
  try {
    localStorage.setItem(storageKey, JSON.stringify({entries: [...legacy, ...current.entries], legacyImported: true}));
    renderHistory();
    $('#support-status').textContent = 'Anciennes demandes importées.';
  } catch {
    $('#support-status').textContent = 'Impossible d’importer les demandes sur cet appareil.';
  }
}

function renderSupport() {
  window.HorizonShell?.sync();
  const options = projects.map(project => `<option value="${escapeText(project.id)}">${escapeText(projectName(project))}</option>`).join('');
  $('#app').innerHTML = `
    <section class="support-desk" aria-labelledby="support-title">
      <div class="support-intro">
        <h1 id="support-title" tabindex="-1">Comment pouvons-nous vous aider&nbsp;?</h1>
      </div>
      <div id="support-choices" class="support-choices">
        <button id="support-open-project" class="support-choice" type="button">
          <strong>Parler d’un projet</strong>
          <span>Choisissez un projet enregistré et écrivez à propos de son brief.</span>
        </button>
        <button id="support-open-contact" class="support-choice" type="button">
          <strong>Être recontacté</strong>
          <span>Décrivez votre besoin et choisissez le téléphone ou l’e-mail.</span>
        </button>
      </div>

      <section id="support-project-panel" class="support-form-panel" hidden aria-labelledby="support-project-title">
        <h2 id="support-project-title" tabindex="-1">Parler d’un projet</h2>
        ${projects.length ? `<form id="support-project-form">
          <div class="support-field"><label for="support-project">Projet</label>
            <select id="support-project" required><option value="">Choisir un projet</option>${options}</select>
          </div>
          <div id="support-brief" class="support-brief" hidden></div>
          <div class="support-field"><label for="support-project-message">Votre message</label>
            <textarea id="support-project-message" required rows="4" maxlength="1500" placeholder="Sur quel point souhaitez-vous avancer ?"></textarea>
          </div>
          <div class="support-actions"><button class="support-back" type="button" id="support-project-back">Retour</button>
            <button type="submit" class="primary">Enregistrer mon message</button>
          </div>
        </form>` : `<p>Retrouvez ici les projets que vous avez enregistrés dans Horizon.</p>
          <div class="support-actions"><button class="support-back" type="button" id="support-project-back">Retour</button>
            <a href="index.html#projets">Ouvrir Mes projets</a></div>`}
      </section>

      <section id="support-contact-panel" class="support-form-panel" hidden aria-labelledby="support-contact-title">
        <h2 id="support-contact-title" tabindex="-1">Être recontacté</h2>
        <form id="support-contact-form">
          <div class="support-field"><label for="support-contact-message">Comment pouvons-nous vous aider ?</label>
            <textarea id="support-contact-message" required rows="4" maxlength="1500" placeholder="Décrivez votre question ou le problème rencontré."></textarea>
          </div>
          <fieldset class="support-methods">
            <legend>Canal de contact préféré</legend>
            <label><input id="support-by-phone" name="support-channel" type="radio" required> Téléphone</label>
            <label><input id="support-by-email" name="support-channel" type="radio" required> E-mail</label>
          </fieldset>
          <div id="support-phone-field" class="support-field" hidden><label for="support-phone">Numéro de téléphone</label>
            <input id="support-phone" type="tel" autocomplete="tel" maxlength="40" value="${escapeText(profile.phone)}" disabled>
          </div>
          <div id="support-email-field" class="support-field" hidden><label for="support-email">Adresse e-mail</label>
            <input id="support-email" type="email" autocomplete="email" maxlength="254" value="${escapeText(profile.email)}" disabled>
          </div>
          <div class="support-actions"><button class="support-back" type="button" id="support-contact-back">Retour</button>
            <button type="submit" class="primary">Enregistrer la demande de contact</button>
          </div>
        </form>
      </section>

      <p id="support-status" role="status" aria-live="polite"></p>
      <details id="support-history-panel" class="support-history">
        <summary>Mes demandes</summary>
        <div id="support-history"></div>
        <button type="button" id="support-import" class="support-back" hidden>Récupérer mes anciennes demandes</button>
        <p class="support-storage">Demandes enregistrées sur cet appareil.</p>
      </details>
    </section>`;

  $('#support-open-project').onclick = () => setMode('project');
  $('#support-open-contact').onclick = () => setMode('contact');
  $('#support-project-back').onclick = () => setMode('');
  $('#support-contact-back').onclick = () => setMode('');
  if (projects.length) {
    $('#support-project').onchange = renderBrief;
    $('#support-project-form').onsubmit = event => saveRequest(event, 'project');
  }
  $('#support-contact-form').onsubmit = event => saveRequest(event, 'contact');
  $('#support-by-phone').onchange = syncContactOptions;
  $('#support-by-email').onchange = syncContactOptions;
  $('#support-phone').oninput = event => event.target.setCustomValidity('');
  $('#support-import').onclick = importRequests;
  renderHistory();

  if (projectById.has(initialProject)) {
    $('#support-project').value = initialProject;
    renderBrief();
    setMode('project');
  }
}

window.addEventListener('storage', event => {
  if (event.key === storageKey) renderHistory();
});
window.addEventListener('horizonlanguagechange', renderHistory);
renderSupport();
launchProfile();
