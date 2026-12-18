import { useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, MapPin, Users } from 'lucide-react';
import SnowOrnament from './SnowOrnament.jsx';

function EventPreview({ event }) {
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
        </article>
      </div>
    </>
  );
}

function SelectionHint({ selected }) {
  return (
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
  );
}

const cardVariants = {
  stacked: { x: 4, y: 10, rotate: 3, scale: 0.96, zIndex: 1 },
  top: { x: 0, y: 0, rotate: 0, scale: 1, zIndex: 1 },
  dealt: {
    x: 78,
    y: -16,
    rotate: 14,
    scale: 0.98,
    opacity: 0,
    zIndex: 2,
    transition: { opacity: { delay: 0.12, duration: 0.18 } },
  },
};

function WelcomeEvents({ events, selectedEventId, onSelect }) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const activeIndex = index < events.length ? index : 0;
  const event = events[activeIndex];
  const canRotate = events.length > 1;
  const selected = event != null && selectedEventId === event.id;

  function handleCardTap() {
    if (!selected) {
      onSelect(event.id);
      return;
    }
    const nextIndex = (activeIndex + 1) % events.length;
    setIndex(nextIndex);
    onSelect(events[nextIndex].id);
  }

  return (
    <div className="rp-welcome-carousel">
      <div className={canRotate ? 'rp-welcome-card rp-welcome-card--stack' : 'rp-welcome-card'}>
        {reduced ? (
          <EventPreview event={event} />
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            <Motion.div
              key={event?.id ?? 'empty'}
              className="rp-welcome-card-layer"
              variants={cardVariants}
              initial={event ? 'stacked' : false}
              animate="top"
              exit={event ? 'dealt' : undefined}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            >
              <EventPreview event={event} />
            </Motion.div>
          </AnimatePresence>
        )}
        {event && (
          <button
            type="button"
            className="rp-welcome-card-tap"
            disabled={!canRotate && selected}
            aria-label={
              selected && canRotate
                ? `Следующее мероприятие. Сейчас: ${event.title}`
                : `Открыть после настройки: ${event.title}`
            }
            aria-pressed={canRotate ? undefined : selected}
            onClick={handleCardTap}
          />
        )}
      </div>
      {canRotate && (
        <p className="rp-welcome-position" aria-live="polite">
          {activeIndex + 1} из {events.length}
        </p>
      )}
      <SelectionHint selected={selected} />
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
