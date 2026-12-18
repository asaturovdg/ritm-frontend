import React, { useState, useRef, useEffect } from 'react';

import {
  Monitor,
  Smartphone,
  Send,
  Sparkles,
  CalendarDays,
  UserRound,
  FilePlus2,
  ShieldCheck,
  ArrowUpRight,
  ArrowLeft,
  Bookmark,
  MapPin,
  Search,
  Settings,
  X,
  ChevronRight,
  SlidersHorizontal,
  Check,
  ArrowRight,
  Snowflake,
  Globe,
  Plus,
} from 'lucide-react';
import ProfileFilters from '../src/onboarding/ProfileFilters.jsx';
import InterestPicker from '../src/onboarding/InterestPicker.jsx';
import CityPicker from '../src/onboarding/CityPicker.jsx';
import ParticipationPicker from '../src/onboarding/ParticipationPicker.jsx';
import EventTypePicker from '../src/onboarding/EventTypePicker.jsx';
import { INTEREST_GROUPS } from '../src/onboarding/model.js';
import { EVENT_TYPES } from '../src/data/filters.js';
import '../src/onboarding/fonts.css';
import '../src/onboarding/Onboarding.css';
import '../src/pages/Profile/BlueProfile.css';
import Artwork from './Artwork.jsx';
import { ProfileCalendar } from './ProfileCalendar.jsx';
import WelcomeContent from '../src/onboarding/WelcomeContent.jsx';
import { ProfileUserBadge } from '../src/pages/Profile/ProfileUserBadge.jsx';
import { events as sampleEvents, formatEventDate, formatLocation } from './events.js';
import './style.css';

const pages = [
  ['Подборки', Sparkles],
  ['Мероприятия', CalendarDays],
  ['Профиль', UserRound],
  ['Заявки', FilePlus2],
  ['Модерация', ShieldCheck],
  ['Онбординг', ArrowUpRight],
];
const modes = [
  ['Десктоп', Monitor],
  ['Мобильный', Smartphone],
  ['Мини-апп', Send],
];
const sampleCollections = [
  ['В Санкт-Петербурге', [0, 1, 2]],
  ['Дизайн и редактура', [3, 4]],
  ['Можно онлайн', [3, 4]],
];
const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', timeZone: 'UTC' });
const initialFilters = {
  categories: [...INTEREST_GROUPS[0].topics, ...INTEREST_GROUPS[4].topics],
  cities: ['Санкт-Петербург', 'Онлайн'],
  eventTypes: EVENT_TYPES,
  participationTypes: ['Слушатель'],
};

