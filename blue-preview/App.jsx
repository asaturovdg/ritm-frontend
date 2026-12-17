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
  Clock,
  ChevronRight,
  CalendarPlus,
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
const events = [
  [
    'Город как выставка',
    'Лекция',
    '18',
    '18:30',
    'Санкт-Петербург',
    'Дизайн',
    'Архитекторы и кураторы расскажут, как увидеть в привычном городском маршруте выставку под открытым небом.',
  ],
  [
    'Дизайн без границ',
    'Конференция',
    '19',
    '11:00',
    'Москва',
    'Дизайн',
    'Практики из студий и продуктовых команд покажут, как меняется дизайн на стыке технологий, культуры и бизнеса.',
  ],
  [
    'Нейросети и творчество',
    'Мастер-класс',
    '20',
    '14:00',
    'Онлайн',
    'ИИ',
    'Соберём визуальную концепцию проекта и научимся направлять генерацию от первой идеи до серии иллюстраций.',
  ],
  [
    'Как рождаются сообщества',
    'Митап',
    '21',
    '19:00',
    'Санкт-Петербург',
    'Сообщество',
    'Организаторы городских клубов поделятся опытом первых встреч и привлечения участников.',
  ],
  [
    'Открытый микрофон для стартапов',
    'Питч-сессия',
    '22',
    '18:00',
    'Москва',
    'Бизнес',
    'Пять команд представят проекты, а эксперты разберут идеи и ответят на вопросы зала.',
  ],
  [
    'Зимняя школа аналитики',
    'Воркшоп',
    '23',
    '13:00',
    'Онлайн',
    'Аналитика',
    'От исходных данных до наглядного отчёта. Разберём на практике задачи городских сервисов.',
  ],
];
const collections = [
  ['Выбор редакции', [0, 1, 3, 5]],
  ['На выходных', [1, 2]],
  ['Можно онлайн', [2, 5]],
  ['Для вдохновения', [0, 1, 2]],
  ['Новые знакомства', [3, 4]],
];
const weekdays = ['Пт', 'Сб', 'Вс', 'Пн', 'Вт', 'Ср'];
const initialFilters = {
  categories: [...INTEREST_GROUPS[0].topics, ...INTEREST_GROUPS[4].topics],
  cities: ['Санкт-Петербург', 'Онлайн'],
  eventTypes: EVENT_TYPES,
  participationTypes: ['Слушатель'],
};

function Pattern({ variant }) {
  return (
    <div aria-hidden className={'art art' + variant}>
      {Array.from({ length: 28 }, (_, i) => (
        <i key={i} style={{ '--i': i }} />
      ))}
    </div>
  );
}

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

