// Lista os arquivos do app em sw.js e dá um nome novo ao cache sempre que algum muda.
// Uso: node tools/update-sw.mjs   (com --check só confere, sem gravar)
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FOLDERS = ['css', 'fonts', 'icons', 'js'];
const isAsset = name => /\.(css|js|png|woff2)$/.test(name);

const files = ['index.html', 'manifest.webmanifest', ...FOLDERS.flatMap(folder =>
  readdirSync(path.join(root, folder), { recursive: true }).filter(isAsset).map(name => `${folder}/${name.replaceAll('\\', '/')}`))].sort();

const hash = createHash('sha256');
files.forEach(file => hash.update(file).update(readFileSync(path.join(root, file))));
const version = hash.digest('hex').slice(0, 12);

const target = path.join(root, 'sw.js');
const current = readFileSync(target, 'utf8');
const updated = current
  .replace(/const CACHE = ".*?";/, `const CACHE = "minha-rotina-${version}";`)
  .replace(/const SHELL = \[[^\]]*\];/, `const SHELL = ${JSON.stringify(['./', ...files], null, 2)};`);

if (process.argv.includes('--check')) {
  if (updated !== current) { console.error('sw.js está desatualizado. Rode: node tools/update-sw.mjs'); process.exit(1); }
} else writeFileSync(target, updated);
console.log(`minha-rotina-${version}, ${files.length} arquivos`);
