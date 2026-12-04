export const PRAYERS = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];
export const EXTRAS = ['imsak', 'terbit', 'dhuha'];

export function normalizeSearch(value) {
    return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/\bkabupaten\b/g, 'kab').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function searchLocations(locations, query) {
    const terms = normalizeSearch(query).split(' ').filter(Boolean);
    return locations.filter((location) => {
        const text = normalizeSearch(`${location.name} ${location.province}`);
        return terms.every((term) => text.includes(term));
    });
}

export function nextPrayer(schedule, now = Date.now()) {
    for (const [day, tomorrow] of [[schedule.today, false], [schedule.tomorrow, true]]) {
        if (!day) continue;
        for (const name of PRAYERS) {
            const prayer = day.times[name];
            if (Date.parse(prayer.at) > now) return { name, ...prayer, tomorrow };
        }
    }
    return null;
}

export function localDate(timeZone, now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const value = (type) => parts.find((part) => part.type === type).value;
    return `${value('year')}-${value('month')}-${value('day')}`;
}

export function countdown(at, now = Date.now()) {
    const seconds = Math.max(0, Math.ceil((Date.parse(at) - now) / 1000));
    return { hours: Math.floor(seconds / 3600), minutes: Math.floor(seconds / 60) % 60, seconds: seconds % 60 };
}

export function readPreferences(storage) {
    try {
        const saved = JSON.parse(storage.getItem('azan-id.preferences.v1'));
        return {
            language: typeof saved?.language === 'string' ? saved.language : null,
            location: typeof saved?.location?.provinceId === 'string' && typeof saved?.location?.cityId === 'string'
                ? { provinceId: saved.location.provinceId, cityId: saved.location.cityId } : null,
        };
    } catch { return { language: null, location: null }; }
}

export function writePreferences(storage, language, location) {
    try {
        storage.setItem('azan-id.preferences.v1', JSON.stringify({ language, location: location
            ? { provinceId: location.provinceId, cityId: location.cityId } : null }));
        return true;
    } catch { return false; }
}