export function App() {
  const params = new URLSearchParams(location.search);
  const [mode, setMode] = useState(['desktop', 'mobile', 'mini'].indexOf(params.get('mode')));
  const requestedPage = Number(params.get('page'));
  const [page, setPage] = useState(pages[requestedPage] ? requestedPage : 0);
  const [tab, setTab] = useState(0);
  const [filters, setFilters] = useState(initialFilters);
  const [saved, setSaved] = useState([1, 3]);
  const [date, setDate] = useState(null);
  const [query, setQuery] = useState('');
  const [online, setOnline] = useState(false);
  const [collection, setCollection] = useState(null);
  const [detail, setDetail] = useState(null);
  const [dialog, setDialog] = useState('');
  const [winter, setWinter] = useState(false);
  const [calendars, setCalendars] = useState(['Google']);
  const [requests, setRequests] = useState(['Лаборатория городской среды']);
  const [review, setReview] = useState(['Зимний фестиваль науки', 'Школа молодых кураторов']);
  const [myCollections, setMyCollections] = useState([3, 4]);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(filters);
  const [previewSelected, setPreviewSelected] = useState(false);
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
    setPreviewSelected(false);
  }
  function list(ids) {
    return (
      <div className="eventlist">
        {ids.map((id) => {
          const [title, type, day, time, city, topic] = events[id];
          return (
            <article className="event" key={id}>
              <button className="row" onClick={() => setDetail(id)}>
                <span className={'date shade' + (id % 3)}>
                  {day}
                  <small>дек</small>
                </span>
                <span className="eventcopy">
                  <small>{type}</small>
                  <strong>{title}</strong>
                  <span className="meta">
                    <span>
                      <Clock /> {time}
                    </span>
                    <span>
                      <MapPin /> {city}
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
            <strong>Декабрь</strong>
            <button aria-pressed={date === null} onClick={() => setDate(null)}>
              Все даты
            </button>
          </div>
          <div className="days">
            {events.map(([, , day], i) => (
              <button
                key={day}
                aria-pressed={date === day}
                onClick={() => setDate(date === day ? null : day)}
              >
                {weekdays[i]}
                <strong>{day}</strong>
              </button>
            ))}
          </div>
        </div>
        {list(ids.filter((id) => date === null || events[id][2] === date))}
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
          <button className="action" onClick={() => toggle(setMyCollections, collection)}>
            {myCollections.includes(collection) ? 'Убрать из моих' : 'Добавить в мои'}
          </button>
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
          {(tab ? myCollections : [0, 1, 2]).map((id) => (
            <button key={id} className={'cover shade' + (id % 3)} onClick={() => setCollection(id)}>
              <Artwork id={id} />
              <ArrowUpRight />
              <b>{collections[id][0]}</b>
              <span aria-label={collections[id][1].length + ' мероприятия'}>{collections[id][1].length}</span>
            </button>
          ))}
        </div>
        {tab === 1 && !myCollections.length && (
          <p>Открой подборку во вкладке «Для тебя» и добавь её в свои</p>
        )}
        <div className="between">
          <h2>{tab ? 'Сохранённые мероприятия' : 'Ближайшие мероприятия'}</h2>
          <button className="link" onClick={() => go(1)}>
            Все <ChevronRight />
          </button>
        </div>
        {tab ? list(saved) : agenda(events.map((_, i) => i))}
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
        <Tabs items={['Фильтры', 'Мероприятия', 'Календари']} value={tab} select={setTab} />
        {tab === 0 && <ProfileFilters filters={filters} onChange={setFilters} />}
        {tab === 1 && list(saved)}
        {tab === 2 && (
          <>
            <h2>Внешние календари</h2>
            {['Google', 'Яндекс', 'Outlook'].map((name) => (
              <div className="paper between" key={name}>
                <CalendarPlus />
                {name}
                <button className="action" onClick={() => toggle(setCalendars, name)}>
                  {calendars.includes(name) ? 'Отключить' : 'Подключить'}
                </button>
              </div>
            ))}
          </>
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
      <div className="welcome">
        <div className="between">
          <b className="brand">рИТм</b>
          <button className="link" onClick={() => go(0)}>
            Закрыть <X />
          </button>
        </div>
        {!step ? (
          <>
            <div className="intro">
              <h1>
                А куда
                <br />
                <em>пойдём?</em>
              </h1>
              <Pattern variant={0} />
            </div>
            <p>
              За новыми идеями? За полезными знакомствами?
              <br />
              Подберу мероприятия по твоим интересам
            </p>
            <button className="paper example" onClick={() => setPreviewSelected(true)}>
              <small>{events[0][1]}</small>
              <h2>{events[0][0]}</h2>18 декабря, 18:30
              <br />
              Санкт-Петербург
            </button>
            {previewSelected && <p>Открою это событие после настройки фильтров</p>}
          </>
        ) : (
          <div className="profile-filter-picker">
            <h2>{['', 'Что тебе интересно?', 'Где участвовать?', 'Какой у тебя план?'][step]}</h2>
            {step === 1 && <InterestPicker selected={draft.categories} onChange={update('categories')} />}
            {step === 2 && (
              <CityPicker selected={draft.cities} onToggle={(value) => toggle(update('cities'), value)} />
            )}
            {step === 3 && (
              <>
                <EventTypePicker selected={draft.eventTypes} onChange={update('eventTypes')} />
                <h2>Роль участия</h2>
                <ParticipationPicker
                  selected={draft.participationTypes}
                  onChange={update('participationTypes')}
                />
              </>
            )}
          </div>
        )}
        <button
          className="action"
          disabled={!ready}
          onClick={() => {
            if (step < 3) setStep(step + 1);
            else {
              setFilters(draft);
              go(1);
              if (previewSelected) setDetail(0);
            }
          }}
        >
          {
            [
              'Настроить фильтры',
              'Продолжить',
              'Продолжить',
              previewSelected ? 'Открыть событие' : 'Показать мероприятия',
            ][step]
          }{' '}
          <ArrowRight />
        </button>
        {step > 0 && (
          <button className="back" onClick={() => setStep(step - 1)}>
            <ArrowLeft /> Назад
          </button>
        )}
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
              <button className="person" onClick={() => go(2)}>
                <span>А</span>Анна
              </button>
            </aside>
          )}
          <main className="profile-subtab-panel profile-container--blue" ref={scroll}>
            <div className="content" key={page}>
              {device === 1 && page !== 5 && (
                <div className="webbar between">
                  <button className="brand" onClick={() => go(0)}>
                    рИТм
                  </button>
                  <button className="person" aria-label="Профиль" onClick={() => go(2)}>
                    <span>А</span>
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
                    events.flatMap((item, i) =>
                      item.join(' ').toLowerCase().includes(query.toLowerCase()) &&
                      (!online || item[4] === 'Онлайн')
                        ? [i]
                        : [],
                    ),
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
                className="paper modal"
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
                    <div className={'detail-art shade' + (detail % 3)}>
                      <Artwork id={detail} />
                    </div>
                    <small>
                      {event[1]} / {event[5]}
                    </small>
                    <h2>{event[0]}</h2>
                    <p>
                      <CalendarDays /> {event[2]} декабря, {event[3]}
                    </p>
                    <p>
                      <MapPin /> {event[4]}
                    </p>
                    <p>{event[6]}</p>
                    <button className="action" onClick={() => toggle(setSaved, detail)}>
                      <Bookmark />
                      {saved.includes(detail) ? 'Убрать из сохранённых' : 'Сохранить'}
                    </button>
                    <button
                      className="link"
                      onClick={() => {
                        setDetail(null);
                        setDialog('Регистрация');
                      }}
                    >
                      Регистрация <ArrowUpRight />
                    </button>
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
