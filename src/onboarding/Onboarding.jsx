import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { addMonths, format } from 'date-fns';
import { ArrowLeft, ArrowRight, Brain, CalendarDays, Check, Code, Compass, Headphones, MapPin, MessagesSquare, PartyPopper, PenTool, Plus, Rocket, Tickets, Users, X } from 'lucide-react';
import { useAuth } from '../components/AuthContext.jsx';
import { useUserFilters } from '../components/useUserFilters.jsx';
import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../data/filters.js';
import { useOnboardingBeta } from './context.js';
import { createDraft, getGroupState, hasCompleteFilters, INTEREST_GROUPS, toggleInterestGroup } from './model.js';
import CityPicker from './CityPicker.jsx';
import { subscribeBackButton } from '../platform/backButton.js';

const GROUP_ICONS = { code: Code, brain: Brain, rocket: Rocket, compass: Compass, pen: PenTool, messages: MessagesSquare };
const TITLES = ['А куда пойдём?', 'Что тебе интересно?', 'Где искать мероприятия?', 'Какой у тебя план?'];

function TopicChips({ values, selected, onToggle, disabled, label, showSelectionMark = false }) {
  return <div className="rp-chips" role="group" aria-label={label}>{values.map(value => <button key={value} type="button" className={`rp-chip${showSelectionMark ? ' rp-type-chip' : ''}`} aria-pressed={selected.includes(value)} onClick={() => onToggle(value)} disabled={disabled}>
    {showSelectionMark && <span className="rp-type-checkbox" aria-hidden="true">{selected.includes(value) && <Check />}</span>}{value}
  </button>)}</div>;
}

function EventPreview({ token }) {
  const [event, setEvent] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const now = new Date();
    const today = format(now, 'yyyy-MM-dd');
    const periodEnd = format(addMonths(now, 3), 'yyyy-MM-dd');
    const query = new URLSearchParams({ city: 'Санкт-Петербург', date_from: today, date_to: periodEnd, limit: '1', sort: 'importance' });
    fetch(`https://ritmevents.ru/api/v1/events?${query}`, {
      headers: { Authorization: `Bearer ${token}` }, signal: controller.signal,
    }).then(response => response.ok ? response.json() : null)
      .then(data => { if (!controller.signal.aborted) setEvent(data?.items?.[0] ?? null); })
      .catch(() => { /* Welcome still works when the preview cannot load. */ });
    return () => controller.abort();
  }, [token]);

  if (!event) return <div className="onboarding-intro-benefits"><span><CalendarDays />Лекции, встречи, мастер-классы</span><span><MapPin />В твоём городе и онлайн</span><span><Users />По твоим интересам</span></div>;
  return <div className="rp-welcome-events"><article className="rp-event" aria-label="Пример реального мероприятия">
    <p className="rp-event-kind">{event.event_type?.join(', ')}</p><h2>{event.title}</h2>
    <div className="rp-event-meta">
      {event.start_date && <span><CalendarDays aria-hidden="true" />{event.start_date.split('-').reverse().join('.')}{event.start_time && `, ${event.start_time.slice(0, 5)}`}</span>}
      {event.city?.length > 0 && <span><MapPin aria-hidden="true" />{event.city.join(', ')}</span>}
      {event.participation_type?.length > 0 && <span><Users aria-hidden="true" />{event.participation_type.join(', ')}</span>}
    </div><div className="rp-event-tags">{event.track?.slice(0, 3).map(track => <span key={track}>{track}</span>)}</div>
  </article></div>;
}

export default function OnboardingRoute() {
  const auth = useAuth();
  const { enabled } = useOnboardingBeta();
  const { filtersReady } = useUserFilters();
  if (!auth.isAuthReady || auth.isCheckingAuth || !filtersReady) return <div className="onboarding-wait" role="status">Загрузка…</div>;
  if (!enabled) return <Navigate to="/profile" replace />;
  return <Onboarding key={auth.userId} />;
}

