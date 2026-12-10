import { useEffect, useRef, useState } from 'react';
import { EyeOff, Eye } from 'lucide-react';
import { useNotInterested } from '../NotInterestedContext.jsx';
import { useSavedEvents } from '../SavedEventsContext.jsx';
import { useToast } from '../Toast/ToastContext.jsx';
import './NotInterestedButton.css';

export default function NotInterestedButton({ event, source = 'list', block, compact = false, confirm = false }) {
  const { isNotInterested, isPending, markNotInterested, unmarkNotInterested } = useNotInterested();
  const { isSaved } = useSavedEvents();
  const showToast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmRef = useRef(null);
  const buttonRef = useRef(null);

  const eventId = event?.id;
  const marked = isNotInterested(eventId);
  const pending = isPending(eventId);
  const alreadyGoing = isSaved(eventId);

  // Закрываем подтверждение по клику вне его и по Escape
  useEffect(() => {
    if (!confirmOpen) return undefined;
    const onPointerDown = (e) => {
      if (confirmRef.current?.contains(e.target) || buttonRef.current?.contains(e.target)) return;
      setConfirmOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    confirmRef.current?.querySelector('.not-interested-confirm__ok')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [confirmOpen]);

  const hide = () => {
    markNotInterested(event, { source, block });
    showToast('Событие скрыто', {
      duration: 3000,
      action: {
        label: 'Отменить',
        onClick: () => unmarkNotInterested(eventId),
      },
    });
  };

  const handleClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (marked) {
      // Вернуть событие — безопасное действие, подтверждение не нужно
      unmarkNotInterested(eventId);
      return;
    }
    if (confirm) {
      setConfirmOpen((open) => !open);
      return;
    }
    hide();
  };

  const handleConfirm = (e) => {
    e.stopPropagation();
    setConfirmOpen(false);
    hide();
  };

  const handleCancel = (e) => {
    e.stopPropagation();
    setConfirmOpen(false);
    buttonRef.current?.focus();
  };

  // Иконка показывает действие по нажатию: «скрыть» — перечёркнутый глаз, «вернуть» — глаз.
  const Icon = marked ? Eye : EyeOff;

  return (
    <>
      <button
        ref={buttonRef}
        className={[
          'not-interested-btn',
          marked && 'not-interested-btn--marked',
          compact && 'not-interested-btn--compact',
        ].filter(Boolean).join(' ')}
        onClick={handleClick}
        disabled={pending || (!marked && alreadyGoing)}
        aria-label={compact ? (marked ? 'Вернуть событие' : 'Скрыть событие') : undefined}
        aria-pressed={marked}
        aria-expanded={confirm ? confirmOpen : undefined}
      >
        <Icon size={compact ? 18 : 14} strokeWidth={1.75} aria-hidden="true" />
        {!compact && (marked ? 'Скрыто' : 'Скрыть')}
      </button>

      {confirmOpen && (
        <div
          ref={confirmRef}
          className="not-interested-confirm"
          role="dialog"
          aria-label="Подтверждение скрытия"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="not-interested-confirm__title">Скрыть событие?</p>
          <p className="not-interested-confirm__text">Оно пропадёт из ленты. Вернуть можно в профиле, во вкладке «Скрытые».</p>
          <div className="not-interested-confirm__actions">
            <button type="button" className="not-interested-confirm__cancel" onClick={handleCancel}>
              Отмена
            </button>
            <button type="button" className="not-interested-confirm__ok" onClick={handleConfirm}>
              Скрыть
            </button>
          </div>
        </div>
      )}
    </>
  );
}
