# gymdiary

[![CI](https://github.com/GianSegura/reps/actions/workflows/ci.yml/badge.svg)](https://github.com/GianSegura/reps/actions/workflows/ci.yml)

**Log your sets. Next time, you'll know what you lifted.**

gymdiary is a tiny workout logger. Pick today's day, and every exercise is
pre-filled with the weight and reps from last time. No ads, no account, no
subscription, no tracking — your data stays on your device.

**Open it:** https://gymdiary.pages.dev/ — it opens in your browser's
language, in Spanish (`/es/`) or English (`/en/`), and there is a
switch on the landing page and in the app (Plans → *Your data*). The app lives
at `/app/es/` and `/app/en/`. The addresses `/` and `/app/` send you to the
right language. The site also has [calculators](https://gymdiary.pages.dev/en/1rm-calculator/)
for your one rep max, percentages, RPE and plates.

The previous address, https://giansegura.github.io/reps/, keeps working for
now, with the data saved there. Its app shows a notice that takes that data to
the new address in one tap: it travels in the link after `#`, so no server sees
it, and nothing is changed or deleted in the old app. The file backup works too
(see *Your data*), and the notice offers it when the data doesn't fit in a link.

## Install on your phone

gymdiary is a web app that installs like a native one and works offline.

- **iPhone (Safari):** Share → Add to Home Screen
- **Android and desktop Chrome:** after you save a workout, gymdiary offers to
  install itself. You can also do it later in Plans → *Your data* → *Install
  the app* (*Instalar la app* in Spanish), or from the browser menu (on
  Android, menu ⋮ → Install app).

Installing it also protects your data: on iPhone, Safari may clear the data
of websites you haven't opened in a while, but installed apps are exempt.

## Your data

- Everything is stored in your browser (`localStorage`). There is no server.
- The app makes no requests to third parties — fonts and icons are bundled.
- What is stored and where, in detail: [privacy policy](https://gymdiary.pages.dev/en/privacy/)
  ([en español](https://gymdiary.pages.dev/es/privacidad/)).
- **Back up regularly:** Plans → *Exportar copia* (*Export backup* in English)
  saves a JSON file; *Importar copia* (*Import backup*) restores it (replacing
  current data). Use it to move to a new phone too.
- gymdiary is used in one window at a time, whether a browser tab or the installed
  app. If you open it somewhere else, that window offers *Use here* (*Usar aquí*
  in Spanish) and the other one pauses, so no window can overwrite what you
  saved in another.

## Features

- Three ready routines to start with (Full Body, Upper/Lower and
  Push/Pull/Legs), with one suggested by how many days a week you train; or
  build your own.
- Every routine has its own page on the website (`/es/…` and `/en/…`), with
  its table of workouts and a *Use this routine* button that adds it to the app
  and makes it active, without touching your other plans or your workouts. The
  5×5, beginner and glute-focus routines are reached from those pages.
- Several training plans, one active at a time.
- Plans you can duplicate; days and exercises you can edit and reorder.
- Each workout is pre-filled with the sets you did last time, also after
  duplicating a plan.
- Notes per exercise, shown with their date the next time you do it.
- Every saved workout can be seen, corrected or deleted from Progress, including
  those from deleted exercises and from other or deleted plans.
- Progress opens on the exercise you last looked at and shows your last
  workout's top weight against the one before.
- A “Record” badge in the workout summary and in Progress when you lift more
  than ever (or do more reps with body weight).
- Spanish and English, with kg or lb. Each workout keeps the unit it was
  logged in and weights are converted when shown (rounded to real plates), so
  switching units never changes what you logged.
- A rest timer that starts on its own after each set and alerts you with a
  sound, and with a vibration where the browser allows it.
- An unfinished workout is kept if you close the app. Its rest timer keeps
  counting, but there is no alert while the app is closed.
- Works with a screen reader, with only a keyboard and with your browser's
  larger text.

## Development

Requires Node 26 (`nvm use`). Built with Astro and React in TypeScript; `npm run build` type-checks first.

```bash
npm install
npm run dev      # landing at http://localhost:4321/es/ and /en/, app at /app/es/ and /app/en/
npm test         # unit and component tests (Vitest)
npm run test:e2e # end-to-end tests (Playwright); first run: npx playwright install chromium
npm run lint
npm ci --prefix .github/lighthouse --ignore-scripts # once, for Lighthouse CI
npm run build && npm run lighthouse # mobile, every page, both languages
npm run build && npm run preview
```

When CI passes, pushing to `main` deploys to Cloudflare Pages
(https://gymdiary.pages.dev, base `/`) and, from its own build with base
`/reps/`, to GitHub Pages (the previous address). Every pull request from a
branch of this repository (not forks or Dependabot) gets a preview at
`https://pr-<number>.gymdiary.pages.dev`, which asks search engines not to
index it.

`DEPLOY_TARGET=github-pages npm run build` builds the previous address into
`dist-github-pages`; the same variable works with `npx playwright test`, which
also needs the default build (`npm run build`) because `e2e/move.spec.js` serves
`dist` as the new address.

Every page uses the layout `src/layouts/Page.astro` and has an entry in
`src/seo/pages.ts`. From there come its title, description, canonical and
`hreflang` links, its place in `sitemap.xml`, its structured data, its share
image (`og/<name>.png`, drawn at build time) and the links in the footer;
`robots.txt` is generated too. `e2e/seo.spec.js` goes through every page of the
build and fails if one of them lacks any of these. Pages without a language
chooser point `x-default` to their English version. The footer's styles live in
`src/landing/landing.css`, so the pages of the website import it and put
`<LandingFonts />` in the `head` slot of the layout, as the landing and the
privacy pages do (the fonts only load through that component); the app does
not, and passes `footer={false}` to the layout.

Four calculator pages sit next to the landing, each one in Spanish and English:
a 1RM calculator (`/en/1rm-calculator/`, `/es/calculadora-1rm/`), a 1RM
percentage chart (`/en/1rm-percentage-chart/`, `/es/tabla-porcentajes-1rm/`),
an RPE and RIR calculator (`/en/rpe-calculator/`, `/es/calculadora-rpe-rir/`)
and a plate calculator (`/en/plate-calculator/`, `/es/calculadora-discos/`).
The pages live in `src/calculators/` and their texts in `messages.*.calculators`.
Their formulas live once in `src/lib/oneRepMax.ts`, `src/lib/rpe.ts` and
`src/lib/plates.ts`, so the pages and the tests use the same code; weights are
converted and rounded with `src/lib/units.ts`, as in the app. The page renders
a worked example on the server, so it shows numbers before any JavaScript runs.
The calculators store nothing in the browser: the only key a calculator page can
write is `reps-lang`, when you press the language switch.

The guides are Markdown, in `src/guides/<language>/<id>.md`, drawn by
`src/components/GuidePage.astro`; their long text stays out of
`src/i18n/` so it does not travel in the app's bundle. The `.xlsx` of the
workout log template is written at build time by `src/guides/xlsx.ts`, with no
dependencies. The step-by-step guides to the bench press, squat and deadlift
use the same layer, and the routines listed in their app box are
read from the app's ready-made routines (`src/data/routines.ts`) when the
site is built.

The routine pages are generated from `src/data/routinePages.ts` (their
addresses) and `src/data/routines.ts` (the same data the app uses, so the table
on a page is the routine you get). The page's button opens
`/app/<lang>/#routine=<id>`: the app adds that routine, or only makes it active
if you already have it, and drops the fragment from the address. The ids of the
routines, their days and their exercises are fixed once published, because
saved plans and links depend on them.

## Contributing

Issues and pull requests are welcome.

- `main` is protected: changes go through pull requests, which are
  squash-merged.
- PR titles must follow [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat: …`, `fix: …`, `docs: …`), because the title becomes the commit
  message on `main`.
- CI runs lint, unit tests, the build, Lighthouse and end-to-end tests on every
  PR; a failing check blocks the merge and the deploy. Lighthouse checks every
  page in Spanish and English (`/es/…`, `/en/…`, `/app/es/`, `/app/en/`) on
  mobile, with the median of 3 runs: Largest Contentful Paint up to 2.5 s,
  Cumulative Layout Shift up to 0.1 and Total Blocking Time up to 200 ms, which
  stands in for Interaction to Next Paint because INP needs real taps.
- Report security issues privately — see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
