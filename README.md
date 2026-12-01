# gymdiary

[![CI](https://github.com/GianSegura/reps/actions/workflows/ci.yml/badge.svg)](https://github.com/GianSegura/reps/actions/workflows/ci.yml)

**Log your sets. Next time, you'll know what you lifted.**

gymdiary is a tiny workout logger. Pick today's day, and every exercise is
pre-filled with the weight and reps from last time. No ads, no account, no
subscription, no tracking — your data stays on your device.

**Open it:** https://giansegura.github.io/reps/ — it opens in your browser's
language, in Spanish (`/reps/es/`) or English (`/reps/en/`), and there is a
switch on the landing page and in the app (Plans → *Your data*). The app lives
at `/reps/app/es/` and `/reps/app/en/`. The old addresses (`/reps/` and
`/reps/app/`) still work: they send you to the right language, and the
installed app keeps its data.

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
- **Back up regularly:** Plans → *Exportar copia* (*Export backup* in English)
  saves a JSON file; *Importar copia* (*Import backup*) restores it (replacing
  current data). Use it to move to a new phone too.
- gymdiary is used in one window at a time, whether a browser tab or the installed
  app. If you open it somewhere else, that window offers *Use here* (*Usar aquí*
  in Spanish) and the other one pauses, so no window can overwrite what you
  saved in another.

## Features

- Several training plans, one active at a time.
- Plans you can duplicate; days and exercises you can edit and reorder.
- Each workout is pre-filled with the sets you did last time, also after
  duplicating a plan.
- Notes per exercise, shown with their date the next time you do it.
- Every saved workout can be seen, corrected or deleted from Progress, including
  those from deleted exercises and from other or deleted plans.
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
npm run dev      # landing at http://localhost:4321/reps/es/ and /reps/en/, app at /reps/app/es/ and /reps/app/en/
npm test         # unit and component tests (Vitest)
npm run test:e2e # end-to-end tests (Playwright); first run: npx playwright install chromium
npm run lint
npm run build && npm run preview
```

Pushing to `main` deploys to GitHub Pages.

## Contributing

Issues and pull requests are welcome.

- `main` is protected: changes go through pull requests, which are
  squash-merged.
- PR titles must follow [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat: …`, `fix: …`, `docs: …`), because the title becomes the commit
  message on `main`.
- CI runs lint, unit tests, the build and end-to-end tests on every PR; a
  failing check blocks the merge and the deploy.
- Report security issues privately — see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
