import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { FiltersProvider } from '../../components/FiltersContext.jsx';
import { WhatsNewProvider } from '../../components/WhatsNew/WhatsNewContext.jsx';
import { OnboardingProvider } from '../OnboardingContext.jsx';
import OnboardingRoute from '../Onboarding.jsx';

let mockUserData;

vi.mock('../../components/AuthContext.jsx', () => ({ useAuth: () => ({
  userId: 42, token: 'test-token', isAuthReady: true, isCheckingAuth: false, showInputCode: false,
  userData: mockUserData,
  refreshUserData: vi.fn(),
}) }));

function ProfileStub() {
  const { state } = useLocation();
  return <><h1>Профиль</h1><p>Вкладка: {state?.tab ?? 'нет'}</p></>;
}

function renderOnboarding(state) {
  return render(<MemoryRouter initialEntries={[{ pathname: '/onboarding', state }]}><WhatsNewProvider><FiltersProvider><OnboardingProvider>
    <Routes><Route path="/onboarding" element={<OnboardingRoute />} /><Route path="/" element={<h1>Мероприятия из API</h1>} /><Route path="/profile" element={<ProfileStub />} /><Route path="/featured" element={<h1>Подборки</h1>} /><Route path="/events/8" element={<h1>Карточка выбранного события</h1>} /></Routes>
  </OnboardingProvider></FiltersProvider></WhatsNewProvider></MemoryRouter>);
}

async function fillSteps(finalAction = 'Показать мероприятия') {
  // Направления выбраны все, «Онлайн» отмечен заранее: оба шага проходятся без кликов по выбору.
  fireEvent.click(await screen.findByRole('button', { name: 'Настроить фильтры' }));
  await screen.findByRole('button', { name: /Бизнес и продукты/ });
  expect(screen.queryByText('Расширенные настройки тем')).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Продолжить' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }));
  expect(await screen.findByRole('button', { name: /Онлайн/ })).toHaveAttribute('aria-pressed', 'true');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Продолжить' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }));
  await screen.findByRole('button', { name: /^Слушатель/ });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Продолжить' })).toBeEnabled());
  if (finalAction) await openCalendarStep(finalAction);
}

async function openCalendarStep(finalAction = 'Показать мероприятия') {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Продолжить' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }));
  await screen.findByRole('button', { name: /Подключить календарь/ });
  await waitFor(() => expect(screen.getByRole('button', { name: finalAction })).toBeEnabled());
}

