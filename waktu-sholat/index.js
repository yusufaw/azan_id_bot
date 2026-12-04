// Local, file-based reimplementation of the waktu-sholat.vercel.app API,
// ported from https://github.com/renomureza/waktu-sholat (services + utils).
// Data lives in ./data (list.json + <province>/<city>/<year>.json), read on demand.
const path = require("path");
const fs = require("fs/promises");
const { find: findTimeZone } = require("geo-tz");
const { countDistance } = require("./geolocation");

const DATA_DIR = path.join(__dirname, "data");
// list.json is small (~68KB); require() caches it in memory for the process.
const provinces = require("./data/list.json");

const isValidLatitude = (latitude) => latitude >= -90 && latitude <= 90;
const isValidLongitude = (longitude) => longitude >= -180 && longitude <= 180;

// [{ name, id }] — id is the province slug (used as Telegram callback_data).
const getProvinces = async () =>
    provinces.map((province) => ({ name: province.name, id: province.slug }));

// { name, id, cities: [{ name, id }] } — city id is the city slug.
const getProvince = async (provinceSlug) => {
    const province = provinces.find((p) => p.slug === provinceSlug);
    if (!province) return null;

    return {
        name: province.name,
        id: province.slug,
        cities: province.cities.map((city) => ({
            name: city.name,
            id: city.slug,
        })),
    };
};

// { name, coordinate: { latitude, longitude } }.
const getCity = async (provinceSlug, citySlug) => {
    const province = provinces.find((p) => p.slug === provinceSlug);
    if (!province) return null;

    const city = province.cities.find((c) => c.slug === citySlug);
    if (!city) return null;

    return { name: city.name, coordinate: city.coordinate };
};

// Scan every city and return the one closest to the given coordinate.
const findNearestCity = (latitude, longitude) => {
    let nearest = null;
    let minDistance = Infinity;

    for (const province of provinces) {
        for (const city of province.cities) {
            const distance = countDistance(
                latitude,
                longitude,
                city.coordinate.latitude,
                city.coordinate.longitude
            );
            if (distance < minDistance) {
                minDistance = distance;
                nearest = { province, city };
            }
        }
    }

    return nearest;
};

// { prayers: [{ date: "YYYY-M-D", time: {...} }] } for the nearest city's current month.
// Dates are non-zero-padded to match the bot's moment().format("yyyy-M-D") filter.
const getPrayer = async ({
    latitude = -6.170088888888889,
    longitude = 106.83105,
} = {}) => {
    if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
        throw new Error(
            "Latitude must be >= -90 and <= 90 and longitude must be >= -180 and <= 180"
        );
    }

    const nearest = findNearestCity(latitude, longitude);

    // Resolve the current date in the city's own timezone (same technique as the source repo).
    const [timeZone] = findTimeZone(
        nearest.city.coordinate.latitude,
        nearest.city.coordinate.longitude
    );
    const localDate = new Date().toLocaleString("en", { timeZone });
    const [month, , year] = localDate.split(",")[0].split("/");

    const filePath = path.join(
        DATA_DIR,
        nearest.province.slug,
        nearest.city.slug,
        `${year}.json`
    );
    const cityData = JSON.parse(await fs.readFile(filePath, "utf8"));

    // Source data date is "M/D/YYYY"; convert to non-padded "YYYY-M-D".
    const monthPrefix = `${Number(year)}-${Number(month)}-`;
    const prayers = cityData.times
        .map((entry) => {
            const [m, d, y] = entry.date.split("/");
            return { date: `${y}-${m}-${d}`, time: entry.prayer };
        })
        .filter((p) => p.date.startsWith(monthPrefix));

    return {
        name: nearest.city.name,
        province: nearest.province.name,
        coordinate: nearest.city.coordinate,
        prayers,
    };
};

// Web clients select an exact city rather than round-tripping through coordinates.
const moment = require("moment-timezone");
const scheduleCache = new Map();

const getLocations = () => provinces.flatMap((province) =>
    province.cities.map((city) => ({
        provinceId: province.slug,
        province: province.name,
        cityId: city.slug,
        name: city.name,
    }))
);

const getNearestLocation = (latitude, longitude) => {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        !isValidLatitude(latitude) || !isValidLongitude(longitude)) {
        throw Object.assign(new Error("Invalid coordinates"), { code: "INVALID_COORDINATES" });
    }
    const { province, city } = findNearestCity(latitude, longitude);
    const distanceKm = countDistance(latitude, longitude, city.coordinate.latitude, city.coordinate.longitude);
    // A nearby dataset city is an approximation, not a schedule for every coordinate.
    if (distanceKm > 150) {
        throw Object.assign(new Error("No nearby city in the dataset"), { code: "OUTSIDE_COVERAGE" });
    }
    return {
        provinceId: province.slug, province: province.name,
        cityId: city.slug, name: city.name,
        distanceKm: Math.round(distanceKm),
    };
};

const readScheduleYear = async (provinceId, cityId, year) => {
    const key = `${provinceId}/${cityId}/${year}`;
    if (scheduleCache.has(key)) return scheduleCache.get(key);
    let data;
    try {
        data = JSON.parse(await fs.readFile(path.join(DATA_DIR, `${key}.json`), "utf8"));
    } catch (error) {
        if (error.code === "ENOENT") return null;
        throw error;
    }
    if (scheduleCache.size >= 16) scheduleCache.delete(scheduleCache.keys().next().value);
    scheduleCache.set(key, data);
    return data;
};

const getSchedule = async (provinceId, cityId, now = new Date()) => {
    const province = provinces.find((p) => p.slug === provinceId);
    const city = province?.cities.find((c) => c.slug === cityId);
    if (!city) throw Object.assign(new Error("Unknown city"), { code: "LOCATION_NOT_FOUND" });
    const [timeZone] = findTimeZone(city.coordinate.latitude, city.coordinate.longitude);
    const local = moment(now).tz(timeZone);
    const days = await Promise.all([0, 1].map(async (offset) => {
        const day = local.clone().add(offset, "day");
        const year = await readScheduleYear(provinceId, cityId, day.year());
        const entry = year?.times.find((item) => item.date === day.format("M/D/YYYY"));
        if (!entry) return null;
        return {
            date: day.format("YYYY-MM-DD"),
            times: Object.fromEntries(Object.entries(entry.prayer).map(([name, time]) => [name, {
                time,
                at: moment.tz(`${day.format("YYYY-MM-DD")} ${time}`, "YYYY-MM-DD HH:mm", timeZone).toISOString(),
            }])),
        };
    }));
    if (!days[0]) throw Object.assign(new Error("Schedule unavailable for this date"), { code: "SCHEDULE_UNAVAILABLE" });
    return {
        location: { provinceId, province: province.name, cityId, name: city.name },
        timeZone,
        zoneLabel: { 420: "WIB", 480: "WITA", 540: "WIT" }[local.utcOffset()],
        today: days[0], tomorrow: days[1],
    };
};

module.exports = { getProvinces, getProvince, getCity, getPrayer, getLocations, getNearestLocation, getSchedule };
