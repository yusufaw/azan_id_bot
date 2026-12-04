import { messages, translate, preferredLanguage } from './i18n.mjs';
import { PRAYERS, EXTRAS, searchLocations, nextPrayer, localDate, countdown, readPreferences, writePreferences } from './utils.mjs';
import { pageMetadata, structuredData, cityPath } from './seo.mjs';

const $ = (id) => document.getElementById(id);
let storage;
try { storage = window.localStorage; } catch { /* Browsers may block storage entirely. */ }
const saved = readPreferences(storage);
let language = preferredLanguage(saved.language);
let locations = [];
let locationsReady = false;
let selected = null;
let storedLocation = saved.location;
let restorePending = Boolean(saved.location);
let schedule = null;
let activeIndex = -1;
let results = [];
let busy = false;
let detecting = false;
let version = 0;
let lastRefresh = 0;
let status = null;
let notice = null;
let retryAction = null;
let storageUnavailable = false;
const t = (key, values) => translate(language, key, values);

async function api(url, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        const body = await response.json();
        if (!response.ok) throw Object.assign(new Error(body.error), { code: body.error });
        return body;
    } catch (error) {
        if (error.code && Object.hasOwn(messages.id, error.code)) throw error;
        throw Object.assign(new Error('Network request failed'), { code: 'networkError' });
    } finally { clearTimeout(timeout); }
}

function persist() {
    storageUnavailable = !writePreferences(storage, language, storedLocation);
    renderStorageNotice();
}

function renderStorageNotice() {
    $('storage-notice').hidden = !storageUnavailable;
    $('storage-notice').textContent = t('storageUnavailable');
}

function setNotice(key = null, values = {}, error = false) {
    notice = key ? { key, values, error } : null;
    $('location-notice').hidden = !notice;
    $('location-notice').classList.toggle('error', error);
    $('location-notice').textContent = key ? t(key, values) : '';
}

function setStatus(key = null, error = false, retry = null) {
    status = key ? { key, error } : null;
    retryAction = retry;
    $('request-status').hidden = !status;
    $('request-status').classList.toggle('error', error);
    $('request-message').textContent = key ? t(key) : '';
    $('retry').hidden = !retry;
}

function closeSearch() {
    $('search-popover').hidden = true;
    $('location-search').setAttribute('aria-expanded', 'false');
    $('location-search').removeAttribute('aria-activedescendant');
    activeIndex = -1;
}

function setActive(index) {
    activeIndex = index;
    const options = [...$('location-results').children];
    options.forEach((option, i) => option.setAttribute('aria-selected', String(i === index)));
    if (index < 0) return $('location-search').removeAttribute('aria-activedescendant');
    const option = options[index];
    $('location-search').setAttribute('aria-activedescendant', option.id);
    option.scrollIntoView({ block: 'nearest' });
}

function renderSearch() {
    const query = $('location-search').value;
    const matches = searchLocations(locations, query);
    results = matches.slice(0, 30);
    $('location-results').replaceChildren(...results.map((location, i) => {
        const li = document.createElement('li');
        li.id = `location-option-${i}`;
        li.role = 'option';
        li.setAttribute('aria-selected', 'false');
        const name = document.createElement('strong');
        name.textContent = location.name;
        const province = document.createElement('span');
        province.textContent = location.province;
        li.append(name, province);
        // Keep keyboard focus on the combobox when selecting with a mouse.
        li.addEventListener('mousedown', (event) => event.preventDefault());
        li.addEventListener('click', () => chooseLocation(location));
        return li;
    }));
    $('search-feedback').textContent = !locationsReady ? t('loadingLocations')
        : !matches.length ? t('noResults')
        : matches.length > results.length ? t('limitedResults', { shown: results.length, count: matches.length })
        : t('results', { count: matches.length });
    activeIndex = -1;
    $('location-search').removeAttribute('aria-activedescendant');
}

function openSearch() {
    renderSearch();
    $('search-popover').hidden = false;
    $('location-search').setAttribute('aria-expanded', 'true');
}

