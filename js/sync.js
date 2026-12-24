// Sincronização: vale a versão com o savedAt mais novo; sem internet, tenta de novo depois.
import { adopt, adoptNew, onLocalEdit, readLocal, savedAt, snapshot, writeLocal } from './store.js';
import { checkAccess, readFile, writeFile } from './github-file.js';

const CONFIG_KEY = 'rotina.sync.cfg';
const BASE_KEY = 'rotina.sync.base';
const PUSH_DELAY = 2500;
const RETRY_DELAY = 20000;

const sync = { config: readLocal(CONFIG_KEY, null), sha: null, timer: null, busy: false, dirty: false };
export const status = { text: sync.config ? 'Conectado' : '', kind: sync.config ? 'on' : '' };
export const config = () => sync.config;

let onStatus = () => {};
let onRefused = () => {};
const setStatus = (text, kind = sync.config ? 'on' : '') => { Object.assign(status, { text, kind }); onStatus(status); };
const setSynced = () => setStatus(`Sincronizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`);
const setOffline = () => setStatus('Sem internet, salvo no aparelho', 'err');

const base = () => readLocal(BASE_KEY, 0);
const setBase = v => writeLocal(BASE_KEY, v || 0);
const adoptRemote = remote => { adopt(remote); setBase(remote.savedAt); };

const schedulePush = delay => { clearTimeout(sync.timer); sync.timer = setTimeout(push, delay); };
const fail = error => {
  sync.dirty = true;
  if (error?.status === 401 || error?.status === 403) {
    setStatus('Chave do GitHub recusada', 'err');
    onRefused();
    return;
  }
  if (navigator.onLine) setStatus('Não sincronizou, tentando de novo', 'err'); else setOffline();
  schedulePush(RETRY_DELAY);
};

const send = async () => {
  const mine = snapshot();
  let result = await writeFile(sync.config, mine, sync.sha);
  if (result.conflict) {
    const remote = await readFile(sync.config);
    sync.sha = remote.sha;
    if ((remote.data?.savedAt || 0) > (mine.savedAt || 0)) {
      adoptRemote(remote.data);
      setStatus('Atualizado com o outro aparelho');
      return;
    }
    result = await writeFile(sync.config, mine, sync.sha);
    if (result.conflict) throw new Error('conflito');
  }
  sync.sha = result.sha;
  setBase(mine.savedAt);
  setSynced();
};

async function push() {
  if (!sync.config || sync.busy || !sync.dirty) return;
  if (!navigator.onLine) { setOffline(); return; }
  sync.busy = true;
  sync.dirty = false;
  try { await send(); } catch (error) { fail(error); } finally { sync.busy = false; }
  if (sync.dirty && status.kind !== 'err') schedulePush(PUSH_DELAY); // editou enquanto enviava
}

async function pull() {
  if (!sync.config || sync.busy) return;
  if (!navigator.onLine) { setOffline(); return; }
  sync.busy = true;
  let localIsNewer = false;
  try {
    const remote = await readFile(sync.config);
    sync.sha = remote.sha;
    if (remote.data) adoptNew(remote.data);
    const theirs = remote.data ? remote.data.savedAt || 0 : -1;
    const mine = savedAt();
    if (remote.data && (!base() || theirs > mine)) {
      if (theirs !== mine) adoptRemote(remote.data); else setBase(theirs);
    } else localIsNewer = theirs < mine;
    if (!localIsNewer) setSynced();
  } catch (error) { fail(error); } finally { sync.busy = false; }
  if (localIsNewer) sync.dirty = true;
  if (sync.dirty && status.kind !== 'err') push();
}

/** Conecta e devolve quantas tarefas vieram, ou null se os dados daqui é que foram enviados. */
export const connect = async next => {
  await checkAccess(next);
  const remote = await readFile(next);
  sync.config = next;
  sync.sha = remote.sha;
  writeLocal(CONFIG_KEY, next);
  if (!remote.data) { sync.dirty = true; await push(); return null; }
  adoptRemote(remote.data);
  setSynced();
  return (remote.data.tasks || []).length;
};

export const disconnect = () => {
  clearTimeout(sync.timer);
  sync.config = null;
  localStorage.removeItem(CONFIG_KEY);
  localStorage.removeItem(BASE_KEY);
  setStatus('');
};

export const startSync = handlers => {
  ({ onStatus, onRefused } = handlers);
  onStatus(status);
  onLocalEdit(() => {
    if (!sync.config) return;
    sync.dirty = true;
    setStatus('Salvando…');
    schedulePush(PUSH_DELAY);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { pull(); return; }
    if (sync.dirty) { clearTimeout(sync.timer); push(); }
  });
  addEventListener('online', () => (sync.dirty ? push() : pull()));
  addEventListener('offline', setOffline);
  if (sync.config) setTimeout(pull, 300);
};
