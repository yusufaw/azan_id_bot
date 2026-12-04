const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { getLocations, getNearestLocation, getSchedule } = require('../waktu-sholat');
const { renderPage, renderSitemap, renderRobots } = require('./seo');

const PUBLIC_DIR = path.join(__dirname, 'public');
const assets = {
    '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
    '/app.mjs': ['app.mjs', 'text/javascript; charset=utf-8'],
    '/i18n.mjs': ['i18n.mjs', 'text/javascript; charset=utf-8'],
    '/utils.mjs': ['utils.mjs', 'text/javascript; charset=utf-8'],
    '/seo.mjs': ['seo.mjs', 'text/javascript; charset=utf-8'],
    '/favicon.svg': ['favicon.svg', 'image/svg+xml'],
    '/og-image.png': ['og-image.png', 'image/png'],
};

function json(res, status, body) {
    res.setHeader('X-Robots-Tag', 'noindex');
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
}

async function readJson(req) {
    if (!req.headers['content-type']?.startsWith('application/json')) {
        throw Object.assign(new Error('JSON required'), { code: 'INVALID_REQUEST' });
    }
    let body = '';
    for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 1024) {
            throw Object.assign(new Error('Request too large'), { code: 'INVALID_REQUEST' });
        }
    }
    try { return JSON.parse(body); }
    catch { throw Object.assign(new Error('Invalid JSON'), { code: 'INVALID_REQUEST' }); }
}

function createServer({ now = () => new Date() } = {}) {
    return http.createServer(async (req, res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('Permissions-Policy', 'geolocation=(self)');
        res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
        try {
            const url = new URL(req.url, 'http://localhost');
            if (req.method === 'GET' || req.method === 'HEAD') {
                if (url.pathname === '/robots.txt' || url.pathname === '/sitemap.xml') {
                    const sitemap = url.pathname === '/sitemap.xml';
                    const body = sitemap ? await renderSitemap() : await renderRobots();
                    res.writeHead(200, { 'Content-Type': sitemap ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' });
                    return res.end(req.method === 'HEAD' ? undefined : body);
                }
                const cityRoute = url.pathname.match(/^\/jadwal\/([a-z0-9-]+)\/([a-z0-9-]+)(\/?)$/);
                if (url.pathname === '/' || cityRoute) {
                    const schedule = cityRoute ? await getSchedule(cityRoute[1], cityRoute[2], now()) : null;
                    if (cityRoute?.[3]) {
                        res.writeHead(308, { Location: url.pathname.slice(0, -1) + url.search });
                        return res.end();
                    }
                    const template = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
                    const body = await renderPage(template, schedule);
                    // Keep inline data compatible with strict CSP without allowing inline executable scripts.
                    const hashes = [...body.matchAll(/<script[^>]*type="application\/(?:ld\+json|json)"[^>]*>([\s\S]*?)<\/script>/g)]
                        .map((match) => `'sha256-${createHash('sha256').update(match[1]).digest('base64')}'`);
                    res.setHeader('Content-Security-Policy', res.getHeader('Content-Security-Policy').replace("script-src 'self'", `script-src 'self' ${hashes.join(' ')}`));
                    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
                    return res.end(req.method === 'HEAD' ? undefined : body);
                }
            }
            if (req.method === 'GET' && url.pathname === '/api/locations') {
                return json(res, 200, { locations: getLocations() });
            }
            if (req.method === 'GET' && url.pathname === '/api/schedule') {
                return json(res, 200, await getSchedule(url.searchParams.get('province'), url.searchParams.get('city'), now()));
            }
            if (req.method === 'POST' && url.pathname === '/api/nearest') {
                const body = await readJson(req);
                return json(res, 200, { location: getNearestLocation(body?.latitude, body?.longitude) });
            }
            if (assets[url.pathname] && (req.method === 'GET' || req.method === 'HEAD')) {
                const [file, contentType] = assets[url.pathname];
                const content = await fs.readFile(path.join(PUBLIC_DIR, file));
                res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
                return res.end(req.method === 'HEAD' ? undefined : content);
            }
            json(res, 404, { error: 'NOT_FOUND' });
        } catch (error) {
            const statuses = { INVALID_REQUEST: 400, INVALID_COORDINATES: 400, LOCATION_NOT_FOUND: 404, OUTSIDE_COVERAGE: 422, SCHEDULE_UNAVAILABLE: 422 };
            // Missing timetable data is temporary for a valid city page; never return an empty 200 page.
            if (error.code === 'SCHEDULE_UNAVAILABLE' && req.url.startsWith('/jadwal/')) {
                res.setHeader('Retry-After', '86400');
                return json(res, 503, { error: error.code });
            }
            // Never log incoming coordinates or request bodies.
            if (!statuses[error.code]) console.error('Website request failed:', error.code || error.name);
            json(res, statuses[error.code] || 500, { error: statuses[error.code] ? error.code : 'SERVER_ERROR' });
        }
    });
}

if (require.main === module) {
    const port = Number(process.env.PORT || 3000);
    const host = process.env.HOST || '127.0.0.1';
    createServer().listen(port, host, () => console.log(`Azan ID website: http://${host}:${port}`));
}

module.exports = { createServer };
