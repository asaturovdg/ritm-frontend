import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

let mockFilters = { cities: [], categories: [], eventTypes: [], participationTypes: [] };
const showEmptySectionsAsAll = vi.fn();

vi.mock('../../../components/AuthContext.jsx', () => {
  const userData = {
    id: '1',
    city: '',
    track: '',
    preferred_event_types: '',
    preferred_participation_types: '',
    digest_period: 'daily',
    digest_day_of_week: null,
  };
  return {
    useAuth: () => ({
      token: 'tok',
      userId: '1',
      userData,
      isCheckingAuth: false,
      refreshUserData: vi.fn(),
    }),
  };
});

vi.mock('../../../components/useUserFilters.jsx', () => ({
  useUserFilters: () => ({
    filters: mockFilters,
    filtersReady: true,
    showEmptySectionsAsAll,
    setFilters: vi.fn(),
    saveFilters: vi.fn(),
    flushPendingSave: vi.fn(),
    isSaving: false,
  }),
}));

vi.mock('../../../components/useCalendar.jsx', () => ({
  useCalendar: () => ({ connectCalendar: vi.fn(), waitForCalendarConnection: vi.fn() }),
}));

vi.mock('../../../platform/usePlatform.js', () => ({
  usePlatform: () => ({ openLink: vi.fn() }),
}));

vi.mock('../../../components/ThemeContext.jsx', () => ({
  useTheme: () => ({ mode: 'system', theme: 'light', setMode: vi.fn() }),
}));

global.fetch = vi.fn().mockResolvedValue({
  ok: true,
  json: async () => [],
});

import { Profile } from '../Profile.jsx';

const render$ = (locationState) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/profile', state: locationState }]}>
      <Profile />
    </MemoryRouter>
  );

describe('Profile — inactive banner', () => {
  beforeEach(() => { showEmptySectionsAsAll.mockClear(); });

  it('asks for a city when no city is chosen', () => {
    mockFilters = { cities: [], categories: [], eventTypes: [], participationTypes: [] };
    render$();
    expect(screen.getByText(/Выбери город или «Онлайн», чтобы получать события рядом/)).toBeInTheDocument();
    expect(screen.queryByText(/Дайджест неактивен/)).not.toBeInTheDocument();
  });

  it('shows no banner when the city is chosen even if other sections are empty', () => {
    mockFilters = { cities: ['Москва'], categories: [], eventTypes: [], participationTypes: [] };
    render$();
    expect(screen.queryByText(/Выбери город/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Дайджест неактивен/)).not.toBeInTheDocument();
  });

  it('preselects no weekday when a daily user switches to weekly', () => {
    // Выбор дня — это и есть сохранение: подсвеченный заранее «Пн» выглядел бы сохранённым.
    render$();
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    fireEvent.click(screen.getByText('Раз в неделю'));
    expect(screen.getByText('Пн')).not.toHaveClass('profile_chip-active');
  });

  it('keeps cleared sections cleared while the filters tab is open', () => {
    render$({ tab: 'myFilters' });
    expect(showEmptySectionsAsAll).not.toHaveBeenCalled();
  });

  it('shows empty sections as all once the user leaves the profile', () => {
    const { unmount } = render$({ tab: 'myFilters' });
    unmount();
    expect(showEmptySectionsAsAll).toHaveBeenCalledOnce();
  });

  it('shows empty sections as all once the user switches to another profile tab', () => {
    render$({ tab: 'myFilters' });
    fireEvent.click(screen.getByText('Календари'));
    expect(showEmptySectionsAsAll).toHaveBeenCalledOnce();
  });

  it('opens myFilters tab when navigated with state.tab = myFilters', () => {
    mockFilters = { cities: [], categories: [], eventTypes: [], participationTypes: [] };
    render$({ tab: 'myFilters' });
    expect(screen.getByText('Категории')).toBeInTheDocument();
  });
});
