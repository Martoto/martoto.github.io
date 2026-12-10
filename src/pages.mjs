import { esc } from './site.mjs';

/* ---------- shared pieces ---------- */

const pname = (c, p) => p.name ? esc(p.name) : c.t(`p.${p.id}.name`);
const pnameRaw = (c, p) => p.name || c.raw(`p.${p.id}.name`);

/* a 9x9 bitmap as a honeycomb of dots; lit dots carry their order for the hover sweep */
function dots(p) {
  const P = 10, DY = 8.66;
  let lit = '';
  p.icon.forEach((row, r) => [...row].forEach((b, col) => {
    if (b !== '#') return;
    const x = (5 + col * P + (r % 2 ? P / 2 : 0)).toFixed(1), y = (5 + r * DY).toFixed(1);
    lit += `<circle cx="${x}" cy="${y}" r="3.7" style="--d:${r + col}"/>`;
  }));
  return `<svg class="dots" viewBox="0 0 100 80" aria-hidden="true"><rect width="100" height="80" fill="url(#comb)"/>${lit}</svg>`;
}

/* the background comb every icon shares, defined once per page */
const COMB = `<svg width="0" height="0" class="defs" aria-hidden="true"><defs><pattern id="comb" width="10" height="17.32" patternUnits="userSpaceOnUse" x="0" y="0"><circle cx="5" cy="5" r="1.3"/><circle cx="10" cy="13.66" r="1.3"/><circle cx="0" cy="13.66" r="1.3"/></pattern></defs></svg>`;

function links(c, p) {
  if (!p.links.length) return '';
  return `<p class="links">${p.links.map(([k, href]) => `<a href="${href}">${c.t('link.' + k)}</a>`).join('')}</p>`;
}

const rank = i => String(i + 1).padStart(2, '0');

function project(c, p, i) {
  const first = p.links[0];
  const title = first ? `<a href="${first[1]}">${pname(c, p)}</a>` : pname(c, p);
  const body = p.tier === 'feature' ? `<p class="body">${c.t(`p.${p.id}.body`)}</p>` : '';
  return `<li class="proj ${p.tier}" id="${p.id}">
  <span class="rank" aria-hidden="true">${rank(i)}</span>
  ${dots(p)}
  <div class="pb">
    <h3>${title} <span class="yr">${p.year}</span></h3>
    <p class="line">${c.t(`p.${p.id}.line`)}</p>
    ${body}
    <p class="tech">${p.tech.map(esc).join('<span aria-hidden="true"> · </span>')}</p>
    ${links(c, p)}
  </div>
</li>`;
}

function archiveRow(c, p) {
  const href = p.links[0] && p.links[0][1];
  return `<li><span class="an">${href ? `<a href="${href}">${pname(c, p)}</a>` : pname(c, p)}</span> <span class="al">${c.t(`p.${p.id}.line`)}</span> <span class="yr">${p.year}</span></li>`;
}

function dates(c, j) {
  return `${c.month(j.start)} – ${j.end ? c.month(j.end) : c.t('work.present')}`;
}

function job(c, j, max) {
  const n = Math.min(j.bullets, max);
  const items = Array.from({ length: n }, (_, k) => `<li>${c.t(`job.${j.id}.b${k + 1}`)}</li>`).join('');
  return `<li class="job">
  <p class="when">${dates(c, j)}</p>
  <div>
    <h3>${esc(j.org)}</h3>
    <p class="role">${c.t(`job.${j.id}.role`)}</p>
    <ul class="bul">${items}</ul>
  </div>
</li>`;
}

/* ---------- structured data ---------- */

function person(c) {
  const { cv, SITE_URL } = c.site;
  return {
    '@type': 'Person', '@id': `${SITE_URL}/#person`,
    name: cv.name, givenName: cv.givenName, familyName: cv.familyName,
    url: `${SITE_URL}/`, image: `${SITE_URL}/assets/og.png`, email: `mailto:${cv.email}`,
    jobTitle: c.raw('meta.job'),
    worksFor: { '@type': 'Organization', name: cv.jobs[0].org, url: cv.jobs[0].url },
    alumniOf: { '@type': 'CollegeOrUniversity', name: c.raw('edu.school'), url: cv.education.url },
    address: { '@type': 'PostalAddress', addressLocality: cv.city, addressRegion: cv.region, addressCountry: cv.country },
    sameAs: [cv.github, cv.linkedin],
    knowsLanguage: cv.spoken,
    knowsAbout: [...cv.skills.code, ...cv.skills.platform, 'Machine learning', 'Large language models'],
    hasCredential: cv.certifications.map(x => ({ '@type': 'EducationalOccupationalCredential', name: `${x.name} (${x.code})`, credentialCategory: 'certification', recognizedBy: { '@type': 'Organization', name: 'Microsoft' } })),
  };
}

