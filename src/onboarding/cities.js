import cities from './cities.json';

const normalizeCity = value => value.trim().toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[-–—\s]/g, '');

export function searchCities(query) {
  const normalized = normalizeCity(query);
  if (!normalized) return [];
  return cities.filter(city => normalizeCity(city.name).includes(normalized))
    .sort((a, b) => Number(normalizeCity(b.name).startsWith(normalized)) - Number(normalizeCity(a.name).startsWith(normalized)))
    .slice(0, 20);
}
