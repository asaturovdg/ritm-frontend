import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';
import './InfoButton.css';

const MAX_WIDTH = 260;
const EDGE = 16;
const GAP = 8;

// Иконка ⓘ с облачком-подсказкой.
// Мышь: наведение показывает облачко, уход курсора прячет; клик закрепляет.
// Касание/клик: облачко висит до любого следующего нажатия, прокрутки или Escape.
export default function InfoButton({ label, children, className = '' }) {
  const [position, setPosition] = useState(null);
  const buttonRef = useRef(null);
  const tooltipId = useId();
  const open = position !== null;

  const close = useCallback(() => setPosition(null), []);

  // Клики из портала всплывают по React-дереву к родителю (например, карточке): гасим их
  const closeFromTap = (e) => {
    e.stopPropagation();
    close();
  };

  // mode: 'hover' — открыто наведением мыши, 'pinned' — открыто нажатием
  const openAs = (mode) => {
    const rect = buttonRef.current.getBoundingClientRect();
    const viewport = window.innerWidth;
    const width = Math.min(MAX_WIDTH, viewport - EDGE * 2);
    const center = rect.left + rect.width / 2;
    const left = Math.min(Math.max(center - width / 2, EDGE), viewport - EDGE - width);
    setPosition({ top: rect.bottom + GAP, left, width, arrow: center - left, mode });
  };

  const handleClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (position?.mode === 'pinned') {
      close();
    } else if (position?.mode === 'hover') {
      setPosition(prev => ({ ...prev, mode: 'pinned' }));
    } else {
      openAs('pinned');
    }
  };

  // Только мышь: на тач-экранах браузеры шлют эмулированные pointerenter перед кликом
  const handlePointerEnter = (e) => {
    if (e.pointerType === 'mouse' && !open) openAs('hover');
  };

  const handlePointerLeave = (e) => {
    if (e.pointerType === 'mouse' && position?.mode === 'hover') close();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`info-btn ${className}`.trim()}
        onClick={handleClick}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
      >
        <Info size={14} strokeWidth={1.75} aria-hidden="true" />
      </button>
      {open && createPortal(
        <>
          {/* Прозрачный слой: нажатие мимо облачка только закрывает его и не открывает карточку под ним.
              При наведении его нет, иначе он перекроет иконку и курсор сразу «уйдёт» с неё. */}
          {position.mode === 'pinned' && (
            <div
              className="info-tooltip__backdrop"
              data-testid="info-tooltip-backdrop"
              onClick={closeFromTap}
            />
          )}
          <div
            id={tooltipId}
            role="tooltip"
            className={`info-tooltip${position.mode === 'hover' ? ' info-tooltip--hover' : ''}`}
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
              '--info-tooltip-arrow': `${position.arrow}px`,
            }}
            onClick={closeFromTap}
          >
            {children}
          </div>
        </>,
        document.body,
      )}
    </>
  );
}
