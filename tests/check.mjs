// Dependency-free site check. Run: node tests/check.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://derekyhuang.github.io/Portfolio_Website/';
const BASE = '/Portfolio_Website/';

const PLUMB = 'https://github.com/DerekYHuang/Plumbline/blob/main/';
const POWER = 'https://github.com/DerekYHuang/Datacenter_Footprint_Tracker/blob/main/README.md';
const RAG = 'https://github.com/DerekYHuang/Semiconductor_Risk_Q-A/blob/main/README.md';
const MATH = 'https://github.com/benjiengee/151B_SP26_Competition/tree/derek';
const RAG_RUN = 'https://github.com/DerekYHuang/Semiconductor_Risk_Q-A/blob/main/outputs/eval_results/eval_baseline.csv';
const RAG_METRIC = 'https://github.com/DerekYHuang/Semiconductor_Risk_Q-A/blob/main/src/eval/metrics.py';
const EIA_2000 = 'https://www.eia.gov/electricity/state/archive/sep2010.pdf';
const EIA_2024 = 'https://www.eia.gov/electricity/state/california/';
const RUN = PLUMB + 'results/2026-11-15_qwen7b-r1_summary.json';

// Every headline number, the section it must appear in, and where it was measured.
// `ratio` recomputes the percentage from the counts.
const NUMBERS = [
  { in: 'field', text: '500 database queries', source: RUN },
  { in: 'field', text: '146 visibly failed', source: RUN, sum: [144, 2, 146] },
  { in: 'field', text: '354 ran', source: RUN, sum: [46, 308, 354] },
  { in: 'field', text: 'only 46', source: RUN },
  { in: 'field', text: 'other 308', source: RUN },
  { in: 'work', text: '22.1%', ratio: [68, 308], source: PLUMB + 'README.md' },
  { in: 'work', text: '98.6%', ratio: [68, 69], source: PLUMB + 'results/2026-11-16_qwen7b-r1_checks_summary.json' },
  { in: 'work', text: '30 by my rules', source: PLUMB + 'results/2026-11-16_qwen7b-r1_checks_summary.json', sum: [30, 38, 68] },
  { in: 'work', text: '29 by my rules', source: PLUMB + 'results/2026-11-23_qwen35-4b-r1_checks_summary.json', sum: [29, 56, 85] },
  { in: 'work', text: '0 of 500', source: PLUMB + 'results/2026-11-16_qwen7b-r1_checks_summary.json' },
  { in: 'work', text: '87.0%', ratio: [308, 354], counts: [], source: RUN },
  { in: 'work', text: '84.4%', ratio: [335, 397], counts: [], source: PLUMB + 'results/2026-11-23_qwen35-4b-r1_checks_summary.json' },
  { in: 'work', text: '1.8%', ratio: [9, 500], source: PLUMB + 'README.md' },
  { in: 'work', text: '25.4%', ratio: [85, 335], source: PLUMB + 'README.md' },
  { in: 'work', text: '95.5%', ratio: [85, 89], source: PLUMB + 'results/2026-11-23_qwen35-4b-r1_checks_summary.json' },
  { in: 'work', text: '30 misses', source: PLUMB + 'docs/m3-hand-review.md' },
  { in: 'work', text: '14 real typos', source: PLUMB + 'docs/findings-log.md' },
  { in: 'electricity', text: 'r = 0.00', source: POWER },
  { in: 'electricity', text: 'r = -0.50', source: POWER },
  { in: 'electricity', text: '25 years', source: POWER },
  { in: 'electricity', text: '9.47', source: EIA_2000 },
  { in: 'electricity', text: '244,057', source: EIA_2000 },
  { in: 'electricity', text: '27.04', source: EIA_2024 },
  { in: 'electricity', text: '245,717', source: EIA_2024 },
  { in: 'electricity', text: '0.7%', ratio: [245717 - 244057, 244057], counts: [], source: EIA_2024 },
  { in: 'contamination', text: '4 of 7', source: RAG },
  { in: 'contamination', text: '3 of 7', source: RAG },
  { in: 'contamination', text: '6 of 10', source: RAG_RUN },
  { in: 'contamination', text: '4 of 10', source: RAG_METRIC },
  { in: 'more-title', text: '60.4%', ratio: [151, 250], counts: ['151 right', '250-question'], source: MATH },
];

const BANNED = ['18%', '96,600', 'Superfund sites than'];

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
  for (const claim of BANNED) if (read(file).includes(claim)) fail(file, `banned claim "${claim}"`);
}

// Numbers. Compare visible text, with real minus signs and spaces normalised.
const plain = (html) => decode(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/−/g, '-').replace(/\s+/g, ' ');
const index = source['index.html'] ?? '';
const blocks = Object.fromEntries((index.match(/<section\b[\s\S]*?<\/section>/gi) ?? []).flatMap((s) => [...idsIn(s)].map((id) => [id, plain(s)])));
// Not preceded or followed by more of the same number, so "1.8%" can't match "21.8%".
const has = (text, wanted) => new RegExp(`(?<![\\d.,])${wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\d|[.,]\\d)`).test(text);

const known = new Set();
for (const n of NUMBERS) {
  const text = blocks[n.in];
  const wanted = [n.text];
  if (n.ratio) wanted.push(...(n.counts ?? [`${n.ratio[0]} of ${n.ratio[1]}`]));
  if (n.ratio && `${(100 * n.ratio[0] / n.ratio[1]).toFixed(1)}%` !== n.text) fail('NUMBERS', `${n.ratio.join('/')} is not ${n.text}`);
  if (n.sum && n.sum[0] + n.sum[1] !== n.sum[2]) fail('NUMBERS', `${n.text} does not add up`);
  if (!n.source?.startsWith('https://')) fail('NUMBERS', `${n.text} has no source`);
  if (!text) fail('index.html', `no section containing #${n.in}`);
  else for (const w of wanted) if (!has(text, w)) fail('index.html', `#${n.in} should say "${w}" (${n.source})`);
  wanted.forEach((w) => known.add(w));
}
// The reverse: any percentage, "x of y" or r value on the page must be in the table.
for (const [found] of plain(index).matchAll(/\d+(?:[.,]\d+)*%|\b\d+(?:,\d{3})* of \d+(?:,\d{3})*|\br = -?\d+(?:\.\d+)?/g)) {
  if (!known.has(found)) fail('index.html', `"${found}" has no source in NUMBERS`);
}

if (failures.size) {
  console.error(`${failures.size} problem${failures.size === 1 ? '' : 's'}:\n` + [...failures].map((f) => `  ${f}`).join('\n'));
  process.exit(1);
}
console.log(`OK: ${pages.length} pages, ${checked} local links and files, ${NUMBERS.length} sourced numbers.`);
