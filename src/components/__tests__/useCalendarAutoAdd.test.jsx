import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCalendarAutoAdd } from '../useCalendarAutoAdd.jsx';

const mockRefreshUserData = vi.fn();
let mockUserData = {};

vi.mock('../AuthContext.jsx', () => ({
  useAuth: () => ({
    token: 'test-token',
    userId: '42',
    userData: mockUserData,
    refreshUserData: mockRefreshUserData,
  }),
}));

describe('useCalendarAutoAdd', () => {
  beforeEach(() => {
    mockUserData = {};
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('defaults autoAdd to true when userData has no field yet', () => {
    const { result } = renderHook(() => useCalendarAutoAdd());
    expect(result.current.autoAdd).toBe(true);
  });

  it('is off when userData.skip_external_calendar_prompt is true', () => {
    mockUserData = { skip_external_calendar_prompt: true };
    const { result } = renderHook(() => useCalendarAutoAdd());
    expect(result.current.autoAdd).toBe(false);
  });

  it('setAutoAdd updates state optimistically before the PATCH resolves', async () => {
    const { result } = renderHook(() => useCalendarAutoAdd());

    let patchPromise;
    act(() => {
      patchPromise = result.current.setAutoAdd(false);
    });

    expect(result.current.autoAdd).toBe(false);
    await act(async () => { await patchPromise; });
  });

  it('setAutoAdd PATCHes /users/{userId}/calendar-preferences with the value', async () => {
    const { result } = renderHook(() => useCalendarAutoAdd());

    await act(async () => {
      await result.current.setAutoAdd(false);
    });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/users/42/calendar-preferences'),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ skip_external_calendar_prompt: true }),
      })
    );
  });

  it('calls refreshUserData after a successful PATCH', async () => {
    const { result } = renderHook(() => useCalendarAutoAdd());

    await act(async () => {
      await result.current.setAutoAdd(false);
    });

    expect(mockRefreshUserData).toHaveBeenCalledOnce();
  });

  it('keeps the optimistic local state when the PATCH fails (endpoint not deployed yet)', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    const { result } = renderHook(() => useCalendarAutoAdd());

    await act(async () => {
      await result.current.setAutoAdd(false);
    });

    expect(result.current.autoAdd).toBe(false);
    expect(mockRefreshUserData).not.toHaveBeenCalled();
  });

  it('keeps the optimistic local state when fetch throws', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('network error'));
    const { result } = renderHook(() => useCalendarAutoAdd());

    await act(async () => {
      await result.current.setAutoAdd(false);
    });

    expect(result.current.autoAdd).toBe(false);
  });
});
