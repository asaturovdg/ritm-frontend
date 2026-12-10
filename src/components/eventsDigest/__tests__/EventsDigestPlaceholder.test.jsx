import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';

vi.mock('@telegram-apps/telegram-ui', () => ({
  Button: ({ children, onClick, className }) => (
    <button onClick={onClick} className={className}>{children}</button>
  ),
  Placeholder: ({ header, description, action, children }) => (
    <div><p>{header}</p><p>{description}</p>{action}{children}</div>
  ),
}));

// Stable references — prevent useCallback dependency churn that causes infinite render loops
const setShowInputCodeFn = vi.fn();
let mockFilters = { cities: [], categories: [], eventTypes: [], participationTypes: [] };
const openLinkFn = vi.fn();
const expandAppFn = vi.fn();

vi.mock('../../AuthContext.jsx', () => ({
  useAuth: () => ({
    token: 'tok',
    userId: '1',
    isAuthReady: true,
    isCheckingAuth: false,
    showInputCode: false,
    setShowInputCode: setShowInputCodeFn,
  }),
}));

vi.mock('../../useUserFilters.jsx', () => ({
  useUserFilters: () => ({
    filters: mockFilters,
    setFilters: vi.fn(),
  }),
}));

vi.mock('../../../platform/usePlatform.js', () => ({
  usePlatform: () => ({ openLink: openLinkFn, expandApp: expandAppFn }),
}));

global.fetch = vi.fn().mockResolvedValue({
  ok: true,
  json: async () => ({ items: [], total: 0 }),
});

import EventsDigest from '../EventsDigest.jsx';
import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../../../data/filters.js';

// Records current router location so tests can assert on navigation
let lastLocation;
function LocationRecorder() {
  const location = useLocation();
  useEffect(() => {
    lastLocation = location;
  }, [location]);
  return null;
}

const render$ = () =>
  render(
    <MemoryRouter initialEntries={['/digest']}>
      <LocationRecorder />
      <EventsDigest />
    </MemoryRouter>
  );

describe('EventsDigest — inactive placeholder', () => {
  beforeEach(() => {
    lastLocation = undefined;
  });

  it('asks for a city when no city is chosen', () => {
    render$();
    expect(screen.getByText('Выбери город')).toBeInTheDocument();
    expect(screen.queryByText('Дайджест неактивен')).not.toBeInTheDocument();
  });

  it('loads events when only the city is chosen: empty sections mean all', () => {
    mockFilters = { cities: ['Москва'], categories: [], eventTypes: [], participationTypes: [] };
    render$();
    expect(screen.queryByText('Выбери город')).not.toBeInTheDocument();
    mockFilters = { cities: [], categories: [], eventTypes: [], participationTypes: [] };
  });

  it('does not narrow the feed when a section has every value selected', async () => {
    // Иначе из ленты выпадают события с «Другое», которые приходят в дайджесте.
    mockFilters = {
      cities: ['Москва'],
      categories: [...CATEGORIES],
      eventTypes: [...EVENT_TYPES],
      participationTypes: [PARTICIPATION_TYPES[0]],
    };
    global.fetch.mockClear();
    render$();
    const eventsUrl = () => global.fetch.mock.calls
      .map(([url]) => new URL(String(url), 'http://localhost'))
      .find(url => url.searchParams.has('city'));
    await waitFor(() => expect(eventsUrl()).toBeDefined());
    mockFilters = { cities: [], categories: [], eventTypes: [], participationTypes: [] };
    expect(eventsUrl().searchParams.getAll('track')).toEqual([]);
    expect(eventsUrl().searchParams.getAll('event_type')).toEqual([]);
    expect(eventsUrl().searchParams.getAll('participation_type')).toEqual([PARTICIPATION_TYPES[0]]);
  });

  it('shows "Настроить предпочтения" button when no filters', () => {
    render$();
    expect(screen.getByRole('button', { name: /настроить предпочтения/i })).toBeInTheDocument();
  });

  it('navigates to /profile with myFilters state when button clicked', () => {
    render$();
    fireEvent.click(screen.getByRole('button', { name: /настроить предпочтения/i }));
    expect(lastLocation.pathname).toBe('/profile');
    expect(lastLocation.state).toEqual({ tab: 'myFilters' });
  });
});
