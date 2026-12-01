import { openWorkspace, readAccount, saveAccount, supabase } from './supabase.js';

const root = document.querySelector('#horizon-entry');
const pageScripts = JSON.parse(document.querySelector('#horizon-page-scripts').textContent);
const isAtelier = pageScripts.some(source => source.split('?')[0] === 'atelier.js');
const usesWorkspace = isAtelier || pageScripts.some(source => source.split('?')[0] === 'support-messages.js');
const emailPage = new URL('index.html', location.href).href;
let account;
let workspace;

const countries = [
  'Allemagne', 'Belgique', 'Canada', 'Espagne', 'États-Unis', 'France', 'Italie',
  'Luxembourg', 'Maroc', 'Pays-Bas', 'Portugal', 'Royaume-Uni', 'Suisse', 'Autre pays',
];
const passwordHelp = '8 caractères minimum, dont une majuscule (A–Z), une minuscule (a–z), un chiffre et un caractère spécial (ex. : !, ?, @).';
const passwordSymbols = "!@#$%^&*()_+-=[]{};:|<>?,./~" + String.fromCharCode(34, 39, 92, 96);
const privacyNoticeVersion = '2026-12-01';

function validateNewPassword(input) {
  const value = input.value;
  const valid = value.length >= 8 && /[A-Z]/.test(value) && /[a-z]/.test(value)
    && /[0-9]/.test(value) && Array.from(value).some(character => passwordSymbols.includes(character));
  input.setCustomValidity(!value || valid ? '' : passwordHelp);
}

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
    <p class="eyebrow" data-signup-only hidden>Nouveau compte</p>
    <h2 id="horizon-auth-heading" tabindex="-1">Connexion à votre espace professionnel</h2>
    <p id="horizon-auth-intro" class="muted">Accédez à votre profil et à vos projets Horizon.</p>
    <form id="horizon-auth-form" aria-labelledby="horizon-auth-heading">
      <div class="auth-grid" data-signup-only hidden>
        <div>
          <label for="profile-first">Prénom</label>
          <input id="profile-first" name="first" autocomplete="given-name" maxlength="50" data-signup-required disabled>
        </div>
        <div>
          <label for="profile-last">Nom</label>
          <input id="profile-last" name="last" autocomplete="family-name" maxlength="50" data-signup-required disabled>
        </div>
      </div>
      <label for="profile-email">Adresse e-mail professionnelle</label>
      <input id="profile-email" name="email" type="email" required autocomplete="email">
      <div class="auth-grid" data-signup-only hidden>
        <div>
          <label for="profile-company">Entreprise</label>
          <input id="profile-company" name="company" autocomplete="organization" maxlength="100" data-signup-required disabled>
        </div>
        <div>
          <label for="profile-country">Pays</label>
          <select id="profile-country" name="country" autocomplete="country-name" data-signup-required disabled>
            <option value="">Sélectionnez un pays</option>
            ${countries.map(country => '<option>' + country + '</option>').join('')}
          </select>
        </div>
      </div>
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
      <p id="horizon-password-help" class="auth-field-help" data-signup-only hidden>${passwordHelp}</p>
      <div class="auth-checks" data-signup-only hidden>
        <div class="auth-check">
          <input id="profile-existing-client" name="existingClient" type="checkbox" disabled>
          <label for="profile-existing-client">Je suis déjà client Givaudan</label>
        </div>
        <div class="auth-check">
          <input id="profile-privacy" name="privacy" type="checkbox" data-signup-required disabled>
          <div>
            <label for="profile-privacy">J’accepte que mes données soient utilisées par l’Atelier pour gérer mon compte et mes demandes.</label>
            <a id="horizon-privacy-link" href="#rgpd-notice">En savoir plus</a>
          </div>
        </div>
        <p class="auth-field-help">L’accès à votre profil et à vos projets est protégé par votre compte.</p>
      </div>
      <p id="horizon-auth-status" role="status" aria-live="polite"></p>
      <button class="primary" type="submit">Me connecter</button>
    </form>
    <p class="auth-switch"><span id="horizon-auth-switch-prompt">Pas encore de compte ?</span>
      <a id="horizon-auth-switch" href="#inscription">Créer un compte</a>
    </p>
    <dialog id="rgpd-notice" class="auth-privacy-notice" aria-labelledby="horizon-privacy-title">
      <h3 id="horizon-privacy-title">Les données de votre compte</h3>
      <p>Votre nom, votre adresse e-mail professionnelle, votre entreprise, votre pays et votre statut déclaré de client servent à créer votre profil Horizon et à retrouver vos projets et vos demandes.</p>
      <p>Supabase gère la connexion et héberge votre profil et vos projets. Les règles d’accès limitent la consultation des profils et projets à leurs comptes respectifs.</p>
      <form method="dialog"><button type="submit">Fermer</button></form>
    </dialog>`;

  const form = root.querySelector('form');
  const password = form.elements.password;
  const signupSections = root.querySelectorAll('[data-signup-only]');
  const signupFields = form.querySelectorAll('[data-signup-only] input, [data-signup-only] select');
  const status = root.querySelector('#horizon-auth-status');
  const submit = form.querySelector('button[type=submit]');
  const toggle = root.querySelector('#horizon-auth-switch');
  const reset = root.querySelector('#horizon-auth-reset');
  const visibility = root.querySelector('#horizon-auth-visibility');
  const eyeSlash = visibility.querySelector('[hidden]');
  const heading = root.querySelector('#horizon-auth-heading');
  const intro = root.querySelector('#horizon-auth-intro');
  const switchPrompt = root.querySelector('#horizon-auth-switch-prompt');
  const privacy = root.querySelector('#rgpd-notice');
  root.querySelector('#horizon-privacy-link').onclick = event => {
    event.preventDefault();
    privacy.showModal();
  };
  function setPasswordVisibility(visible) {
    password.type = visible ? 'text' : 'password';
    const label = visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe';
    visibility.setAttribute('aria-label', label);
    visibility.title = label;
    eyeSlash.toggleAttribute('hidden', !visible);
  }
  visibility.onclick = () => setPasswordVisibility(password.type === 'password');
  let signingUp = false;
  let submitting = false;
  function renderAuthMode() {
    signingUp = location.hash === '#inscription';
    root.classList.toggle('auth-signup', signingUp);
    for (const section of signupSections) section.hidden = !signingUp;
    for (const field of signupFields) {
      field.disabled = !signingUp;
      field.required = signingUp && field.hasAttribute('data-signup-required');
    }
    reset.hidden = signingUp;
    setPasswordVisibility(false);
    password.autocomplete = signingUp ? 'new-password' : 'current-password';
    password.minLength = signingUp ? 8 : 0;
    password.setCustomValidity('');
    if (signingUp) password.setAttribute('aria-describedby', 'horizon-password-help');
    else password.removeAttribute('aria-describedby');
    heading.innerHTML = signingUp ? 'Rejoignez l’<em>Atelier</em>.' : 'Connexion à votre espace professionnel';
    intro.textContent = signingUp ? 'Créez votre compte gratuitement, en quelques secondes.' :
      'Accédez à votre profil et à vos projets Horizon.';
    submit.textContent = signingUp ? 'Créer mon compte' : 'Me connecter';
    switchPrompt.textContent = signingUp ? 'Déjà un compte ?' : 'Pas encore de compte ?';
    toggle.textContent = signingUp ? 'Se connecter' : 'Créer un compte';
    toggle.href = signingUp ? '#connexion' : '#inscription';
    status.textContent = '';
  }
  toggle.onclick = event => {
    if (submitting) event.preventDefault();
  };
  window.addEventListener('hashchange', () => {
    renderAuthMode();
    heading.focus({ preventScroll: true });
    root.scrollTo(0, 0);
  });
  password.addEventListener('input', () => {
    if (signingUp) validateNewPassword(password);
  });
  renderAuthMode();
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
    if (submitting) return;
    const creatingAccount = signingUp;
    if (creatingAccount) {
      validateNewPassword(password);
      if (!form.reportValidity()) return;
      for (const name of ['first', 'last', 'company']) {
        const input = form.elements[name];
        if (!input.value.trim()) {
          input.value = '';
          input.reportValidity();
          return;
        }
      }
    }
    submitting = submit.disabled = true;
    status.textContent = '';
    try {
      const fields = new FormData(form);
      const credentials = { email: fields.get('email').trim(), password: fields.get('password') };
      const { data, error } = creatingAccount
        ? await supabase.auth.signUp({ ...credentials, options: {
          emailRedirectTo: emailPage,
          data: {
            first: fields.get('first').trim(),
            last: fields.get('last').trim(),
            company: fields.get('company').trim(),
            country: fields.get('country'),
            existingClient: fields.has('existingClient'),
            privacyNoticeVersion,
          },
        } })
        : await supabase.auth.signInWithPassword(credentials);
      if (error) {
        status.textContent = creatingAccount ? 'Impossible de créer le compte. Vérifiez les informations saisies.' :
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
      submitting = submit.disabled = false;
    }
  };
}

function showRecovery() {
  root.hidden = false;
  root.querySelector('.auth-box').innerHTML = `
    <h2>Choisir un nouveau mot de passe.</h2>
    <form>
      <label for="new-password">Nouveau mot de passe</label>
      <input id="new-password" type="password" autocomplete="new-password" required minlength="8" aria-describedby="horizon-password-help">
      <p id="horizon-password-help" class="auth-field-help">${passwordHelp}</p>
      <p role="status"></p>
      <button class="primary" type="submit">Enregistrer</button>
    </form>`;
  const form = root.querySelector('form');
  const input = form.querySelector('input');
  input.addEventListener('input', () => validateNewPassword(input));
  form.onsubmit = async event => {
    event.preventDefault();
    validateNewPassword(input);
    if (!form.reportValidity()) return;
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
  [account, workspace] = await Promise.all([
    readAccount(user),
    usesWorkspace ? openWorkspace(user.id, showStatus) : null,
  ]);
  window.HorizonAccount = {
    userId: user.id,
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
  await Promise.all(pageScripts.map(source => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    // Load in parallel, but keep the execution order of dependent scripts.
    script.async = false;
    script.src = source;
    script.onload = resolve;
    script.onerror = reject;
    document.body.append(script);
  })));
  supabase.auth.onAuthStateChange((event, nextSession) => {
    if (event === 'SIGNED_OUT' || (event === 'SIGNED_IN' && nextSession?.user.id !== user.id)) {
      document.body.dataset.horizonLoading = '';
      location.reload();
    }
  });
  root.remove();
  delete document.body.dataset.horizonLoading;
  if (isAtelier) importBrowserProjects(user.email);
}

start().catch(() => {
  root.hidden = false;
  root.querySelector('.auth-box').innerHTML = `
    <h2>Impossible d’ouvrir votre espace.</h2>
    <p>Vérifiez votre connexion, puis réessayez.</p>
    <button class="primary" id="horizon-retry" type="button">Réessayer</button>`;
  root.querySelector('#horizon-retry').onclick = () => location.reload();
});
