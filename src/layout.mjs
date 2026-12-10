import { esc, jsonScript } from './site.mjs';

const FONTS = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,500..800&family=Doto:ROND,wght@100,800..900&display=swap';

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

/* profile links, in the order they appear: GitHub, LinkedIn, then Google Scholar (or the paper until there's a profile) */
export function profiles(c) {
  const cv = c.site.cv;
  return [
    { id: 'github', href: cv.github, label: 'GitHub' },
    { id: 'linkedin', href: cv.linkedin, label: 'LinkedIn' },
    cv.scholar ? { id: 'scholar', href: cv.scholar, label: 'Google Scholar' } : { id: 'paper', href: cv.paper, label: c.t('link.paper') },
  ];
}
export const ICONS = {
  github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>',
  linkedin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M0 1.15C0 .51.53 0 1.18 0h13.64C15.47 0 16 .51 16 1.15v13.7c0 .64-.53 1.15-1.18 1.15H1.18C.53 16 0 15.49 0 14.85zm4.94 12.24V6.17H2.54v7.22zM3.74 5.18c.84 0 1.36-.55 1.36-1.25-.02-.71-.52-1.25-1.34-1.25S2.4 3.22 2.4 3.93c0 .7.52 1.25 1.32 1.25zm4.91 8.21V9.36c0-.22.02-.43.08-.59.17-.43.57-.88 1.23-.88.87 0 1.21.66 1.21 1.63v3.87h2.4V9.25c0-2.22-1.18-3.25-2.76-3.25-1.27 0-1.84.7-2.16 1.19v.02h-.02l.02-.02V6.17h-2.4c.03.68 0 7.22 0 7.22z"/></svg>',
  scholar: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 0 6.2l3 2V12c0 1.7 2.2 3 5 3s5-1.3 5-3V8.2l1.5-1V12H16V6.2zm0 2.3 4.9 2.9L8 9.1 3.1 6.2z"/></svg>',
  paper: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 0h7l4 4v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V1a1 1 0 0 1 1-1m6.5 1.5V5h3.5zM4.5 8v1.3h7V8zm0 3v1.3h7V11zm0-6v1.3H8V5z"/></svg>',
};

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
    <ul class="social" aria-label="${c.t('social.label')}">${profiles(c).map(x => `<li><a href="${x.href}" rel="me" title="${x.label}">${ICONS[x.id]}<span class="sr">${x.label}</span></a></li>`).join('')}</ul>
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
${profiles(c).map(x => `      <li><a href="${x.href}" rel="me">${x.label}</a></li>`).join('\n')}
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
