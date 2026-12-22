// Lê e grava dados.json num repositório do GitHub pela API de conteúdo.
const FILE = '/contents/dados.json';
const VERSION = '2022-11-28';

const repoUrl = c => `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`;
const headers = (c, extra) => ({ Authorization: `Bearer ${c.token}`, 'X-GitHub-Api-Version': VERSION, Accept: 'application/vnd.github+json', ...extra });
const httpError = r => Object.assign(new Error(`GitHub ${r.status}`), { status: r.status });

const encode = text => {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));

export const readFile = async config => {
  const r = await fetch(repoUrl(config) + FILE, { headers: headers(config), cache: 'no-store' });
  if (r.status === 404) return { sha: null, data: null };
  if (!r.ok) throw httpError(r);
  const meta = await r.json();
  if (meta.content && meta.encoding === 'base64') return { sha: meta.sha, data: JSON.parse(decode(meta.content)) };
  // acima de 1 MB a API não manda o conteúdo junto
  const raw = await fetch(repoUrl(config) + FILE, { headers: headers(config, { Accept: 'application/vnd.github.raw+json' }), cache: 'no-store' });
  if (!raw.ok) throw httpError(raw);
  return { sha: meta.sha, data: await raw.json() };
};

/** Devolve { conflict: true } quando o arquivo mudou desde o sha informado. */
export const writeFile = async (config, content, sha) => {
  const body = { message: `Rotina ${new Date().toLocaleString('pt-BR')}`, content: encode(JSON.stringify(content, null, 1)), ...(sha && { sha }) };
  const r = await fetch(repoUrl(config) + FILE, { method: 'PUT', headers: headers(config, { 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) return { conflict: true };
  if (!r.ok) throw httpError(r);
  return { sha: (await r.json()).content.sha };
};

/** Confere se a chave serve; lança um erro com a explicação para a pessoa. */
export const checkAccess = async config => {
  const r = await fetch(repoUrl(config), { headers: headers(config), cache: 'no-store' });
  if (r.status === 401) throw new Error('A chave não foi aceita. Confira se copiou inteira.');
  if (!r.ok) throw new Error(`Não achei o repositório ${config.owner}/${config.repo} com essa chave. Confira o nome e se a chave dá acesso a ele.`);
  const repo = await r.json();
  if (!repo.private) throw new Error('Esse repositório é público: qualquer pessoa veria seus dados. Use um repositório privado.');
  if (repo.permissions && !repo.permissions.push) throw new Error('A chave só lê. Dê a permissão Contents: Read and write.');
};
