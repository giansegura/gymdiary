import { test as base, devices, expect } from '@playwright/test';

const { userAgent, viewport, hasTouch } = devices['iPhone 13'];

export const IPHONE = { userAgent, viewport, hasTouch };

const isExternal = (url, origin) => {
  const target = new URL(url);
  return (target.protocol === 'http:' || target.protocol === 'https:') && target.origin !== origin;
};

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      window.addEventListener('beforeinstallprompt', (event) => {
        if (!event.isTrusted) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      }, true);
    });
    await use(context);
  },
  page: async ({ page, baseURL }, use) => {
    const origin = new URL(baseURL).origin;
    const external = [];
    page.on('request', (request) => {
      if (isExternal(request.url(), origin)) external.push(request.url());
    });
    await use(page);
    expect(external, 'peticiones a terceros').toEqual([]);
  },
});

export { expect };
