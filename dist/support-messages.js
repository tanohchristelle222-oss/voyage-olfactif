'use strict';

const $ = selector => document.querySelector(selector);
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const { userId, workspace } = window.HorizonAccount;
const storageKey = 'horizon-support-v1:' + userId;
const legacyKey = 'fragrance-demo-v2';
const projects = (workspace.state?.projects ?? []).filter(project => project && typeof project.id === 'string' && project.id);
const projectById = new Map(projects.map(project => [project.id, project]));
const initialProject = new URLSearchParams(location.search).get('project');
let selection = projectById.has(initialProject) ? initialProject : '';
let stored = readMessages();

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

function saveMessages(data) {
  localStorage.setItem(storageKey, JSON.stringify(data));
  stored = data;
}

function readLegacy() {
  const records = readStorage(legacyKey)?.support;
  return Array.isArray(records) ? records.filter(record => record && typeof record.reason === 'string' && record.reason.trim()) : [];
}

function projectName(project) {
  return project.idea || project.product || project.id;
}

function renderBrief() {
  const project = projectById.get(selection);
  const target = $('#message-brief');
  if (!project) {
    target.hidden = true;
    return;
  }
  target.hidden = false;
  const details = [
    ['Produit', project.product], ['Notes souhaitées', project.intention], ['Marché', project.market],
  ].filter(([, value]) => value);
  target.innerHTML = `
    <p class="eyebrow">Rappel du projet</p>
    <h2>${escapeText(projectName(project))}</h2>
    ${details.length ? `<dl>${details.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeText(value)}</dd></div>`).join('')}</dl>` : ''}
    <a href="index.html#projets">Ouvrir Mes projets</a>`;
}

function renderHistory() {
  const entries = stored.entries.filter(entry => !selection || entry.projectId === selection);
  $('#message-history').innerHTML = entries.length ? entries.map(entry => {
    const project = projectById.get(entry.projectId);
    const subject = project ? projectName(project) : entry.projectId ? 'Projet archivé' : 'Question générale';
    const date = entry.createdAt ? new Date(entry.createdAt) : null;
    const time = date && !Number.isNaN(date.getTime()) ? date.toLocaleString(window.HorizonI18n?.locale || 'fr-FR') : '';
    return `
      <article class="message-entry">
        <div class="message-meta"><strong>${escapeText(subject)}</strong><span>Enregistrée</span></div>
        <p>${escapeText(entry.text)}</p>
        ${time || entry.channel ? `<div class="message-meta">${time ? `<time datetime="${escapeText(entry.createdAt)}">${escapeText(time)}</time>` : ''}${entry.channel ? `<span>${escapeText(entry.channel)}</span>` : ''}</div>` : ''}
      </article>`;
  }).join('') : '<p class="message-empty">Aucune demande dans cette conversation.</p>';
}

function selectThread(projectId) {
  selection = projectById.has(projectId) ? projectId : '';
  document.querySelectorAll('[data-message-project]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.messageProject === selection));
  });
  $('#message-project').value = selection;
  renderBrief();
  renderHistory();
}

function renderSupport() {
  window.HorizonShell?.sync();
  const tabs = projects.map(project => `<button type="button" class="message-tab" data-message-project="${escapeText(project.id)}" aria-pressed="false">${escapeText(projectName(project))}</button>`).join('');
  const options = projects.map(project => `<option value="${escapeText(project.id)}">${escapeText(projectName(project))}</option>`).join('');
  $('#app').innerHTML = `
    <div class="messages-page">
      <header class="messages-heading">
        <h1>Vos <em>messages</em>.</h1>
        <p>Retrouvez vos demandes et associez-les à vos projets.</p>
      </header>
      <div class="messages-layout">
        <section class="messages-thread" aria-label="Vos conversations">
          <div class="message-tabs" role="group" aria-label="Filtrer par projet">
            <button type="button" class="message-tab" data-message-project="" aria-pressed="true">Tous les échanges</button>
            ${tabs}
          </div>
          <article id="message-brief" class="message-brief" hidden></article>
          <div id="message-history" class="message-history"></div>
          <form id="message-form" class="message-composer">
            <div class="message-subject">
              <label for="message-project">À propos de</label>
              <select id="message-project"><option value="">Question générale</option>${options}</select>
            </div>
            <label class="sr-only" for="message-text">Votre message</label>
            <textarea id="message-text" required maxlength="1500" rows="3" placeholder="Votre message…"></textarea>
            <div class="message-form-actions">
              <p id="message-status" role="status" aria-live="polite"></p>
              <button class="primary" type="submit">Enregistrer ma demande</button>
            </div>
          </form>
        </section>
        <aside class="message-sidebar" aria-labelledby="message-sidebar-title">
          <h2 id="message-sidebar-title">Vos demandes</h2>
          <p>Vos messages sont conservés dans cet espace sur cet appareil.</p>
          <button id="message-import" type="button" hidden>Importer les anciennes demandes de cet appareil</button>
        </aside>
      </div>
    </div>`;
  document.querySelectorAll('[data-message-project]').forEach(button => {
    button.onclick = () => selectThread(button.dataset.messageProject);
  });
  $('#message-project').onchange = event => selectThread(event.target.value);
  $('#message-form').onsubmit = saveRequest;
  const importer = $('#message-import');
  importer.hidden = stored.legacyImported || !readLegacy().length;
  importer.onclick = () => {
    const previous = readMessages();
    if (previous.legacyImported) return;
    const migrated = readLegacy().slice().reverse().map(record => ({
      id: crypto.randomUUID(), projectId: '', text: record.reason, channel: record.channel,
    }));
    try {
      saveMessages({entries: [...migrated, ...previous.entries], legacyImported: true});
      importer.hidden = true;
      selectThread('');
      $('#message-status').textContent = 'Anciennes demandes importées.';
    } catch {
      $('#message-status').textContent = 'Impossible d’importer les demandes sur cet appareil.';
    }
  };
  selectThread(selection);
}

function saveRequest(event) {
  event.preventDefault();
  const input = $('#message-text');
  const status = $('#message-status');
  const text = input.value.trim();
  if (!text) {
    input.value = '';
    input.reportValidity();
    return;
  }
  const previous = readMessages();
  const projectId = projectById.has($('#message-project').value) ? $('#message-project').value : '';
  const entry = { id: crypto.randomUUID(), projectId, text, createdAt: new Date().toISOString() };
  try {
    saveMessages({...previous, entries: [...previous.entries, entry]});
  } catch {
    status.textContent = 'Impossible d’enregistrer la demande sur cet appareil.';
    return;
  }
  input.value = '';
  selectThread(projectId);
  status.textContent = 'Demande enregistrée.';
}

window.addEventListener('storage', event => {
  if (event.key !== storageKey) return;
  stored = readMessages();
  renderHistory();
  if (stored.legacyImported) $('#message-import').hidden = true;
});
window.addEventListener('horizonlanguagechange', renderHistory);
renderSupport();
launchProfile();
