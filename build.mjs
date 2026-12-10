#!/usr/bin/env node
// Static site build: content/ + i18n/ + src/ -> docs/ (served by GitHub Pages from main:/docs).
// Zero dependencies, Node >= 20. Usage: node build.mjs   (env SITE_URL overrides the public address)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LOCALES, makeContext } from './src/site.mjs';
import { layout } from './src/layout.mjs';
import { home, cvPage, notFound } from './src/pages.mjs';
import { shareCard, icon } from './src/png.mjs';

const SITE_URL = (process.env.SITE_URL || 'https://martoto.github.io').replace(/\/+$/, '');
const BASE = new URL(SITE_URL + '/').pathname;
const ORIGIN = new URL(SITE_URL).origin;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'docs');
const OUT = path.join(ROOT, `docs.tmp-${process.pid}`);
process.on('exit', () => fs.rmSync(OUT, { recursive: true, force: true }));

const fail = msgs => { console.error('\nBuild failed:\n  ' + msgs.join('\n  ') + '\n'); process.exit(1); };
const readJSON = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

/* ---------------- content ---------------- */
const cv = readJSON('content/cv.json');
const { projects } = readJSON('content/projects.json');
const strings = Object.fromEntries(LOCALES.map(l => {
  const f = `i18n/${l.code}.json`;
  return [l.code, fs.existsSync(path.join(ROOT, f)) ? readJSON(f) : {}];
}));

