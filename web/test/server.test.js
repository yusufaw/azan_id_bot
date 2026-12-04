const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');

test('HTTP server serves the website and validated API without bot credentials', async (t) => {
    const server = createServer({ now: () => new Date('2026-12-04T07:30:00Z') });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise((resolve) => server.close(resolve)));
    const base = `http://127.0.0.1:${server.address().port}`;
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /role="combobox"/);
    assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
    for (const asset of ['styles.css', 'app.mjs', 'i18n.mjs', 'utils.mjs', 'favicon.svg']) {
        assert.equal((await fetch(`${base}/${asset}`)).status, 200);
    }
    const locations = await (await fetch(`${base}/api/locations`)).json();
    assert(locations.locations.length > 500);
    assert(!('coordinate' in locations.locations[0]));
    const schedule = await fetch(`${base}/api/schedule?province=jawa-barat&city=kota-bandung`);
    assert.equal(schedule.status, 200);
    assert.equal((await schedule.json()).today.times.ashar.time, '15:08');
    assert.equal((await fetch(`${base}/api/schedule?province=../../&city=.env`)).status, 404);
    for (const file of ['.env', 'package.json', 'index.js', 'api/nearest?latitude=0&longitude=0']) {
        assert.equal((await fetch(`${base}/${file}`)).status, 404);
    }
    const nearest = await fetch(`${base}/api/nearest`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ latitude: -6.17, longitude: 106.83 }) });
    assert.equal(nearest.status, 200);
    assert.equal((await nearest.json()).location.cityId, 'kota-jakarta');
    for (const body of ['{}', 'null', '{invalid', JSON.stringify({ latitude: '', longitude: '' }), JSON.stringify({ padding: 'x'.repeat(1100) })]) {
        const response = await fetch(`${base}/api/nearest`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
        assert.equal(response.status, 400);
    }
});
