import { openWorkspace, readAccount, saveAccount, supabase } from './supabase.js';

const root = document.querySelector('#horizon-entry');
const pageScripts = JSON.parse(document.querySelector('#horizon-page-scripts').textContent);
const emailPage = new URL('index.html', location.href).href;
let account;
let workspace;

function showStatus(message, action) {
  let banner = document.querySelector('#horizon-sync');
  if (!banner) {
    banner = document.createElement('aside');
    banner.id = 'horizon-sync';
    banner.className = 'horizon-sync';
    banner.setAttribute('role', 'status');
    document.body.append(banner);
  }
  banner.hidden = !message;
  banner.replaceChildren(document.createTextNode(message));
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Réessayer / récupérer';
    button.onclick = action;
    banner.append(' ', button);
  }
}

function showAuth() {
  root.hidden = false;
  root.querySelector('.auth-box').innerHTML = `
    <h2>Connexion à votre espace professionnel</h2>
    <p class="muted">Accédez à votre profil et à vos projets Horizon.</p>
    <form id="horizon-auth-form">
      <label for="profile-email">Adresse e-mail professionnelle</label>
      <input id="profile-email" name="email" type="email" required autocomplete="email">
      <div class="auth-password-label">
        <label for="profile-password">Mot de passe</label>
        <button id="horizon-auth-reset" class="auth-reset" type="button">Mot de passe oublié ?</button>
      </div>
      <div class="auth-password-field">
        <input id="profile-password" name="password" type="password" required autocomplete="current-password">
        <button id="horizon-auth-visibility" class="auth-visibility" type="button"
          aria-label="Afficher le mot de passe" aria-controls="profile-password" title="Afficher le mot de passe">
          <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/>
            <circle cx="12" cy="12" r="3"/>
            <path d="m3 3 18 18" hidden/>
          </svg>
        </button>
      </div>
      <div id="account-details" hidden>
        <label for="profile-first">Prénom</label>
        <input id="profile-first" name="first" autocomplete="given-name" maxlength="50">
        <label for="profile-last">Nom</label>
        <input id="profile-last" name="last" autocomplete="family-name" maxlength="50">
        <label for="profile-company">Entreprise</label>
        <input id="profile-company" name="company" autocomplete="organization" maxlength="100">
      </div>
      <p id="horizon-auth-status" role="status" aria-live="polite"></p>
      <button class="primary" type="submit">Me connecter</button>
    </form>
    <button id="horizon-auth-switch" type="button">Créer un compte</button>`;

  const form = root.querySelector('form');
  const password = form.elements.password;
  const details = root.querySelector('#account-details');
  const status = root.querySelector('#horizon-auth-status');
  const submit = form.querySelector('button');
  const toggle = root.querySelector('#horizon-auth-switch');
  const reset = root.querySelector('#horizon-auth-reset');
  const visibility = root.querySelector('#horizon-auth-visibility');
  const eyeSlash = visibility.querySelector('[hidden]');
  function setPasswordVisibility(visible) {
    password.type = visible ? 'text' : 'password';
    const label = visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe';
    visibility.setAttribute('aria-label', label);
    visibility.title = label;
    eyeSlash.toggleAttribute('hidden', !visible);
  }
  visibility.onclick = () => setPasswordVisibility(password.type === 'password');
  let signingUp = false;
  toggle.onclick = () => {
    signingUp = !signingUp;
    details.hidden = !signingUp;
    reset.hidden = signingUp;
    setPasswordVisibility(false);
    for (const input of details.querySelectorAll('input')) input.required = signingUp;
    password.autocomplete = signingUp ? 'new-password' : 'current-password';
    password.minLength = signingUp ? 8 : 0;
    root.querySelector('.auth-box h2').textContent = signingUp ? 'Créer votre compte professionnel' : 'Connexion à votre espace professionnel';
    submit.textContent = signingUp ? 'Créer mon compte' : 'Me connecter';
    toggle.textContent = signingUp ? 'J’ai déjà un compte' : 'Créer un compte';
    status.textContent = '';
  };
  reset.onclick = async () => {
    if (!form.elements.email.reportValidity()) return;
    reset.disabled = true;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(form.elements.email.value, {
        redirectTo: emailPage + '?recovery=1',
      });
      status.textContent = error ? 'Impossible d’envoyer le lien pour le moment.' :
        'Si cette adresse possède un compte, consultez votre messagerie.';
    } finally {
      reset.disabled = false;
    }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    toggle.disabled = true;
    status.textContent = '';
    try {
      const { email, password, first, last, company } = Object.fromEntries(new FormData(form));
      const credentials = { email: email.trim(), password };
      const { data, error } = signingUp
        ? await supabase.auth.signUp({ ...credentials, options: {
          emailRedirectTo: emailPage,
          data: { first: first.trim(), last: last.trim(), company: company.trim() },
        } })
        : await supabase.auth.signInWithPassword(credentials);
      if (error) {
        status.textContent = signingUp ? 'Impossible de créer le compte. Vérifiez les informations saisies.' :
          'Connexion impossible. Vérifiez votre adresse, votre mot de passe et la confirmation de votre e-mail.';
      } else if (data.session) {
        location.reload();
      } else {
        status.textContent = 'Confirmez votre adresse avec le lien reçu par e-mail.';
        form.elements.password.value = '';
      }
    } catch {
      status.textContent = 'Supabase est temporairement inaccessible. Réessayez.';
    } finally {
      submit.disabled = false;
      toggle.disabled = false;
    }
  };
}

