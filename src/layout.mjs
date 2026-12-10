import { esc, jsonScript } from './site.mjs';

const FONTS = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..800&family=Doto:ROND,wght@0..100,500..900&display=swap';

/* the mark: a hexagon of dots with a bee in the middle cell */
export function mark(cls = 'mark') {
  const R = 2, P = 9, DY = P * Math.sqrt(3) / 2;
  let dots = '';
  for (let q = -R; q <= R; q++) for (let s = Math.max(-R, -q - R); s <= Math.min(R, -q + R); s++) {
    const ring = Math.max(Math.abs(q), Math.abs(s), Math.abs(-q - s));
    const x = (20 + P * (q + s / 2)).toFixed(1), y = (20 + s * DY).toFixed(1);
    if (ring === R) dots += `<circle cx="${x}" cy="${y}" r="3.1"/>`;
    else if (ring === 0) dots += `<circle class="bee" cx="${x}" cy="${y}" r="3.6"/>`;
    else dots += `<circle class="off" cx="${x}" cy="${y}" r="1.4"/>`;
  }
  return `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true">${dots}</svg>`;
}

export function langLinks(c, pagePath) {
  return c.site.LOCALES.map(l => `<li><a href="${c.url(pagePath, l)}" hreflang="${l.hreflang}" lang="${l.html}"${l.code === c.loc.code ? ' aria-current="true"' : ''}>${l.name}</a></li>`).join('');
}

export function layout(c, mod) {
  const { site, loc, page } = c;
  const L = site.LOCALES;
  const meta = mod.meta(c);
  const self = c.url(page.path);
  const noindex = !!page.noindex;
  const ogImage = `${site.SITE_URL}/assets/og.png?v=${site.versions['assets/og.png']}`;
  const langPath = page.langPath ?? page.path;

  const i18n = { code: loc.code, base: site.BASE };
  if (!noindex) {
    i18n.suggest = Object.fromEntries(L.filter(l => l.code !== loc.code).map(l => {
      const s = { ...site.strings.en, ...site.strings[l.code] };
      return [l.code, { lang: l.html, href: c.url(langPath, l), text: s['lang.suggest_text'], link: s['lang.suggest_link'], dismiss: s['lang.suggest_dismiss'] }];
    }));
  }
  if (mod.i18nExtra) Object.assign(i18n, mod.i18nExtra(c));

  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}">`,
    `<meta name="author" content="${esc(site.cv.name)}">`,
    noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${c.abs(self)}">`,
    noindex ? '' : L.map(l => `<link rel="alternate" hreflang="${l.hreflang}" href="${c.abs(c.url(page.path, l))}">`).join('\n') +
      `\n<link rel="alternate" hreflang="x-default" href="${c.abs(c.url(page.path, L[0]))}">`,
    '<meta name="color-scheme" content="dark">',
    '<meta name="theme-color" content="#0B0A07">',
    `<meta property="og:site_name" content="${esc(site.cv.name)}">`,
    `<meta property="og:type" content="${meta.type || 'profile'}">`,
    meta.type ? '' : `<meta property="profile:first_name" content="${esc(site.cv.givenName)}">\n<meta property="profile:last_name" content="${esc(site.cv.familyName)}">`,
    `<meta property="og:title" content="${esc(meta.title)}">`,
    `<meta property="og:description" content="${esc(meta.description)}">`,
    noindex ? '' : `<meta property="og:url" content="${c.abs(self)}">`,
    `<meta property="og:image" content="${ogImage}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${c.t('meta.og_alt')}">`,
    `<meta property="og:locale" content="${loc.og}">`,
    L.filter(l => l !== loc).map(l => `<meta property="og:locale:alternate" content="${l.og}">`).join('\n'),
    '<meta name="twitter:card" content="summary_large_image">',
    `<link rel="icon" href="${c.asset('assets/favicon.svg')}" type="image/svg+xml">`,
    `<link rel="icon" href="${c.asset('assets/icon-32.png')}" sizes="32x32" type="image/png">`,
    `<link rel="apple-touch-icon" href="${c.asset('assets/apple-touch-icon.png')}">`,
    `<link rel="manifest" href="${site.BASE}manifest.webmanifest">`,
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    `<link rel="stylesheet" href="${FONTS}">`,
    `<link rel="stylesheet" href="${c.asset('css/site.css')}">`,
    `<script src="${c.asset('js/site.js')}" defer></script>`,
    (mod.scripts || []).map(s => `<script src="${c.asset(`js/${s}.js`)}" defer></script>`).join('\n'),
    jsonScript(i18n, 'type="application/json" id="i18n"'),
    (mod.jsonld ? mod.jsonld(c) : []).map(o => jsonScript(o, 'type="application/ld+json"')).join('\n'),
  ].filter(Boolean).join('\n');

  const home = c.url('');
  const onHome = mod.view === 'home';
  const nav = [['projects', onHome ? '#projects' : home + '#projects'], ['work', onHome ? '#work' : home + '#work'], ['cv', c.url('cv/')], ['contact', '#contact']]
    .map(([k, href]) => `<a href="${href}"${mod.nav === k ? ' aria-current="page"' : ''}>${c.t('nav.' + k)}</a>`).join('');

  return `<!DOCTYPE html>
<html lang="${loc.html}">
<head>
${head}
</head>
<body class="v-${mod.view}">
<a class="skip" href="#main">${c.t('skip')}</a>
<header class="top">
  <div class="wrap">
    <a class="brand" href="${home}"${onHome ? ' aria-current="page"' : ''}>${mark()}<span>${esc(site.cv.name)}</span></a>
    <nav class="nav" aria-label="${c.t('nav.label')}">${nav}</nav>
    <details class="langs">
      <summary><span class="sr">${c.t('lang.label')}: </span>${loc.short}</summary>
      <ul>${langLinks(c, langPath)}</ul>
    </details>
  </div>
</header>
<main id="main" tabindex="-1">
${mod.body(c)}
</main>
<footer class="foot" id="contact">
  <div class="wrap">
    <h2>${c.t('contact.h2')}</h2>
    <p class="foot-p">${c.t('contact.p')}</p>
    <p class="mail"><a href="mailto:${site.cv.email}">${esc(site.cv.email)}</a></p>
    <ul class="foot-links">
      <li><a href="${site.cv.github}" rel="me">GitHub</a></li>
      <li><a href="${site.cv.linkedin}" rel="me">LinkedIn</a></li>
      <li><a href="${c.asset(site.cv.pdf)}" type="application/pdf">${c.t('contact.cv')}</a></li>
    </ul>
    <nav class="foot-langs" aria-label="${c.t('lang.label')}"><ul>${langLinks(c, langPath)}</ul></nav>
    <p class="fine">© ${site.YEAR} ${esc(site.cv.name)}. ${c.t('foot.made')}</p>
  </div>
</footer>
</body>
</html>
`;
}