function projectLD(c, p, i) {
  const item = {
    '@type': p.type === 'ResearchProject' ? 'CreativeWork' : (p.type || 'CreativeWork'),
    name: pnameRaw(c, p), description: c.raw(`p.${p.id}.line`), dateCreated: p.year,
    creator: { '@id': `${c.site.SITE_URL}/#person` }, keywords: p.tech.join(', '),
  };
  if (p.links[0]) item.url = p.links[0][1];
  if (p.id === 'dourado') Object.assign(item, { gamePlatform: 'Web browser', playMode: 'CoOp', numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 4 }, genre: 'Role-playing game' });
  if (p.id === 'irai') item.citation = { '@type': 'ScholarlyArticle', name: 'Echoes of Humanity', url: p.links[1][1], publisher: 'AMCIS 2026' };
  if (p.type === 'SoftwareApplication') item.applicationCategory = 'DeveloperApplication';
  return { '@type': 'ListItem', position: i + 1, item };
}

/* ---------- pages ---------- */

export const home = {
  view: 'home',
  scripts: ['hive'],
  meta: c => ({ title: c.raw('meta.title'), description: c.raw('meta.desc') }),
  jsonld: c => {
    const page = c.abs(c.url(''));
    const ranked = c.site.projects.filter(p => p.tier !== 'archive');
    return [{
      '@context': 'https://schema.org', '@type': 'ProfilePage', '@id': `${page}#page`, url: page,
      name: c.raw('meta.title'), description: c.raw('meta.desc'), inLanguage: c.lang, dateModified: c.site.LASTMOD,
      mainEntity: person(c),
      hasPart: { '@type': 'ItemList', name: c.raw('projects.h2'), itemListOrder: 'https://schema.org/ItemListOrderDescending', numberOfItems: ranked.length, itemListElement: ranked.map((p, i) => projectLD(c, p, i)) },
    }, {
      '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${c.site.SITE_URL}/#website`, url: `${c.site.SITE_URL}/`,
      name: c.site.cv.name, inLanguage: c.site.LOCALES.map(l => l.html), author: { '@id': `${c.site.SITE_URL}/#person` },
    }];
  },
  body: c => {
    const { cv, projects } = c.site;
    const ranked = projects.filter(p => p.tier !== 'archive');
    const archive = projects.filter(p => p.tier === 'archive');
    return `${COMB}
<section class="hero" id="hero">
  <div class="wrap">
    <h1 class="name"><span>${esc(cv.givenName)}</span> <span>${esc(cv.familyName)}</span></h1>
    <p class="lede">${c.t('hero.lede')}</p>
    <p class="ctas"><a class="btn primary" href="#projects">${c.t('hero.cta_projects')}</a><a class="btn" href="${c.url('cv/')}">${c.t('hero.cta_cv')}</a></p>
  </div>
</section>

<section class="sec" id="projects" aria-labelledby="projects-h">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="projects-h">${c.t('projects.h2')}</h2>
      <p>${c.t('projects.lede')}</p>
    </div>
    <ol class="ranked">
${ranked.map((p, i) => project(c, p, i)).join('\n')}
    </ol>
    <h3 class="arch-h">${c.t('projects.archive_h3')}</h3>
    <ul class="archive">
${archive.map(p => archiveRow(c, p)).join('\n')}
    </ul>
  </div>
</section>

<section class="sec about" id="about" aria-labelledby="about-h">
  <div class="wrap split">
    <h2 id="about-h">${c.t('about.h2')}</h2>
    <div class="prose">
      <p>${c.t('about.p1')}</p>
      <p>${c.t('about.p2')}</p>
    </div>
  </div>
</section>

<section class="sec" id="work" aria-labelledby="work-h">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="work-h">${c.t('work.h2')}</h2>
      <p><a href="${c.url('cv/')}">${c.t('hero.cta_cv')}</a></p>
    </div>
    <ol class="jobs">
${cv.jobs.map(j => job(c, j, 2)).join('\n')}
    </ol>
    <div class="facts">
      <div><h3>${c.t('skills.code')}</h3><p>${cv.skills.code.map(esc).join(', ')}</p></div>
      <div><h3>${c.t('skills.platform')}</h3><p>${cv.skills.platform.map(esc).join(', ')}</p></div>
      <div><h3>${c.t('skills.spoken')}</h3><p>${esc(c.list(cv.spoken.map(c.langName)))}</p></div>
      <div><h3>${c.t('edu.h2')}</h3><p>${c.t('edu.degree')}, ${c.t('edu.school')}, ${cv.education.start}–${cv.education.end}</p></div>
    </div>
  </div>
</section>`;
  },
};

