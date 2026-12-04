import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Profile } from '../../pages/Profile/Profile.jsx';
import { FiltersProvider } from '../../components/FiltersContext.jsx';
import { OnboardingProvider } from '../OnboardingContext.jsx';
import { ONBOARDING_ALLOWLIST } from '../../data/featureFlags.js';

vi.mock('../../components/AuthContext.jsx', () => {
  const userData = { id: 88, first_name: 'Тест', city: 'Казань', track: 'Бизнес', preferred_event_types: 'Лекция', preferred_participation_types: 'Спикер' };
  return { useAuth: () => ({ userId: 88, userData, token: 'test-token', isAuthReady: true, isCheckingAuth: false, showInputCode: false, refreshUserData: vi.fn() }) };
});
vi.mock('../../components/useCalendar.jsx', () => ({ useCalendar: () => ({ connectCalendar: vi.fn(), waitForCalendarConnection: vi.fn() }) }));
vi.mock('../../platform/usePlatform.js', () => ({ usePlatform: () => ({ openLink: vi.fn() }) }));

function renderProfile() {
  return render(<MemoryRouter initialEntries={['/profile']}><FiltersProvider><OnboardingProvider><Routes>
    <Route path="/profile" element={<Profile />} /><Route path="/" element={<h1>Мероприятия</h1>} />
  </Routes></OnboardingProvider></FiltersProvider></MemoryRouter>);
}

describe('shared beta profile filters', () => {
  beforeEach(() => {
    ONBOARDING_ALLOWLIST.add(88); localStorage.clear(); sessionStorage.clear();
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
  });
  afterEach(() => { ONBOARDING_ALLOWLIST.clear(); ONBOARDING_ALLOWLIST.add(88); vi.restoreAllMocks(); });

  it('uses the onboarding groups, city search and roles to save actual profile filters', async () => {
    renderProfile();
    fireEvent.click(await screen.findByRole('button', { name: /^Интересы/ }, { timeout: 5000 }));
    const groups = await screen.findByRole('group', { name: 'Направления интересов' });
    expect(groups).toBeVisible();
    expect(within(groups).getAllByRole('button')).toHaveLength(6);
    const business = within(groups).getByRole('button', { name: /Бизнес и продукты/ });
    expect(business).toHaveAttribute('aria-pressed', 'mixed');
    fireEvent.click(business);
    expect(business).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /^Города и онлайн/ }));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Поиск города' }), { target: { value: 'томск' } });
    fireEvent.click(await screen.findByRole('button', { name: /^Томск.*Томская/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Казань' }));
    fireEvent.click(screen.getByRole('button', { name: /^Типы мероприятий/ }));
    const types = screen.getByRole('group', { name: 'Типы мероприятий' });
    fireEvent.click(within(types).getByRole('button', { name: 'Лекция' }));
    expect(screen.getByRole('button', { name: 'Сохранить фильтры' })).toBeDisabled();
    fireEvent.click(within(types).getByRole('button', { name: 'Мастер-класс' }));
    fireEvent.click(screen.getByRole('button', { name: /^Роль участия/ }));
    const roles = screen.getByRole('group', { name: 'Роли участия' });
    fireEvent.click(within(roles).getByRole('button', { name: 'Слушатель' }));
    fireEvent.click(within(roles).getByRole('button', { name: 'Спикер' }));
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить фильтры' }));
    await screen.findByRole('heading', { name: 'Мероприятия' });
    const calls = fetch.mock.calls.filter(([, init]) => init?.method === 'PATCH');
    const payload = JSON.parse(calls.at(-1)[1].body);
    expect(payload.city).toBe('Томск');
    expect(payload.track.split(',')).toEqual(expect.arrayContaining(['Бизнес', 'E-commerce', 'Продуктовый менеджмент']));
    expect(payload.preferred_event_types).toBe('Мастер-класс');
    expect(payload.preferred_participation_types).toBe('Слушатель');
  });

  it('starts with compact summaries and only expands one filter section at a time', async () => {
    renderProfile();
    const interests = await screen.findByRole('button', { name: /^Интересы/ }, { timeout: 5000 });
    expect(interests).toHaveAttribute('aria-expanded', 'false');
    expect(interests).toHaveTextContent('Бизнес');
    expect(screen.queryByRole('group', { name: 'Направления интересов' })).not.toBeInTheDocument();
    fireEvent.click(interests);
    expect(screen.getByRole('group', { name: 'Направления интересов' })).toBeVisible();
    const cities = screen.getByRole('button', { name: /^Города и онлайн/ });
    expect(cities).toHaveTextContent('Казань');
    fireEvent.click(cities);
    expect(cities).toHaveAttribute('aria-expanded', 'true');
    expect(interests).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('group', { name: 'Направления интересов' })).not.toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Поиск города' })).toBeVisible();
  });

  it('retains the existing profile filter UI outside the beta', async () => {
    ONBOARDING_ALLOWLIST.clear(); renderProfile();
    expect(await screen.findByText('Категории')).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Направления интересов' })).not.toBeInTheDocument());
    expect(screen.queryByRole('searchbox', { name: 'Поиск города' })).not.toBeInTheDocument();
  });
});
