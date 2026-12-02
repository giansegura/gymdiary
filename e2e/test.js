import { test as base, devices, expect } from '@playwright/test';
import axe from 'axe-core';

const { userAgent, viewport, hasTouch } = devices['iPhone 13'];

export const IPHONE = { userAgent, viewport, hasTouch };

export const pngSize = (file) => ({ width: file.readUInt32BE(16), height: file.readUInt32BE(20) });

const AXE = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
  rules: { 'label-content-name-mismatch': { enabled: true } },
};

export const runAxe = async (page) => {
  await page.evaluate(axe.source);
  return page.evaluate(async (options) => {
    const { passes, violations } = await window.axe.run(document, options);
    return {
      checked: [...passes, ...violations].map(rule => rule.id),
      violations: violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target.join(' ')).join(' | ')}`),
    };
  }, AXE);
};

const isExternal = (url, origins) => {
  const target = new URL(url);
  return (target.protocol === 'http:' || target.protocol === 'https:') && !origins.includes(target.origin);
};

export const test = base.extend({
  allowedOrigins: [[], { option: true }],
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
  page: async ({ page, baseURL, allowedOrigins }, use) => {
    const origins = [new URL(baseURL).origin, ...allowedOrigins];
    const external = [];
    page.on('request', (request) => {
      if (isExternal(request.url(), origins)) external.push(request.url());
    });
    await use(page);
    expect(external, 'peticiones a terceros').toEqual([]);
  },
});

export { expect };
