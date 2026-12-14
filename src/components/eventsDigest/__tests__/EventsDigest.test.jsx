import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EventsDigest from '../EventsDigest.jsx';
import { ToastProvider } from '../../Toast/ToastContext.jsx';
import { NotInterestedProvider } from '../../NotInterestedContext.jsx';

vi.mock('../../TelegramLoginWidget/TelegramLoginWidget.jsx', () => ({
  default: () => null,
}));

vi.mock('@telegram-apps/telegram-ui', () => ({
  Button: ({ children, onClick, className }) => (
    <button onClick={onClick} className={className}>{children}</button>
  ),
  Placeholder: ({ header, description }) => (
    <div><p>{header}</p><p>{description}</p></div>
  ),
}));

const mockSetFilters = vi.fn();
const mockSaveFilters = vi.fn().mockResolvedValue(undefined);
const mockFlushPendingSave = vi.fn();

const fullFilters = {
  cities: ['Москва'],
  categories: ['IT'],
  eventTypes: ['Конференция'],
  participationTypes: ['Онлайн'],
};

vi.mock('../../useUserFilters.jsx', () => ({
  useUserFilters: () => ({
    filters: fullFilters,
    setFilters: mockSetFilters,
    saveFilters: mockSaveFilters,
    flushPendingSave: mockFlushPendingSave,
    isSaving: false,
  }),
}));

const mockSetShowInputCode = vi.fn();

let mockUserId = '42';

vi.mock('../../AuthContext.jsx', () => ({
  useAuth: () => ({
    token: 'test-token',
    userId: mockUserId,
    isAuthReady: true,
    isCheckingAuth: false,
    showInputCode: false,
    setShowInputCode: mockSetShowInputCode,
    setToken: vi.fn(),
    setIsAuthReady: vi.fn(),
    refreshUserData: vi.fn().mockResolvedValue(null),
  }),
}));

vi.mock('../../../platform/usePlatform.js', () => ({
  usePlatform: () => ({ openLink: vi.fn(), expandApp: vi.fn() }),
}));

global.fetch = vi.fn().mockResolvedValue({
  ok: true,
  json: async () => ({ items: [], total: 0 }),
});

const renderDigest = () =>
  render(
    <MemoryRouter>
      <NotInterestedProvider>
        <ToastProvider>
          <EventsDigest />
        </ToastProvider>
      </NotInterestedProvider>
    </MemoryRouter>
  );

describe('EventsDigest — event card tracks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            id: 1,
            title: 'Test Event',
            start_date: '2099-01-01',
            start_time: '10:00',
            city: ['Москва'],
            track: ['ИИ', 'Кибербезопасность'],
            tags: ['тег1'],
            event_type: ['Конференция'],
          },
        ],
        total: 1,
      }),
    });
  });

  it('renders track chips above tag chips', async () => {
    renderDigest();

    const aiChip = await screen.findByText('ИИ');
    const secChip = await screen.findByText('Кибербезопасность');
    const tagChip = await screen.findByText('#тег1');

    expect(aiChip).toBeInTheDocument();
    expect(secChip).toBeInTheDocument();
    expect(aiChip).toHaveClass('digest__track');

    expect(aiChip.compareDocumentPosition(tagChip)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it('does not render digest__tracks when track is empty', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            id: 2,
            title: 'No Track Event',
            start_date: '2099-01-01',
            start_time: '10:00',
            city: ['Москва'],
            track: [],
            tags: ['тег1'],
            event_type: ['Конференция'],
          },
        ],
        total: 1,
      }),
    });

    renderDigest();

    await screen.findByText('#тег1');

    const trackContainer = document.querySelector('.digest__tracks');
    expect(trackContainer).toBeNull();
  });
});

describe('EventsDigest — filter behaviour', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('loads with full filters from useUserFilters', () => {
    renderDigest();

    // Verify that mockSaveFilters was not called on mount (filters come from context)
    expect(mockSaveFilters).not.toHaveBeenCalled();
  });

  it('does not call setFilters when filters come from useUserFilters', () => {
    renderDigest();

    expect(mockSetFilters).not.toHaveBeenCalled();
  });
});

