# martoto.github.io

Daniel Salles's portfolio, in English, Portuguese, Spanish, French, German, Chinese and Japanese.

`node build.mjs` (Node 20 or newer, no dependencies) builds the site into `docs/`. GitHub Pages serves `docs/` from `main`, so commit `docs/` along with the change that produced it.

## Updating the CV

1. Replace `assets/Daniel_Salles_CV.pdf` with the new PDF (keep the file name; links to it don't change).
2. Edit `content/cv.json`: dates, companies, skills, and `bullets` (how many points each job has). Set `updated`.
3. Edit the words in `i18n/en.json` (`job.<id>.role`, `job.<id>.b1`…, `edu.*`, `award.*`), then the same keys in the other `i18n/*.json` files. A key that is missing in another language shows in English and the build prints a warning.
4. `node build.mjs`, then commit and push.

## Projects

`content/projects.json` lists them in ranked order; the order there is the order on the page. Each one has a 9×9 dot icon and its text in `i18n/<lang>.json` as `p.<id>.line` (and `p.<id>.body` for the top three).

## Layout

- `src/` page templates, `css/site.css`, `js/hive.js` (the honeycomb header; the page works without it and drops back to plain HTML on slow devices, with reduced motion or with data saver on), `js/site.js` (language offer, print button).
- `assets/og.png` and the app icons are drawn by `src/png.mjs` on every build.
