// Widget "Programação": o que está acontecendo agora e as próximas tarefas, de hoje ou dos próximos dias.
// Lê o dados.json do seu repositório privado. Na primeira vez, rode o script dentro do Scriptable para colar sua chave do GitHub.

const OWNER = "GuiMartinsEsp";
const REPO = "Minha_Rotina_data";
const APP_URL = "https://guimartinsesp.github.io/Minha_Rotina/";
const KEY = "minha-rotina-token";

const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const today = ymd(new Date());
const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
const at = m => { const d = new Date(); d.setHours(0, m, 0, 0); return d; };
const fdur = m => m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)}h${pad(m % 60)}` : `${m / 60}h`;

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
function txt(stack, s, size, color, weight = "medium", lines = 1) {
  const t = stack.addText(s);
  t.font = { bold: Font.boldRoundedSystemFont, semibold: Font.semiboldRoundedSystemFont, medium: Font.mediumRoundedSystemFont, regular: Font.regularRoundedSystemFont }[weight](size);
  t.textColor = color;
  t.lineLimit = lines;
  return t;
}

const C = {
  bg: Color.dynamic(new Color("#ffffff"), new Color("#141a11")),
  ink: Color.dynamic(new Color("#1b2414"), new Color("#ffffff")),
  mut: Color.dynamic(new Color("#7a8670"), new Color("#9aa88f")),
  line: Color.dynamic(new Color("#e3e8dc"), new Color("#2d3a25")),
  soft: Color.dynamic(new Color("#eef2e8"), new Color("#222b1d")),
};
const SYM = { check: "checkmark", nosmoke: "nosign", noalc: "wineglass", zen: "leaf", bell: "bell.fill", study: "graduationcap.fill", book: "book.fill", laptop: "laptopcomputer", people: "person.2.fill", chat: "bubble.left.fill", phone: "phone.fill", cart: "cart.fill", home: "house.fill", leaf: "leaf.fill", car: "car.fill", weight: "dumbbell.fill", run: "figure.run", walk: "figure.walk", coffee: "cup.and.saucer.fill", cake: "birthday.cake.fill", gift: "gift.fill", heart: "heart.fill", money: "dollarsign", music: "music.note", box: "shippingbox.fill", star: "star.fill", sun: "sun.max.fill", moon: "moon.fill" };
const R = 30, LEFT = 30;

function icon(stack, name, color, live, r = R) {
  const c = stack.addStack();
  c.size = new Size(r, r); c.cornerRadius = r / 2; c.centerAlignContent();
  c.backgroundColor = live ? color : C.soft;
  const sym = SFSymbol.named(SYM[name] || "circle.fill") || SFSymbol.named("circle.fill");
  const i = c.addImage(sym.image);
  i.imageSize = new Size(r * 0.47, r * 0.47); i.tintColor = live ? Color.white() : color;
}
function connector(w, h, left = LEFT) {
  const s = w.addStack(); s.layoutHorizontally();
  s.addSpacer((left - 2) / 2);
  const l = s.addStack(); l.size = new Size(2, h); l.backgroundColor = C.line;
}

async function build() {
  const fam = config.widgetFamily || "large";
  const w = new ListWidget();
  w.backgroundColor = C.bg;
  w.url = APP_URL;
  w.setPadding(14, 16, 14, 16);
  const res = await loadData();
  if (res.error) { txt(w, res.error, 13, C.mut, "medium", 4); w.addSpacer(); return w; }
  const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"], MO = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const dt = new Date();
  const longDate = d => `${WD[d.getDay()]}., ${d.getDate()} de ${MO[d.getMonth()]}`;
  const h = txt(w, longDate(dt), fam === "small" ? 13 : 15, new Color("#9fd26a"), "bold");
  h.textColor = Color.dynamic(new Color("#3f5623"), new Color("#9fd26a"));
  w.addSpacer(fam === "small" ? 6 : 10);
  const data = res.data, sleep = data.anchors?.sleep ?? 1380;
  const tm = data.tasks.filter(x => x.day === today && !x.allDay && !x.done && x.start + x.dur > nowMin).sort((a, b) => a.start - b.start);
  const items = tm.map(x => ({ x }));
  if (sleep > nowMin) items.push({ anchor: true, start: sleep });
  const max = { small: 2, medium: 2, large: 5, extraLarge: 8 }[fam] || 5;
  // depois de hoje entram as tarefas dos próximos dias, com as de dia inteiro no fim de cada dia
  const later = data.tasks.filter(x => x.day > today && !x.done)
    .sort((a, b) => a.day.localeCompare(b.day) || !!a.allDay - !!b.allDay || a.start - b.start);
  items.push(...later.map(x => ({ x })));
  const shown = items.slice(0, max);
  // o descanso cede o lugar quando, sem isso, nenhuma tarefa futura apareceria
  const isNext = it => it.x && (it.x.day > today || it.x.start > nowMin);
  if (shown.length === max && shown[max - 1].anchor && !shown.some(isNext) && later.length) shown[max - 1] = { x: later[0] };

  // próxima atualização: quando a primeira tarefa da lista acabar
  const first = shown[0];
  const nextEnd = first && first.x && first.x.day === today ? first.x.start + first.x.dur : nowMin + 30;
  w.refreshAfterDate = new Date(Math.min(Date.now() + 5 * 60 * 1000, at(nextEnd).getTime() + 30000));

  if (!shown.length) {
    const r = w.addStack(); r.centerAlignContent();
    icon(r, "moon", new Color("#557234"), false); r.addSpacer(10);
    txt(r, "Dia encerrado", 16, C.ink, "bold");
    w.addSpacer(); return w;
  }
  const small = fam === "small";
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const whenLater = x => {
    const d = new Date(x.day + "T12:00:00");
    const day = x.day === ymd(tomorrow) ? "Amanhã" : small ? `${d.getDate()} ${MO[d.getMonth()]}` : longDate(d);
    if (small) return x.allDay ? day : `${day} ${hm(x.start)}`;
    return `${day} · ${x.allDay ? "dia inteiro" : `${hm(x.start)}–${hm(x.start + x.dur)}`}`;
  };
  shown.forEach((it, k) => {
    const r0 = small ? 26 : R;
    if (k) connector(w, small ? 6 : 10, r0);
    const r = w.addStack(); r.layoutHorizontally(); r.centerAlignContent();
    const L = r.addStack(); L.size = new Size(r0, r0); L.centerAlignContent();
    if (it.anchor) icon(L, "moon", new Color("#557234"), false, r0);
    else icon(L, it.x.icon, new Color(it.x.color || "#557234"), it.x.day === today && it.x.start <= nowMin, r0);
    r.addSpacer(small ? 8 : 10);
    const col = r.addStack(); col.layoutVertically();
    col.size = new Size(small ? 96 : 268, 0);
    if (it.anchor) {
      txt(col, hm(it.start), small ? 12 : 13, C.mut, "medium");
      txt(col, small ? "Descansar" : "Hora de descansar", small ? 14 : 16, C.ink, "bold");
    } else {
      const x = it.x, live = x.day === today && x.start <= nowMin;
      if (live) {
        const line = col.addStack(); line.centerAlignContent(); line.size = new Size(small ? 96 : 268, 0);
        txt(line, "faltam ", 13, C.mut, "medium");
        const d = line.addDate(at(x.start + x.dur)); d.applyTimerStyle();
        d.font = Font.mediumRoundedSystemFont(13); d.textColor = C.mut;
      } else if (x.day > today) txt(col, whenLater(x), small ? 12 : 13, C.mut, "medium");
      else txt(col, `${hm(x.start)}–${hm(x.start + x.dur)}${small ? "" : ` (${fdur(x.dur)})`}`, 13, C.mut, "medium");
      txt(col, x.title || "Sem nome", small ? 14 : 16, C.ink, "bold", small && shown.length === 1 ? 3 : 1);
    }
    r.addSpacer();
  });
  w.addSpacer();
  return w;
}

const widget = await build();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentLarge();
Script.complete();
