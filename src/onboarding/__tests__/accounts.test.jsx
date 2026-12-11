import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FiltersProvider, useFilters } from '../../components/FiltersContext.jsx';
import { OnboardingProvider } from '../OnboardingContext.jsx';
import { useOnboardingBeta } from '../context.js';

let auth;
vi.mock('../../components/AuthContext.jsx', () => ({ useAuth: () => auth }));
const first = { id: 42, is_ui_tester: true, city: 'Москва', track: 'Бизнес', preferred_event_types: 'Лекция', preferred_participation_types: 'Спикер' };
const second = { id: 43, is_ui_tester: false, city: 'Сочи', track: 'Дизайн', preferred_event_types: 'Митап', preferred_participation_types: 'Слушатель' };
const login = user => ({ userId: user.id, userData: user, token: `fixture-${user.id}`, isAuthReady: true, isCheckingAuth: false, showInputCode: false, refreshUserData: vi.fn() });
const wrapper = ({ children }) => <MemoryRouter><FiltersProvider><OnboardingProvider>{children}</OnboardingProvider></FiltersProvider></MemoryRouter>;

describe('onboarding account isolation', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); auth = login(first); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('initializes filters and completion independently after switching accounts', () => {
    localStorage.setItem('ritm_onboarding_v1:42', 'done');
    const { result, rerender } = renderHook(() => ({ ...useFilters(), beta: useOnboardingBeta() }), { wrapper });
    expect(result.current.filters.categories).toEqual(['Бизнес']);
    expect(result.current.beta.completed).toBe(true);
    expect(result.current.beta.enabled).toBe(true);
    auth = login(second); rerender();
    expect(result.current.filtersReady).toBe(true);
    expect(result.current.filters.categories).toEqual(['Дизайн']);
    expect(result.current.filters.cities).toEqual(['Сочи']);
    expect(result.current.beta.completed).toBe(true);
    expect(result.current.beta.enabled).toBe(true);
    auth = login({ id: 44, city: 'string' }); rerender();
    expect(result.current.beta.completed).toBe(false);
    expect(result.current.beta.enabled).toBe(true);
  });

  it('skips the automatic offer for a saved online filter or a local completion', () => {
    auth = login({ id: 43, city: 'Онлайн' });
    const { result, rerender } = renderHook(() => useOnboardingBeta(), { wrapper });
    expect(result.current.completed).toBe(true);
    auth = login({ id: 44, city: '' });
    localStorage.setItem('ritm_onboarding_v1:44', 'done');
    rerender();
    expect(result.current.completed).toBe(true);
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