describe('onboarding', () => {
  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear();
    mockUserData = { id: 42, onboarding_seen: false, city: '', track: '', preferred_event_types: '', preferred_participation_types: '' };
    global.fetch = vi.fn().mockImplementation(async (url, init) => {
      if (url.endsWith('/onboarding-view')) return { ok: true, json: async () => ({ first_view: true }) };
      if (init?.method === 'PATCH') return { ok: true };
      return { ok: true, json: async () => ({ items: [{ id: 8, title: 'Настоящее мероприятие с сервера', event_type: ['Лекция'], city: ['Онлайн'] }] }) };
    });
  });
  afterEach(() => { delete window.Telegram; vi.useRealTimers(); vi.restoreAllMocks(); });

  it.each([
    [new Date(2026, 11, 4, 12), '2026-12-04', '2027-03-04'],
    [new Date(2026, 0, 31, 12), '2026-01-31', '2026-04-30'],
  ])('limits the welcome event to three calendar months from %s', async (now, from, to) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);
    mockUserData.is_ui_tester = true; renderOnboarding();
    await screen.findByText('Настоящее мероприятие с сервера');
    const [url] = fetch.mock.calls.find(([url]) => url.includes('/api/v1/events?'));
    const query = new URL(url).searchParams;
    expect(query.get('date_from')).toBe(from);
    expect(query.get('date_to')).toBe(to);
    expect(query.getAll('city')).toEqual(['Санкт-Петербург']);
    expect(query.get('sort')).toBe('importance');
    expect(query.get('limit')).toBe('3');
  });

  it('rotates through three events and opens the event selected from the carousel', async () => {
    const defaultFetch = fetch.getMockImplementation();
    fetch.mockImplementation((url, init) => {
      if (!url.includes('/api/v1/events?')) return defaultFetch(url, init);
      return Promise.resolve({ ok: true, json: async () => ({ items: [
        { id: 7, title: 'Первое событие' },
        { id: 8, title: 'Второе событие' },
        { id: 9, title: 'Третье событие' },
      ] }) });
    });

    renderOnboarding();
    fireEvent.click(await screen.findByRole('button', { name: 'Открыть после настройки: Первое событие' }));
    expect(screen.getByText('Открою это событие после настройки фильтров')).toBeVisible();
    expect(screen.getByText('1 из 3')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /Следующее мероприятие.*Первое событие/ }));
    await screen.findByText('Второе событие');
    fireEvent.click(screen.getByRole('button', { name: /Следующее мероприятие.*Второе событие/ }));
    await screen.findByText('Третье событие');
    fireEvent.click(screen.getByRole('button', { name: /Следующее мероприятие.*Третье событие/ }));
    await screen.findByText('1 из 3');
    fireEvent.click(screen.getByRole('button', { name: /Следующее мероприятие.*Первое событие/ }));
    await screen.findByText('2 из 3');
    await fillSteps('Открыть событие');
    fireEvent.click(screen.getByRole('button', { name: 'Открыть событие' }));
    expect(await screen.findByRole('heading', { name: 'Карточка выбранного события' })).toBeVisible();
  });

  it('loads a real preview and saves filters for an account outside the tester list', async () => {
    renderOnboarding();
    expect(await screen.findByText('Настоящее мероприятие с сервера')).toBeInTheDocument();
    await fillSteps();
    expect(fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Показать мероприятия' }));
    expect(await screen.findByRole('heading', { name: 'Мероприятия из API' })).toBeInTheDocument();
    const [, request] = fetch.mock.calls.find(([, init]) => init?.method === 'PATCH');
    const payload = JSON.parse(request.body);
    expect(payload.city).toBe('Онлайн');
    expect(payload.track).toBe('');
    expect(payload.preferred_event_types).toBe('');
    expect(payload.preferred_participation_types).toBe('');
    expect(fetch.mock.calls.filter(([url]) => url.endsWith('/onboarding-view'))).toHaveLength(1);
    expect(localStorage.getItem('ritm_onboarding_v1:42')).toBeNull();
  });

  it('does not open a second copy if another device recorded the view first', async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ first_view: false }) });
    renderOnboarding();
    expect(await screen.findByRole('heading', { name: 'Подборки' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Настроить фильтры' })).not.toBeInTheDocument();
  });

  it.each([true, false])('honors explicit replay only for UI tester status %s', async tester => {
    mockUserData = { ...mockUserData, is_ui_tester: tester, onboarding_seen: true };
    renderOnboarding({ from: '/profile', replayOnboarding: true });
    if (tester) {
      expect(await screen.findByRole('button', { name: 'Настроить фильтры' })).toBeVisible();
    } else {
      expect(await screen.findByRole('heading', { name: 'Профиль' })).toBeVisible();
    }
    expect(fetch.mock.calls.some(([url]) => url.endsWith('/onboarding-view'))).toBe(false);
  });

  it('opens the tapped welcome event after saving the filters', async () => {
    mockUserData.is_ui_tester = true; renderOnboarding();
    const preview = await screen.findByRole('button', { name: /Открыть после настройки: Настоящее мероприятие/ });
    expect(screen.getByText(/За новыми идеями\? За полезными знакомствами\?/)).toHaveTextContent('Подберу мероприятия по твоим интересам');
    expect(screen.queryByText(/Расскажи, что тебе интересно/)).not.toBeInTheDocument();
    fireEvent.click(preview);
    expect(preview).toBeDisabled();
    fireEvent.click(preview);
    expect(preview).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Открою это событие после настройки фильтров')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Карточка выбранного события' })).not.toBeInTheDocument();

    await fillSteps('Открыть событие');
    expect(fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Открыть событие' }));
    expect(await screen.findByRole('heading', { name: 'Карточка выбранного события' })).toBeVisible();
    expect(fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(1);
  });

  it('offers to connect a calendar at the end: saves filters and opens the calendars tab', async () => {
    renderOnboarding();
    await fillSteps();
    fireEvent.click(screen.getByRole('button', { name: /Подключить календарь/ }));
    expect(await screen.findByText('Вкладка: myCalendars')).toBeInTheDocument();
    expect(fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(1);
  });

  it('keeps the selection and allows retry after a failed save', async () => {
    mockUserData.is_ui_tester = true; renderOnboarding(); await fillSteps();
    fetch.mockResolvedValueOnce({ ok: false, status: 500, text: async () => '' });
    fireEvent.click(screen.getByRole('button', { name: 'Показать мероприятия' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось сохранить');
    expect(fetch.mock.calls.filter(([url]) => url.endsWith('/onboarding-view'))).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Показать мероприятия' }));
    expect(await screen.findByRole('heading', { name: 'Мероприятия из API' })).toBeInTheDocument();
  });

  it('shows format and role cards and saves only the selected types', async () => {
    mockUserData.is_ui_tester = true; renderOnboarding(); await fillSteps(null);
    const formats = screen.getByRole('group', { name: 'Форматы мероприятий' });
    expect(within(formats).getAllByRole('button')).toHaveLength(5);
    expect(within(screen.getByRole('group', { name: 'Роли участия' })).getAllByRole('button')).toHaveLength(5);
    expect(screen.queryByText('Расширенные настройки форматов')).not.toBeInTheDocument();
    expect(screen.queryByText('У меня другая роль')).not.toBeInTheDocument();
    const talks = within(formats).getByRole('button', { name: /^Послушать доклады/ });
    expect(talks).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(talks);
    expect(talks).toHaveAttribute('aria-pressed', 'false');
    await openCalendarStep();
    fireEvent.click(screen.getByRole('button', { name: 'Показать мероприятия' }));
    await screen.findByRole('heading', { name: 'Мероприятия из API' });
    const [, request] = fetch.mock.calls.find(([, init]) => init?.method === 'PATCH');
    const typesSaved = JSON.parse(request.body).preferred_event_types.split(',');
    expect(typesSaved.filter(type => ['Лекция', 'Конференция', 'Митап', 'Вебинар'].includes(type))).toEqual([]);
    expect(typesSaved).toContain('Мастер-класс');
  });

  it('only accepts a catalog result and does not PATCH when cancelled', async () => {
    mockUserData.is_ui_tester = true; renderOnboarding();
    fireEvent.click(await screen.findByRole('button', { name: 'Настроить фильтры' }));
    fireEvent.click(await screen.findByRole('button', { name: /Бизнес и продукты/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Продолжить' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }));
    fireEvent.change(await screen.findByRole('searchbox', { name: 'Поиск города' }), { target: { value: 'казан' } });
    fireEvent.click(await screen.findByRole('button', { name: /Казань.*Татарстан/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Казань' })).toHaveAttribute('aria-pressed', 'true'));
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть онбординг' }));
    expect(await screen.findByRole('heading', { name: 'Подборки' })).toBeInTheDocument();
    expect(fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(0);
    expect(fetch.mock.calls.filter(([url]) => url.endsWith('/onboarding-view'))).toHaveLength(1);
  });

  it('initializes a direct entry from the existing server preferences before creating its draft', async () => {
    mockUserData = { id: 42, onboarding_seen: false, city: 'Москва', track: 'Frontend', preferred_event_types: 'Хакатон', preferred_participation_types: 'Спикер' };
    mockUserData.is_ui_tester = true; renderOnboarding();
    fireEvent.click(await screen.findByRole('button', { name: 'Настроить фильтры' }));
    await screen.findByRole('button', { name: /Технологии и разработка/ });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Продолжить' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }));
    expect(await screen.findByRole('button', { name: 'Москва' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Продолжить' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }));
    await screen.findByRole('button', { name: /^Слушатель/ });
    await openCalendarStep();
    fireEvent.click(screen.getByRole('button', { name: 'Показать мероприятия' }));
    await screen.findByRole('heading', { name: 'Мероприятия из API' });
    const [, request] = fetch.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(JSON.parse(request.body)).toEqual({ city: 'Москва', track: 'Frontend', preferred_event_types: 'Хакатон', preferred_participation_types: 'Спикер' });
  });

  it('does not hide the next route native back button when the outgoing onboarding unmounts', async () => {
    const hide = vi.fn();
    window.Telegram = { WebApp: { BackButton: { show: vi.fn(), hide, onClick: vi.fn(), offClick: vi.fn() } } };
    mockUserData.is_ui_tester = true;
    const view = renderOnboarding();
    await screen.findByRole('button', { name: 'Настроить фильтры' });
    view.unmount();
    expect(hide).not.toHaveBeenCalled();
    delete window.Telegram;
  });
});