function showRecovery() {
  root.querySelector('.auth-box').innerHTML = `
    <h2>Choisir un nouveau mot de passe.</h2>
    <form>
      <label for="new-password">Nouveau mot de passe</label>
      <input id="new-password" type="password" autocomplete="new-password" required minlength="8">
      <p role="status"></p>
      <button class="primary" type="submit">Enregistrer</button>
    </form>`;
  const form = root.querySelector('form');
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const { error } = await supabase.auth.updateUser({ password: form.querySelector('input').value });
      if (!error) location.replace(emailPage);
      else form.querySelector('[role=status]').textContent = 'Impossible de modifier le mot de passe. Demandez un nouveau lien.';
    } finally {
      button.disabled = false;
    }
  };
}

function importBrowserProjects(email) {
  if (workspace.state || workspace.pending) return;
  let previous;
  try {
    previous = JSON.parse(localStorage.getItem('atelier-fragrances-v3:' + email.toLowerCase()));
  } catch {
    return;
  }
  if (!previous?.draft || !Array.isArray(previous.projects)) return;
  if (!previous.projects.length && !previous.draft.idea) return;
  const notice = document.createElement('div');
  notice.className = 'horizon-sync';
  notice.textContent = 'Des projets pour cette adresse sont enregistrés dans ce navigateur. ';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Importer mes projets';
  button.onclick = () => {
    workspace.save(previous);
    location.reload();
  };
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = 'Plus tard';
  dismiss.onclick = () => notice.remove();
  notice.append(button, ' ', dismiss);
  document.body.append(notice);
}

async function start() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session) {
    showAuth();
    return;
  }
  if (new URL(location.href).searchParams.get('recovery') === '1') {
    showRecovery();
    return;
  }

  const user = session.user;
  [account, workspace] = await Promise.all([readAccount(user), openWorkspace(user.id, showStatus)]);
  window.HorizonAccount = {
    profile: account,
    workspace,
    async update(changes) {
      const { email, ...details } = { ...account, ...changes };
      try {
        await saveAccount(user, details);
        account = { ...details, email: user.email };
        if (email && email !== user.email) {
          const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: emailPage });
          return { ok: !error, profile: account, message: error ? undefined : 'Confirmez le changement d’adresse par e-mail.', error: error ? 'Le profil a été enregistré. Le changement d’adresse a échoué.' : undefined };
        }
        return { ok: true, profile: account };
      } catch {
        return { ok: false, error: 'Impossible d’enregistrer le profil. Réessayez.' };
      }
    },
    async signOut() {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) showStatus('Déconnexion impossible. Réessayez.', () => window.HorizonAccount.signOut());
      else location.reload();
    },
  };
  for (const source of pageScripts) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = source;
      script.onload = resolve;
      script.onerror = reject;
      document.body.append(script);
    });
  }
  supabase.auth.onAuthStateChange((event, nextSession) => {
    if (event === 'SIGNED_OUT' || (event === 'SIGNED_IN' && nextSession?.user.id !== user.id)) {
      document.body.dataset.horizonLoading = '';
      location.reload();
    }
  });
  root.remove();
  delete document.body.dataset.horizonLoading;
  importBrowserProjects(user.email);
}

start().catch(() => {
  root.querySelector('.auth-box').innerHTML = `
    <h2>Impossible d’ouvrir votre espace.</h2>
    <p>Vérifiez votre connexion, puis réessayez.</p>
    <button class="primary" id="horizon-retry" type="button">Réessayer</button>`;
  root.querySelector('#horizon-retry').onclick = () => location.reload();
});