{
  const en = strings.en, errors = [], warnings = [];
  const shape = s => [...s.matchAll(/\{(\w+)\}|<\/?[a-z][\w-]*|href="[^"]*"/g)].map(m => m[0]).sort().join(' ');
  for (const l of LOCALES) {
    if (l.code === 'en') continue;
    const s = strings[l.code];
    if (!Object.keys(s).length) { warnings.push(`${l.code}: no i18n/${l.code}.json, the pages are in English`); continue; }
    const missing = Object.keys(en).filter(k => !k.startsWith('_') && !(k in s));
    if (missing.length) warnings.push(`${l.code}: ${missing.length} strings missing, shown in English: ${missing.join(', ')}`);
    for (const k of Object.keys(s)) {
      if (k.startsWith('_')) continue;
      if (!(k in en)) { errors.push(`${l.code}.json: unknown key "${k}"`); continue; }
      if (typeof s[k] !== 'string' || !s[k].trim()) errors.push(`${l.code}.json: empty "${k}"`);
      else if (shape(s[k]) !== shape(en[k])) errors.push(`${l.code}.json "${k}": placeholders or markup differ from en`);
    }
  }
  /* every project and job has its words */
  for (const p of projects) {
    const need = [`p.${p.id}.line`, ...(p.name ? [] : [`p.${p.id}.name`]), ...(p.tier === 'feature' ? [`p.${p.id}.body`] : [])];
    for (const k of need) if (!(k in en)) errors.push(`en.json: project "${p.id}" needs "${k}"`);
    if (p.tier !== 'archive' && (!p.icon || p.icon.length !== 9 || p.icon.some(r => r.length !== 9))) errors.push(`projects.json: "${p.id}" needs a 9x9 icon`);
  }
  for (const j of cv.jobs) {
    for (let k = 1; k <= j.bullets; k++) if (!(`job.${j.id}.b${k}` in en)) errors.push(`en.json: missing job.${j.id}.b${k}`);
    if (`job.${j.id}.b${j.bullets + 1}` in en) errors.push(`cv.json: ${j.id} says ${j.bullets} bullets but en.json has more`);
  }
  if (!fs.existsSync(path.join(ROOT, cv.pdf))) errors.push(`cv.json: ${cv.pdf} not found`);
  if (errors.length) fail(errors);
  for (const w of warnings) console.warn('warning: ' + w);
}

/* ---------------- generated images ---------------- */
fs.writeFileSync(path.join(ROOT, 'assets/og.png'), shareCard());
fs.writeFileSync(path.join(ROOT, 'assets/icon-512.png'), icon(512));
fs.writeFileSync(path.join(ROOT, 'assets/icon-192.png'), icon(192));
fs.writeFileSync(path.join(ROOT, 'assets/apple-touch-icon.png'), icon(180));
fs.writeFileSync(path.join(ROOT, 'assets/icon-32.png'), icon(32, 0.04));

/* ---------------- static files, fingerprinted ---------------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const versions = {};
for (const dir of ['css', 'js', 'assets']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir), { recursive: true })) {
    const src = path.join(ROOT, dir, f);
    if (fs.statSync(src).isDirectory()) continue;
    const rel = `${dir}/${f.split(path.sep).join('/')}`;
    const buf = fs.readFileSync(src);
    versions[rel] = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
    fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true });
    fs.writeFileSync(path.join(OUT, rel), buf);
  }
}

/* ---------------- pages ---------------- */
/* the newest of: the last commit touching content, and today's uncommitted edits to it */
const LASTMOD = (() => {
  const dirty = (() => { try { return execFileSync('git', ['status', '--porcelain', '--', 'content', 'i18n', 'src', 'assets/Daniel_Salles_CV.pdf'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'x'; } })();
  if (dirty) return new Date().toISOString().slice(0, 10);
  try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', 'content', 'i18n', 'src', 'assets/Daniel_Salles_CV.pdf'], { cwd: ROOT, encoding: 'utf8' }).trim() || new Date().toISOString().slice(0, 10); }
  catch { return new Date().toISOString().slice(0, 10); }
})();
const PAGES = [{ module: home, path: '' }, { module: cvPage, path: 'cv/' }];
const site = { SITE_URL, BASE, ORIGIN, LOCALES, versions, strings, cv, projects, LASTMOD, YEAR: LASTMOD.slice(0, 4), used: new Set(), fallbacks: new Set() };
let count = 0;
for (const page of PAGES) for (const loc of LOCALES) {
  const c = makeContext(site, loc, page);
  const file = path.join(OUT, loc.prefix, page.path, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, layout(c, page.module));
  count++;
}
{ // GitHub Pages serves one 404.html; it switches language from the URL prefix
  const page = { path: '404.html', langPath: '', noindex: true };
  fs.writeFileSync(path.join(OUT, '404.html'), layout(makeContext(site, LOCALES[0], page), notFound));
  count++;
}
for (const k of ['lang.suggest_text', 'lang.suggest_link', 'lang.suggest_dismiss', 'nf.title', 'nf.p', 'nf.home']) site.used.add(k);
const unused = Object.keys(strings.en).filter(k => !k.startsWith('_') && !site.used.has(k));
if (unused.length) console.warn('warning: en.json strings no page uses: ' + unused.join(', '));

/* ---------------- sitemap, robots, manifest ---------------- */
const urlFor = (l, p) => ORIGIN + BASE + (l.prefix ? l.prefix + '/' : '') + p;
let sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';
for (const page of PAGES) {
  const alts = LOCALES.map(l => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${urlFor(l, page.path)}"/>`)
    .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${urlFor(LOCALES[0], page.path)}"/>`).join('\n');
  for (const l of LOCALES) sm += `  <url>\n    <loc>${urlFor(l, page.path)}</loc>\n    <lastmod>${LASTMOD}</lastmod>\n${alts}\n  </url>\n`;
}
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sm + '</urlset>\n');
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: cv.name, short_name: cv.givenName, start_url: BASE, scope: BASE, display: 'browser',
  background_color: '#0B0A07', theme_color: '#0B0A07',
  icons: [192, 512].map(s => ({ src: `${BASE}assets/icon-${s}.png?v=${versions[`assets/icon-${s}.png`]}`, sizes: `${s}x${s}`, type: 'image/png' })),
}, null, 2) + '\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

const OLD = path.join(ROOT, `docs.old-${process.pid}`);
if (fs.existsSync(DIST)) fs.renameSync(DIST, OLD);
fs.renameSync(OUT, DIST);
fs.rmSync(OLD, { recursive: true, force: true });
if (site.fallbacks.size) console.warn(`warning: ${site.fallbacks.size} strings shown in English on other-language pages`);
console.log(`built ${count} pages in ${LOCALES.length} languages -> docs/ (${SITE_URL}/)`);
