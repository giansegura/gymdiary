import { BASE, GUIDES, LOG_TEMPLATE_FILE, pageUrl } from './target.js';
import { expect, runAxe, test } from './test.js';

const LANGS = ['es', 'en'];
const SHEET = { es: 'Registro de entreno', en: 'Workout log' };

const pageCount = (pdf) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

for (const guide of GUIDES) {
  for (const lang of LANGS) {
    const other = lang === 'es' ? 'en' : 'es';
    const path = guide[lang];

    test.describe(`${path}`, () => {
      test('muestra su título, enlaza la app y lleva a la misma guía en el otro idioma', async ({ page }) => {
        await page.goto(`./${path}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.locator(`a[href="${BASE}app/${lang}/"]`).first()).toBeVisible();
        const switcher = page.locator('.nav-lang');
        await expect(switcher).toHaveAttribute('href', `${BASE}${guide[other]}`);
        await switcher.click();
        await expect(page).toHaveURL(pageUrl(guide[other]));
        expect(await page.evaluate(() => localStorage.getItem('reps-lang'))).toBe(other);
      });

      test('no carga ningún script y no toca los datos guardados', async ({ page }) => {
        const scripts = [];
        page.on('request', (request) => {
          if (request.resourceType() === 'script') scripts.push(request.url());
        });
        await page.addInitScript(() => localStorage.setItem('reps-sessions', '[]'));
        await page.goto(`./${path}`);
        await page.waitForLoadState('load');
        expect(scripts).toEqual([]);
        expect(await page.evaluate(() => localStorage.getItem('reps-sessions'))).toBe('[]');
        expect(await page.evaluate(() => localStorage.getItem('reps-lang'))).toBeNull();
      });

      for (const width of [320, 390]) {
        test(`a ${width} px no desborda`, async ({ page }) => {
          await page.setViewportSize({ width, height: 844 });
          await page.goto(`./${path}`);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        });
      }

      test('los enlaces del texto y de «Sigue leyendo» responden', async ({ page }) => {
        await page.goto(`./${path}`);
        const hrefs = await page.locator('.guide-body a[href], .guide-related a[href]').evaluateAll(
          (links) => links.map((link) => link.href).filter((href) => href.startsWith(location.origin)),
        );
        expect(hrefs.length).toBeGreaterThan(2);
        for (const href of new Set(hrefs)) {
          const response = await page.request.get(href);
          expect(response.status(), href).toBe(200);
        }
        await expect(page.locator('.guide-related a')).toHaveCount(3);
      });

      test('axe no encuentra fallos a 390 px', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(`./${path}`);
        expect((await runAxe(page)).violations).toEqual([]);
      });

      if (guide.id !== 'log-template') {
        test('al imprimir se ve el texto de la guía', async ({ page }) => {
          await page.goto(`./${path}`);
          await page.emulateMedia({ media: 'print' });
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await expect(page.locator('.guide-body')).toBeVisible();
          await expect(page.locator('.guide-related')).toBeVisible();
          expect((await page.evaluate(() => document.body.innerText)).length).toBeGreaterThan(1000);
        });
      }
    });
  }
}

const DEADLIFT_NAME = { es: 'Peso muerto rumano', en: 'Romanian deadlift' };

const DEADLIFT_ROWS = {
  es: [['Full Body', 'Día 2'], ['Torso-Pierna', 'Pierna A'], ['Push-Pull-Legs', 'Pierna']],
  en: [['Full Body', 'Day 2'], ['Upper/Lower', 'Lower A'], ['Push/Pull/Legs', 'Legs']],
};

const EXERCISE_NAME = {
  squat: { es: 'Sentadilla', en: 'Squat' },
  'bench-press': { es: 'Press de banca', en: 'Bench press' },
};

const ROUTINE_ROWS = {
  es: ['Full Body', 'Torso-Pierna', 'Push-Pull-Legs'],
  en: ['Full Body', 'Upper/Lower', 'Push/Pull/Legs'],
};

for (const lang of LANGS) {
  for (const id of ['squat', 'bench-press']) {
    const path = GUIDES.find((guide) => guide.id === id)[lang];

    test(`${path} lista las rutinas listas y lleva a la app`, async ({ page }) => {
      await page.goto(`./${path}`);
      const box = page.locator('.guide-app');
      const rows = box.locator('.guide-routines li');
      await expect(rows).toHaveCount(3);
      for (const [index, name] of ROUTINE_ROWS[lang].entries()) {
        await expect(rows.nth(index)).toContainText(name);
        await expect(rows.nth(index)).toContainText(EXERCISE_NAME[id][lang]);
        await expect(rows.nth(index)).toContainText('3 × 8');
        await expect(rows.nth(index)).toContainText('2:00');
      }
      await expect(box.locator(`a[href="${BASE}app/${lang}/"]`)).toBeVisible();
    });
  }

  const deadlift = GUIDES.find((guide) => guide.id === 'deadlift')[lang];

  test(`${deadlift} lista las filas del peso muerto rumano`, async ({ page }) => {
    await page.goto(`./${deadlift}`);
    const rows = page.locator('.guide-app .guide-routines li');
    await expect(rows).toHaveCount(3);
    for (const [index, [plan, day]] of DEADLIFT_ROWS[lang].entries()) {
      await expect(rows.nth(index).locator('strong')).toHaveText(plan);
      await expect(rows.nth(index).locator('span')).toContainText(`${day} — ${DEADLIFT_NAME[lang]}`);
      await expect(rows.nth(index)).toContainText('3 × 8');
    }
  });
}

for (const lang of LANGS) {
  const path = GUIDES.find((guide) => guide.id === 'log-template')[lang];

  test.describe(`la plantilla en ${lang}`, () => {
    test('el .xlsx se descarga y es un archivo ZIP', async ({ page }) => {
      await page.goto(`./${path}`);
      const link = page.locator('a[download]');
      await expect(link).toHaveAttribute('href', `${BASE}${LOG_TEMPLATE_FILE[lang]}`);
      const response = await page.request.get(await link.evaluate((anchor) => anchor.href));
      expect(response.status()).toBe(200);
      expect((await response.body()).subarray(0, 2).toString()).toBe('PK');
    });

    test('el botón de imprimir se ve y llama a imprimir una vez', async ({ page }) => {
      await page.addInitScript(() => {
        window.printed = 0;
        window.print = () => { window.printed += 1; };
      });
      await page.goto(`./${path}`);
      const button = page.locator('[data-print]');
      await expect(button).toBeVisible();
      await button.click();
      expect(await page.evaluate(() => window.printed)).toBe(1);
    });

    test('al imprimir solo se ve la hoja', async ({ page }) => {
      await page.goto(`./${path}`);
      await page.emulateMedia({ media: 'print' });
      await expect(page.getByText(SHEET[lang], { exact: true })).toBeVisible();
      await expect(page.locator('.log-sheet')).toBeVisible();
      for (const hidden of ['.guide-body', '.site-footer', '.top', '.guide-app', '.guide-related', '.log-actions']) {
        await expect(page.locator(hidden), hidden).toBeHidden();
      }
    });

    for (const format of ['A4', 'Letter']) {
      test(`la hoja cabe en una página ${format}`, async ({ page }) => {
        await page.goto(`./${path}`);
        const pdf = await page.pdf({ format });
        expect(pageCount(pdf)).toBe(1);
      });
    }
  });
}
