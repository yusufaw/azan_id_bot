import { messages, translate } from './i18n.mjs';

export const SITE_ORIGIN = 'https://salat.yusufaw.me';

export function cityPath(location) {
    return `/jadwal/${encodeURIComponent(location.provinceId)}/${encodeURIComponent(location.cityId)}`;
}

export function pageMetadata(language = 'id', location = null) {
    const values = location ? { city: location.name, province: location.province } : {};
    return {
        title: translate(language, location ? 'cityTitle' : 'title', values),
        description: translate(language, location ? 'cityDescription' : 'description', values),
        heading: translate(language, location ? 'cityHeading' : 'heading', values),
        url: `${SITE_ORIGIN}${location ? cityPath(location) : '/'}`,
        locale: translate(language, 'locale').replaceAll('-', '_'),
    };
}

export function structuredData(location = null, language = 'id') {
    const metadata = pageMetadata(language, location);
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite', '@id': `${SITE_ORIGIN}/#website`,
                name: 'Azan ID', url: `${SITE_ORIGIN}/`,
                inLanguage: Object.keys(messages),
            },
            {
                '@type': 'WebPage', '@id': `${metadata.url}#webpage`,
                url: metadata.url, name: metadata.title, description: metadata.description,
                inLanguage: language,
                isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
            },
        ],
    };
}
