const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getLocations, getSchedule } = require('../../waktu-sholat');
const utils = import('../public/utils.mjs');
const i18n = import('../public/i18n.mjs');

test('search matches city, regency aliases, province, and multiple query terms', async () => {
    const { searchLocations } = await utils;
    const list = getLocations();
    const bandung = searchLocations(list, 'BANDUNG jawa barat');
    assert(bandung.some((x) => x.cityId === 'kota-bandung'));
    assert(bandung.some((x) => x.cityId === 'kab-bandung'));
    assert(searchLocations(list, 'Kabupaten Bandung').some((x) => x.cityId === 'kab-bandung'));
    assert(searchLocations(list, 'jawa barat').every((x) => x.provinceId === 'jawa-barat'));
    assert.equal(searchLocations(list, 'nonexistentcity').length, 0);
});

test('countdown selects next prayer, skips sunrise, and rolls over to tomorrow', async () => {
    const { nextPrayer, countdown } = await utils;
    const schedule = await getSchedule('jawa-barat', 'kota-bandung', new Date('2026-12-04T07:30:00Z'));
    assert.equal(nextPrayer(schedule, Date.parse('2026-12-04T07:30:00Z')).name, 'ashar');
    assert.deepEqual(countdown(schedule.today.times.ashar.at, Date.parse('2026-12-04T07:30:00Z')), { hours: 0, minutes: 38, seconds: 0 });
    assert.equal(nextPrayer(schedule, Date.parse(schedule.today.times.ashar.at)).name, 'maghrib');
    assert.equal(nextPrayer(schedule, Date.parse(schedule.today.times.subuh.at)).name, 'dzuhur');
    const afterIsha = nextPrayer(schedule, Date.parse('2026-12-04T16:00:00Z'));
    assert.equal(afterIsha.name, 'subuh');
    assert.equal(afterIsha.tomorrow, true);
    assert.equal(nextPrayer({ ...schedule, tomorrow: null }, Date.parse('2026-12-04T16:00:00Z')), null);
});

test('preferences retain only city IDs and language and tolerate broken storage', async () => {
    const { readPreferences, writePreferences } = await utils;
    let raw;
    const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
    assert.equal(writePreferences(storage, 'en', { provinceId: 'jawa-barat', cityId: 'kota-bandung', latitude: -6, longitude: 107 }), true);
    assert.deepEqual(JSON.parse(raw), { language: 'en', location: { provinceId: 'jawa-barat', cityId: 'kota-bandung' } });
    assert.equal(readPreferences(storage).location.cityId, 'kota-bandung');
    raw = '{broken';
    assert.deepEqual(readPreferences(storage), { language: null, location: null });
    assert.equal(writePreferences(undefined, 'id', null), false);
    assert.deepEqual(readPreferences(undefined), { language: null, location: null });
});

test('translations default to Indonesian and preserve saved language selection', async () => {
    const { messages, preferredLanguage, translate } = await i18n;
    assert.deepEqual(Object.keys(messages.id).sort(), Object.keys(messages.en).sort());
    assert.equal(preferredLanguage('en'), 'en');
    assert.equal(preferredLanguage('id'), 'id');
    assert.equal(preferredLanguage(null), 'id');
    assert.equal(preferredLanguage(undefined), 'id');
    assert.equal(preferredLanguage('fr'), 'id');
    assert.equal(preferredLanguage('constructor'), 'id');
    assert.equal(translate('en', 'remaining', { prayer: 'Asr' }), 'Until Asr');
    assert.equal(translate('fr', 'next'), 'Berikutnya');
});
