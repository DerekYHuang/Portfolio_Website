// Dependency-free site check. Run: node tests/check.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://derekyhuang.github.io/Portfolio_Website/';
const BASE = '/Portfolio_Website/';

// Every number on the page and where it was measured, for example
//   { text: '68 of 308', source: 'https://github.com/...', proof: ['68', '308'] }
// `proof` is text the source must contain (--online). The page has none at the moment.
const NUMBERS = [];

// Unsupported claims, and the retired email and title.
const BANNED = ['18%', '96,600', 'Superfund sites than', 'dyh003', 'Data Scientist Researcher'];

const failures = new Set();
const fail = (where, message) => failures.add(`${where}: ${message}`);
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const list = (dir, ext) => existsSync(join(ROOT, dir))
  ? readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(ext)).map((f) => (dir === '.' ? f : `${dir}/${f}`)) : [];
const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&minus;/g, '−').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const attrs = (tag) => Object.fromEntries(
  [...tag.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].slice(1)
    .map((m) => [m[1].toLowerCase(), decode(m[2] ?? m[3] ?? m[4] ?? '')]));

const pages = list('.', '.html');
const styles = list('css', '.css');
const scripts = list('js', '.js');
const source = Object.fromEntries(pages.map((p) => [p, read(p).replace(/<!--[\s\S]*?-->/g, '')]));
const idsIn = (html) => new Set([...html.matchAll(/\sid\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]));
const ids = Object.fromEntries(pages.map((p) => [p, idsIn(source[p])]));

// GitHub Pages is case-sensitive and Windows is not, so compare real directory entries.
function existsExact(path) {
  const rel = relative(ROOT, path);
  if (rel.startsWith('..')) return false;
  let at = ROOT;
  for (const part of rel.split(sep).filter(Boolean)) {
    if (!existsSync(at) || !readdirSync(at).includes(part)) return false;
    at = join(at, part);
  }
  return true;
}

// Every puzzle must be solvable, and `best` must be the true shortest answer.
const { PUZZLES, parse, slide, solve } = new Function(`${read('js/puzzles.js')};return { PUZZLES, parse, slide, solve }`)();
PUZZLES.forEach((p, i) => {
  const name = `puzzle ${i + 1}`;
  const text = p.map.join('');
  if (p.map.length !== 9 || p.map.some((r) => r.length !== 9)) fail(name, 'is not 9 by 9');
  if (/[^.#FGpwPW]/.test(text) || text.split('F').length !== 2 || text.split('G').length !== 2) fail(name, 'needs one F and one G, and only known symbols');
  const answer = solve(parse(p));
  if (!answer) return fail(name, 'cannot be solved');
  if (answer.length !== p.best) fail(name, `best is ${p.best}, but the shortest answer is ${answer.length}`);
  if (![...answer].reduce(slide, parse(p)).win) fail(name, 'the solver and the rules disagree');
});

let checked = 0;
function checkUrl(file, raw) {
  let url = raw.trim();
  if (url.startsWith(SITE)) url = BASE + url.slice(SITE.length);
  if (!url || /^([a-z][a-z\d+.-]*:|\/\/)/i.test(url)) return;
  checked++;
  const [beforeHash, hash = ''] = url.split('#');
  let path;
  try { path = decodeURIComponent(beforeHash.split('?')[0]); } catch { return fail(file, `malformed URL ${raw}`); }
  let target = resolve(ROOT, file);
  if (path.startsWith('/')) {
    if (!path.startsWith(BASE)) return fail(file, `${raw} is outside ${BASE}`);
    target = join(ROOT, path.slice(BASE.length));
  } else if (path) target = resolve(ROOT, dirname(file), path);
  if (path.endsWith('/') || target === ROOT) target = join(target, 'index.html');
  if (!existsExact(target)) return fail(file, `missing file ${raw}`);
  const page = relative(ROOT, target);
  if (hash && ids[page] && !ids[page].has(decodeURIComponent(hash))) fail(file, `no element with id for ${raw}`);
}
const checkCss = (file, css) => {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|@import\s+["']([^"']+)["']/g)) checkUrl(file, m[1] ?? m[2] ?? m[3] ?? m[4]);
};