describe('EventsDigest — sort by importance toggle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], total: 0 }),
    });
  });

  const lastFetchedUrl = () => {
    const calls = global.fetch.mock.calls.filter(([url]) => {
      const u = new URL(url);
      return u.pathname === '/api/v1/events';
    });
    return new URL(calls.at(-1)[0]);
  };

  const importantChip = () => screen.getByRole('button', { name: /Важные/ });
  const unseenChip = () => screen.getByRole('button', { name: /Новые/ });
  const freeChip = () => screen.getByRole('button', { name: /Бесплатные/ });

  it('defaults to sort=date, chips are off and seen is not sent', async () => {
    renderDigest();

    await screen.findByRole('button', { name: /Важные/ });
    expect(importantChip()).toHaveAttribute('aria-pressed', 'false');
    expect(unseenChip()).toHaveAttribute('aria-pressed', 'false');
    expect(lastFetchedUrl().searchParams.get('sort')).toBe('date');
    expect(lastFetchedUrl().searchParams.has('seen')).toBe(false);
    expect(freeChip()).toHaveAttribute('aria-pressed', 'false');
    expect(lastFetchedUrl().searchParams.has('free_only')).toBe(false);
  });

  it('sends free_only=true when the "Бесплатные" chip is on and persists it', async () => {
    renderDigest();
    await screen.findByRole('button', { name: /Бесплатные/ });

    fireEvent.click(freeChip());

    await vi.waitFor(() => expect(lastFetchedUrl().searchParams.get('free_only')).toBe('true'));
    expect(freeChip()).toHaveAttribute('aria-pressed', 'true');
    expect(lastFetchedUrl().searchParams.get('offset')).toBe('0');
    expect(localStorage.getItem('events_free_only')).toBe('true');
  });

  it('switches to sort=importance and resets page to 1 on toggle', async () => {
    renderDigest();
    await screen.findByRole('button', { name: /Важные/ });

    fireEvent.click(importantChip());

    await vi.waitFor(() => expect(lastFetchedUrl().searchParams.get('sort')).toBe('importance'));
    expect(importantChip()).toHaveAttribute('aria-pressed', 'true');
    expect(lastFetchedUrl().searchParams.get('offset')).toBe('0');
    expect(localStorage.getItem('events_sort_importance')).toBe('true');
  });

  it('restores sort=date after toggling importance off again', async () => {
    renderDigest();
    await screen.findByRole('button', { name: /Важные/ });

    fireEvent.click(importantChip());
    await vi.waitFor(() => expect(lastFetchedUrl().searchParams.get('sort')).toBe('importance'));

    fireEvent.click(importantChip());
    await vi.waitFor(() => expect(lastFetchedUrl().searchParams.get('sort')).toBe('date'));

    expect(importantChip()).toHaveAttribute('aria-pressed', 'false');
  });

  it('sends seen=unseen when the "Новые" chip is on and persists it', async () => {
    renderDigest();
    await screen.findByRole('button', { name: /Новые/ });

    fireEvent.click(unseenChip());

    await vi.waitFor(() => expect(lastFetchedUrl().searchParams.get('seen')).toBe('unseen'));
    expect(unseenChip()).toHaveAttribute('aria-pressed', 'true');
    expect(lastFetchedUrl().searchParams.get('offset')).toBe('0');
    expect(localStorage.getItem('events_unseen_only')).toBe('true');
  });

  const infoButton = () => screen.queryByRole('button', { name: 'Как выбираются важные события' });

  it('shows the info icon only while "Важные" is on', async () => {
    renderDigest();
    await screen.findByRole('button', { name: /Важные/ });
    expect(infoButton()).toBeNull();

    fireEvent.click(importantChip());
    expect(infoButton()).not.toBeNull();
  });

  it('opens the tooltip on info tap without changing the sort', async () => {
    renderDigest();
    await screen.findByRole('button', { name: /Важные/ });
    fireEvent.click(importantChip());
    await vi.waitFor(() => expect(lastFetchedUrl().searchParams.get('sort')).toBe('importance'));
    const fetchCount = global.fetch.mock.calls.length;

    fireEvent.click(infoButton());
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Сначала крупные события/);
    expect(importantChip()).toHaveAttribute('aria-pressed', 'true');
    expect(global.fetch.mock.calls.length).toBe(fetchCount);
  });

  it('combines both chips', async () => {
    renderDigest();
    await screen.findByRole('button', { name: /Новые/ });

    fireEvent.click(importantChip());
    fireEvent.click(unseenChip());

    await vi.waitFor(() => {
      const params = lastFetchedUrl().searchParams;
      expect(params.get('sort')).toBe('importance');
      expect(params.get('seen')).toBe('unseen');
    });
  });
});

describe('EventsDigest — not interested', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mockUserId = '42';

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          { id: 1, title: 'Event One', start_date: '2099-01-01', city: ['Москва'], event_type: ['Конференция'] },
          { id: 2, title: 'Event Two', start_date: '2099-01-02', city: ['Москва'], event_type: ['Конференция'] },
        ],
        total: 2,
      }),
    });
  });

  it('renders the button for any user (the feature is rolled out to everyone)', async () => {
    renderDigest();
    await screen.findByText('Event One');
    expect(screen.getAllByText('Скрыть')).toHaveLength(2);
  });

  it('renders the button and hides the card on click for an allowlisted user', async () => {
    mockUserId = '88';
    renderDigest();
    await screen.findByText('Event One');

    const buttons = screen.getAllByText('Скрыть');
    expect(buttons).toHaveLength(2);

    fireEvent.click(buttons[0]);

    expect(screen.queryByText('Event One')).not.toBeInTheDocument();
    expect(screen.getByText('Event Two')).toBeInTheDocument();
  });
});