function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = useAuth();
  const { filters, saveFiltersConfirmed } = useUserFilters();
  const { markComplete } = useOnboardingBeta();
  const reduced = useReducedMotion();
  const [draft, setDraft] = useState(() => createDraft(filters));
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [saving, setSaving] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState('');
  const savingRef = useRef(false);
  const transitioningRef = useRef(false);
  const bodyRef = useRef(null);
  const headingRef = useRef(null);
  const mountedRef = useRef(true);
  const returnTo = ['/', '/featured', '/profile'].includes(location.state?.from) ? location.state.from : '/featured';
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; }; }, []);

  const close = useCallback(() => { if (!savingRef.current) navigate(returnTo, { replace: true }); }, [navigate, returnTo]);
  const back = useCallback(() => {
    if (savingRef.current || transitioningRef.current) return;
    if (step === 0) close();
    else { transitioningRef.current = true; setTransitioning(true); setDirection(-1); setStep(value => value - 1); setError(''); }
  }, [step, close]);

  useEffect(() => {
    const sdk = window.Telegram?.WebApp || window.WebApp;
    if (!sdk?.BackButton) return;
    return subscribeBackButton(sdk, () => {
      // An exiting route remains mounted until AnimatePresence finishes.
      if (window.location.pathname === '/onboarding') back();
    });
  }, [back]);

  const toggle = (key, value) => {
    if (savingRef.current) return;
    setError('');
    setDraft(previous => ({ ...previous, [key]: previous[key].includes(value) ? previous[key].filter(item => item !== value) : [...previous[key], value] }));
  };

  const valid = step === 0 || (step === 1 ? draft.categories.length > 0 : step === 2 ? draft.cities.length > 0 : hasCompleteFilters(draft));
  const next = async () => {
    if (!valid || savingRef.current || transitioningRef.current) return;
    if (step < 3) { transitioningRef.current = true; setTransitioning(true); setDirection(1); setStep(value => value + 1); return; }
    savingRef.current = true; setSaving(true); setError('');
    try {
      await saveFiltersConfirmed(draft);
      if (!mountedRef.current) return;
      markComplete();
      navigate('/', { replace: true });
    } catch (failure) {
      if (mountedRef.current) setError(failure.message || 'Не удалось сохранить выбор. Попробуй ещё раз.');
    } finally {
      savingRef.current = false;
      if (mountedRef.current) setSaving(false);
    }
  };

  const variants = {
    initial: dir => ({ opacity: 0, x: reduced ? 0 : dir * 24 }),
    enter: { opacity: 1, x: 0 },
    exit: dir => ({ opacity: 0, x: reduced ? 0 : dir * -24 }),
  };

  return <div className={`onboarding${step === 0 ? ' rp-welcome' : ''}`} aria-busy={saving}>
    <header className="rp-header">
      {step > 0 && <button type="button" className="rp-icon" aria-label="Предыдущий шаг" onClick={back} disabled={saving || transitioning}><ArrowLeft /></button>}
      <span className="rp-brand">рИТм</span>
      <button type="button" className="rp-icon onboarding-close" aria-label="Закрыть онбординг" onClick={close} disabled={saving}><X /></button>
    </header>
    {step > 0 && <div className="rp-progress" aria-label={`Шаг ${step} из 3`}>{[1, 2, 3].map(value => <span key={value} className={value <= step ? 'rp-complete' : ''} />)}</div>}
    <div className="onboarding-body" ref={bodyRef}>
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <Motion.section key={step} id={`rp-screen-${step}`} className="rp-screen" custom={direction} variants={variants} initial="initial" animate="enter" exit="exit" transition={{ duration: reduced ? 0 : 0.22, ease: [0.25, 0.46, 0.45, 0.94] }} onAnimationComplete={state => { if (state === 'enter') { transitioningRef.current = false; setTransitioning(false); bodyRef.current?.scrollTo?.(0, 0); headingRef.current?.focus({ preventScroll: true }); } }}>
          {step === 0 ? <>
            <p className="rp-welcome-label">Мероприятия по твоим интересам</p>
            <h1 ref={headingRef} tabIndex={-1}>А куда<br /><span className="rp-highlight">пойдём?</span></h1>
            <p className="rp-intro">За новыми идеями.<br />За полезными знакомствами.</p>
            <EventPreview token={token} />
            <p className="rp-welcome-copy">Расскажи, что тебе интересно.<br />Подберу мероприятия по твоим интересам.</p>
          </> : <>
            <span className="rp-kicker">{['', 'Интересы', 'Города и онлайн', 'Последний штрих'][step]}</span>
            <h1 ref={headingRef} tabIndex={-1}>{TITLES[step]}</h1>
            <p className="rp-description">{['', 'Выбери одно или несколько направлений.', 'Выбери один или несколько городов. Для удалённого участия добавь «Онлайн».', 'Послушать, познакомиться, узнать новое? Начнём с этого.'][step]}</p>
            {step === 1 && <>
              <div className="rp-groups" role="group" aria-label="Направления интересов">{INTEREST_GROUPS.map(group => {
                const Icon = GROUP_ICONS[group.icon]; const selected = getGroupState(draft.categories, group.id);
                return <Motion.button type="button" key={group.id} className="rp-group" aria-pressed={selected} whileTap={reduced ? undefined : { scale: 0.97 }} onClick={() => setDraft(previous => ({ ...previous, categories: toggleInterestGroup(previous.categories, group.id) }))}>
                  <span className="rp-group-icon"><Icon /></span><strong>{group.title}</strong><small>{selected === 'mixed' ? 'Выбрана часть тем' : group.note}</small><span className="rp-select-mark" aria-hidden="true">{selected ? <Check /> : <Plus />}</span>
                </Motion.button>;
              })}</div>
              <details className="rp-details"><summary>Хочу выбрать отдельные темы</summary><p className="rp-small rp-detail-hint">Направление выбирает сразу несколько тем. Здесь можно уточнить каждую.</p><TopicChips values={CATEGORIES} selected={draft.categories} onToggle={value => toggle('categories', value)} label="Отдельные темы" /></details>
            </>}
            {step === 2 && <CityPicker selected={draft.cities} onToggle={value => toggle('cities', value)} disabled={saving} />}
            {step === 3 && <>
              <button type="button" className="rp-listener" aria-pressed={draft.participationTypes.includes('Слушатель')} onClick={() => toggle('participationTypes', 'Слушатель')} disabled={saving}>
                <span className="rp-listener-icon"><Headphones /></span><span><strong>Буду слушателем</strong><small>Приходить, узнавать и общаться</small></span><span className="rp-select-mark" aria-hidden="true">{draft.participationTypes.includes('Слушатель') ? <Check /> : <Plus />}</span>
              </button>
              <details className="rp-details"><summary>У меня другая роль</summary><TopicChips values={PARTICIPATION_TYPES} selected={draft.participationTypes} onToggle={value => toggle('participationTypes', value)} disabled={saving} label="Роли участия" /></details>
              <div className="rp-format-box"><div className="rp-format-heading"><Tickets /><strong>Какие мероприятия показывать?</strong></div><p>{draft.eventTypes.length === EVENT_TYPES.length ? 'Все типы выбраны — нажми на ненужные, чтобы убрать.' : `Выбрано типов: ${draft.eventTypes.length} из ${EVENT_TYPES.length}. Нажми на тип, чтобы добавить или убрать его.`}</p>
                <button type="button" className="rp-text-button" onClick={() => setDraft(previous => ({ ...previous, eventTypes: previous.eventTypes.length === EVENT_TYPES.length ? [] : [...EVENT_TYPES] }))} disabled={saving}>{draft.eventTypes.length === EVENT_TYPES.length ? 'Снять выбор со всех' : 'Выбрать все'}</button><TopicChips values={EVENT_TYPES} selected={draft.eventTypes} onToggle={value => toggle('eventTypes', value)} disabled={saving} label="Типы мероприятий" showSelectionMark />
              </div><div className="rp-almost"><PartyPopper /><span>Всё, можно искать интересное.</span></div>
            </>}
          </>}
        </Motion.section>
      </AnimatePresence>
    </div>
    <footer id="rp-footer">
      {error && <p className="onboarding-error" role="alert">{error}</p>}
      {!valid && <p id="rp-validation" className="rp-small">{step === 1 ? 'Выбери хотя бы одно направление.' : step === 2 ? 'Выбери город или «Онлайн».' : 'Выбери хотя бы один тип мероприятия и роль.'}</p>}
      <button type="button" className="rp-cta" onClick={next} disabled={!valid || saving || transitioning}><span>{saving ? 'Сохраняю выбор…' : ['Подобрать мероприятия', 'Продолжить', 'Продолжить', 'Показать мероприятия'][step]}</span><ArrowRight aria-hidden="true" /></button>
      {step > 0 && <p className="rp-footer-note">Все настройки можно изменить в профиле</p>}
    </footer>
  </div>;
}