for (const page of pages) {
  const html = source[page];
  const markup = html.replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2>/gi, '$1');
  for (const [tag] of markup.matchAll(/<[a-z][^\s>]*(?:\s+(?:"[^"]*"|'[^']*'|[^>"'])*)?>/gi)) {
    const a = attrs(tag);
    for (const key of ['href', 'src', 'poster', 'xlink:href']) if (key in a) checkUrl(page, a[key]);
    for (const key of ['srcset', 'imagesrcset']) if (a[key]) a[key].split(',').forEach((c) => checkUrl(page, c.trim().split(/\s+/)[0]));
    if (/^<meta/i.test(tag) && a.content?.startsWith(SITE)) checkUrl(page, a.content);
    if (a.style) checkCss(page, a.style);
    if (/^<img/i.test(tag)) {
      if (!('alt' in a)) fail(page, `image without alt: ${a.src}`);
      if (!(+a.width > 0 && +a.height > 0)) fail(page, `image without width and height: ${a.src}`);
    }
  }
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) checkCss(page, m[1]);
  const seen = new Set();
  for (const m of html.matchAll(/\sid\s*=\s*["']([^"']+)["']/g)) {
    if (seen.has(m[1])) fail(page, `duplicate id "${m[1]}"`);
    seen.add(m[1]);
  }
}
for (const file of styles) checkCss(file, read(file));
for (const file of list('.', '.xml')) for (const m of read(file).matchAll(/<loc>([^<]+)<\/loc>/g)) checkUrl(file, m[1]);

for (const file of [...pages, ...styles, ...scripts, 'README.md']) {
  if (!existsSync(join(ROOT, file))) { fail(file, 'missing'); continue; }
  for (const claim of BANNED) if (!(claim.endsWith('%') && file.endsWith('.css')) && read(file).includes(claim)) fail(file, `banned claim "${claim}"`);
}

// Numbers. Compare visible text, with real minus signs and spaces normalised.
const plain = (html) => decode(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/−/g, '-').replace(/\s+/g, ' ');
const index = source['index.html'] ?? '';
// Not preceded or followed by more of the same number, so "1.8%" can't match "21.8%".
const has = (text, wanted) => new RegExp(`(?<![\\d.,])${wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\d|[.,]\\d)`).test(text);

const known = new Set();
for (const n of NUMBERS) {
  if (!n.source) fail('NUMBERS', `${n.text} has no source`);
  if (!has(plain(index), n.text)) fail('index.html', `should say "${n.text}" (${n.source})`);
  known.add(n.text);
}
// The reverse: any percentage, "x of y" or r value on the page must be in the table.
for (const [found] of plain(index).matchAll(/\d+(?:[.,]\d+)*%|\b\d+(?:,\d{3})* of \d+(?:,\d{3})*|\br = -?\d+(?:\.\d+)?/g)) {
  if (!known.has(found)) fail('index.html', `"${found}" has no source in NUMBERS`);
}

// Every stop has its words in the page, and nothing is left unfinished.
const stops = [...read('js/frog.js').matchAll(/\{id:'(\w+)',name:/g)].map((m) => m[1]);
if (stops.length !== 6) fail('js/frog.js', `expected 6 stops, found ${stops.length}`);
for (const id of stops) if (!['home', 'play'].includes(id) && !index.includes(`data-stop="${id}"`)) fail('index.html', `no words for the ${id} stop`);
if (/placeholder|lorem/i.test(plain(index))) fail('index.html', 'placeholder text');

// node tests/check.mjs --online also opens each source and looks for the figure in it, and opens every link to GitHub.
let opened = 0;
if (process.argv.includes('--online')) {
  const wanted = new Map();
  for (const n of NUMBERS) if (n.proof) wanted.set(n.source, [...(wanted.get(n.source) ?? []), ...n.proof]);
  for (const [, url] of index.matchAll(/<a [^>]*href="(https:\/\/github\.com\/[^"]+)"/g)) if (!wanted.has(url)) wanted.set(url, []);
  await Promise.all([...wanted].map(async ([url, proofs]) => {
    const raw = !url.includes('/blob/') ? url : url.replace('https://github.com/', 'https://raw.githubusercontent.com/').replace('/blob/', '/');
    try {
      const r = await fetch(raw, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) return fail(url, `HTTP ${r.status}`);
      const text = await r.text();
      opened++;
      for (const p of proofs) if (!p.split('|').some((t) => new RegExp(`(?<![\\d.])${t.replace(/[.*+?^${}()[\]\\]/g, '\\$&')}(?!\\d)`).test(text))) fail(url, `does not contain ${p}`);
    } catch (e) { fail(url, `could not be opened (${e.message})`); }
  }));
}

if (failures.size) {
  console.error(`${failures.size} problem${failures.size === 1 ? '' : 's'}:\n` + [...failures].map((f) => `  ${f}`).join('\n'));
  process.exit(1);
}
console.log(`OK: ${pages.length} pages, ${checked} local links and files, ${NUMBERS.length} sourced numbers, ${stops.length} stops${opened ? `, ${opened} outside links opened` : ''}.`);
