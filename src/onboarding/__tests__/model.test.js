import { describe, it, expect } from 'vitest';
import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../../data/filters.js';
import { canAccessOnboarding, createDraft, toggleFilterGroup, getGroupState, hasCompleteFilters, shouldOfferOnboarding, EVENT_FORMAT_GROUPS, INTEREST_GROUPS } from '../model.js';
import { searchCities } from '../cities.js';

describe('onboarding model', () => {
  it('enables onboarding only for a tester on the current authenticated account', () => {
    const auth = {
      userId: '42', userData: { id: 42, is_ui_tester: true },
      isAuthReady: true, isCheckingAuth: false, showInputCode: false,
    };
    expect(canAccessOnboarding(auth)).toBe(true);
    expect(canAccessOnboarding({ ...auth, userData: { id: 42, is_admin: true, is_ui_tester: false } })).toBe(false);
    expect(canAccessOnboarding({ ...auth, userData: { id: 43, is_ui_tester: true } })).toBe(false);
    expect(canAccessOnboarding({ ...auth, isAuthReady: false })).toBe(false);
    expect(canAccessOnboarding({ ...auth, showInputCode: true })).toBe(false);
    expect(canAccessOnboarding({ ...auth, userId: null })).toBe(false);
  });

  it('uses defaults for a new user without mutating existing filters', () => {
    const filters = { categories: [], cities: [], eventTypes: [], participationTypes: [] };
    const draft = createDraft(filters);
    expect(draft.categories).toEqual(CATEGORIES);
    expect(draft.cities).toEqual(['Онлайн']);
    expect(draft.eventTypes).toEqual(EVENT_TYPES);
    expect(draft.participationTypes).toEqual(PARTICIPATION_TYPES);
    draft.cities.push('Москва');
    expect(filters.cities).toEqual([]);
    expect(hasCompleteFilters(draft)).toBe(true);
  });

  it('expands groups into real topics and preserves unrelated precise choices', () => {
    const group = INTEREST_GROUPS.find(g => g.id === 'business');
    const selected = toggleFilterGroup(['Кибербезопасность'], group.topics);
    expect(selected).toEqual(expect.arrayContaining(['Бизнес', 'E-commerce', 'Продуктовый менеджмент', 'Бизнес-анализ', 'Системный анализ', 'Кибербезопасность']));
    expect(getGroupState(['Бизнес'], group.topics)).toBe('mixed');
    expect(toggleFilterGroup(selected, group.topics)).toEqual(['Кибербезопасность']);
    expect(new Set(INTEREST_GROUPS.flatMap(g => g.topics))).toEqual(new Set(CATEGORIES));
    expect(EVENT_FORMAT_GROUPS.flatMap(group => group.values).sort()).toEqual([...EVENT_TYPES].sort());
  });

  it('searches the catalog rather than accepting arbitrary names', () => {
    expect(searchCities('казан').some(c => c.name === 'Казань')).toBe(true);
    expect(searchCities('Санкт Петер').some(c => c.name === 'Санкт-Петербург')).toBe(true);
    expect(searchCities('город которого не бывает')).toEqual([]);
    expect(searchCities('томск').some(c => c.name === 'Томск')).toBe(true);
  });

  it('only offers onboarding on home entry and preserves event, calendar and invitation links', () => {
    expect(shouldOfferOnboarding({ pathname: '/', search: '' }, '/featured', null)).toBe(true);
    expect(shouldOfferOnboarding({ pathname: '/events/8', search: '' }, '/', null)).toBe(false);
    expect(shouldOfferOnboarding({ pathname: '/', search: '?redirect=/invite/assistant/x' }, '/', null)).toBe(false);
    for (const param of ['event_8', 'cal_google_8', 'calerr_google_8', 'invite_x']) {
      expect(shouldOfferOnboarding({ pathname: '/', search: '' }, '/', param)).toBe(false);
    }
  });
});
