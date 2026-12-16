import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { WinterThemeContext } from '../../winterTheme.js';
import BookmarkButton from '../BookmarkButton.jsx';

const mockSaveEvent = vi.fn();
const mockUnsaveEvent = vi.fn();
const mockIsSaved = vi.fn();

vi.mock('../../SavedEventsContext.jsx', () => ({
  useSavedEvents: () => ({
    isSaved: mockIsSaved,
    isPending: () => false,
    saveEvent: mockSaveEvent,
    unsaveEvent: mockUnsaveEvent,
  }),
}));

const event = { id: 1, start_date: '2026-08-01' };

describe('BookmarkButton', () => {
  beforeEach(() => vi.clearAllMocks());

  it('saves the event without asking about external calendars', () => {
    mockIsSaved.mockReturnValue(false);
    render(<BookmarkButton event={event} />);
    fireEvent.click(screen.getByText('+ В календарь'));
    expect(mockSaveEvent).toHaveBeenCalledWith(event);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('unsaves a saved event', () => {
    mockIsSaved.mockReturnValue(true);
    render(<BookmarkButton event={event} />);
    fireEvent.click(screen.getByText('✓ В календаре'));
    expect(mockUnsaveEvent).toHaveBeenCalledWith(1);
  });
});

describe('BookmarkButton — winter confirmation', () => {
  const renderWinter = () => render(
    <WinterThemeContext.Provider value={{ enabled: true }}>
      <BookmarkButton event={event} />
    </WinterThemeContext.Provider>
  );

  afterEach(() => vi.unstubAllGlobals());

  it('shows three flakes only after the save is confirmed', async () => {
    let confirmSave;
    mockSaveEvent.mockReturnValueOnce(new Promise(resolve => { confirmSave = resolve; }));
    mockIsSaved.mockReturnValue(false);
    const { container } = renderWinter();
    fireEvent.click(screen.getByText('+ В календарь'));
    expect(container.querySelector('.bookmark-snow-burst')).toBeNull();

    await act(async () => { confirmSave(true); });
    expect(container.querySelectorAll('.bookmark-snow-burst svg')).toHaveLength(3);
  });

  it.each([
    [false, false],
    [true, true],
  ])('skips the effect for save success %s and reduced motion %s', async (saved, reduced) => {
    vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
    mockSaveEvent.mockResolvedValueOnce(saved);
    mockIsSaved.mockReturnValue(false);
    const { container } = renderWinter();
    await act(async () => { fireEvent.click(screen.getByText('+ В календарь')); });
    expect(container.querySelector('.bookmark-snow-burst')).toBeNull();
  });
});
