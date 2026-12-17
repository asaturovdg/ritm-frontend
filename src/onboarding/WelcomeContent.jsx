import { useId } from 'react';
import { ArrowUpRight, CalendarDays, MapPin, Users } from 'lucide-react';
import WinterCardMark from '../components/WinterCardMark.jsx';

const flakes = [
  [10, 23, 0.42, 12],
  [32, 63, 0.57, 34],
  [46, 10, 0.31, 16],
  [58, 89, 0.41, 5],
  [73, 43, 0.48, 28],
  [94, 72, 0.29, 22],
  [113, 15, 0.55, 16],
  [121, 55, 0.32, 45],
  [137, 87, 0.59, 9],
  [157, 36, 0.44, 40],
  [177, 69, 0.34, 28],
  [190, 10, 0.35, 18],
  [204, 48, 0.6, 21],
  [219, 92, 0.37, 42],
  [232, 24, 0.45, 37],
  [250, 69, 0.5, 17],
  [270, 44, 0.31, 4],
  [277, 95, 0.33, 54],
  [293, 13, 0.52, 12],
  [306, 68, 0.64, 32],
  [325, 29, 0.39, 49],
  [340, 92, 0.45, 30],
  [355, 54, 0.49, 7],
  [370, 14, 0.32, 48],
  [382, 77, 0.44, 21],
];
const spark = 'M0 -6Q.8 -.8 6 0Q.8 .8 0 6Q-.8 .8 -6 0Q-.8 -.8 0 -6Z';

function SnowOrnament() {
  const id = useId();
  const flakeId = id + '-flake';
  const tileId = id + '-tile';
  const upperId = id + '-upper';
  const lowerId = id + '-lower';

  return (
    <div className="rp-welcome-snow" aria-hidden="true">
      <svg className="rp-welcome-snow-track" focusable="false">
        <defs>
          <g id={flakeId} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <path
                key={angle}
                transform={`rotate(${angle})`}
                d="M0 0V-21M0-12l-5-5m5 5 5-5M0-6l-3.5-3.5M0-6l3.5-3.5"
              />
            ))}
          </g>
          <g id={tileId}>
            {flakes.map(([x, y, size, angle]) => (
              <use
                key={x}
                href={`#${flakeId}`}
                transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}
              />
            ))}
            <g fill="currentColor" opacity=".58">
              <path d={spark} transform="translate(118 86) scale(.5)" />
              <path d={spark} transform="translate(260 38) scale(.5)" />
              <path d={spark} transform="translate(332 64) scale(.4)" />
            </g>
          </g>
          <pattern
            id={upperId}
            width="390"
            height="112"
            patternUnits="userSpaceOnUse"
            patternTransform="translate(-128 0)"
          >
            <use href={`#${tileId}`} />
          </pattern>
          <pattern id={lowerId} y="112" width="390" height="112" patternUnits="userSpaceOnUse">
            <use href={`#${tileId}`} />
          </pattern>
        </defs>
        <rect width="100%" height="112" fill={`url(#${upperId})`} />
        <rect y="112" width="100%" height="112" fill={`url(#${lowerId})`} />
      </svg>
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
