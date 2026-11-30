import { expect, test } from './test.js';
import { checkLongTimes } from './screens.js';

test.use({ launchOptions: { args: ['--blink-settings=defaultFontSize=18'] }, viewport: { width: 360, height: 780 } });

test('a 360 px y letra de 18 px la cabecera y el resumen caben con tiempos largos', async ({ page }) => {
  await checkLongTimes(page, 'es');
  await expect(page.locator('body')).toHaveCSS('font-size', '19.125px');
});
