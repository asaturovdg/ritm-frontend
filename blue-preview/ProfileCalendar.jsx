import React, { useState } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, format, startOfMonth } from 'date-fns';
import { ru } from 'date-fns/locale';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatEventDate, formatLocation } from './events.js';

const providers = [
  ['google', 'Google Календарь'],
  ['yandex', 'Яндекс Календарь'],
];
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function eventsOnDate(events, day) {
  return events.filter(
    ({ startDate, endDate }) => startDate && startDate <= day && (endDate ?? startDate) >= day,
  );
}

function monthName(month) {
  return format(month, 'LLLL yyyy', { locale: ru });
}

export function ProfileCalendar({ events, connectedProviders, syncAvailable, eventsAvailable, openEvent }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const firstDate = events
    .map((event) => event.startDate)
    .filter(Boolean)
    .sort()
    .find((date) => date >= today);
  const [month, setMonth] = useState(() =>
    startOfMonth(firstDate ? new Date(firstDate + 'T12:00:00') : new Date()),
  );
  const [selected, setSelected] = useState(null);
  const days = eachDayOfInterval({ start: month, end: endOfMonth(month) });
  const startOffset = (month.getDay() + 6) % 7;
  const firstDay = format(month, 'yyyy-MM-dd');
  const lastDay = format(days.at(-1), 'yyyy-MM-dd');
  const visibleEvents = selected
    ? eventsOnDate(events, selected)
    : events.filter(({ startDate, endDate }) =>
        startDate
          ? startDate <= lastDay && (endDate ?? startDate) >= firstDay
          : today >= firstDay && today <= lastDay,
      );
  visibleEvents.sort((a, b) => (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999'));

  function changeMonth(delta) {
    setMonth((current) => addMonths(current, delta));
    setSelected(null);
  }

  return (
    <div className="profile-calendar">
      <section className="calendar-month" aria-label="Календарь мероприятий">
        <div className="between">
          <h2 aria-live="polite">{monthName(month)}</h2>
          <div className="calendar-month-nav">
            <button
              type="button"
              className="icon"
              aria-label="Предыдущий месяц"
              onClick={() => changeMonth(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              className="icon"
              aria-label="Следующий месяц"
              onClick={() => changeMonth(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="calendar-month-grid" role="group" aria-label="Дни месяца">
          {weekdays.map((day) => (
            <span className="calendar-weekday" key={day}>
              {day}
            </span>
          ))}
          {Array.from({ length: startOffset }, (_, index) => (
            <span key={index} aria-hidden="true" />
          ))}
          {days.map((date) => {
            const day = format(date, 'yyyy-MM-dd');
            const hasEvents = eventsOnDate(events, day).length > 0;
            return (
              <button
                type="button"
                key={day}
                className={hasEvents ? 'calendar-day has-events' : 'calendar-day'}
                aria-label={format(date, 'd MMMM', { locale: ru }) + (hasEvents ? ', есть мероприятия' : '')}
                aria-current={day === today ? 'date' : undefined}
                aria-pressed={selected === day}
                onClick={() => setSelected(selected === day ? null : day)}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
      </section>

      <section className="calendar-schedule" aria-label="Мероприятия в календаре">
        <div className="between">
          <h2>
            {selected
              ? format(new Date(selected + 'T12:00:00'), 'd MMMM', { locale: ru })
              : 'Мероприятия месяца'}
          </h2>
          {selected && (
            <button className="link" onClick={() => setSelected(null)}>
              Весь месяц
            </button>
          )}
        </div>
        {!eventsAvailable && <p className="calendar-empty">Не удалось загрузить мероприятия из календаря.</p>}
        {eventsAvailable && !visibleEvents.length && (
          <p className="calendar-empty">
            {selected
              ? 'В этот день нет запланированных мероприятий'
              : 'В этом месяце пока ничего не запланировано'}
          </p>
        )}
        {visibleEvents.map((event) => {
          const synced = providers.filter(
            ([id]) => syncAvailable && connectedProviders?.includes(id) && event.syncedProviders.includes(id),
          );
          return (
            <article key={event.id} className="calendar-schedule-card">
              <button type="button" onClick={() => openEvent(event.id)}>
                <span className="calendar-event-meta">
                  {formatEventDate(event)}
                  {event.time && `, ${event.time}`}
                </span>
                <strong>{event.title}</strong>
                <span className="calendar-event-meta">{formatLocation(event)}</span>
              </button>
              {synced.length > 0 && (
                <small className="calendar-sync">
                  Синхронизировано: {synced.map(([, title]) => title).join(', ')}
                </small>
              )}
            </article>
          );
        })}
      </section>

      <details className="calendar-external">
        <summary>
          <CalendarDays aria-hidden="true" />
          <span>Внешние календари</span>
          <small>
            {connectedProviders == null
              ? 'Статус недоступен'
              : `Подключено ${connectedProviders.length} из ${providers.length}`}
          </small>
          <ChevronDown aria-hidden="true" />
        </summary>
        <ul>
          {providers.map(([id, title]) => (
            <li key={id}>
              <strong>{title}</strong>
              <span>
                {connectedProviders == null
                  ? 'Неизвестно'
                  : connectedProviders.includes(id)
                    ? 'Подключён'
                    : 'Не подключён'}
              </span>
            </li>
          ))}
        </ul>
        {connectedProviders?.length > 0 && !syncAvailable && <p>Статус синхронизации недоступен.</p>}
        <a href="https://app.ritmevents.ru/profile" target="_blank" rel="noreferrer">
          Управлять подключениями в рИТме
        </a>
      </details>
    </div>
  );
}
