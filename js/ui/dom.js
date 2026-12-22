const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const $ = id => document.getElementById(id);
/** Todo texto vindo dos dados passa por aqui antes de entrar no HTML. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);

/** Liga cliques por atributo: { edit: (valor, botão) => … } responde a <button data-edit="…">. */
export const onAction = (root, actions) => root.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button || !root.contains(button)) return;
  for (const [name, run] of Object.entries(actions)) {
    if (name in button.dataset) { run(button.dataset[name], button); return; }
  }
});

const RING = 2 * Math.PI * 20;
export const progressRing = (ratio, label) => `<span class="ring"><svg viewBox="0 0 48 48" aria-hidden="true">
  <circle cx="24" cy="24" r="20"/><circle class="arc" cx="24" cy="24" r="20" stroke-dasharray="${(ratio * RING).toFixed(1)} ${RING.toFixed(1)}"${ratio ? '' : ' hidden'}/></svg><b>${label}</b></span>`;
