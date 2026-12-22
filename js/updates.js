// Instala o app para uso offline e troca para a versão nova assim que ela baixa.
const isBusy = () => !!document.querySelector('dialog[open]') || !!document.activeElement?.matches('input, textarea');

export const watchForUpdates = () => {
  const worker = navigator.serviceWorker;
  if (!worker) return;
  const hadVersion = !!worker.controller;
  let waiting = false;
  const reload = () => { if (waiting && !isBusy()) location.reload(); };

  worker.addEventListener('controllerchange', () => { waiting = hadVersion; reload(); });
  addEventListener('load', async () => {
    const registration = await worker.register('sw.js').catch(() => null);
    document.addEventListener('visibilitychange', () => {
      reload();
      if (document.visibilityState === 'visible') registration?.update().catch(() => {});
    });
  });
};