export const cvPage = {
  view: 'cv',
  nav: 'cv',
  meta: c => ({ title: c.raw('cv.meta_title'), description: c.raw('cv.meta_desc') }),
  jsonld: c => [{
    '@context': 'https://schema.org', '@type': 'ProfilePage', url: c.abs(c.url('cv/')), name: c.raw('cv.meta_title'),
    inLanguage: c.lang, dateModified: c.site.LASTMOD, mainEntity: person(c),
  }, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: c.site.cv.name, item: c.abs(c.url('')) },
      { '@type': 'ListItem', position: 2, name: c.raw('nav.cv'), item: c.abs(c.url('cv/')) },
    ],
  }],
  body: c => {
    const { cv } = c.site;
    const updated = new Intl.DateTimeFormat(c.lang, { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(cv.updated + '-01T00:00:00Z'));
    return `<article class="cv wrap">
  <header class="cv-head">
    <h1>${c.t('cv.h1')}</h1>
    <p class="cv-name">${esc(cv.name)}</p>
    <p class="cv-meta">${c.t('meta.job')} · ${esc(cv.city)}, ${esc(new Intl.DisplayNames([c.lang], { type: 'region' }).of(cv.country))} · <a href="mailto:${cv.email}">${esc(cv.email)}</a> · <a href="${cv.linkedin}">LinkedIn</a> · <a href="${cv.github}">GitHub</a></p>
    <p class="cv-actions"><a class="btn primary" href="${c.asset(cv.pdf)}" type="application/pdf" download>${c.t('cv.pdf')}</a><button class="btn" type="button" id="printBtn" hidden>${c.t('cv.print')}</button>${c.loc.code === 'en' ? '' : `<span class="note">${c.t('cv.pdf_lang')}</span>`}</p>
    <p class="note">${c.t('cv.updated', { date: esc(updated) })}</p>
  </header>
  <section aria-labelledby="exp-h">
    <h2 id="exp-h">${c.t('cv.exp')}</h2>
    <ol class="jobs">
${cv.jobs.map(j => job(c, j, 99)).join('\n')}
    </ol>
  </section>
  <section aria-labelledby="sk-h">
    <h2 id="sk-h">${c.t('skills.h2')}</h2>
    <dl class="facts">
      <div><dt>${c.t('skills.code')}</dt><dd>${cv.skills.code.map(esc).join(', ')}</dd></div>
      <div><dt>${c.t('skills.platform')}</dt><dd>${cv.skills.platform.map(esc).join(', ')}</dd></div>
      <div><dt>${c.t('skills.certs')}</dt><dd>${cv.certifications.map(x => `${esc(x.name)} (${x.code})`).join(', ')}</dd></div>
      <div><dt>${c.t('skills.spoken')}</dt><dd>${esc(c.list(cv.spoken.map(c.langName)))}</dd></div>
    </dl>
  </section>
  <section aria-labelledby="aw-h">
    <h2 id="aw-h">${c.t('cv.awards')}</h2>
    <ul class="bul">${cv.awards.map(a => `<li>${c.t('award.' + a)}</li>`).join('')}</ul>
  </section>
  <section aria-labelledby="ed-h">
    <h2 id="ed-h">${c.t('edu.h2')}</h2>
    <ol class="jobs"><li class="job"><p class="when">${cv.education.start} – ${cv.education.end}</p><div><h3>${c.t('edu.school')}</h3><p class="role">${c.t('edu.degree')}</p><ul class="bul"><li>${c.t('edu.lead')}</li></ul></div></li></ol>
  </section>
</article>`;
  },
};

export const notFound = {
  view: 'nf',
  meta: c => ({ title: `${c.raw('nf.title')} · ${c.site.cv.name}`, description: c.raw('nf.p') }),
  i18nExtra: c => ({
    nf: Object.fromEntries(c.site.LOCALES.map(l => {
      const s = { ...c.site.strings.en, ...c.site.strings[l.code] };
      return [l.prefix, { lang: l.html, title: s['nf.title'], p: s['nf.p'], home: s['nf.home'], href: c.url('', l) }];
    })),
  }),
  scripts: ['notfound'],
  body: c => `<section class="nf wrap">
  <h1 id="nfTitle">${c.t('nf.title')}</h1>
  <p id="nfText">${c.t('nf.p')}</p>
  <p><a class="btn primary" id="nfHome" href="${c.url('')}">${c.t('nf.home')}</a></p>
</section>`,
};
