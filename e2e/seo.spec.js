import fs from 'node:fs';
import path from 'node:path';
import { expect, pngSize, test } from './test.js';
import { BASE, OUT_DIR, siteUrl } from './target.js';

const NOT_FOUND = '404.html';

const publicPath = (file) => {
  const route = file.split(path.sep).join('/');
  if (route === 'index.html') return '';
  return route.endsWith('/index.html') ? route.slice(0, -'index.html'.length) : route;
};

const BUILT = fs
  .readdirSync(OUT_DIR, { recursive: true })
  .filter((file) => file.endsWith('.html'))
  .map(publicPath)
  .sort();

const parseHtml = (html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const content = (selector) => doc.querySelector(selector)?.getAttribute('content') ?? null;
  return {
    lang: doc.documentElement.getAttribute('lang'),
    title: doc.title,
    description: content('meta[name="description"]'),
    canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
    hreflang: [...doc.querySelectorAll('link[rel="alternate"][hreflang]')].map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
    robots: doc.querySelectorAll('meta[name="robots"]').length,
    og: Object.fromEntries([...doc.querySelectorAll('meta[property^="og:"]')].map((meta) => [meta.getAttribute('property'), meta.getAttribute('content')])),
    twitterCard: content('meta[name="twitter:card"]'),
    jsonLd: [...doc.querySelectorAll('script[type="application/ld+json"]')].map((script) => script.textContent),
    links: [...doc.querySelectorAll('a[href]')].map((link) => link.getAttribute('href')),
  };
};

const parseSitemap = (xml) => {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  return [...doc.getElementsByTagName('url')].map((url) => ({
    loc: url.getElementsByTagName('loc')[0].textContent,
    links: [...url.getElementsByTagName('xhtml:link')].map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
  }));
};

const sortPairs = (pairs) => [...pairs].sort((a, b) => a.join(' ').localeCompare(b.join(' ')));

const nodesOf = (blocks, route) =>
  blocks.flatMap((text) => {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`/${route}: un bloque de datos estructurados no es JSON válido`);
    }
    return data['@graph'] ?? [data];
  });

const kindOf = (route, info) => {
  if (route === NOT_FOUND) return 'not-found';
  const own = info.hreflang.filter(([, href]) => href === info.canonical).map(([hreflang]) => hreflang);
  return own.length === 1 && own[0] === 'x-default' ? 'chooser' : 'content';
};

const load = async (page) => {
  const pages = {};
  for (const route of BUILT) {
    const response = await page.request.get(route);
    expect(response.status(), `/${route}: se sirve`).toBe(200);
    const info = await page.evaluate(parseHtml, await response.text());
    pages[route] = { ...info, route, label: `/${route}`, kind: kindOf(route, info), nodes: nodesOf(info.jsonLd, route) };
  }
  return pages;
};

const withoutNotFound = (pages) => Object.values(pages).filter((info) => info.kind !== 'not-found');

const contentPages = (pages) => Object.values(pages).filter((info) => info.kind === 'content');

const loadSitemap = async (page) => {
  const response = await page.request.get('sitemap.xml');
  expect(response.status(), 'sitemap.xml').toBe(200);
  return page.evaluate(parseSitemap, await response.text());
};

const pathnameOf = (href) => new URL(href, 'http://localhost').pathname;

test('el build tiene páginas que revisar', () => {
  expect(BUILT).toContain(NOT_FOUND);
  expect(BUILT.length).toBeGreaterThan(2);
});

test('cada página tiene un título y una descripción únicos', async ({ page }) => {
  const pages = Object.values(await load(page));
  for (const info of pages) {
    expect(info.title.trim(), `${info.label}: falta el título`).not.toBe('');
    expect((info.description ?? '').trim(), `${info.label}: falta la descripción`).not.toBe('');
  }
  const titles = pages.map((info) => info.title);
  const descriptions = pages.map((info) => info.description);
  for (const info of pages) {
    expect(titles.filter((title) => title === info.title), `${info.label}: título repetido «${info.title}»`).toHaveLength(1);
    expect(descriptions.filter((text) => text === info.description), `${info.label}: descripción repetida`).toHaveLength(1);
  }
});

