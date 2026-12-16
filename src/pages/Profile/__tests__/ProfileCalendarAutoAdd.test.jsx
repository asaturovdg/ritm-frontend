import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Profile } from '../Profile.jsx';

const mockSetAutoAdd = vi.fn();
let mockAutoAdd = true;
let calendars = [];

vi.mock('../../../components/useUserFilters.jsx', () => ({
  useUserFilters: () => ({
    filters: { cities: ['Москва'], categories: ['IT'], eventTypes: ['Конференция'], participationTypes: ['Онлайн'] },
    setFilters: vi.fn(),
    saveFilters: vi.fn().mockResolvedValue(undefined),
    flushPendingSave: vi.fn(),
    isSaving: false,
  }),
}));

vi.mock('../../../components/AuthContext.jsx', () => {
  const userData = { id: '42', digest_period: 'daily', digest_day_of_week: null };
  return {
    useAuth: () => ({ token: 'test-token', userId: '42', userData, isCheckingAuth: false }),
  };
});

vi.mock('../../../components/useCalendar.jsx', () => ({
  useCalendar: () => ({ connectCalendar: vi.fn(), waitForCalendarConnection: vi.fn() }),
}));

vi.mock('../../../platform/usePlatform.js', () => ({
  usePlatform: () => ({ openLink: vi.fn() }),
}));

vi.mock('../../../components/ThemeContext.jsx', () => ({
  useTheme: () => ({ mode: 'system', theme: 'light', setMode: vi.fn() }),
}));

vi.mock('../../../components/SavedEventsContext.jsx', () => ({
  useSavedEvents: () => ({ savedEvents: [], loading: false }),
}));

vi.mock('../../../components/useCalendarAutoAdd.jsx', () => ({
  useCalendarAutoAdd: () => ({
    autoAdd: mockAutoAdd,
    setAutoAdd: mockSetAutoAdd,
  }),
}));

global.fetch = vi.fn(async (url) => ({
  ok: true,
  json: async () => (String(url).endsWith('/calendars') ? calendars : []),
}));

const renderProfile = () =>
  render(
    <MemoryRouter>
      <Profile />
    </MemoryRouter>
  );

beforeEach(() => {
  vi.clearAllMocks();
  mockAutoAdd = true;
  calendars = [{ provider: 'google', is_active: true }];
});

describe('Profile — auto-add toggle in settings', () => {
  it.each([true, false])('autoAdd=%s is shown and can be switched', async (autoAdd) => {
    mockAutoAdd = autoAdd;
    await act(async () => { renderProfile(); });
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    const checkbox = screen.getByLabelText('Добавлять сохранённые события в подключённые календари');
    expect(checkbox.checked).toBe(autoAdd);
    fireEvent.click(checkbox);
    expect(mockSetAutoAdd).toHaveBeenCalledWith(!autoAdd);
  });
});

describe('Profile — calendars tab', () => {
  const OFF_NOTE = 'События не добавляются автоматически';
  const openCalendars = async () => {
    await act(async () => { renderProfile(); });
    await act(async () => { fireEvent.click(screen.getByText('Календари')); });
  };

  it('offers to turn auto-add on when it is off and a calendar is connected', async () => {
    mockAutoAdd = false;
    await openCalendars();
    expect(screen.getByText(OFF_NOTE)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Включить' }));
    expect(mockSetAutoAdd).toHaveBeenCalledWith(true);
  });

  it.each([
    [true, [{ provider: 'google', is_active: true }]],
    [false, []],
  ])('shows no note for autoAdd=%s with calendars %j', async (autoAdd, connected) => {
    mockAutoAdd = autoAdd;
    calendars = connected;
    await openCalendars();
    expect(screen.queryByText(OFF_NOTE)).toBeNull();
  });
});
