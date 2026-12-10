import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import NotInterestedButton from '../NotInterestedButton.jsx';

const mockMarkNotInterested = vi.fn();
const mockUnmarkNotInterested = vi.fn();
const mockIsNotInterested = vi.fn();
const mockIsSaved = vi.fn();
const mockShowToast = vi.fn();

vi.mock('../../NotInterestedContext.jsx', () => ({
  useNotInterested: () => ({
    isNotInterested: mockIsNotInterested,
    isPending: () => false,
    markNotInterested: mockMarkNotInterested,
    unmarkNotInterested: mockUnmarkNotInterested,
  }),
}));

vi.mock('../../SavedEventsContext.jsx', () => ({
  useSavedEvents: () => ({ isSaved: mockIsSaved }),
}));

vi.mock('../../Toast/ToastContext.jsx', () => ({
  useToast: () => mockShowToast,
}));

const event = { id: 5 };

describe('NotInterestedButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsNotInterested.mockReturnValue(false);
    mockIsSaved.mockReturnValue(false);
  });

  it('marks the event not-interested and shows an undo toast on click', () => {
    render(<NotInterestedButton event={event} source="search" />);
    fireEvent.click(screen.getByText('Скрыть'));

    expect(mockMarkNotInterested).toHaveBeenCalledWith(event, { source: 'search', block: undefined });
    expect(mockShowToast).toHaveBeenCalledWith('Событие скрыто', expect.objectContaining({
      duration: 3000,
      action: expect.objectContaining({ label: 'Отменить' }),
    }));
  });

  it('the toast action calls unmarkNotInterested', () => {
    render(<NotInterestedButton event={event} />);
    fireEvent.click(screen.getByText('Скрыть'));

    const [, options] = mockShowToast.mock.calls[0];
    options.action.onClick();

    expect(mockUnmarkNotInterested).toHaveBeenCalledWith(5);
  });

  it('clicking again while marked calls unmarkNotInterested directly (toggle)', () => {
    mockIsNotInterested.mockReturnValue(true);
    render(<NotInterestedButton event={event} />);
    fireEvent.click(screen.getByText('Скрыто'));

    expect(mockUnmarkNotInterested).toHaveBeenCalledWith(5);
    expect(mockMarkNotInterested).not.toHaveBeenCalled();
  });

  it('is disabled when the event is already saved ("Пойду")', () => {
    mockIsSaved.mockReturnValue(true);
    render(<NotInterestedButton event={event} />);

    expect(screen.getByText('Скрыть')).toBeDisabled();
  });

  it('compact: renders an icon-only button with an accessible name', () => {
    render(<NotInterestedButton event={event} compact />);

    const button = screen.getByRole('button', { name: 'Скрыть событие' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByText('Скрыть')).not.toBeInTheDocument();

    fireEvent.click(button);
    expect(mockMarkNotInterested).toHaveBeenCalled();
  });

  it('compact: when marked, the accessible name offers to bring the event back', () => {
    mockIsNotInterested.mockReturnValue(true);
    render(<NotInterestedButton event={event} compact />);

    const button = screen.getByRole('button', { name: 'Вернуть событие' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  describe('with confirm', () => {
    it('asks for confirmation before hiding and hides only after "Скрыть" in the dialog', () => {
      render(<NotInterestedButton event={event} compact confirm />);
      fireEvent.click(screen.getByRole('button', { name: 'Скрыть событие' }));

      expect(mockMarkNotInterested).not.toHaveBeenCalled();
      const dialog = screen.getByRole('dialog', { name: 'Подтверждение скрытия' });
      expect(dialog).toHaveTextContent('Скрыть событие?');

      fireEvent.click(within(dialog).getByRole('button', { name: 'Скрыть' }));

      expect(mockMarkNotInterested).toHaveBeenCalledWith(event, { source: 'list', block: undefined });
      expect(mockShowToast).toHaveBeenCalledWith('Событие скрыто', expect.any(Object));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('"Отмена" closes the dialog without hiding', () => {
      render(<NotInterestedButton event={event} compact confirm />);
      fireEvent.click(screen.getByRole('button', { name: 'Скрыть событие' }));
      fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(mockMarkNotInterested).not.toHaveBeenCalled();
    });

    it('Escape and outside click close the dialog without hiding', () => {
      render(<NotInterestedButton event={event} compact confirm />);
      const button = screen.getByRole('button', { name: 'Скрыть событие' });

      fireEvent.click(button);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      fireEvent.click(button);
      fireEvent.pointerDown(document.body);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(mockMarkNotInterested).not.toHaveBeenCalled();
    });

    it('un-hiding a marked event does not ask for confirmation', () => {
      mockIsNotInterested.mockReturnValue(true);
      render(<NotInterestedButton event={event} compact confirm />);
      fireEvent.click(screen.getByRole('button', { name: 'Вернуть событие' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(mockUnmarkNotInterested).toHaveBeenCalledWith(5);
    });
  });
});
