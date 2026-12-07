import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../data/filters.js';

export const INTEREST_GROUPS = [
  { id: 'technology', title: 'Технологии и разработка', note: 'Код, сервисы, безопасность', icon: 'code', topics: ['Backend', 'Frontend', 'Веб-разработка', 'Мобильная разработка', 'DevOps', 'Тестирование', 'Кибербезопасность', 'Общее IT'] },
  { id: 'science', title: 'ИИ, данные и наука', note: 'Нейросети и открытия', icon: 'brain', topics: ['ИИ', 'Работа с данными', 'Наука'] },
  { id: 'business', title: 'Бизнес и продукты', note: 'Идеи, аналитика, рост', icon: 'rocket', topics: ['Бизнес', 'E-commerce', 'Продуктовый менеджмент', 'Бизнес-анализ', 'Системный анализ'] },
  { id: 'management', title: 'Управление и проекты', note: 'Команды и процессы', icon: 'compass', topics: ['Менеджмент', 'Проектная деятельность'] },
  { id: 'design', title: 'Дизайн и маркетинг', note: 'Красиво и со смыслом', icon: 'pen', topics: ['Дизайн', 'Маркетинг'] },
  { id: 'career', title: 'Карьера и общение', note: 'Люди, навыки, возможности', icon: 'messages', topics: ['Карьера и трудоустройство', 'Софт-скиллы', 'Сообщество'] },
];

export const POPULAR_CITIES = ['Москва', 'Санкт-Петербург', 'Екатеринбург', 'Нижний Новгород', 'Калининград', 'Сочи'];

export function canAccessOnboarding(allowlist, auth) {
  return Boolean(auth.isAuthReady && !auth.isCheckingAuth && !auth.showInputCode && auth.userId != null && allowlist.has(Number(auth.userId)));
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

export function getGroupState(categories, groupId) {
  const group = INTEREST_GROUPS.find(g => g.id === groupId);
  const count = group.topics.filter(topic => categories.includes(topic)).length;
  return count === group.topics.length ? true : count ? 'mixed' : false;
}

export function toggleInterestGroup(categories, groupId) {
  const group = INTEREST_GROUPS.find(g => g.id === groupId);
  return getGroupState(categories, groupId) === true
    ? categories.filter(topic => !group.topics.includes(topic))
    : [...new Set([...categories, ...group.topics])];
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