function renderLanguage() {
    document.documentElement.lang = language;
    updateMetadata();
    document.querySelectorAll('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
    $('language').value = language;
    $('location-search').placeholder = t('searchPlaceholder');
    $('location-search').setAttribute('aria-label', t('searchLabel'));
    $('schedule-column').setAttribute('aria-label', t('scheduleTitle'));
    $('detect-location').querySelector('[data-i18n]').textContent = t(detecting ? 'locating' : 'useLocation');
    if (status) $('request-message').textContent = t(status.key);
    if (notice) $('location-notice').textContent = t(notice.key, notice.values);
    renderStorageNotice();
    if (!$('search-popover').hidden) renderSearch();
    if (schedule && !$('schedule').hidden) renderSchedule();
}

function updateMetadata() {
    const metadata = pageMetadata(language, schedule?.location);
    document.title = metadata.title;
    document.querySelector('meta[name="description"]').content = metadata.description;
    document.querySelector('link[rel="canonical"]').href = metadata.url;
    for (const [attribute, key, value] of [
        ['property', 'og:title', metadata.title], ['property', 'og:description', metadata.description],
        ['property', 'og:url', metadata.url], ['property', 'og:locale', metadata.locale],
        ['name', 'twitter:title', metadata.title], ['name', 'twitter:description', metadata.description],
    ]) document.querySelector(`meta[${attribute}="${key}"]`).content = value;
    $('structured-data').textContent = JSON.stringify(structuredData(schedule?.location, language));
}

function renderPrayerRows(container, names) {
    container.replaceChildren(...names.map((name) => {
        const row = document.createElement('div');
        row.className = 'prayer-row';
        row.dataset.prayer = name;
        const label = document.createElement('dt');
        label.textContent = t(name);
        const value = document.createElement('dd');
        const time = document.createElement('time');
        time.dateTime = schedule.today.times[name].at;
        time.textContent = schedule.today.times[name].time;
        value.append(time);
        row.append(label, value);
        return row;
    }));
}

function renderSchedule() {
    updateMetadata();
    $('page-heading').textContent = pageMetadata(language, schedule.location).heading;
    const pathname = cityPath(schedule.location);
    if (window.location.pathname !== pathname) history.replaceState(null, '', pathname);
    $('schedule').hidden = false;
    $('next-prayer').hidden = false;
    $('empty-state').hidden = true;
    $('city-name').textContent = schedule.location.name;
    $('province-name').textContent = schedule.location.province;
    $('timezone').textContent = schedule.zoneLabel;
    // Noon UTC preserves this calendar date across Indonesia's three timezones.
    $('schedule-date').textContent = new Intl.DateTimeFormat(t('locale'), {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: schedule.timeZone,
    }).format(new Date(`${schedule.today.date}T12:00:00Z`));
    renderPrayerRows($('prayer-list'), PRAYERS);
    renderPrayerRows($('extra-list'), EXTRAS);
    updateClock();
}

function updateClock() {
    if (!schedule) return;
    const now = Date.now();
    $('local-clock').textContent = `${new Intl.DateTimeFormat(t('locale'), {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone: schedule.timeZone,
    }).format(now)} ${schedule.zoneLabel}`;
    if (localDate(schedule.timeZone) !== schedule.today.date) {
        // Hide yesterday's timetable immediately, including after a sleeping tab resumes.
        $('schedule').hidden = true;
        if (!busy && !detecting && now - lastRefresh > 60000 && selected) loadSchedule(selected, null, true);
        return;
    }
    const next = nextPrayer(schedule, now);
    $('next-name').textContent = next ? t(next.name) : t('noNext');
    $('next-time').textContent = next?.time || '';
    $('next-day').textContent = t(next?.tomorrow ? 'tomorrow' : 'today');
    $('countdown-label').textContent = next ? t('remaining', { prayer: t(next.name) }) : t('noNextDetail');
    const parts = next ? countdown(next.at, now) : null;
    $('countdown').replaceChildren(...(parts ? Object.entries(parts).map(([unit, amount]) => {
        const span = document.createElement('span');
        const number = document.createElement('b');
        number.textContent = String(amount).padStart(2, '0');
        span.append(number, ` ${t(unit)}`);
        return span;
    }) : []));
    for (const row of $('prayer-list').children) {
        const name = row.dataset.prayer;
        const isNext = next?.name === name && !next.tomorrow;
        row.classList.toggle('is-next', Boolean(isNext));
        row.classList.toggle('is-past', Date.parse(schedule.today.times[name].at) <= now);
        const oldTag = row.querySelector('.next-tag');
        if (!isNext) oldTag?.remove();
        else if (!oldTag) {
            const tag = document.createElement('span');
            tag.className = 'next-tag';
            tag.textContent = t('next');
            row.querySelector('dt').append(tag);
        }
    }
}

async function loadSchedule(location, detected = null, refresh = false) {
    const ownVersion = ++version;
    detecting = false;
    $('detect-location').disabled = false;
    $('detect-location').querySelector('[data-i18n]').textContent = t('useLocation');
    busy = true;
    lastRefresh = refresh ? Date.now() : 0;
    $('schedule-column').setAttribute('aria-busy', 'true');
    $('schedule').hidden = true;
    $('empty-state').hidden = true;
    setStatus('loading');
    try {
        const query = new URLSearchParams({ province: location.provinceId, city: location.cityId });
        const result = await api(`/api/schedule?${query}`);
        if (ownVersion !== version) return;
        schedule = result;
        selected = result.location;
        storedLocation = selected;
        lastRefresh = 0;
        persist();
        setStatus();
        setNotice(detected ? 'detected' : null, detected ? { city: selected.name, distance: detected.distanceKm } : {});
        renderSchedule();
    } catch (error) {
        if (ownVersion !== version) return;
        setStatus(error.code || 'SERVER_ERROR', true, () => loadSchedule(location, detected, refresh));
        if (error.code === 'LOCATION_NOT_FOUND') {
            selected = null;
            storedLocation = null;
            schedule = null;
            persist();
            setNotice('invalidSaved');
            $('empty-state').hidden = false;
        }
    } finally {
        if (ownVersion === version) {
            busy = false;
            $('schedule-column').setAttribute('aria-busy', 'false');
        }
    }
}

function chooseLocation(location) {
    restorePending = false;
    closeSearch();
    $('location-search').value = '';
    setNotice();
    loadSchedule(location);
}

async function loadLocations() {
    try {
        const data = await api('/api/locations');
        locations = data.locations;
        locationsReady = true;
        if (!$('search-popover').hidden) renderSearch();
        if (status?.key === 'networkError' && !schedule) setStatus();
        if (!selected && restorePending) {
            restorePending = false;
            const location = locations.find((item) => item.provinceId === saved.location.provinceId && item.cityId === saved.location.cityId);
            if (location) await loadSchedule(location);
            else { storedLocation = null; persist(); setNotice('invalidSaved'); }
        }
    } catch (error) {
        setStatus(error.code || 'networkError', true, loadLocations);
    }
}

function detectLocation() {
    restorePending = false;
    closeSearch();
    if (!window.isSecureContext) return setNotice('geoInsecure', {}, true);
    if (!navigator.geolocation) return setNotice('geoUnsupported', {}, true);
    const ownVersion = ++version;
    // A previous schedule request may finish, but cannot overwrite this selection.
    busy = false;
    $('schedule-column').setAttribute('aria-busy', 'false');
    if (status?.key === 'loading') {
        setStatus();
        if (schedule && localDate(schedule.timeZone) === schedule.today.date) renderSchedule();
        else $('empty-state').hidden = false;
    }
    detecting = true;
    $('detect-location').disabled = true;
    $('detect-location').querySelector('[data-i18n]').textContent = t('locating');
    setNotice();
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
        if (ownVersion !== version) return;
        try {
            const result = await api('/api/nearest', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ latitude: coords.latitude, longitude: coords.longitude }),
            });
            if (ownVersion !== version) return;
            await loadSchedule(result.location, result.location);
        } catch (error) {
            if (ownVersion === version) setNotice(error.code || 'geoUnavailable', {}, true);
        } finally { finishDetection(ownVersion); }
    }, (error) => {
        if (ownVersion !== version) return;
        setNotice(({ 1: 'geoDenied', 2: 'geoUnavailable', 3: 'geoTimeout' })[error.code] || 'geoUnavailable', {}, true);
        finishDetection(ownVersion);
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
}

