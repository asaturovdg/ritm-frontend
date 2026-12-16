import { useState } from 'react';
import { Snowflake } from 'lucide-react';
import { useSavedEvents } from '../SavedEventsContext.jsx';
import { useWinterTheme } from '../winterTheme.js';
import './BookmarkButton.css';

export default function BookmarkButton({ event, className = '' }) {
  const { isSaved, isPending, saveEvent, unsaveEvent } = useSavedEvents();
  const { enabled: winterEnabled } = useWinterTheme();
  const [showSnow, setShowSnow] = useState(false);

  const eventId = event?.id;
  const saved = isSaved(eventId);
  const pending = isPending(eventId);

  const handleClick = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (saved) {
      unsaveEvent(eventId);
      setShowSnow(false);
      return;
    }

    if (await saveEvent(event) && winterEnabled && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShowSnow(true);
    }
  };

  return (
    <div className={`bookmark-wrapper ${className}`} onClick={(e) => e.stopPropagation()}>
      <button
        className={`save-calendar-btn ${saved ? 'save-calendar-btn--saved' : ''}`}
        onClick={handleClick}
        disabled={pending}
      >
        {saved ? '✓ В календаре' : '+ В календарь'}
        {winterEnabled && showSnow && <span className="bookmark-snow-burst" aria-hidden="true"
          onAnimationEnd={event => {
            if (event.target === event.currentTarget) setShowSnow(false);
          }}>
          <Snowflake size={12} />
          <Snowflake size={16} />
          <Snowflake size={10} />
        </span>}
      </button>
    </div>
  );
}
