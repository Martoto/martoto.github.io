// Languages in switcher order. `code` names i18n/<code>.json and the URL prefix (English lives at the root).
export const LOCALES = [
  { code: 'en', prefix: '', html: 'en', hreflang: 'en', og: 'en_US', name: 'English', short: 'EN' },
  { code: 'pt', prefix: 'pt', html: 'pt-BR', hreflang: 'pt-BR', og: 'pt_BR', name: 'Português', short: 'PT' },
  { code: 'es', prefix: 'es', html: 'es', hreflang: 'es', og: 'es_ES', name: 'Español', short: 'ES' },
  { code: 'fr', prefix: 'fr', html: 'fr', hreflang: 'fr', og: 'fr_FR', name: 'Français', short: 'FR' },
  { code: 'de', prefix: 'de', html: 'de', hreflang: 'de', og: 'de_DE', name: 'Deutsch', short: 'DE' },
  { code: 'zh', prefix: 'zh', html: 'zh-Hans', hreflang: 'zh-Hans', og: 'zh_CN', name: '中文', short: '中文' },
  { code: 'ja', prefix: 'ja', html: 'ja', hreflang: 'ja', og: 'ja_JP', name: '日本語', short: '日本語' },
];

export const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/* JSON inside <script>: keep "</script>" from ending the element */
export const jsonScript = (obj, attrs) => `<script ${attrs}>${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

export function makeContext(site, loc, page) {
  const strings = site.strings[loc.code], en = site.strings.en;
  const where = `[${loc.code}] ${page.path || 'home'}`;
  const lookup = key => {
    site.used.add(key);
    if (key in strings) return strings[key];
    if (key in en) { site.fallbacks.add(`${loc.code}: ${key}`); return en[key]; }
    throw new Error(`${where}: no string "${key}"`);
  };
  const fill = (s, vars, key) => s.replace(/\{(\w+)\}/g, (m, v) => {
    if (!vars || !(v in vars)) throw new Error(`${where}: "${key}" needs {${v}}`);
    return vars[v];
  });
  const url = (p = '', l = loc) => site.BASE + (l.prefix ? l.prefix + '/' : '') + p;
  const c = {
    site, loc, page, esc, lang: loc.html,
    t: (key, vars) => fill(key.endsWith('_html') ? lookup(key) : esc(lookup(key)), vars, key),
    raw: (key, vars) => fill(lookup(key), vars, key),
    has: key => key in en,
    url,
    abs: p => site.ORIGIN + p,
    asset: rel => {
      if (!(rel in site.versions)) throw new Error(`${where}: unknown asset ${rel}`);
      return `${site.BASE}${rel}?v=${site.versions[rel]}`;
    },
    /* "2026-03" -> "Mar 2026", "2025" -> "2025", in the page's language */
    month: ym => {
      if (!ym.includes('-')) return ym;
      return new Intl.DateTimeFormat(loc.html, { year: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(ym + '-01T00:00:00Z'));
    },
    list: items => new Intl.ListFormat(loc.html, { style: 'long', type: 'conjunction' }).format(items),
    langName: code => {
      const n = new Intl.DisplayNames([loc.html], { type: 'language' }).of(code);
      return n.charAt(0).toLocaleUpperCase(loc.html) + n.slice(1);
    },
  };
  return c;
}
