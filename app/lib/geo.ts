export type Area = { ar: string; en: string; lat: number; lng: number };
export type City = { ar: string; en: string; lat: number; lng: number; tz: string; areas: Area[] };
// `level` names what the second list holds: governorates in Egypt, cities elsewhere. The picker
// stops there, so this is the last choice he makes and its coordinates are the ones used.
export type Country = { ar: string; en: string; cities: City[]; level?: 'governorate' | 'city' };

export const a = (ar: string, en: string, lat: number, lng: number): Area => ({ ar, en, lat, lng });
export const c = (ar: string, en: string, lat: number, lng: number, tz: string, areas: Area[] = []): City => ({
    ar,
    en,
    lat,
    lng,
    tz,
    areas,
});
export const k = (ar: string, en: string, cities: City[], level: 'governorate' | 'city' = 'city'): Country => ({
    ar,
    en,
    cities,
    level,
});

/** The places offered inside a city: its own neighbourhoods, or the city itself. */
export function areasOf(city: City): Area[] {
    return city.areas.length > 0 ? city.areas : [{ ar: city.ar, en: city.en, lat: city.lat, lng: city.lng }];
}

export function label(place: { ar: string; en: string }, lang: 'ar' | 'en') {
    return lang === 'ar' ? place.ar : place.en;
}

export type Selection = { countryId: string; cityId: string; areaId: string };

export function findPath(countries: Country[], sel: Selection) {
    const ci = Math.max(
        0,
        countries.findIndex((x) => x.ar === sel.countryId),
    );
    const country = countries[ci];
    const yi = Math.max(
        0,
        country.cities.findIndex((x) => x.ar === sel.cityId),
    );
    const city = country.cities[yi];
    const areas = areasOf(city);
    const ai = Math.max(
        0,
        areas.findIndex((x) => x.ar === sel.areaId),
    );
    return { country, city, area: areas[ai], areas };
}

export function searchCountries(countries: Country[], query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter((x) => x.ar.includes(q) || x.en.toLowerCase().includes(q));
}

export function searchCities(cities: City[], query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter((x) => x.ar.includes(q) || x.en.toLowerCase().includes(q));
}

/** Distance in km between two points. */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
    const r = Math.PI / 180;
    const dLat = (lat2 - lat1) * r;
    const dLng = (lng2 - lng1) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The city in the list closest to a coordinate, for turning a detected position into a place. */
export function nearestCity(countries: Country[], lat: number, lng: number) {
    let best = { country: countries[0], city: countries[0].cities[0], km: Number.POSITIVE_INFINITY };
    countries.forEach((country) => {
        country.cities.forEach((city) => {
            const km = distanceKm(lat, lng, city.lat, city.lng);
            if (km < best.km) best = { country, city, km };
        });
    });
    return best;
}
