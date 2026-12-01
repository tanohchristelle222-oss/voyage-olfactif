import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  'https://iifelqatqiyikqklfigs.supabase.co',
  'sb_publishable_vftmCnrVX_QiPqbg5zDpoQ_QNiH9UbK',
);

export async function readAccount(user) {
  const { data, error } = await supabase.from('profiles')
    .select('details').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  const metadata = user.user_metadata;
  const defaults = {
    first: typeof metadata.first === 'string' ? metadata.first : '',
    last: typeof metadata.last === 'string' ? metadata.last : '',
    company: typeof metadata.company === 'string' ? metadata.company : '',
    country: typeof metadata.country === 'string' ? metadata.country : '',
    existingClient: metadata.existingClient === true,
    ...(typeof metadata.privacyNoticeVersion === 'string' && {
      privacyNoticeVersion: metadata.privacyNoticeVersion,
      privacyAcceptedAt: user.created_at,
    }),
  };
  if (!data) {
    const { error: insertError } = await supabase.from('profiles')
      .upsert({ user_id: user.id, details: defaults }, { onConflict: 'user_id', ignoreDuplicates: true });
    if (insertError) throw insertError;
  }
  return { ...defaults, ...data?.details, email: user.email };
}

export async function saveAccount(user, details) {
  const { error } = await supabase.from('profiles').upsert({ user_id: user.id, details });
  if (error) throw error;
}

export async function openWorkspace(userId, showStatus) {
  const table = () => supabase.from('project_workspaces');
  const read = async () => {
    const { data, error } = await table().select('state, revision, write_id')
      .eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data;
  };

  let current = await read();
  let pending = null;
  let syncing = false;
  let conflict = false;
  let inFlight = null;
  const recoveryKey = 'horizon-cloud-pending:' + userId;
  try {
    pending = JSON.parse(localStorage.getItem(recoveryKey));
  } catch {
    // The workspace remains available through Supabase.
  }

  function storeRecovery() {
    try {
      if (pending) localStorage.setItem(recoveryKey, JSON.stringify(pending));
      else localStorage.removeItem(recoveryKey);
    } catch {
      if (pending) showStatus('La copie de secours est indisponible. Gardez cette page ouverte.', flush);
    }
  }

  async function flush() {
    if (syncing || !pending || conflict) return;
    syncing = true;
    try {
      while (pending) {
        if (pending.after && current?.write_id === pending.after) {
          pending = { ...pending, base: current.revision, after: null };
          storeRecovery();
        }
        const write = pending;
        inFlight = write.id;
        if (current?.write_id !== write.id) {
          if ((current?.revision ?? 0) !== write.base) {
            conflict = true;
            showStatus('Une autre page a modifié vos projets. Votre copie locale est conservée.', downloadRecovery);
            return;
          }
          const row = { user_id: userId, state: write.state, revision: write.base + 1, write_id: write.id };
          const request = write.base
            ? table().update(row).eq('user_id', userId).eq('revision', write.base)
            : table().upsert(row, { onConflict: 'user_id', ignoreDuplicates: true });
          const { data, error } = await request.select('state, revision, write_id').maybeSingle();
          if (error) throw error;
          current = data ?? await read();
          if (current?.write_id !== write.id) {
            if ((current?.revision ?? 0) === write.base) throw Error('Workspace write was not applied');
            continue;
          }
        }
        pending = pending.id === write.id ? null : { ...pending, base: current.revision, after: null };
        storeRecovery();
      }
      showStatus('');
    } catch {
      showStatus('Synchronisation interrompue. Vos projets sont en attente d’envoi.', flush);
    } finally {
      inFlight = null;
      syncing = false;
    }
  }

  function downloadRecovery() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(pending.state, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'horizon-projets.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  await flush();
  window.addEventListener('online', flush);
  return {
    state: pending?.state ?? current?.state ?? null,
    get pending() { return Boolean(pending); },
    save(state) {
      pending = {
        state: structuredClone(state),
        id: crypto.randomUUID(),
        base: pending?.base ?? current?.revision ?? 0,
        after: inFlight ?? pending?.after ?? pending?.id ?? null,
      };
      storeRecovery();
      if (conflict) showStatus('Une autre page a modifié vos projets. Votre copie locale est conservée.', downloadRecovery);
      else {
        showStatus('Synchronisation des projets…');
        void flush();
      }
    },
  };
}
