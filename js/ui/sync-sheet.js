import { config, connect, disconnect, startSync, status } from '../sync.js';
import { readLocal, writeLocal } from '../store.js';
import { plural } from '../domain/text.js';
import { $ } from './dom.js';
import { closeSheet, openSheet } from './sheet.js';
import { toast } from './toast.js';

const SKIP_KEY = 'rotina.sync.skip';
const DEFAULTS = { owner: 'GuiMartinsEsp', repo: 'Minha_Rotina_data', token: '' };

const showStatus = ({ text, kind }) => {
  $('syncDot').className = `sd ${kind}`;
  $('btnSync').setAttribute('aria-label', `Sincronização: ${text || 'desligada'}`);
  if (config()) $('syMsg').textContent = text;
};
const open = () => {
  const current = { ...DEFAULTS, ...config() };
  $('syOwner').value = current.owner;
  $('syRepo').value = current.repo;
  $('syToken').value = current.token;
  $('syMsg').textContent = config() ? status.text : '';
  $('syOff').hidden = !config();
  $('sySkip').hidden = !!config();
  $('syGo').disabled = false;
  $('syGo').textContent = config() ? 'Salvar conexão' : 'Conectar';
  openSheet('syncDlg');
};
const submit = async e => {
  e.preventDefault();
  const next = { owner: $('syOwner').value.trim().replace(/^@/, ''), repo: $('syRepo').value.trim(), token: $('syToken').value.trim() };
  if (!next.owner || !next.repo || !next.token) { $('syMsg').textContent = 'Preencha os três campos.'; return; }
  $('syGo').disabled = true;
  $('syMsg').textContent = 'Conectando…';
  try {
    const received = await connect(next);
    closeSheet('syncDlg');
    toast(received == null ? 'Conectado. Seus dados foram enviados para o GitHub.' : `Conectado. Trouxe seus dados (${plural(received, 'tarefa', 'tarefas')}).`);
  } catch (error) {
    $('syMsg').textContent = error.message || 'Não consegui conectar.';
    $('syGo').disabled = false;
  }
};

export const setUpSync = () => {
  $('btnSync').onclick = open;
  $('sySkip').onclick = () => { writeLocal(SKIP_KEY, 1); closeSheet('syncDlg'); };
  $('syOff').onclick = () => { disconnect(); closeSheet('syncDlg'); toast('Desconectado. Os dados continuam neste aparelho.'); };
  $('syForm').addEventListener('submit', submit);
  startSync({ onStatus: showStatus, onRefused: () => toast('O GitHub recusou a chave. Toque na nuvem para conectar de novo.') });
  if (!config() && !readLocal(SKIP_KEY, 0)) setTimeout(open, 600);
};
