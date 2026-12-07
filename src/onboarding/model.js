import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../data/filters.js';

export const INTEREST_GROUPS = [
  { id: 'technology', title: 'Технологии и разработка', note: 'Код, сервисы, безопасность', icon: 'code', topics: ['Backend', 'Frontend', 'Веб-разработка', 'Мобильная разработка', 'DevOps', 'Тестирование', 'Кибербезопасность', 'Общее IT'] },
  { id: 'science', title: 'ИИ, данные и наука', note: 'Нейросети и открытия', icon: 'brain', topics: ['ИИ', 'Работа с данными', 'Наука'] },
  { id: 'business', title: 'Бизнес и продукты', note: 'Идеи, аналитика, рост', icon: 'rocket', topics: ['Бизнес', 'E-commerce', 'Продуктовый менеджмент', 'Бизнес-анализ', 'Системный анализ'] },
  { id: 'management', title: 'Управление и проекты', note: 'Команды и процессы', icon: 'compass', topics: ['Менеджмент', 'Проектная деятельность'] },
  { id: 'design', title: 'Дизайн и маркетинг', note: 'Красиво и со смыслом', icon: 'pen', topics: ['Дизайн', 'Маркетинг'] },
  { id: 'career', title: 'Карьера и общение', note: 'Люди, навыки, возможности', icon: 'messages', topics: ['Карьера и трудоустройство', 'Софт-скиллы', 'Сообщество'] },
];

export const POPULAR_CITIES = [
  'Москва', 'Санкт-Петербург', 'Екатеринбург', 'Казань',
  'Новосибирск', 'Нижний Новгород', 'Калининград', 'Сочи',
];

export const EVENT_FORMAT_GROUPS = [
  { id: 'listen', title: 'Послушать доклады', note: 'Конференции, митапы, лекции и вебинары', values: ['Конференция', 'Митап', 'Лекция', 'Вебинар'] },
  { id: 'practice', title: 'Попробовать на практике', note: 'Мастер-классы, воркшопы и тренинги', values: ['Мастер-класс', 'Воркшоп', 'Тренинг'] },
  { id: 'compete', title: 'Посоревноваться', note: 'Хакатоны и конкурсы', values: ['Хакатон', 'Конкурс'] },
  { id: 'meet', title: 'Познакомиться и обсудить', note: 'Нетворкинг, форумы и круглые столы', values: ['Нетворкинг', 'Форум', 'Круглый стол'] },
  { id: 'explore', title: 'Посмотреть и открыть новое', note: 'Выставки, фестивали, демо-дни и церемонии', values: ['Выставка', 'Фестиваль', 'Демо-день', 'День открытых дверей', 'Награждение'] },
];

export function canAccessOnboarding(auth) {
  return Boolean(auth.isAuthReady && !auth.isCheckingAuth && !auth.showInputCode
    && auth.userId != null && String(auth.userData?.id) === String(auth.userId)
    && auth.userData?.is_ui_tester === true);
}

export function createDraft(filters) {
  return {
    // Направления — все по умолчанию; город — «Онлайн», свой город пользователь добавляет сам.
    categories: filters.categories.length ? [...filters.categories] : [...CATEGORIES],
    cities: filters.cities.length ? [...filters.cities] : ['Онлайн'],
    eventTypes: filters.eventTypes.length ? [...filters.eventTypes] : [...EVENT_TYPES],
    participationTypes: filters.participationTypes.length ? [...filters.participationTypes] : [...PARTICIPATION_TYPES],
  };
}

export function getGroupState(selected, values) {
  const count = values.filter(value => selected.includes(value)).length;
  return count === values.length ? true : count ? 'mixed' : false;
}

export function toggleFilterGroup(selected, values) {
  return getGroupState(selected, values) === true
    ? selected.filter(value => !values.includes(value))
    : [...new Set([...selected, ...values])];
}

export const hasCompleteFilters = filters => ['categories', 'cities', 'eventTypes', 'participationTypes'].every(key => filters[key]?.length > 0);

export const completionKey = userId => `ritm_onboarding_v1:${userId}`;

export function shouldOfferOnboarding(initialLocation, currentPath, startParam) {
  return ['/', '/featured'].includes(initialLocation.pathname)
    && ['/', '/featured'].includes(currentPath)
    && !new URLSearchParams(initialLocation.search).has('redirect')
    && !/^(event_|cal_|calerr_|invite_)/.test(startParam || '');
}

export function hasCompletedOnboarding(userId) {
  try { return localStorage.getItem(completionKey(userId)) === 'done'; }
  catch { return false; }
}
