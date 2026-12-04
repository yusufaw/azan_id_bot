// Add a locale here and a matching option to the language selector to extend the UI.
export const messages = {
    id: {
        locale: 'id-ID', title: 'Azan ID — Jadwal salat', description: 'Jadwal salat untuk kota dan kabupaten di Indonesia.',
        brandCaption: 'Jadwal salat Indonesia', language: 'Bahasa', eyebrow: 'SEJENAK UNTUK MENDEKAT',
        heading: 'Jaga waktu.\nTenangkan hati.', intro: 'Temukan waktu salat di kotamu, setiap hari.',
        locationLabel: 'Pilih lokasimu', searchPlaceholder: 'Cari kota atau kabupaten…', searchLabel: 'Cari kota, kabupaten, atau provinsi',
        useLocation: 'Gunakan lokasi saya', locating: 'Mencari lokasimu…', locationHint: 'Pilih lokasi sekali. Kami akan mengingatnya di browser ini.',
        privacy: 'Lokasi perangkat hanya diakses saat kamu memintanya. Kami menyimpan pilihan kota, bukan koordinatmu.',
        results: '{count} lokasi ditemukan', limitedResults: 'Menampilkan {shown} dari {count} lokasi. Ketik lebih lengkap untuk mempersempit pencarian.',
        noResults: 'Lokasi tidak ditemukan. Coba nama kota, kabupaten, atau provinsi lain.', loadingLocations: 'Memuat daftar lokasi…',
        selectedLocation: 'Lokasi terpilih', changeLocation: 'Ubah lokasi', loading: 'Memuat jadwal salat…',
        nextPrayer: 'SALAT BERIKUTNYA', remaining: 'Menuju {prayer}', tomorrow: 'Besok', today: 'Hari ini',
        hours: 'jam', minutes: 'menit', seconds: 'detik', scheduleTitle: 'Jadwal hari ini', next: 'Berikutnya',
        additional: 'Imsak, terbit & dhuha', localTime: 'Waktu setempat',
        emptyTitle: 'Waktu salat, sesuai lokasimu.', emptyText: 'Cari kotamu atau gunakan lokasi perangkat untuk melihat jadwal hari ini.',
        coverage: 'Tersedia untuk kota dan kabupaten di Indonesia.',
        telegramTitle: 'Pakai Telegram? Jadwal salat juga ada di sana.',
        telegramDescription: 'Lihat jadwal salat sesuai kotamu dan aktifkan pengingat waktu salat langsung di Telegram melalui bot Azan ID.',
        telegramInstructions: 'Buka bot, pilih kota dengan /pengaturan, lalu kirim /jadwal untuk melihat jadwal hari ini. Gunakan /notifikasi untuk memilih pengingat salat yang ingin kamu terima.',
        telegramButton: 'Buka bot di Telegram',
        source: 'Sumber data: Kemenag melalui dataset waktu-sholat.', dataRange: 'Data jadwal tersedia untuk 2026–2030.',
        footer: 'Satu waktu, satu kesempatan untuk mendekat.', retry: 'Coba lagi',
        detected: 'Menggunakan jadwal {city}, kota terdekat dalam dataset (sekitar {distance} km). Kamu dapat memilih kota lain.',
        storageUnavailable: 'Browser tidak dapat menyimpan pilihanmu. Pilihan ini tetap berlaku selama halaman terbuka.',
        invalidSaved: 'Lokasi tersimpan sudah tidak tersedia. Silakan pilih lokasi lagi.',
        geoDenied: 'Akses lokasi tidak diizinkan. Kamu tetap dapat mencari kota secara manual.',
        geoUnavailable: 'Lokasi belum dapat ditentukan. Coba lagi atau cari kota secara manual.',
        geoTimeout: 'Pencarian lokasi terlalu lama. Coba lagi atau cari kota secara manual.',
        geoUnsupported: 'Browser ini tidak mendukung akses lokasi. Silakan cari kota secara manual.',
        geoInsecure: 'Deteksi lokasi memerlukan HTTPS. Silakan cari kota secara manual.',
        networkError: 'Tidak dapat terhubung. Periksa koneksi internetmu, lalu coba lagi.',
        OUTSIDE_COVERAGE: 'Tidak ada kota dalam dataset yang cukup dekat dengan lokasimu. Silakan cari kota di Indonesia secara manual.',
        LOCATION_NOT_FOUND: 'Lokasi tidak ditemukan. Silakan pilih lokasi lain.',
        SCHEDULE_UNAVAILABLE: 'Jadwal belum tersedia untuk tanggal ini. Dataset saat ini mencakup 2026–2030.',
        SERVER_ERROR: 'Jadwal belum dapat dimuat. Silakan coba lagi.',
        noNext: 'Jadwal berikutnya belum tersedia', noNextDetail: 'Jadwal hari ini tetap dapat dilihat di bawah.',
        subuh: 'Subuh', dzuhur: 'Dzuhur', ashar: 'Ashar', maghrib: 'Maghrib', isya: 'Isya', imsak: 'Imsak', terbit: 'Terbit', dhuha: 'Dhuha',
    },
    en: {
        locale: 'en-GB', title: 'Azan ID — Prayer times', description: 'Daily prayer times for cities and regencies across Indonesia.',
        brandCaption: 'Prayer times in Indonesia', language: 'Language', eyebrow: 'A MOMENT TO RECONNECT',
        heading: 'Make time.\nFind your calm.', intro: 'Find the prayer times for your city, every day.',
        locationLabel: 'Choose your location', searchPlaceholder: 'Search city or regency…', searchLabel: 'Search city, regency, or province',
        useLocation: 'Use my location', locating: 'Finding your location…', locationHint: 'Choose once. We’ll remember your city in this browser.',
        privacy: 'Device location is accessed only when you request it. We save your chosen city, not your coordinates.',
        results: '{count} locations found', limitedResults: 'Showing {shown} of {count} locations. Keep typing to narrow your search.',
        noResults: 'No locations found. Try another city, regency, or province name.', loadingLocations: 'Loading locations…',
        selectedLocation: 'Selected location', changeLocation: 'Change location', loading: 'Loading prayer times…',
        nextPrayer: 'NEXT PRAYER', remaining: 'Until {prayer}', tomorrow: 'Tomorrow', today: 'Today',
        hours: 'hours', minutes: 'minutes', seconds: 'seconds', scheduleTitle: 'Today’s prayer times', next: 'Next',
        additional: 'Imsak, sunrise & Duha', localTime: 'Local time',
        emptyTitle: 'Prayer times, where you are.', emptyText: 'Find your city or use your device location to see today’s schedule.',
        coverage: 'Available for cities and regencies across Indonesia.',
        telegramTitle: 'Use Telegram? Your prayer times are there, too.',
        telegramDescription: 'View prayer times for your city and enable prayer reminders directly in Telegram with the Azan ID bot.',
        telegramInstructions: 'Open the bot, choose your city with /pengaturan, then send /jadwal to see today’s prayer times. Use /notifikasi to choose which prayer reminders you want to receive.',
        telegramButton: 'Open bot in Telegram',
        source: 'Data: Kemenag, via the waktu-sholat dataset.', dataRange: 'Prayer data is available for 2026–2030.',
        footer: 'A little time to reconnect.', retry: 'Try again',
        detected: 'Using the schedule for {city}, the nearest dataset city (about {distance} km away). You can choose a different city.',
        storageUnavailable: 'Your browser could not save this preference. It will still work while this page is open.',
        invalidSaved: 'Your saved location is no longer available. Please choose a location again.',
        geoDenied: 'Location permission was denied. You can still search for your city manually.',
        geoUnavailable: 'Your location could not be determined. Try again or search for your city manually.',
        geoTimeout: 'Finding your location took too long. Try again or search for your city manually.',
        geoUnsupported: 'This browser does not support location access. Please search for your city manually.',
        geoInsecure: 'Location detection requires HTTPS. Please search for your city manually.',
        networkError: 'Unable to connect. Check your internet connection and try again.',
        OUTSIDE_COVERAGE: 'No dataset city is close enough to your location. Please search for a city in Indonesia manually.',
        LOCATION_NOT_FOUND: 'Location not found. Please choose another location.',
        SCHEDULE_UNAVAILABLE: 'Prayer times are unavailable for this date. The current dataset covers 2026–2030.',
        SERVER_ERROR: 'Prayer times could not be loaded. Please try again.',
        noNext: 'The next schedule is not available yet', noNextDetail: 'You can still view today’s prayer times below.',
        subuh: 'Fajr', dzuhur: 'Dhuhr', ashar: 'Asr', maghrib: 'Maghrib', isya: 'Isha', imsak: 'Imsak', terbit: 'Sunrise', dhuha: 'Duha',
    },
};

export function translate(language, key, values = {}) {
    const message = (Object.hasOwn(messages, language) ? messages[language][key] : null) ?? messages.id[key] ?? key;
    return message.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? `{${name}}`);
}

export function preferredLanguage(saved, browserLanguages = []) {
    if (Object.hasOwn(messages, saved)) return saved;
    for (const candidate of browserLanguages) {
        const language = candidate.toLowerCase().split('-')[0];
        if (Object.hasOwn(messages, language)) return language;
    }
    return 'id';
}
