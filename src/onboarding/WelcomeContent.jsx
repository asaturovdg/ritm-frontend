import { useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, MapPin, Users } from 'lucide-react';
import SnowOrnament from './SnowOrnament.jsx';

function EventPreview({ event, selected, onSelect }) {
  if (!event)
    return (
      <div className="onboarding-intro-benefits">
        <span>
          <CalendarDays />
          Лекции, встречи, мастер-классы
        </span>
        <span>
          <MapPin />В твоём городе и онлайн
        </span>
        <span>
          <Users />
          По твоим интересам
        </span>
      </div>
    );
  return (
    <>
      <div className="rp-welcome-events">
        <article className="rp-event" aria-label="Пример реального мероприятия">
          <p className="rp-event-kind">{event.event_type?.join(', ')}</p>
          <h2>{event.title}</h2>
          <div className="rp-event-meta">
            {event.start_date && (
              <span>
                <CalendarDays aria-hidden="true" />
                {event.start_date.split('-').reverse().join('.')}
                {event.start_time && `, ${event.start_time.slice(0, 5)}`}
              </span>
            )}
            {event.city?.length > 0 && (
              <span>
                <MapPin aria-hidden="true" />
                {event.city.join(', ')}
              </span>
            )}
            {event.participation_type?.length > 0 && (
              <span>
                <Users aria-hidden="true" />
                {event.participation_type.join(', ')}
              </span>
            )}
          </div>
          <div className="rp-event-tags">
            {event.track?.slice(0, 3).map((track) => (
              <span key={track}>{track}</span>
            ))}
          </div>
          {event.id != null && (
            <button
              type="button"
              className="rp-preview-select"
              onClick={onSelect}
              disabled={selected}
              aria-label={`Открыть после настройки: ${event.title}`}
              aria-pressed={selected}
            >
              <ArrowUpRight aria-hidden="true" />
            </button>
          )}
        </article>
      </div>
      <div className="rp-preview-hint-region" aria-live="polite">
        {selected && (
          <div className="rp-preview-hint">
            <svg viewBox="0 0 60 43" fill="none" aria-hidden="true">
              <path
                d="M58 37C45 42 21 41 17 30C13 20 24 16 31 21C39 28 27 37 16 30C8 24 9 13 16 3M5 8L16 3L17 14"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p>Открою это событие после настройки фильтров</p>
          </div>
        )}
      </div>
    </>
  );
}

const cardVariants = {
  enter: (direction) => ({ opacity: 0, x: direction * 24, scale: 0.98 }),
  active: { opacity: 1, x: 0, scale: 1 },
  exit: (direction) => ({ opacity: 0, x: direction * -16, scale: 0.98 }),
};

function WelcomeEvents({ events, selectedEventId, onSelect }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const reduced = useReducedMotion();
  const activeIndex = index < events.length ? index : 0;
  const event = events[activeIndex];

  function move(delta) {
    setDirection(delta);
    setIndex((activeIndex + delta + events.length) % events.length);
  }

  return (
    <div className="rp-welcome-carousel">
      {events.length > 1 && (
        <div className="rp-welcome-controls" role="group" aria-label="Переключить мероприятие">
          <button
            type="button"
            className="rp-icon"
            aria-label="Предыдущее мероприятие"
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            {activeIndex + 1} из {events.length}
          </span>
          <button
            type="button"
            className="rp-icon"
            aria-label="Следующее мероприятие"
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <AnimatePresence mode="wait" initial={false} custom={reduced ? 0 : direction}>
        <Motion.div
          key={event?.id ?? 'empty'}
          custom={reduced ? 0 : direction}
          variants={cardVariants}
          initial="enter"
          animate="active"
          exit="exit"
          transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          <EventPreview
            event={event}
            selected={event != null && selectedEventId === event.id}
            onSelect={() => onSelect(event.id)}
          />
        </Motion.div>
      </AnimatePresence>
    </div>
  );
}

export default function WelcomeContent({ events, selectedEventId, onSelect, headingRef, winterEnabled }) {
  return (
    <>
      {winterEnabled && <SnowOrnament />}
      <div className="rp-welcome-content">
        <div className="rp-welcome-copy">
          <p className="rp-welcome-label">Мероприятия по твоим интересам</p>
          <h1 ref={headingRef} tabIndex={-1}>
            А куда
            <br />
            <span className="rp-highlight">пойдём?</span>
          </h1>
          <p className="rp-intro">
            За новыми идеями? За полезными знакомствами?
            <br />
            Подберу мероприятия по твоим интересам
          </p>
        </div>
        <WelcomeEvents events={events} selectedEventId={selectedEventId} onSelect={onSelect} />
      </div>
    </>
  );
}