test('cada página declara su canonical y sus idiomas, y se corresponden entre sí', async ({ page }) => {
  const pages = await load(page);
  const byUrl = new Map(Object.values(pages).filter((info) => info.canonical).map((info) => [info.canonical, info]));
  for (const info of withoutNotFound(pages)) {
    expect(info.canonical, `${info.label}: canonical`).toBe(siteUrl(info.route));
    expect(info.hreflang.length, `${info.label}: faltan los hreflang`).toBeGreaterThan(0);
    const languages = info.hreflang.filter(([hreflang]) => hreflang !== 'x-default');
    const defaults = info.hreflang.filter(([hreflang]) => hreflang === 'x-default');
    expect(defaults.length, `${info.label}: falta x-default`).toBe(languages.length > 1 ? 1 : defaults.length);
    if (info.kind === 'content') {
      expect(info.hreflang, `${info.label}: falta su propio idioma`).toContainEqual([info.lang, info.canonical]);
    }
    for (const [hreflang, href] of info.hreflang) {
      const target = byUrl.get(href);
      expect(target, `${info.label}: hreflang ${hreflang} apunta a ${href}, que no es una página del build`).toBeDefined();
      expect(sortPairs(target.hreflang), `${info.label}: ${href} no devuelve los mismos hreflang`).toEqual(sortPairs(info.hreflang));
    }
  }
  const notFound = pages[NOT_FOUND];
  expect(notFound.canonical, `${NOT_FOUND}: no lleva canonical`).toBeNull();
  expect(notFound.hreflang, `${NOT_FOUND}: no lleva hreflang`).toEqual([]);
});

test('el sitemap lista las páginas de contenido y robots.txt lo anuncia', async ({ page }) => {
  const pages = await load(page);
  const sitemap = await loadSitemap(page);
  const expected = contentPages(pages).map((info) => info.canonical).sort();
  expect(sitemap.map((entry) => entry.loc).sort(), 'sitemap.xml: las direcciones').toEqual(expected);
  for (const entry of sitemap) {
    const info = contentPages(pages).find((candidate) => candidate.canonical === entry.loc);
    expect(sortPairs(entry.links), `sitemap.xml: alternativas de ${entry.loc}`).toEqual(sortPairs(info.hreflang));
  }
  const response = await page.request.get('robots.txt');
  expect(response.status(), 'robots.txt').toBe(200);
  expect(response.headers()['content-type'], 'robots.txt').toMatch(/^text\/plain/);
  const robots = await response.text();
  expect(robots, 'robots.txt: User-agent').toMatch(/^User-agent: \*$/m);
  expect(robots, 'robots.txt: Sitemap').toContain(`Sitemap: ${siteUrl('sitemap.xml')}`);
  expect(robots, 'robots.txt: no bloquea nada').not.toMatch(/^Disallow:\s*\/\s*$/m);
});

test('los datos estructurados son válidos y están donde toca', async ({ page }) => {
  const pages = await load(page);
  const sitemapLocs = (await loadSitemap(page)).map((entry) => entry.loc);
  const kinds = (info, type) => info.nodes.filter((node) => node['@type'] === type);
  const withWebsite = Object.values(pages).filter((info) => kinds(info, 'WebSite').length > 0).map((info) => info.route).sort();
  expect(withWebsite, 'páginas con WebSite').toEqual(['', 'en/', 'es/']);
  for (const route of withWebsite) {
    expect(kinds(pages[route], 'WebSite'), `/${route}: WebSite`).toEqual([{ '@type': 'WebSite', name: 'gymdiary', url: siteUrl() }]);
  }
  for (const route of ['es/', 'en/']) {
    const apps = kinds(pages[route], 'SoftwareApplication');
    expect(apps, `/${route}: SoftwareApplication`).toHaveLength(1);
    expect(apps[0].offers.price, `/${route}: precio`).toBe('0');
    expect(apps[0].aggregateRating, `/${route}: no inventa valoraciones`).toBeUndefined();
  }
  for (const info of contentPages(pages).filter((candidate) => !['es/', 'en/'].includes(candidate.route))) {
    const lists = kinds(info, 'BreadcrumbList');
    expect(lists, `${info.label}: falta el BreadcrumbList`).toHaveLength(1);
    const items = lists[0].itemListElement;
    expect(items.length, `${info.label}: el BreadcrumbList necesita al menos 2 elementos`).toBeGreaterThanOrEqual(2);
    items.forEach((item, index) => {
      expect(item.position, `${info.label}: posición`).toBe(index + 1);
      expect(item.name, `${info.label}: nombre del elemento ${index + 1}`).toBeTruthy();
      expect(sitemapLocs, `${info.label}: ${item.item} no está en el sitemap`).toContain(item.item);
    });
    expect(items[0].item, `${info.label}: el primero es la portada`).toBe(siteUrl(`${info.lang}/`));
    expect(items.at(-1).item, `${info.label}: el último es la propia página`).toBe(info.canonical);
  }
});

