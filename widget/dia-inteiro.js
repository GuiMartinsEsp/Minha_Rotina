// Widget "Dia inteiro": os itens de dia inteiro de hoje que ainda não foram feitos.
// Lê o dados.json do seu repositório privado. Na primeira vez, rode o script dentro do Scriptable para colar sua chave do GitHub.

const OWNER = "GuiMartinsEsp";
const REPO = "Minha_Rotina_data";
// Link https abre o navegador; só o atalho "Abrir Rotina" (app Atalhos, webapp://guimartinsesp.github.io/Minha_Rotina/) abre o app instalado.
const APP_URL = "shortcuts://run-shortcut?name=Abrir%20Rotina";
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
  green: Color.dynamic(new Color("#3f5623"), new Color("#9fd26a")),
  badge: new Color("#557234"),
  ring: Color.dynamic(new Color("#b9c2ae"), new Color("#5c6853")),
  mut: Color.dynamic(new Color("#68745e"), new Color("#9aa88f")),
};

async function build() {
  const fam = config.widgetFamily || "medium";
  const w = new ListWidget();
  w.backgroundColor = C.bg;
  w.url = APP_URL;
  w.setPadding(16, 16, 16, 16);
  w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);
  const res = await loadData();
  const items = res.data ? res.data.tasks.filter(x => x.day === today && x.allDay) : [];
  const rows = items.filter(x => !x.done);

  const main = w.addStack();
  main.layoutHorizontally();

  // coluna da esquerda: ícone, número grande e "Hoje"
  const left = main.addStack();
  left.layoutVertically();
  const b = left.addStack();
  b.size = new Size(40, 40); b.cornerRadius = 20; b.backgroundColor = C.badge; b.centerAlignContent();
  const ic = b.addImage(SFSymbol.named("list.bullet.rectangle.portrait.fill").image);
  ic.imageSize = new Size(20, 20); ic.tintColor = Color.white();
  left.addSpacer();
  txt(left, String(rows.length), 34, C.ink, "bold");
  txt(left, "Hoje", 17, C.green, "semibold");

  if (fam === "small") {
    w.addSpacer(0);
    if (res.error) { left.addSpacer(4); txt(left, "sem dados", 12, C.mut); }
    return w;
  }
  main.addSpacer(16);

  // coluna da direita: a lista com bolinhas
  const right = main.addStack();
  right.layoutVertically();
  if (res.error) { txt(right, res.error, 13, C.mut, "medium", 4); right.addSpacer(); return w; }
  if (!rows.length) { txt(right, items.length ? "Tudo feito por hoje" : "Nada de dia inteiro hoje", 15, C.mut, "medium", 2); right.addSpacer(); return w; }
  const max = { medium: 4, large: 12, extraLarge: 16 }[fam] || 4;
  const twoLines = fam !== "medium" || rows.length <= 2;
  for (const x of rows.slice(0, max)) {
    const r = right.addStack();
    r.layoutHorizontally(); r.topAlignContent();
    const dot = r.addImage(SFSymbol.named("circle").image);
    dot.imageSize = new Size(20, 20); dot.tintColor = C.ring;
    r.addSpacer(10);
    txt(r, x.title || "Sem nome", 15, C.ink, "medium", twoLines ? 2 : 1);
    r.addSpacer();
    right.addSpacer(8);
  }
  if (rows.length > max) txt(right, `+${rows.length - max} no app`, 12, C.mut, "semibold");
  right.addSpacer();
  return w;
}

const widget = await build();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
