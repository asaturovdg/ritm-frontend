import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Profile } from '../../pages/Profile/Profile.jsx';
import { FiltersProvider } from '../../components/FiltersContext.jsx';
import { ThemeProvider } from '../../components/ThemeContext.jsx';
import { WinterThemeProvider } from '../../components/WinterThemeContext.jsx';
import { OnboardingProvider } from '../OnboardingContext.jsx';
import { completionKey } from '../model.js';

let uiTester;
let blueProfileTester;

vi.mock('../../components/AuthContext.jsx', () => {
  const userData = { id: 88, first_name: 'Тест', city: 'Казань', track: 'Бизнес', preferred_event_types: 'Лекция', preferred_participation_types: 'Спикер' };
  const testerData = { ...userData, is_ui_tester: true };
  const blueTesterData = { ...userData, is_blue_profile_tester: true };
  return { useAuth: () => ({ userId: 88, userData: blueProfileTester ? blueTesterData : uiTester ? testerData : userData, token: 'test-token', isAuthReady: true, isCheckingAuth: false, showInputCode: false, refreshUserData: vi.fn() }) };
});
vi.mock('../../components/useCalendar.jsx', () => ({ useCalendar: () => ({ connectCalendar: vi.fn(), waitForCalendarConnection: vi.fn() }) }));
vi.mock('../../platform/usePlatform.js', () => ({ usePlatform: () => ({ openLink: vi.fn() }) }));

function renderProfile() {
  return render(<MemoryRouter initialEntries={['/profile']}><ThemeProvider><FiltersProvider><OnboardingProvider><WinterThemeProvider><Routes>
    <Route path="/profile" element={<Profile />} />
    <Route path="/onboarding" element={<h1>Онбординг</h1>} />
    <Route path="/" element={<h1>Мероприятия</h1>} />
  </Routes></WinterThemeProvider></OnboardingProvider></FiltersProvider></ThemeProvider></MemoryRouter>);
}