function Tabs({ items, value, select }) {
  return (
    <div className="tabs">
      {items.map((label, i) => (
        <button key={label} aria-pressed={i === value} onClick={() => select(i)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function App({ catalog, accountAction, userData }) {
  const events = catalog?.events ?? sampleEvents;
  const collections = catalog?.collections ?? sampleCollections;
  const eventIds = catalog?.eventIds ?? sampleEvents.map((_, i) => i);
  const welcomeIds = catalog?.welcomeIds ?? [2, 0, 1];
  const recommendedIds = catalog?.recommendedIds ?? [0, 1, 2];
  const calendarDates = [...new Set(eventIds.map((id) => events[id].startDate).filter(Boolean))].slice(0, 5);
  const params = new URLSearchParams(location.search);
  const [mode, setMode] = useState(['desktop', 'mobile', 'mini'].indexOf(params.get('mode')));
  const requestedPage = Number(params.get('page'));
  const [page, setPage] = useState(pages[requestedPage] ? requestedPage : 0);
  const [tab, setTab] = useState(requestedPage === 2 && params.get('tab') === 'calendar' ? 1 : 0);
  const [filters, setFilters] = useState(initialFilters);
  const [saved, setSaved] = useState(catalog?.savedIds ?? [1, 3]);
  const [date, setDate] = useState(null);
  const [query, setQuery] = useState('');
  const [online, setOnline] = useState(false);
  const [collection, setCollection] = useState(null);
  const [detail, setDetail] = useState(null);
  const [dialog, setDialog] = useState('');
  const [winter, setWinter] = useState(false);
  const [requests, setRequests] = useState(['Лаборатория городской среды']);
  const [review, setReview] = useState(['Зимний фестиваль науки', 'Школа молодых кураторов']);
  const [myCollections, setMyCollections] = useState(catalog?.personalIds ?? [1]);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(filters);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const previewSelected = selectedEventId !== null;
  const [narrow, setNarrow] = useState(innerWidth < 850);
  const scroll = useRef(null);
  const device = mode === -1 ? Number(narrow) : mode;
  const toggle = (setter, value) =>
    setter((old) => (old.includes(value) ? old.filter((x) => x !== value) : [...old, value]));
  useEffect(() => {
    const resize = () => setNarrow(innerWidth < 850);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
    const url = new URL(location.href);
    url.searchParams.set('page', page);
    if (page === 2 && tab === 1) url.searchParams.set('tab', 'calendar');
    else url.searchParams.delete('tab');
    if (mode >= 0) url.searchParams.set('mode', ['desktop', 'mobile', 'mini'][mode]);
    history.replaceState(null, '', url);
  }, [page, tab, collection, step, mode]);
  function go(next) {
    setPage(next);
    setTab(0);
    setDetail(null);
    setCollection(null);
    setDialog('');
    setDate(null);
    setQuery('');
    setOnline(false);
    setStep(0);
    setDraft(filters);
    setSelectedEventId(null);
  }
  function list(ids) {
    return (
      <div className="eventlist">
        {ids.map((id) => {
          const event = events[id];
          const { title, type, startDate, topic } = event;
          return (
            <article className="event" key={id}>
              <button className="row" onClick={() => setDetail(id)}>
                <span className={'date shade' + (id % 3)}>
                  {startDate ? Number(startDate.slice(-2)) : '—'}
                  {startDate && (
                    <small>
                      {new Intl.DateTimeFormat('ru-RU', { month: 'short', timeZone: 'UTC' })
                        .format(new Date(startDate))
                        .replace('.', '')}
                    </small>
                  )}
                </span>
                <span className="eventcopy">
                  <small>{type}</small>
                  <strong>{title}</strong>
                  <span className="meta">
                    <span>
                      {formatEventDate(event)}
                      {event.time && `, ${event.time}`}
                    </span>
                    <span>
                      <MapPin /> {formatLocation(event)}
                    </span>
                  </span>
                </span>
                <span className="tag">{topic}</span>
              </button>
              <button
                className="icon"
                aria-label={'Сохранить ' + title}
                aria-pressed={saved.includes(id)}
                onClick={() => toggle(setSaved, id)}
              >
                <Bookmark fill={saved.includes(id) ? 'currentColor' : 'none'} />
              </button>
            </article>
          );
        })}
        {!ids.length && <p>Пока нет мероприятий</p>}
      </div>
    );
  }
  function agenda(ids) {
    return (
      <div className="agenda">
        <div className="week">
          <div className="between">
            <strong>Даты</strong>
            <button aria-pressed={date === null} onClick={() => setDate(null)}>
              Все даты
            </button>
          </div>
          <div className="days">
            {calendarDates.map((day) => (
              <button
                key={day}
                aria-pressed={date === day}
                onClick={() => setDate(date === day ? null : day)}
              >
                {weekday.format(new Date(day))}
                <strong>
                  {new Intl.DateTimeFormat('ru-RU', {
                    day: 'numeric',
                    month: 'numeric',
                    timeZone: 'UTC',
                  }).format(new Date(day))}
                </strong>
              </button>
            ))}
          </div>
        </div>
        {list(ids.filter((id) => date === null || events[id].startDate === date))}
      </div>
    );
  }
  function picks() {
    if (collection !== null)
      return (
        <>
          <button className="back" onClick={() => setCollection(null)}>
            <ArrowLeft />
            Подборки
          </button>
          <h1>{collections[collection][0]}</h1>
          {list(collections[collection][1])}
          {!catalog && (
            <button className="action" onClick={() => toggle(setMyCollections, collection)}>
              {myCollections.includes(collection) ? 'Убрать из моих' : 'Добавить в мои'}
            </button>
          )}
        </>
      );
    return (
      <>
        <div className="between">
          <h1>Подборки</h1>
          <button className="link find" aria-label="Найти мероприятие" onClick={() => go(1)}>
            <Search />
            <span>Найти мероприятие</span>
          </button>
        </div>
        <Tabs items={['Для тебя', 'Мои подборки']} value={tab} select={setTab} />
        <div className="covers">
          {(tab ? myCollections : recommendedIds).map((id) => (
            <button key={id} className={'cover shade' + (id % 3)} onClick={() => setCollection(id)}>
              <Artwork id={id} />
              <ArrowUpRight />
              <b>{collections[id][0]}</b>
              <span aria-label={collections[id][1].length + ' мероприятия'}>{collections[id][1].length}</span>
            </button>
          ))}
        </div>
        {tab === 1 && !myCollections.length && <p>Пока нет своих подборок</p>}
        {!tab && !recommendedIds.length && <p>Пока нет рекомендаций</p>}
        <div className="between">
          <h2>{tab ? 'Сохранённые мероприятия' : 'Ближайшие мероприятия'}</h2>
          <button className="link" onClick={() => go(1)}>
            Все <ChevronRight />
          </button>
        </div>
        {tab ? list(saved) : agenda(eventIds)}
      </>
    );
  }
  function profile() {
    return (
      <>
        <div className="between">
          <h1>Профиль</h1>
          <button className="link" onClick={() => setDialog('Настройки')}>
            <Settings /> Настройки
          </button>
        </div>
        <Tabs items={['Фильтры', 'Календарь']} value={tab} select={setTab} />
        {tab === 0 && <ProfileFilters filters={filters} onChange={setFilters} />}
        {tab === 1 && (
          <ProfileCalendar
            events={saved.map((id) => ({
              ...events[id],
              id,
              syncedProviders: catalog ? (catalog.syncedProviders.get(id) ?? []) : id === 1 ? ['google'] : [],
            }))}
            connectedProviders={catalog ? catalog.connectedProviders : ['google']}
            syncAvailable={catalog?.syncAvailable ?? true}
            eventsAvailable={catalog?.calendarEventsAvailable ?? true}
            openEvent={setDetail}
          />
        )}
      </>
    );
  }
  function submissions() {
    return (
      <>
        <h1>Заявки</h1>
        <Tabs items={['Предложить мероприятие', 'Мои заявки']} value={tab} select={setTab} />
        {tab ? (
          requests.map((name, i) => (
            <div className="paper between" key={i}>
              <strong>{name}</strong>
              <small>На проверке</small>
            </div>
          ))
        ) : (
          <form
            className="paper"
            onSubmit={(e) => {
              e.preventDefault();
              setRequests([e.target.elements.title.value, ...requests]);
              setTab(1);
            }}
          >
            <label>
              Название мероприятия
              <input required name="title" placeholder="Например, Летняя школа дизайна" />
            </label>
            <label>
              Сайт мероприятия
              <input required type="url" placeholder="https://" />
            </label>
            <label>
              Дата
              <input required type="date" />
            </label>
            <label>
              Место проведения
              <input required placeholder="Город или Онлайн" />
            </label>
            <button className="action">
              Отправить на проверку <ArrowRight />
            </button>
          </form>
        )}
      </>
    );
  }
  function onboarding() {
    const update = (key) => (values) =>
      setDraft((previous) => ({
        ...previous,
        [key]: typeof values === 'function' ? values(previous[key]) : values,
      }));
    const ready = [
      true,
      draft.categories.length,
      draft.cities.length,
      draft.eventTypes.length && draft.participationTypes.length,
    ][step];
    return (
      <div
        className={`onboarding preview-onboarding ${step === 0 ? 'rp-welcome' : step === 2 ? 'onboarding--cities' : ''}`}
      >
        <header className="rp-header">
          {step > 0 && (
            <button className="rp-icon" aria-label="Предыдущий шаг" onClick={() => setStep(step - 1)}>
              <ArrowLeft />
            </button>
          )}
          <span className="rp-brand">рИТм</span>
          <button className="onboarding-close" onClick={() => go(0)}>
            Закрыть
          </button>
        </header>
        {step > 0 && (
          <div className="rp-progress" aria-label={`Шаг ${step} из 4`}>
            {[1, 2, 3, 4].map((value) => (
              <span key={value} className={value <= step ? 'rp-complete' : ''} />
            ))}
          </div>
        )}
        <div className="onboarding-body" key={step}>
          <section className="rp-screen" id={`rp-screen-${step}`}>
            {step === 0 ? (
              <WelcomeContent
                events={welcomeIds.map((id) => {
                  const event = events[id];
                  return {
                    id,
                    title: event.title,
                    event_type: event.type ? [event.type] : [],
                    start_date: event.startDate,
                    start_time: event.time,
                    city: [formatLocation(event)].filter(Boolean),
                    participation_type: event.participation,
                    track: event.topic ? event.topic.split(', ') : [],
                  };
                })}
                selectedEventId={selectedEventId}
                onSelect={setSelectedEventId}
                winterEnabled
              />
            ) : (
              <>
                {step !== 2 && (
                  <span className="rp-kicker">
                    {['', 'Интересы', '', 'Форматы', 'Последний штрих'][step]}
                  </span>
                )}
                <h1>
                  {
                    [
                      '',
                      'Что тебе интересно?',
                      'Где участвовать?',
                      'Какой у тебя план?',
                      'Всё в твоём календаре',
                    ][step]
                  }
                </h1>
                <p className="rp-description">
                  {
                    [
                      '',
                      'Выбери одно или несколько направлений',
                      'Выбери города или «Онлайн»',
                      'Нажимай на карточки, чтобы добавить или убрать форматы и роли',
                      'Подключи Google или Яндекс Календарь — сохранённые события будут появляться там сами',
                    ][step]
                  }
                </p>
                {step === 1 && <InterestPicker selected={draft.categories} onChange={update('categories')} />}
                {step === 2 && (
                  <CityPicker
                    selected={draft.cities}
                    onToggle={(value) => toggle(update('cities'), value)}
                    quickCityLimit={6}
                  />
                )}
                {step === 3 && (
                  <>
                    <h2 className="rp-section-label">Форматы мероприятий</h2>
                    <EventTypePicker selected={draft.eventTypes} onChange={update('eventTypes')} />
                    <h2 className="rp-section-label">Как хочешь участвовать?</h2>
                    <ParticipationPicker
                      selected={draft.participationTypes}
                      onChange={update('participationTypes')}
                    />
                  </>
                )}
                {step === 4 && (
                  <button
                    className="rp-online"
                    onClick={() => {
                      setFilters(draft);
                      go(2);
                      setTab(1);
                    }}
                  >
                    <span className="rp-online-icon">
                      <CalendarDays />
                    </span>
                    <span>
                      <strong>Подключить календарь</strong>
                      <small>Это можно сделать и позже в профиле</small>
                    </span>
                    <ArrowRight />
                  </button>
                )}
              </>
            )}
            <div className="rp-step-actions">
              <button
                type="button"
                className="rp-cta"
                disabled={step < 4 && !ready}
                onClick={() => {
                  if (step < 4) setStep(step + 1);
                  else {
                    setFilters(draft);
                    go(1);
                    if (previewSelected) setDetail(selectedEventId);
                  }
                }}
              >
                <span>
                  {step === 0
                    ? 'Настроить фильтры'
                    : step < 4
                      ? 'Продолжить'
                      : previewSelected
                        ? 'Открыть событие'
                        : 'Показать мероприятия'}
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
              {step > 0 && <p className="rp-footer-note">Все настройки можно изменить в профиле</p>}
            </div>
          </section>
        </div>
      </div>
    );
  }
  const event = events[detail];
  useEffect(() => {
    function closeOverlay(e) {
      if (e.key === 'Escape') {
        setDetail(null);
        setDialog('');
      }
    }
    window.addEventListener('keydown', closeOverlay);
    return () => window.removeEventListener('keydown', closeOverlay);
  }, []);
  return (
    <div className={'stage mode' + device}>
      <header className="tools">
        <span>
          рИТм <small>Макет</small>
        </span>
        <div>
          {modes.map(([label, Icon], i) => (
            <button
              key={label}
              title={label}
              aria-label={label}
              aria-pressed={device === i}
              onClick={() => setMode(i)}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <button className="catalog-account" onClick={accountAction}>
          {catalog ? 'Выйти' : 'Войти в рИТм'}
        </button>
        <select aria-label="Экран" value={page} onChange={(e) => go(+e.target.value)}>
          {pages.map(([label], i) => (
            <option key={label} value={i}>
              {label}
            </option>
          ))}
        </select>
      </header>
      <div className="canvas">
        <div className="shell app-container--blue-profile">
          {device === 2 && (
            <div className="mini">
              <button aria-label="К подборкам" onClick={() => go(0)}>
                <ArrowLeft />
              </button>
              рИТм <small>мини-приложение</small>
              <button aria-label="Настройки" onClick={() => setDialog('Настройки')}>
                <Settings />
              </button>
            </div>
          )}
          {page !== 5 && (
            <aside>
              <b className="brand">рИТм</b>
              <nav>
                {pages.slice(0, 5).map(([label, Icon], i) => (
                  <button key={label} aria-current={page === i ? 'page' : undefined} onClick={() => go(i)}>
                    <Icon />
                    {label}
                  </button>
                ))}
              </nav>
              <button className="person" aria-label="Профиль" onClick={() => go(2)}>
                <ProfileUserBadge userData={userData} />
              </button>
            </aside>
          )}
          <main className="profile-subtab-panel profile-container--blue" ref={scroll}>
            <div className={page === 5 ? 'content onboarding-content' : 'content'} key={page}>
              {device === 1 && page !== 5 && (
                <div className="webbar between">
                  <button className="brand" onClick={() => go(0)}>
                    рИТм
                  </button>
                  <button className="person" aria-label="Профиль" onClick={() => go(2)}>
                    <ProfileUserBadge userData={userData} />
                  </button>
                </div>
              )}
              {page === 0 && picks()}
              {page === 1 && (
                <>
                  <div className="between">
                    <h1>Мероприятия</h1>
                    <button className="link" onClick={() => go(2)}>
                      <SlidersHorizontal />
                      Фильтры
                    </button>
                  </div>
                  <div className="search">
                    <Search />
                    <input
                      type="search"
                      aria-label="Поиск мероприятий"
                      placeholder="Поиск мероприятий"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    <button aria-pressed={online} onClick={() => setOnline(!online)}>
                      <Globe /> Онлайн
                    </button>
                  </div>
                  {agenda(
                    eventIds.filter((id) => {
                      const item = events[id];
                      const searchableText = Object.values(item)
                        .filter((value) => typeof value === 'string')
                        .join(' ')
                        .toLowerCase();
                      return searchableText.includes(query.trim().toLowerCase()) && (!online || item.online);
                    }),
                  )}
                </>
              )}
              {page === 2 && profile()}
              {page === 3 && submissions()}
              {page === 4 && (
                <>
                  <h1>Модерация</h1>
                  <Tabs items={['Очередь', 'Тестировщики UI']} value={tab} select={setTab} />
                  {tab ? (
                    <Testers />
                  ) : review.length ? (
                    review.map((name) => (
                      <div className="paper" key={name}>
                        <small>Новая заявка</small>
                        <h2>{name}</h2>
                        <button className="action" onClick={() => toggle(setReview, name)}>
                          Одобрить <Check />
                        </button>{' '}
                        <button onClick={() => toggle(setReview, name)}>Отклонить</button>
                      </div>
                    ))
                  ) : (
                    <p>Все заявки проверены</p>
                  )}
                </>
              )}
              {page === 5 && onboarding()}
            </div>
          </main>
          {winter && (
            <div className="winter">
              {Array.from({ length: 10 }, (_, i) => (
                <Snowflake key={i} style={{ left: i * 10 + '%', animationDelay: -i * 1.7 + 's' }} />
              ))}
            </div>
          )}
          {(event || dialog) && (
            <div
              className="overlay"
              onClick={() => {
                setDetail(null);
                setDialog('');
              }}
            >
              <section
                className={event ? 'paper modal event-detail' : 'paper modal'}
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className="icon close"
                  aria-label="Закрыть"
                  onClick={() => {
                    setDetail(null);
                    setDialog('');
                  }}
                >
                  <X />
                </button>
                {event ? (
                  <>
                    <small>{[event.type, event.topic].filter(Boolean).join(' / ')}</small>
                    <h2>{event.title}</h2>
                    <p>
                      <CalendarDays /> {formatEventDate(event)}
                      {event.time && `, ${event.time}`}
                    </p>
                    <p>
                      <MapPin /> {formatLocation(event)}
                    </p>
                    {event.description && <p className="event-description">{event.description}</p>}
                    <button className="action" onClick={() => toggle(setSaved, detail)}>
                      <Bookmark />
                      {saved.includes(detail) ? 'Убрать из сохранённых' : 'Сохранить'}
                    </button>
                    {event.url && (
                      <a className="link" href={event.url} target="_blank" rel="noopener noreferrer">
                        Сайт мероприятия <ArrowUpRight />
                      </a>
                    )}
                  </>
                ) : (
                  <>
                    <h2>{dialog}</h2>
                    {dialog === 'Настройки' ? (
                      <>
                        <label>
                          Зимняя тема
                          <input type="checkbox" checked={winter} onChange={() => setWinter(!winter)} />
                        </label>
                        <button className="action" onClick={() => go(5)}>
                          Пройти онбординг заново
                        </button>
                      </>
                    ) : (
                      <p>В приложении здесь откроется сайт организатора</p>
                    )}
                  </>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Testers() {
  const [tab, setTab] = useState(1);
  const [lists, setLists] = useState([['88', '147'], []]);
  function update(ids) {
    setLists(lists.map((list, i) => (tab === i ? ids : list)));
  }
  return (
    <>
      <Tabs items={['Общий UI', 'Синий профиль']} value={tab} select={setTab} />
      <form
        className="paper"
        onSubmit={(e) => {
          e.preventDefault();
          update([...new Set([...lists[tab], e.target.elements.id.value])]);
          e.target.reset();
        }}
      >
        <label>
          Внутренний ID пользователя
          <input name="id" required type="number" min="1" />
        </label>
        <button className="action">
          <Plus />
          Добавить
        </button>
        {lists[tab].map((id) => (
          <p className="between" key={id}>
            ID {id}
            <button type="button" onClick={() => update(lists[tab].filter((item) => item !== id))}>
              Отозвать доступ
            </button>
          </p>
        ))}
      </form>
    </>
  );
}
