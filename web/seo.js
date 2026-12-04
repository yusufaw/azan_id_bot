const { getLocations } = require('../waktu-sholat');
const shared = import('./public/seo.mjs');
const translations = import('./public/i18n.mjs');

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const safeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

async function renderDirectory(location = null) {
    const { cityPath } = await shared;
    const groups = new Map();
    for (const city of getLocations()) {
        if (location && city.provinceId !== location.provinceId) continue;
        if (!groups.has(city.province)) groups.set(city.province, []);
        groups.get(city.province).push(city);
    }
    return [...groups].map(([province, cities]) => `<details class="province-links"><summary>${escapeHtml(province)}</summary><ul>${cities.map((city) =>
        `<li><a href="${cityPath(city)}"${city.cityId === location?.cityId ? ' aria-current="page"' : ''}>${escapeHtml(city.name)}</a></li>`
    ).join('')}</ul></details>`).join('');
}

function replaceContent(html, id, content) {
    return html.replace(new RegExp(`(<[a-z][^>]*\\bid="${id}"[^>]*>)[\\s\\S]*?(</[a-z][^>]*>)`), `$1${content}$2`);
}

async function renderPage(template, schedule = null) {
    const { pageMetadata, structuredData, SITE_ORIGIN } = await shared;
    const { translate } = await translations;
    const metadata = pageMetadata('id', schedule?.location);
    const data = safeJson(structuredData(schedule?.location));
    let html = template
        .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(metadata.title)}</title>`)
        .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(metadata.description)}">`)
        .replace('<!-- SEO_HEAD -->', `<link rel="canonical" href="${metadata.url}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Azan ID">
  <meta property="og:title" content="${escapeHtml(metadata.title)}">
  <meta property="og:description" content="${escapeHtml(metadata.description)}">
  <meta property="og:url" content="${metadata.url}">
  <meta property="og:locale" content="id_ID">
  <meta property="og:image" content="${SITE_ORIGIN}/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Azan ID — Jadwal salat hari ini di Indonesia">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(metadata.title)}">
  <meta name="twitter:description" content="${escapeHtml(metadata.description)}">
  <meta name="twitter:image" content="${SITE_ORIGIN}/og-image.png">
  <meta name="twitter:image:alt" content="Azan ID — Jadwal salat hari ini di Indonesia">
  <script id="structured-data" type="application/ld+json">${data}</script>`)
        .replace('<!-- LOCATION_DIRECTORY -->', await renderDirectory(schedule?.location))
        .replace('<!-- INITIAL_SCHEDULE -->', schedule ? `<script id="initial-schedule" type="application/json">${safeJson(schedule)}</script>` : '');
    if (!schedule) return html;
    const { today, location, zoneLabel, timeZone } = schedule;
    html = html.replace('id="empty-state"', 'id="empty-state" hidden')
        .replace('id="schedule" hidden', 'id="schedule"');
    html = replaceContent(html, 'page-heading', escapeHtml(metadata.heading));
    html = replaceContent(html, 'city-name', escapeHtml(location.name));
    html = replaceContent(html, 'province-name', escapeHtml(location.province));
    html = replaceContent(html, 'timezone', escapeHtml(zoneLabel));
    html = replaceContent(html, 'schedule-date', escapeHtml(new Intl.DateTimeFormat('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone,
    }).format(new Date(`${today.date}T12:00:00Z`))));
    const rows = (names) => names.map((name) => `<div class="prayer-row" data-prayer="${name}"><dt>${translate('id', name)}</dt><dd><time datetime="${today.times[name].at}">${today.times[name].time}</time></dd></div>`).join('');
    html = replaceContent(html, 'prayer-list', rows(['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']));
    html = replaceContent(html, 'extra-list', rows(['imsak', 'terbit', 'dhuha']));
    return html;
}

async function renderSitemap() {
    const { SITE_ORIGIN, cityPath } = await shared;
    const paths = ['/', ...getLocations().map(cityPath)];
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${SITE_ORIGIN}${path}</loc></url>`).join('')}</urlset>\n`;
}

async function renderRobots() {
    const { SITE_ORIGIN } = await shared;
    return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}

module.exports = { renderPage, renderSitemap, renderRobots };