describe('shared beta profile filters', () => {
  beforeEach(() => {
    uiTester = true; localStorage.clear(); sessionStorage.clear();
    blueProfileTester = false;
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('uses the onboarding groups, city search and roles to save actual profile filters', async () => {
    renderProfile();
    fireEvent.click(await screen.findByRole('button', { name: 'Интересы' }, { timeout: 5000 }));
    const groups = await screen.findByRole('group', { name: 'Направления интересов' });
    expect(groups).toBeVisible();
    expect(within(groups).getAllByRole('button')).toHaveLength(6);
    const business = within(groups).getByRole('button', { name: /Бизнес и продукты/ });
    expect(business).toHaveAttribute('aria-pressed', 'mixed');
    fireEvent.click(business);
    expect(business).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Место' }));
    const citySearch = screen.getByRole('searchbox', { name: 'Поиск города' });
    fireEvent.change(citySearch, { target: { value: 'томск' } });
    expect(citySearch.closest('label').nextElementSibling).toBe(screen.getByRole('group', { name: 'Результаты поиска городов' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Томск.*Томская/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Казань' }));
    fireEvent.click(screen.getByRole('button', { name: 'Форматы' }));
    const talks = screen.getByRole('button', { name: /^Послушать доклады/ });
    expect(talks).toHaveAttribute('aria-pressed', 'mixed');
    fireEvent.click(talks);
    expect(talks).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(talks);
    const details = screen.getByText('Расширенные настройки форматов').closest('details');
    details.open = true;
    const types = screen.getByRole('group', { name: 'Типы мероприятий' });
    expect(screen.queryByRole('button', { name: 'Сохранить фильтры' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Сбросить всё' })).not.toBeInTheDocument();
    fireEvent.click(within(types).getByRole('button', { name: 'Мастер-класс' }));
    fireEvent.click(screen.getByRole('button', { name: 'Роль' }));
    const roles = screen.getByRole('group', { name: 'Роли участия' });
    fireEvent.click(within(roles).getByRole('button', { name: /^Слушатель/ }));
    fireEvent.click(within(roles).getByRole('button', { name: /^Спикер/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Календари' }));
    await waitFor(() => expect(fetch.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(true));
    const calls = fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH');
    const payload = JSON.parse(calls.at(-1)[1].body);
    expect(payload.city).toBe('Томск');
    expect(payload.track.split(',')).toEqual(expect.arrayContaining(['Бизнес', 'E-commerce', 'Продуктовый менеджмент']));
    expect(payload.preferred_event_types).toBe('Мастер-класс');
    expect(payload.preferred_participation_types).toBe('Слушатель');
  });

  it('offers a retry when leaving filters triggers a failed autosave', async () => {
    global.fetch.mockImplementation((_url, init) => Promise.resolve(init?.method === 'PATCH'
      ? { ok: false, status: 500, text: async () => '' }
      : { ok: true, json: async () => [] }));
    renderProfile();
    fireEvent.click(await screen.findByRole('button', { name: 'Москва' }, { timeout: 5000 }));
    fireEvent.click(screen.getByRole('button', { name: 'Календари' }));
    expect(fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Фильтры' }));
    const retry = await screen.findByRole('button', { name: 'Повторить' });
    global.fetch.mockResolvedValue({ ok: true, json: async () => [] });
    fireEvent.click(retry);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Повторить' })).not.toBeInTheDocument());
    const saves = fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH');
    expect(saves).toHaveLength(2);
    expect(JSON.parse(saves[1][1].body).city).toBe('Казань,Москва');
  });

  it('selects and clears all formats and roles independently', async () => {
    renderProfile();
    const formats = within(await screen.findByRole('region', { name: 'Форматы' }));
    const roles = within(screen.getByRole('region', { name: 'Роль' }));
    const formatCards = within(formats.getByRole('group', { name: 'Форматы мероприятий' }));
    const roleCards = within(roles.getByRole('group', { name: 'Роли участия' }));

    fireEvent.click(formats.getByRole('button', { name: 'Выбрать все' }));
    expect(formatCards.getAllByRole('button', { pressed: true })).toEqual(formatCards.getAllByRole('button'));
    expect(roleCards.getAllByRole('button', { pressed: true })).toHaveLength(1);

    fireEvent.click(roles.getByRole('button', { name: 'Выбрать все' }));
    expect(roleCards.getAllByRole('button', { pressed: true })).toEqual(roleCards.getAllByRole('button'));

    fireEvent.click(formats.getByRole('button', { name: 'Снять выбор со всех' }));
    expect(formatCards.queryAllByRole('button', { pressed: true })).toHaveLength(0);
    expect(roleCards.getAllByRole('button', { pressed: true })).toEqual(roleCards.getAllByRole('button'));

    fireEvent.click(roles.getByRole('button', { name: 'Снять выбор со всех' }));
    expect(roleCards.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  });

  it('keeps sections in one scroll flow and follows the current section', async () => {
    renderProfile();
    const interests = await screen.findByRole('button', { name: 'Интересы' }, { timeout: 5000 });
    const navigation = screen.getByRole('navigation', { name: 'Разделы фильтров' });
    vi.spyOn(navigation, 'offsetHeight', 'get').mockReturnValue(54);
    expect(within(navigation).getAllByRole('button')).toHaveLength(4);
    expect(interests).toHaveAttribute('aria-current', 'location');
    const flow = screen.getByRole('region', { name: 'Место' }).closest('.profile-subtab-panel');
    const panels = ['Интересы', 'Место', 'Форматы', 'Роль'].map(name => screen.getByRole('region', { name }));
    panels.forEach((panel, index) => {
      vi.spyOn(panel, 'getBoundingClientRect').mockImplementation(() => ({ top: index * 350 - flow.scrollTop }));
    });
    flow.scrollTo = vi.fn(({ top }) => {
      flow.scrollTop = top;
      fireEvent.scroll(flow);
    });

    fireEvent.click(within(navigation).getByRole('button', { name: 'Место' }));
    expect(flow.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ top: 296 }));
    expect(within(navigation).getByRole('button', { name: 'Место' })).toHaveAttribute('aria-current', 'location');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Поиск города' }), { target: { value: 'каз' } });

    flow.scrollTop = 646;
    fireEvent.scroll(flow);
    expect(within(navigation).getByRole('button', { name: 'Форматы' })).toHaveAttribute('aria-current', 'location');
    expect(interests).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('group', { name: 'Направления интересов' })).toBeVisible();

    fireEvent.click(within(navigation).getByRole('button', { name: 'Место' }));
    expect(screen.getByRole('searchbox', { name: 'Поиск города' })).toHaveValue('каз');
    expect(screen.getByRole('button', { name: 'Казань' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('restarts the onboarding from profile settings', () => {
    localStorage.setItem(completionKey(88), 'done');
    renderProfile();
    expect(screen.queryByRole('button', { name: /Пройти онбординг/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    fireEvent.click(screen.getByRole('button', { name: 'Пройти онбординг заново' }));
    expect(screen.getByRole('heading', { name: 'Онбординг' })).toBeVisible();
  });

  it('enables winter by default and respects a saved opt-out in the dark theme', () => {
    const { unmount } = renderProfile();
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    const winter = screen.getByRole('switch', { name: 'Зимняя тема' });
    expect(winter).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement).toHaveAttribute('data-winter-theme');
    fireEvent.click(screen.getByRole('button', { name: 'Тёмная' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(winter).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(winter);
    expect(document.documentElement).not.toHaveAttribute('data-winter-theme');
    unmount();
    renderProfile();
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    const restored = screen.getByRole('switch', { name: 'Зимняя тема' });
    expect(restored).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(restored);
    expect(document.documentElement).toHaveAttribute('data-winter-theme');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('opens the blue profile with modern filters and independent onboarding access', async () => {
    uiTester = false;
    blueProfileTester = true;
    const { container } = renderProfile();

    expect(container.querySelector('.profile-container--blue')).toBeVisible();
    fireEvent.click(await screen.findByRole('button', { name: 'Интересы' }));
    expect(await screen.findByRole('group', { name: 'Направления интересов' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    expect(screen.queryByRole('button', { name: /Пройти онбординг/ })).not.toBeInTheDocument();
  });

  it('retains the existing profile filter UI outside the beta', async () => {
    uiTester = false;
    localStorage.setItem('ritm_winter_theme:88', 'on');
    renderProfile();
    expect(await screen.findByText('Категории')).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Направления интересов' })).not.toBeInTheDocument());
    expect(screen.queryByRole('searchbox', { name: 'Поиск города' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    expect(screen.queryByRole('switch', { name: 'Зимняя тема' })).not.toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute('data-winter-theme');
    expect(screen.queryByRole('button', { name: /Пройти онбординг/ })).not.toBeInTheDocument();
  });
});
