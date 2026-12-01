'use strict';

let activeProfile = window.HorizonAccount.profile;

function launchProfile() {
  applyProfile();
}

function applyProfile() {
  const sidebar = document.querySelector('aside');
  if (!sidebar) return;

  let name = sidebar.querySelector('.profile');
  const footer = sidebar.querySelector('.aside-bottom');
  if (name?.tagName !== 'A' && (name || footer)) {
    const link = document.createElement('a');
    link.className = name?.className ?? 'profile';
    if (name) name.replaceWith(link);
    else footer.append(link);
    name = link;
  }
  if (name) {
    name.href = 'profil.html';
    name.setAttribute('aria-label', 'Modifier mon profil');
    const initials = document.createElement('span');
    initials.textContent = (activeProfile.first?.[0] ?? '') + (activeProfile.last?.[0] ?? '');
    const info = document.createElement('div');
    info.textContent = [activeProfile.first, activeProfile.last].filter(Boolean).join(' ') || 'Mon compte';
    const company = document.createElement('small');
    company.textContent = activeProfile.company;
    info.append(company);
    const arrow = document.createElement('i');
    arrow.textContent = '›';
    name.replaceChildren(initials, info, arrow);
  }

  let button = sidebar.querySelector('#logout');
  if (!button) {
    button = document.createElement('button');
    button.id = 'logout';
    button.className = 'logout';
    sidebar.append(button);
  }
  button.textContent = 'Me déconnecter';
  button.onclick = () => window.HorizonAccount.signOut();
}

async function updateHorizonProfile(changes) {
  const result = await window.HorizonAccount.update(changes);
  if (result.profile) {
    activeProfile = result.profile;
    applyProfile();
  }
  return result;
}
