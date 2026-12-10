import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES, isUnrestricted } from '../data/filters.js';

const parseField = (v) =>
  v ? v.split(',').map(s => s.trim()).filter(s => s && s !== 'string') : [];

// Пустой раздел на сервере = «без ограничений», поэтому показываем его как «выбрано всё».
// Город остаётся выбором пользователя и не подставляется.
const parseFieldOrAll = (v, allValues) => {
  const values = parseField(v);
  return values.length ? values : [...allValues];
};

export const parseFiltersFromUserData = (userData) => ({
  cities: parseField(userData.city),
  categories: parseFieldOrAll(userData.track, CATEGORIES),
  eventTypes: parseFieldOrAll(userData.preferred_event_types, EVENT_TYPES),
  participationTypes: parseFieldOrAll(userData.preferred_participation_types, PARTICIPATION_TYPES),
});

// «Выбрано всё» и «ничего» уходят на сервер пустой строкой: для бэкенда это «без ограничений»,
// и полный список направлений не упирается в лимит поля (256 символов).
export const serializeSection = (values, allValues) =>
  isUnrestricted(values, allValues) ? '' : values.join(',');
