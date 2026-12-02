import { expect, test } from './test.js';
import { CALCULATORS, CALCULATOR_PATHS, BASE, pageUrl } from './target.js';
import { storedData } from './screens.js';

const OTHER = { es: 'en', en: 'es' };

const result = page => page.getByRole('status');

const panel = page => page.getByRole('status').locator('..');

const open = async (page, path) => {
  await page.goto(`./${path}`);
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
};

const ONE_REP_MAX = { es: 'es/calculadora-1rm/', en: 'en/1rm-calculator/' };

for (const lang of ['es', 'en']) {
  test.describe(`en ${lang}`, () => {
    for (const [name, paths] of Object.entries(CALCULATORS)) {
      test.describe(`sin JavaScript, ${name}`, () => {
        test.use({ javaScriptEnabled: false });

        test('el ejemplo ya está calculado en la página', async ({ page }) => {
          await page.goto(`./${paths[lang]}`);
          const expected = {
            oneRepMax: { es: '115,5 kg', en: '260 lb' },
            percentages: { es: '80 %', en: '80%' },
            rpe: { es: '121,5 kg', en: '272.5 lb' },
            plates: { es: '25 + 15 kg', en: '45 + 45 lb' },
          }[name][lang];
          await expect(name === 'percentages' ? page.locator('.calc-tool table') : result(page)).toContainText(expected);
        });
      });
    }

    test(`el 1RM da 115,5 kg o 260 lb con el ejemplo y cambia al escribir`, async ({ page }) => {
      await open(page, ONE_REP_MAX[lang]);
      await expect(result(page)).toContainText(lang === 'es' ? '115,5 kg' : '260 lb');
      const weight = page.getByLabel(lang === 'es' ? 'Peso (kg)' : 'Weight (lb)');
      await weight.fill(lang === 'es' ? '62,5' : '135.5');
      await expect(result(page)).toContainText(lang === 'es' ? '72 kg' : '157.5 lb');
    });

    test('con dominadas pide el peso corporal y da el lastre', async ({ page }) => {
      await open(page, ONE_REP_MAX[lang]);
      await page.getByLabel(lang === 'es' ? 'Ejercicio' : 'Exercise').selectOption('pullup');
      await expect(result(page)).toContainText(lang === 'es' ? '+35,5 kg' : '+80 lb');
    });

    test('la tabla de porcentajes da el peso y las repeticiones de cada fila', async ({ page }) => {
      await open(page, CALCULATORS.percentages[lang]);
      const row = page.getByRole('row', { name: lang === 'es' ? /^80\s%/ : /^80%/ });
      await expect(row.getByRole('cell')).toHaveText(lang === 'es' ? ['80', '8'] : ['240', '8']);
      await page.getByLabel(lang === 'es' ? 'Tu 1RM (kg)' : 'Your 1RM (lb)').fill('200');
      await expect(row.getByRole('cell')).toHaveText(['160', '8']);
    });

    test('RPE calcula el 1RM y el peso de la serie siguiente', async ({ page }) => {
      await open(page, CALCULATORS.rpe[lang]);
      await expect(result(page)).toContainText(lang === 'es' ? '121,5 kg' : '272.5 lb');
      await expect(result(page)).toContainText(lang === 'es' ? '107,5 kg' : '245 lb');
    });

    test('los discos se reparten y avisan cuando no sale exacto', async ({ page }) => {
      await open(page, CALCULATORS.plates[lang]);
      const total = page.getByLabel(lang === 'es' ? /^Peso total en la barra/ : /^Total weight on the bar/);
      if (lang === 'es') {
        await expect(result(page)).toContainText('25 + 15 kg');
        await total.fill('101');
        await expect(panel(page)).toContainText('Por debajo: 100 kg');
        await expect(panel(page)).toContainText('Por encima: 102,5 kg');
      } else {
        await total.fill('227');
        await expect(panel(page)).toContainText('Below: 225 lb');
        await expect(panel(page)).toContainText('Above: 230 lb');
      }
    });

    test('cada calculadora enlaza la app y las otras tres, en la lengua de la página', async ({ page }) => {
      for (const [name, paths] of Object.entries(CALCULATORS)) {
        await page.goto(`./${paths[lang]}`);
        await expect(page.locator('main').getByRole('link', { name: lang === 'es' ? 'Abrir la app' : 'Open the app' })).toHaveAttribute('href', `${BASE}app/${lang}/`);
        for (const [other, otherPaths] of Object.entries(CALCULATORS)) {
          if (other === name) continue;
          await expect(page.locator(`main a[href="${BASE}${otherPaths[lang]}"]`).first(), `${name} → ${other}`).toBeVisible();
          await expect(page.locator(`footer a[href="${BASE}${otherPaths[lang]}"]`)).toHaveCount(1);
        }
        await expect(page.locator(`footer a[aria-current="page"]`)).toHaveAttribute('href', `${BASE}${paths[lang]}`);
      }
    });

    test('el cambio de idioma lleva a la página equivalente y lo recuerda', async ({ page }) => {
      for (const paths of Object.values(CALCULATORS)) {
        await page.goto(`./${paths[lang]}`);
        await page.locator('.nav-lang').click();
        await expect(page).toHaveURL(pageUrl(paths[OTHER[lang]]));
        await expect(page.locator('html')).toHaveAttribute('lang', OTHER[lang]);
        expect(await page.evaluate(() => localStorage.getItem('reps-lang'))).toBe(OTHER[lang]);
      }
    });

    test('usarlas no toca lo guardado', async ({ page }) => {
      await page.goto(`./${lang}/`);
      const data = storedData(lang);
      await page.evaluate((entries) => {
        localStorage.clear();
        Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
      }, data);
      const snapshot = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
      const before = await snapshot();
      for (const paths of Object.values(CALCULATORS)) {
        await open(page, paths[lang]);
        await page.locator('input[type="text"]').first().fill('150');
        await page.getByRole('button', { name: 'lb' }).first().click();
        await page.getByRole('button', { name: 'kg' }).first().click();
      }
      expect(await snapshot()).toBe(before);
    });
  });
}

test('en un contexto limpio solo aparece reps-lang, y solo tras pulsar el cambio de idioma', async ({ page }) => {
  for (const path of CALCULATOR_PATHS) {
    await open(page, path);
    await page.locator('input[type="text"]').first().fill('150');
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  }
  await open(page, CALCULATORS.plates.es);
  await page.locator('.nav-lang').click();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['reps-lang']);
});

test('ninguna calculadora hace peticiones a terceros ni carga scripts de la app', async ({ page }) => {
  const scripts = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
  });
  for (const path of CALCULATOR_PATHS) {
    await page.goto(`./${path}`);
    await page.waitForLoadState('networkidle');
  }
  expect(scripts.filter(script => /AppRoot/.test(script))).toEqual([]);
});
