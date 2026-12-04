import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { FiltersProvider, useFilters } from '../FiltersContext.jsx';

vi.mock('../AuthContext.jsx', () => ({
  useAuth: () => ({
    token: 'test-token',
    userId: '42',
    userData: {
      city: 'Москва',
      track: 'IT',
      preferred_event_types: 'Конференция',
      preferred_participation_types: 'Онлайн',
    },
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
