import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FiltersProvider, useFilters } from '../../components/FiltersContext.jsx';
import { OnboardingProvider } from '../OnboardingContext.jsx';
import { useOnboardingBeta } from '../context.js';

let auth;
vi.mock('../../components/AuthContext.jsx', () => ({ useAuth: () => auth }));
const first = { id: 42, onboarding_seen: true, is_ui_tester: true, city: 'Москва', track: 'Бизнес', preferred_event_types: 'Лекция', preferred_participation_types: 'Спикер' };
const second = { id: 43, onboarding_seen: false, is_ui_tester: false, city: 'Сочи', track: 'Дизайн', preferred_event_types: 'Митап', preferred_participation_types: 'Слушатель' };
const login = user => ({ userId: user.id, userData: user, token: `fixture-${user.id}`, isAuthReady: true, isCheckingAuth: false, showInputCode: false, refreshUserData: vi.fn() });
const wrapper = ({ children }) => <MemoryRouter><FiltersProvider><OnboardingProvider>{children}</OnboardingProvider></FiltersProvider></MemoryRouter>;

describe('onboarding account isolation', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); auth = login(first); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('initializes filters and seen status independently after switching accounts', () => {
    const { result, rerender } = renderHook(() => ({ ...useFilters(), beta: useOnboardingBeta() }), { wrapper });
    expect(result.current.filters.categories).toEqual(['Бизнес']);
    expect(result.current.beta.shouldOffer).toBe(false);
    expect(result.current.beta.enabled).toBe(true);
    auth = login(second); rerender();
    expect(result.current.filtersReady).toBe(true);
    expect(result.current.filters.categories).toEqual(['Дизайн']);
    expect(result.current.filters.cities).toEqual(['Сочи']);
    expect(result.current.beta.shouldOffer).toBe(true);
    expect(result.current.beta.enabled).toBe(true);
  });

  it.each(['seen', 'done'])('syncs a legacy %s marker to the same account', async (marker) => {
    auth = login(second);
    localStorage.setItem('ritm_onboarding_v1:43', marker);
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ first_view: true }) });
    const { result } = renderHook(() => useOnboardingBeta(), { wrapper });
    expect(result.current.shouldOffer).toBe(false);
    expect(fetch).toHaveBeenCalledWith(
      'https://ritmevents.ru/api/v1/users/me/onboarding-view',
      { method: 'POST', headers: { Authorization: 'Bearer fixture-43' } },
    );
    await act(async () => {});
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('does not publish an in-flight previous account save into the new account', async () => {
    let finish;
    global.fetch = vi.fn().mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const { result, rerender } = renderHook(() => useFilters(), { wrapper });
    let outcome;
    act(() => { outcome = result.current.saveFiltersConfirmed({ categories: ['ИИ'], cities: ['Казань'], eventTypes: ['Вебинар'], participationTypes: ['Эксперт'] }).catch(error => error); });
    auth = login(second); rerender();
    await act(async () => { finish({ ok: true }); await outcome; });
    expect(await outcome).toBeInstanceOf(Error);
    expect(result.current.filters.categories).toEqual(['Дизайн']);
    expect(result.current.filters.cities).toEqual(['Сочи']);
    expect(sessionStorage.getItem('user_filters_session_user')).toBe('43');
    expect(auth.refreshUserData).not.toHaveBeenCalled();
  });
});
