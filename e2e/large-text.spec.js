import { expect, test } from './test.js';
import { TEXTS, button, checkFootClear, checkLongTimes, screenProblems, seed, startDay, storedData, walkScreens } from './screens.js';

test.use({ launchOptions: { args: ['--blink-settings=defaultFontSize=32'] } });

const gapsBetweenFirstFields = page => page.locator('.field').evaluateAll((fields) => {
  const [name, sets, reps] = fields.map(field => field.getBoundingClientRect());
  return [sets.top - name.bottom, reps.top - sets.bottom].map(Math.round);
});

for (const lang of Object.keys(TEXTS)) {
  for (const width of [320, 390]) {
    test.describe(`letra del navegador a 32 px (${lang}, ${width} px)`, () => {
      test.use({ viewport: { width, height: width === 320 ? 640 : 844 } });

      test('la cabecera no se solapa y nada se corta ni se sale de lado', async ({ page }) => {
        const problems = [];
        const sizes = new Set();
        let editorGaps;
        await walkScreens(page, lang, async (name, kind) => {
          problems.push(...await screenProblems(page, name, kind));
          if (kind !== 'landing') sizes.add(await page.evaluate(() => getComputedStyle(document.body).fontSize));
          if (name === 'editor del ejercicio') editorGaps = await gapsBetweenFirstFields(page);
          if (name === 'editor del ejercicio con 100 series') {
            const size = page.viewportSize();
            await page.setViewportSize({ width: 640, height: size.height });
            problems.push(...await screenProblems(page, `${name} a 640 px`, kind));
            await page.setViewportSize(size);
          }
        });
        expect(problems).toEqual([]);
        expect([...sizes]).toEqual(['34px']);
        expect(editorGaps).toEqual([16, 16]);
      });

      test('la cabecera y el resumen caben con tiempos largos', async ({ page }) => {
        await checkLongTimes(page, lang);
      });

      test('el control con el foco queda por encima del pie', async ({ page }) => {
        await checkFootClear(page, lang);
      });

      test('la palabra «superserie» del índice no se parte', async ({ page }) => {
        const t = TEXTS[lang];
        await page.goto(`./app/${lang}/`);
        await seed(page, storedData(lang));
        await startDay(page, t, t.days[0]);
        await button(page, t.next).click();
        await button(page, t.next).click();
        await button(page, t.index).click();
        const lines = await page.locator('.index-superset .kicker').evaluate((kicker) => {
          const range = document.createRange();
          range.selectNodeContents(kicker.firstChild);
          return range.getClientRects().length;
        });
        expect(lines).toBe(1);
      });
    });
  }
}