test('cada página tiene su imagen para compartir', async ({ page }) => {
  const pages = await load(page);
  const images = [];
  for (const info of withoutNotFound(pages)) {
    expect(info.og['og:title'], `${info.label}: og:title`).toBe(info.title);
    expect(info.og['og:description'], `${info.label}: og:description`).toBe(info.description);
    expect(info.og['og:url'], `${info.label}: og:url`).toBe(info.canonical);
    expect(info.twitterCard, `${info.label}: twitter:card`).toBe('summary_large_image');
    const image = info.og['og:image'];
    expect(image, `${info.label}: og:image bajo ${siteUrl('og/')}`).toMatch(new RegExp(`^${siteUrl('og/').replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}[^/]+\\.png$`));
    images.push(image);
    const file = path.join(OUT_DIR, image.slice(siteUrl().length));
    expect(fs.existsSync(file), `${info.label}: ${image} no está en el build`).toBe(true);
    expect(pngSize(fs.readFileSync(file)), `${info.label}: tamaño de ${image}`).toEqual({ width: 1200, height: 630 });
    expect(info.og['og:image:width'], `${info.label}: og:image:width`).toBe('1200');
    expect(info.og['og:image:height'], `${info.label}: og:image:height`).toBe('630');
    const response = await page.request.get(image.slice(siteUrl().length));
    expect(response.status(), `${info.label}: ${image} se sirve`).toBe(200);
    expect(response.headers()['content-type'], `${info.label}: ${image}`).toBe('image/png');
  }
  expect(new Set(images).size, 'cada página tiene una imagen distinta').toBe(images.length);
});

test('las páginas se enlazan entre sí', async ({ page }) => {
  const pages = await load(page);
  const received = new Map();
  for (const info of contentPages(pages)) {
    await page.goto(info.route);
    const target = info.route.startsWith('app/') ? `${BASE}${info.lang}/` : `${BASE}app/${info.lang}/`;
    await expect(page.locator(`a[href="${target}"]`).first(), `${info.label}: falta el enlace a ${target}`).toBeAttached();
    const hrefs = await page.locator('a[href]').evaluateAll((links) => links.map((link) => link.href));
    const footerLinks = await page.locator('footer a[href]').evaluateAll((links) => links.map((link) => new URL(link.href).pathname));
    if (!info.route.startsWith('app/')) {
      for (const other of contentPages(pages).filter((candidate) => candidate.lang === info.lang)) {
        expect(footerLinks, `${info.label}: el pie no enlaza ${other.label}`).toContain(`${BASE}${other.route}`);
      }
    }
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin !== new URL(page.url()).origin || url.pathname === `${BASE}${info.route}`) continue;
      received.set(url.pathname, (received.get(url.pathname) ?? 0) + 1);
    }
  }
  for (const info of contentPages(pages)) {
    expect(received.get(`${BASE}${info.route}`) ?? 0, `${info.label}: ninguna otra página la enlaza`).toBeGreaterThan(0);
  }
  for (const info of Object.values(pages).filter((candidate) => candidate.kind === 'chooser')) {
    const linked = info.links.map(pathnameOf);
    for (const [hreflang, href] of info.hreflang) {
      if (hreflang === 'x-default') continue;
      expect(linked, `${info.label}: falta el enlace a ${href}`).toContain(new URL(href).pathname);
    }
  }
});

test('la 404 responde 404 y enlaza todas las páginas', async ({ page }) => {
  const response = await page.request.get('./no-existe-seo/');
  expect(response.status()).toBe(404);
  const info = await page.evaluate(parseHtml, await response.text());
  const linked = info.links.map(pathnameOf);
  for (const entry of await loadSitemap(page)) {
    expect(linked, `404: falta el enlace a ${entry.loc}`).toContain(new URL(entry.loc).pathname);
  }
});

test('ninguna página pide no indexar y las imágenes no entran en el precache', async ({ page }) => {
  const pages = await load(page);
  for (const info of Object.values(pages)) {
    expect(info.robots, `${info.label}: meta robots`).toBe(0);
  }
  const response = await page.request.get('sw.js');
  expect(response.status(), 'sw.js').toBe(200);
  expect(await response.text(), 'sw.js no precachea og/').not.toMatch(/["'`]og\//);
});
