import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { FiltersProvider, useFilters } from '../FiltersContext.jsx';
import { parseFiltersFromUserData, serializeSection } from '../filtersSerialization.js';
import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../../data/filters.js';

const DEFAULT_USER_DATA = {
  city: 'Москва',
  track: 'IT',
  preferred_event_types: 'Конференция',
  preferred_participation_types: 'Онлайн',
};
let mockUserData = DEFAULT_USER_DATA;

vi.mock('../AuthContext.jsx', () => ({
  useAuth: () => ({
    token: 'test-token',
    userId: '42',
    userData: mockUserData,
    refreshUserData: vi.fn(),
  }),
}));

const wrapper = ({ children }) => <FiltersProvider>{children}</FiltersProvider>;

const filtersB = { cities: ['Санкт-Петербург'], categories: ['IT'], eventTypes: ['Митап'], participationTypes: ['Офлайн'] };

describe('FiltersContext — flushPendingSave', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('flushPendingSave fires PATCH immediately and cancels the debounce timer', async () => {
    const { result } = renderHook(() => useFilters(), { wrapper });

    act(() => {
      result.current.setFilters(filtersB);
    });

    // Timer is pending — PATCH has NOT fired yet
    expect(fetch).not.toHaveBeenCalled();

    await act(async () => {
      result.current.flushPendingSave();
    });

    // PATCH fired immediately after flush
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/users/42/filters'),
      expect.objectContaining({ method: 'PATCH' })
    );

    // Advancing timers should NOT trigger a second PATCH (timer was cancelled)
    await act(async () => {
      vi.runAllTimers();
    });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('flushPendingSave does nothing when no timer is pending', async () => {
    const { result } = renderHook(() => useFilters(), { wrapper });

    await act(async () => {
      result.current.flushPendingSave();
    });

    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends a newer choice after an earlier autosave so the server keeps the latest filters', async () => {
    let finishFirst;
    fetch.mockImplementationOnce(() => new Promise(resolve => { finishFirst = resolve; }));
    const { result } = renderHook(() => useFilters(), { wrapper });
    const latest = { ...filtersB, cities: ['Казань'] };

    act(() => {
      result.current.setFilters(filtersB);
      vi.advanceTimersByTime(800);
      result.current.setFilters(latest);
      result.current.flushPendingSave();
    });
    expect(fetch).toHaveBeenCalledOnce();

    await act(async () => finishFirst({ ok: true }));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetch.mock.calls[1][1].body).city).toBe('Казань');
  });
});

describe('FiltersContext — beforeunload listener', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('fires PATCH on beforeunload when a debounce is pending', async () => {
    const { result } = renderHook(() => useFilters(), { wrapper });

    act(() => {
      result.current.setFilters(filtersB);
    });

    expect(fetch).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new Event('beforeunload'));
    });

    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/users/42/filters'),
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('does NOT fire PATCH on beforeunload when no debounce is pending', async () => {
    renderHook(() => useFilters(), { wrapper });

    act(() => {
      window.dispatchEvent(new Event('beforeunload'));
    });

    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('FiltersContext — confirmed onboarding save', () => {
  beforeEach(() => { sessionStorage.clear(); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('does not publish the new filters if the server rejects the save', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    const { result } = renderHook(() => useFilters(), { wrapper });
    const previous = result.current.filters;
    await act(async () => {
      await expect(result.current.saveFiltersConfirmed(filtersB)).rejects.toThrow();
    });
    expect(result.current.filters).toEqual(previous);
    expect(JSON.parse(sessionStorage.getItem('user_filters_session'))).toEqual(previous);
  });

  it('updates context and storage only after a successful PATCH', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() => useFilters(), { wrapper });
    await act(async () => { await result.current.saveFiltersConfirmed(filtersB); });
    expect(result.current.filters).toEqual(filtersB);
    expect(JSON.parse(sessionStorage.getItem('user_filters_session'))).toEqual(filtersB);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/users/42/filters'), expect.objectContaining({
      method: 'PATCH', body: JSON.stringify({ city: 'Санкт-Петербург', track: 'IT', preferred_event_types: 'Митап', preferred_participation_types: 'Офлайн' }),
    }));
  });
});

describe('FiltersContext — empty section means all values', () => {
  beforeEach(() => { sessionStorage.clear(); });
  afterEach(() => {
    mockUserData = DEFAULT_USER_DATA;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows empty server sections as all values selected, except the city', () => {
    const filters = parseFiltersFromUserData({ city: '', track: '', preferred_event_types: '', preferred_participation_types: '' });
    expect(filters).toEqual({
      cities: [],
      categories: CATEGORIES,
      eventTypes: EVENT_TYPES,
      participationTypes: PARTICIPATION_TYPES,
    });
  });

  it('serializes all or nothing as an empty string and a partial choice as a list', () => {
    expect(serializeSection([...CATEGORIES], CATEGORIES)).toBe('');
    expect(serializeSection([], CATEGORIES)).toBe('');
    expect(serializeSection(['ИИ', 'Backend'], CATEGORIES)).toBe('ИИ,Backend');
  });

  it('shows sections cleared in this session as all again on request, without an extra save', () => {
    vi.useFakeTimers();
    global.fetch = vi.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() => useFilters(), { wrapper });
    const cleared = { cities: [], categories: [], eventTypes: [], participationTypes: ['Спикер'] };

    act(() => { result.current.setFilters(cleared); });
    act(() => { result.current.showEmptySectionsAsAll(); });

    const expected = { cities: [], categories: CATEGORIES, eventTypes: EVENT_TYPES, participationTypes: ['Спикер'] };
    expect(result.current.filters).toEqual(expected);
    expect(JSON.parse(sessionStorage.getItem('user_filters_session'))).toEqual(expected);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('keeps sections cleared in this session empty after a reload', () => {
    const cleared = { cities: ['Москва'], categories: [], eventTypes: [], participationTypes: ['Спикер'] };
    sessionStorage.setItem('user_filters_session', JSON.stringify(cleared));
    sessionStorage.setItem('user_filters_session_user', '42');
    global.fetch = vi.fn();

    const { result } = renderHook(() => useFilters(), { wrapper });

    expect(result.current.filters).toEqual(cleared);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does not fill or store anything before the user filters are loaded', () => {
    mockUserData = null;
    const { result } = renderHook(() => useFilters(), { wrapper });

    act(() => { result.current.showEmptySectionsAsAll(); });

    expect(result.current.filters).toEqual({ cities: [], categories: [], eventTypes: [], participationTypes: [] });
    expect(sessionStorage.getItem('user_filters_session')).toBeNull();
  });

  it('sends empty strings instead of the full lists when everything is selected', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true });
    const { result } = renderHook(() => useFilters(), { wrapper });
    const all = { cities: ['Москва'], categories: [...CATEGORIES], eventTypes: [...EVENT_TYPES], participationTypes: [...PARTICIPATION_TYPES] };
    await act(async () => { await result.current.saveFiltersConfirmed(all); });
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/users/42/filters'), expect.objectContaining({
      body: JSON.stringify({ city: 'Москва', track: '', preferred_event_types: '', preferred_participation_types: '' }),
    }));
  });
});
