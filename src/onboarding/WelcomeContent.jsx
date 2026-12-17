import { ArrowUpRight, CalendarDays, MapPin, Snowflake, Users } from 'lucide-react';
import WinterCardMark from '../components/WinterCardMark.jsx';

const snowColumns = [2, 8, 15, 23, 30, 37, 45, 54, 61, 69, 76, 84, 91, 98];

function SnowOrnament() {
  return (
    <div className="rp-welcome-snow" aria-hidden="true">
      <div className="rp-welcome-snow-track">
        {[0, 1].map((tile) => (
          <div className="rp-welcome-snow-tile" key={tile}>
            {snowColumns.flatMap((column, i) =>
              [0, 1, 2, 3].map((row) => (
                <Snowflake
                  key={row + '-' + column}
                  style={{
                    left: `${column}%`,
                    top: `${row * 24 + ((i * 13 + row * 7) % 17)}%`,
                    width: `${7 + ((i + row * 2) % 6)}px`,
                    height: `${7 + ((i + row * 2) % 6)}px`,
                  }}
                />
              )),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function EventPreview({ event, selected, onSelect, winterEnabled }) {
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
          <p className="rp-event-kind">
            {event.event_type?.join(', ')}
            {winterEnabled && <WinterCardMark />}
          </p>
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

export default function WelcomeContent({ event, selected, onSelect, headingRef, winterEnabled }) {
  return (
    <>
      {winterEnabled && <SnowOrnament />}
      <div className="rp-welcome-content">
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
        <EventPreview event={event} selected={selected} onSelect={onSelect} winterEnabled={winterEnabled} />
      </div>
    </>
  );
}
