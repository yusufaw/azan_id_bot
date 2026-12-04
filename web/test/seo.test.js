const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');
const { getLocations } = require('../../waktu-sholat');

test('SEO routes expose canonical metadata, crawlable city links, and schedules without JavaScript', async (t) => {
    const server = createServer({ now: () => new Date('2026-12-04T07:30:00Z') });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const base = `http://127.0.0.1:${server.address().port}`;
    const root = await (await fetch(base)).text();
    assert.match(root, /<link rel="canonical" href="https:\/\/salat.yusufaw.me\/">/);
    assert.match(root, /<title>Jadwal Salat Hari Ini di Indonesia \| Azan ID<\/title>/);
    assert.equal([...root.matchAll(/href="\/jadwal\//g)].length, getLocations().length);
    assert(!root.includes('<!-- SEO_HEAD -->'));
    const graph = JSON.parse(root.match(/id="structured-data"[^>]*>(.*?)<\/script>/s)[1]);
    assert.equal(graph['@graph'][0]['@type'], 'WebSite');
    assert.equal(graph['@graph'][0].url, 'https://salat.yusufaw.me/');

    const path = '/jadwal/jawa-barat/kota-bandung';
    const response = await fetch(`${base}${path}?utm_source=test`);
    assert.equal(response.status, 200);
    const city = await response.text();
    assert.match(city, /<title>Jadwal Salat Kota Bandung Hari Ini \| Azan ID<\/title>/);
    assert(city.includes(`rel="canonical" href="https://salat.yusufaw.me${path}"`));
    assert(city.includes(`property="og:url" content="https://salat.yusufaw.me${path}"`));
    assert(city.includes('name="twitter:card" content="summary_large_image"'));
    assert(city.includes('id="schedule">'));
    assert(city.includes('id="empty-state" hidden'));
    assert.match(city, /<dt>Ashar<\/dt><dd><time datetime="2026-12-04T08:08:00.000Z">15:08<\/time>/);
    const initial = JSON.parse(city.match(/id="initial-schedule"[^>]*>(.*?)<\/script>/s)[1]);
    assert.equal(initial.location.cityId, 'kota-bandung');
    assert.equal(initial.today.date, '2026-12-04');
    assert.match(response.headers.get('content-security-policy'), /'sha256-/);
    assert(!response.headers.get('content-security-policy').includes("'unsafe-inline'"));
    assert.equal((await fetch(`${base}${path}`, { method: 'HEAD' })).status, 200);
    const redirect = await fetch(`${base}${path}/`, { redirect: 'manual' });
    assert.equal(redirect.status, 308);
    assert.equal(redirect.headers.get('location'), path);
    assert.equal((await fetch(`${base}/jadwal/jawa-barat/not-a-city`)).status, 404);
    assert.equal((await fetch(`${base}/api/locations`)).headers.get('x-robots-tag'), 'noindex');

    const robots = await (await fetch(`${base}/robots.txt`)).text();
    assert.match(robots, /Sitemap: https:\/\/salat.yusufaw.me\/sitemap.xml/);
    const sitemapResponse = await fetch(`${base}/sitemap.xml`);
    assert.match(sitemapResponse.headers.get('content-type'), /application\/xml/);
    const sitemap = await sitemapResponse.text();
    const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
    assert.equal(urls.length, getLocations().length + 1);
    assert.equal(new Set(urls).size, urls.length);
    assert(urls.every((url) => url.startsWith('https://salat.yusufaw.me/')));
    assert(urls.includes(`https://salat.yusufaw.me${path}`));

    const image = await fetch(`${base}/og-image.png`);
    assert.equal(image.status, 200);
    assert.equal(image.headers.get('content-type'), 'image/png');
    const bytes = Buffer.from(await image.arrayBuffer());
    assert.equal(bytes.readUInt32BE(16), 1200);
    assert.equal(bytes.readUInt32BE(20), 630);
});

test('valid city pages return a temporary error when current-date data is unavailable', async (t) => {
    const server = createServer({ now: () => new Date('2031-01-01T07:30:00Z') });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/jadwal/jawa-barat/kota-bandung`);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('retry-after'), '86400');
});

test('localized city metadata preserves the same canonical city URL', async () => {
    const { pageMetadata, cityPath } = await import('../public/seo.mjs');
    const city = { provinceId: 'jawa-barat', cityId: 'kota-bandung', name: 'Kota Bandung', province: 'Jawa Barat' };
    assert.equal(cityPath(city), '/jadwal/jawa-barat/kota-bandung');
    const id = pageMetadata('id', city);
    const en = pageMetadata('en', city);
    assert.equal(id.url, en.url);
    assert.match(id.title, /Jadwal Salat Kota Bandung/);
    assert.match(en.title, /Prayer Times in Kota Bandung/);
});
