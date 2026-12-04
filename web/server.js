const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { getLocations, getNearestLocation, getSchedule } = require('../waktu-sholat');

const PUBLIC_DIR = path.join(__dirname, 'public');
const assets = {
    '/': ['index.html', 'text/html; charset=utf-8'],
    '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
    '/app.mjs': ['app.mjs', 'text/javascript; charset=utf-8'],
    '/i18n.mjs': ['i18n.mjs', 'text/javascript; charset=utf-8'],
    '/utils.mjs': ['utils.mjs', 'text/javascript; charset=utf-8'],
    '/favicon.svg': ['favicon.svg', 'image/svg+xml'],
};

function json(res, status, body) {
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
