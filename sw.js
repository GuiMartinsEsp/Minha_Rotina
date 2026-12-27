// Guarda o app inteiro no aparelho. Cada versão é baixada por completo antes de valer, para nunca misturar
// arquivos de versões diferentes. CACHE e SHELL são escritos por tools/update-sw.mjs: rode antes de publicar.
const CACHE = "minha-rotina-9ff2e46a45d0";
const SHELL = [
  "./",
  "css/base.css",
  "css/day.css",
  "css/food.css",
  "css/habits.css",
  "css/navigation.css",
  "css/sheets.css",
  "css/shopping.css",
  "fonts/nunito.woff2",
  "icons/apple-touch-icon.png",
  "icons/favicon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "index.html",
  "js/domain/calendar.js",
  "js/domain/dates.js",
  "js/domain/day-plan.js",
  "js/domain/duration.js",
  "js/domain/groceries.js",
  "js/domain/habits.js",
  "js/domain/meals.js",
  "js/domain/pantry.js",
  "js/domain/quick-entry.js",
  "js/domain/recipes.js",
  "js/domain/smoking.js",
  "js/domain/text.js",
  "js/github-file.js",
  "js/main.js",
  "js/store.js",
  "js/sync.js",
  "js/ui/day-view.js",
  "js/ui/dock.js",
  "js/ui/dom.js",
  "js/ui/food-sheets.js",
  "js/ui/food-state.js",
  "js/ui/food-view.js",
  "js/ui/gestures.js",
  "js/ui/habit-sheet.js",
  "js/ui/habits-view.js",
  "js/ui/header.js",
  "js/ui/icons.js",
  "js/ui/inbox-sheet.js",
  "js/ui/item-sheet.js",
  "js/ui/pantry-view.js",
  "js/ui/pickers.js",
  "js/ui/recipes-view.js",
  "js/ui/search-sheet.js",
  "js/ui/sheet.js",
  "js/ui/shopping-view.js",
  "js/ui/smoking-view.js",
  "js/ui/sync-sheet.js",
  "js/ui/task-sheet.js",
  "js/ui/toast.js",
  "js/ui/view-state.js",
  "js/updates.js",
  "manifest.webmanifest"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

// Apaga só as cópias antigas deste app: os outros apps em guimartinsesp.github.io dividem o mesmo espaço de cache.
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("minha-rotina-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then(c => c.match(e.request, { ignoreSearch: true }))
    .then(hit => hit || fetch(e.request)));
});
