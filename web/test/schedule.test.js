const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getLocations, getNearestLocation, getSchedule } = require('../../waktu-sholat');

test('selected city schedule matches the bundled data exactly', async () => {
    const schedule = await getSchedule('jawa-barat', 'kota-bandung', new Date('2026-12-04T07:30:00Z'));
    const source = require('../../waktu-sholat/data/jawa-barat/kota-bandung/2026.json');
    const entry = source.times.find((day) => day.date === '12/4/2026');
    assert.deepEqual(Object.fromEntries(Object.entries(schedule.today.times).map(([name, value]) => [name, value.time])), entry.prayer);
    assert.equal(schedule.today.times.ashar.at, '2026-12-04T08:08:00.000Z');
    assert.equal(schedule.zoneLabel, 'WIB');
});

test('calendar dates follow the selected location across all three timezones', async () => {
    const now = new Date('2026-12-03T16:30:00Z');
    const west = await getSchedule('dki-jakarta', 'kota-jakarta', now);
    const central = await getSchedule('sulawesi-selatan', 'kota-makassar', now);
    const east = await getSchedule('papua', 'kota-jayapura', now);
    assert.equal(west.today.date, '2026-12-03');
    assert.equal(central.today.date, '2026-12-04');
    assert.equal(east.today.date, '2026-12-04');
    assert.equal(central.zoneLabel, 'WITA');
    assert.equal(east.zoneLabel, 'WIT');
});

test('tomorrow crosses month and year boundaries and ends gracefully at dataset limit', async () => {
    const monthEnd = await getSchedule('jawa-barat', 'kota-bandung', new Date('2026-11-30T16:00:00Z'));
    assert.equal(monthEnd.tomorrow.date, '2026-12-01');
    const yearEnd = await getSchedule('jawa-barat', 'kota-bandung', new Date('2026-12-31T16:00:00Z'));
    assert.equal(yearEnd.tomorrow.date, '2027-01-01');
    const finalDay = await getSchedule('jawa-barat', 'kota-bandung', new Date('2030-12-31T16:00:00Z'));
    assert.equal(finalDay.today.date, '2030-12-31');
    assert.equal(finalDay.tomorrow, null);
    await assert.rejects(getSchedule('jawa-barat', 'kota-bandung', new Date('2031-01-01T10:00:00Z')), { code: 'SCHEDULE_UNAVAILABLE' });
});

test('location IDs must exist before constructing dataset paths', async () => {
    await assert.rejects(getSchedule('../..', '.env'), { code: 'LOCATION_NOT_FOUND' });
    await assert.rejects(getSchedule('jawa-barat', 'missing'), { code: 'LOCATION_NOT_FOUND' });
});

test('nearest-city lookup validates coordinates and rejects distant locations', () => {
    const location = getNearestLocation(-6.170088888888889, 106.83105);
    assert.equal(location.cityId, 'kota-jakarta');
    assert.equal(location.distanceKm, 0);
    assert.throws(() => getNearestLocation(51.5, -0.1), { code: 'OUTSIDE_COVERAGE' });
    for (const [lat, lon] of [[null, null], ['', ''], [NaN, 100], [Infinity, 100], [-91, 100], [0, 181]]) {
        assert.throws(() => getNearestLocation(lat, lon), { code: 'INVALID_COORDINATES' });
    }
    assert.equal(new Set(getLocations().map((x) => `${x.provinceId}/${x.cityId}`)).size, getLocations().length);
});