function finishDetection(ownVersion) {
    if (ownVersion !== version) return;
    detecting = false;
    $('detect-location').disabled = false;
    $('detect-location').querySelector('[data-i18n]').textContent = t('useLocation');
}

$('language').addEventListener('change', (event) => {
    language = preferredLanguage(event.target.value);
    persist();
    renderLanguage();
});
$('location-search').addEventListener('input', openSearch);
$('location-search').addEventListener('focus', openSearch);
$('location-search').addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { closeSearch(); return; }
    if (event.key === 'Tab') { closeSearch(); return; }
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
    if (event.key === 'Enter') {
        if (!$('search-popover').hidden && activeIndex >= 0) {
            event.preventDefault();
            chooseLocation(results[activeIndex]);
        }
        return;
    }
    event.preventDefault();
    if ($('search-popover').hidden) openSearch();
    if (!results.length) return;
    const index = activeIndex < 0 ? (event.key === 'ArrowDown' ? 0 : results.length - 1)
        : (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
    setActive(index);
});
document.addEventListener('click', (event) => { if (!event.target.closest('.search-wrapper')) closeSearch(); });
$('change-location').addEventListener('click', () => { $('location-search').focus(); $('location-search').scrollIntoView({ block: 'center' }); });
$('detect-location').addEventListener('click', detectLocation);
$('retry').addEventListener('click', () => retryAction?.());
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateClock(); });
window.addEventListener('focus', updateClock);
const initialSchedule = $('initial-schedule');
if (initialSchedule) {
    schedule = JSON.parse(initialSchedule.textContent);
    selected = schedule.location;
    storedLocation = selected;
    restorePending = false;
    persist();
}
renderLanguage();
loadLocations();
setInterval(() => { if (!document.hidden) updateClock(); }, 1000);
