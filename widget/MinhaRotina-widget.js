// Minha rotina: widget de tarefas do dia para o app Scriptable (iPhone).
// Lê o dados.json do seu repositório privado. Na primeira vez, rode o script
// dentro do Scriptable para colar sua chave do GitHub (fica guardada no Keychain do iPhone).

const OWNER = "GuiMartinsEsp";
const REPO = "Minha_Rotina_data";
const APP_URL = "https://guimartinsesp.github.io/Minha_Rotina/";
const KEY = "minha-rotina-token";

const C = {
  bg: new Color("#0f140c"), card: new Color("#1d2618"), ink: new Color("#ffffff"),
  green: new Color("#9fd26a"), mut: new Color("#a3b196"), dim: new Color("#6f7d64"),
  gold: new Color("#f3d98a"),
};

// ---------- datas ----------
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addD = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return ymd(d); };
const hm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const today = ymd(new Date());
const nowMin = new Date().getHours() * 60 + new Date().getMinutes();

function holiday(s) {
  const y = +s.slice(0, 4);
  const fix = { "01-01": "Confraternização Universal", "04-21": "Tiradentes", "05-01": "Dia do Trabalho", "09-07": "Independência", "10-12": "N. Sra. Aparecida", "11-02": "Finados", "11-15": "Proclamação da República", "11-20": "Consciência Negra", "12-25": "Natal" };
  if (fix[s.slice(5)]) return fix[s.slice(5)];
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  const E = `${y}-${pad(mo)}-${pad(da)}`;
  if (s === addD(E, -48) || s === addD(E, -47)) return "Carnaval";
  if (s === addD(E, -2)) return "Sexta-feira Santa";
  if (s === addD(E, 60)) return "Corpus Christi";
  return null;
}

// ---------- dados ----------
async function token() {
  if (Keychain.contains(KEY)) return Keychain.get(KEY);
  if (!config.runsInApp) return null;
  const a = new Alert();
  a.title = "Chave do GitHub";
  a.message = "Cole a mesma chave que você usa no app Minha rotina. Ela fica guardada só neste iPhone.";
  a.addSecureTextField("github_pat_…");
  a.addAction("Salvar");
  a.addCancelAction("Cancelar");
  if ((await a.present()) === -1) return null;
  const t = a.textFieldValue(0).trim();
  if (t) Keychain.set(KEY, t);
  return t || null;
}

const fm = FileManager.local();
const cachePath = fm.joinPath(fm.documentsDirectory(), "minha-rotina-cache.json");

async function loadData() {
  const t = await token();
  if (!t) return { error: "Abra o Scriptable e rode o script para colar a chave." };
  try {
    const r = new Request(`https://api.github.com/repos/${OWNER}/${REPO}/contents/dados.json?ref=main&t=${Date.now()}`);
    r.headers = { Authorization: "Bearer " + t, Accept: "application/vnd.github.raw+json", "X-GitHub-Api-Version": "2022-11-28" };
    const data = await r.loadJSON();
    if (r.response.statusCode === 401 || r.response.statusCode === 404) {
      if (config.runsInApp) Keychain.remove(KEY);
      return { error: "A chave não abriu o repositório. Rode o script de novo." };
    }
    if (!data || !Array.isArray(data.tasks)) throw new Error("formato");
    fm.writeString(cachePath, JSON.stringify(data));
    return { data };
  } catch (e) {
    if (fm.fileExists(cachePath)) return { data: JSON.parse(fm.readString(cachePath)), stale: true };
    return { error: "Sem conexão com o GitHub." };
  }
}

// ---------- widget ----------
function line(stack, text, size, color, weight = "medium") {
  const t = stack.addText(text);
  t.font = weight === "bold" ? Font.boldRoundedSystemFont(size) : weight === "semibold" ? Font.semiboldRoundedSystemFont(size) : Font.mediumRoundedSystemFont(size);
  t.textColor = color;
  t.lineLimit = 1;
  return t;
}

async function build() {
  const fam = config.widgetFamily || "large";
  const max = { small: 3, medium: 4, large: 10, extraLarge: 14 }[fam] || 4;
  const w = new ListWidget();
  w.backgroundColor = C.bg;
  w.url = APP_URL;
  w.setPadding(14, 16, 14, 16);
  w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);

  const res = await loadData();
  const head = w.addStack();
  head.centerAlignContent();
  const d = new Date();
  line(head, "Hoje", fam === "small" ? 20 : 22, C.ink, "bold");
  head.addSpacer(6);
  if (fam !== "small") line(head, d.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, ""), 13, C.green, "semibold");
  head.addSpacer();

  if (res.error) { w.addSpacer(8); const t = line(w, res.error, 13, C.mut); t.lineLimit = 3; w.addSpacer(); return w; }

  const data = res.data;
  const list = (data.tasks || []).filter(x => x.day === today);
  const done = list.filter(x => x.done).length;
  line(head, list.length ? `${done}/${list.length}` : "", 13, C.mut, "semibold");

  const extras = [];
  const hol = holiday(today);
  if (hol) extras.push("★ " + hol);
  const md = today.slice(5);
  for (const b of (data.bdays || []).filter(b => b.md === md)) extras.push("🎂 " + (b.self ? "Seu aniversário" : b.name));

  w.addSpacer(fam === "small" ? 6 : 8);
  for (const e of extras.slice(0, fam === "small" ? 1 : 2)) { line(w, e, 12, C.gold, "semibold"); w.addSpacer(3); }

  const timed = list.filter(x => !x.allDay).sort((a, b) => a.start - b.start);
  const allDay = list.filter(x => x.allDay);
  // pendentes primeiro; tarefas que já passaram e estão feitas ficam por último
  const rows = [...timed.filter(x => !x.done), ...allDay.filter(x => !x.done), ...timed.filter(x => x.done), ...allDay.filter(x => x.done)];

  if (!rows.length) { w.addSpacer(4); line(w, "Dia livre", 15, C.mut, "semibold"); w.addSpacer(); return w; }

  for (const x of rows.slice(0, max)) {
    const r = w.addStack();
    r.centerAlignContent();
    const live = !x.allDay && !x.done && nowMin >= x.start && nowMin < x.start + x.dur;
    const dot = r.addText(x.done ? "✓" : live ? "●" : "○");
    dot.font = Font.boldRoundedSystemFont(12);
    dot.textColor = x.done ? C.dim : C.green;
    r.addSpacer(6);
    if (fam !== "small") {
      const tm = line(r, x.allDay ? "dia" : hm(x.start), 12, x.done ? C.dim : C.mut, "semibold");
      tm.font = Font.semiboldMonospacedSystemFont(12);
      r.addSpacer(6);
    }
    line(r, x.title || "Sem nome", fam === "small" ? 13 : 14, x.done ? C.dim : C.ink, live ? "bold" : "medium");
    r.addSpacer();
    w.addSpacer(fam === "small" ? 3 : 5);
  }
  if (rows.length > max) line(w, `+${rows.length - max} no app`, 12, C.mut, "semibold");
  w.addSpacer();
  if (res.stale) line(w, "sem conexão, mostrando o último", 10, C.dim);
  return w;
}

const widget = await build();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentLarge();
Script.complete();
