import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { addMonths, format } from 'date-fns';
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, MapPin, Users } from 'lucide-react';
import { useAuth } from '../components/AuthContext.jsx';
import { useUserFilters } from '../components/useUserFilters.jsx';
import SnowOrnament from './SnowOrnament.jsx';
import { useWinterTheme } from '../components/winterTheme.js';
import { isUITester } from '../data/featureFlags.js';
import { useOnboardingBeta } from './context.js';
import { createDraft, hasCompleteFilters } from './model.js';
import CityPicker from './CityPicker.jsx';
import InterestPicker from './InterestPicker.jsx';
import EventTypePicker from './EventTypePicker.jsx';
import ParticipationPicker from './ParticipationPicker.jsx';
import { subscribeBackButton } from '../platform/backButton.js';

const TITLES = ['А куда пойдём?', 'Что тебе интересно?', 'Где участвовать?', 'Какой у тебя план?', 'Всё в твоём календаре'];

function useWelcomeEvent(token) {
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
  return event;
}

function EventPreview({ event, selected, onSelect }) {
  if (!event) return <div className="onboarding-intro-benefits"><span><CalendarDays />Лекции, встречи, мастер-классы</span><span><MapPin />В твоём городе и онлайн</span><span><Users />По твоим интересам</span></div>;
  return <><div className="rp-welcome-events"><article className="rp-event" aria-label="Пример реального мероприятия">
    <p className="rp-event-kind">{event.event_type?.join(', ')}</p><h2>{event.title}</h2>
    <div className="rp-event-meta">
      {event.start_date && <span><CalendarDays aria-hidden="true" />{event.start_date.split('-').reverse().join('.')}{event.start_time && `, ${event.start_time.slice(0, 5)}`}</span>}
      {event.city?.length > 0 && <span><MapPin aria-hidden="true" />{event.city.join(', ')}</span>}
      {event.participation_type?.length > 0 && <span><Users aria-hidden="true" />{event.participation_type.join(', ')}</span>}
    </div><div className="rp-event-tags">{event.track?.slice(0, 3).map(track => <span key={track}>{track}</span>)}</div>
    {event.id != null && <button type="button" className="rp-preview-select" onClick={onSelect} disabled={selected}
      aria-label={`Открыть после настройки: ${event.title}`} aria-pressed={selected}>
      <ArrowUpRight aria-hidden="true" />
    </button>}
  </article></div>
    <div className="rp-preview-hint-region" aria-live="polite">
      {selected && <div className="rp-preview-hint">
        <svg viewBox="0 0 60 43" fill="none" aria-hidden="true">
          <path d="M58 37C45 42 21 41 17 30C13 20 24 16 31 21C39 28 27 37 16 30C8 24 9 13 16 3M5 8L16 3L17 14"
            stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p>Открою это событие после настройки фильтров</p>
      </div>}
    </div>
  </>;
}

export default function OnboardingRoute() {
  const auth = useAuth();
  const location = useLocation();
  const { enabled, legacySeen } = useOnboardingBeta();
  const { filtersReady } = useUserFilters();
  if (!auth.isAuthReady || auth.isCheckingAuth || !filtersReady) return <div className="onboarding-wait" role="status">Загрузка</div>;
  if (!enabled) return <Navigate to="/profile" replace />;
  const replay = location.state?.replayOnboarding === true && isUITester(auth);
  const returnTo = ['/', '/featured', '/profile'].includes(location.state?.from) ? location.state.from : '/featured';
  if (replay && (auth.userData.onboarding_seen !== false || legacySeen)) return <Onboarding key={auth.userId} returnTo={returnTo} />;
  if (!replay && (auth.userData.onboarding_seen !== false || legacySeen)) return <Navigate to={returnTo} replace />;
  return <OnboardingAdmission key={auth.userId} replay={replay} returnTo={returnTo} />;
}

function OnboardingAdmission({ replay, returnTo }) {
  const { recordView } = useOnboardingBeta();
  const [canEnter, setCanEnter] = useState(null);

  useEffect(() => {
    if (canEnter !== null) return;
    let active = true;
    recordView()
      .then(firstView => { if (active) setCanEnter(replay || firstView); })
      .catch(() => { if (active) setCanEnter(replay); });
    return () => { active = false; };
  }, [canEnter, recordView, replay]);

  if (canEnter === null) return <div className="onboarding-wait" role="status">Загрузка</div>;
  if (!canEnter) return <Navigate to={returnTo} replace />;
  return <Onboarding returnTo={returnTo} />;
}

function Onboarding({ returnTo }) {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { filters, saveFiltersConfirmed } = useUserFilters();
  const { markComplete } = useOnboardingBeta();
  const reduced = useReducedMotion();
  const welcomeEvent = useWelcomeEvent(token);
  const { enabled: winterEnabled } = useWinterTheme();
  const [selectedEventId, setSelectedEventId] = useState(null);
  const openPreview = selectedEventId != null;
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
  const next = () => {
    if (!valid || savingRef.current || transitioningRef.current) return;
    if (step < 4) { transitioningRef.current = true; setTransitioning(true); setDirection(1); setStep(value => value + 1); return; }
    finish(openPreview ? `/events/${selectedEventId}` : '/');
  };
  const finish = async (path, state) => {
    if (savingRef.current || transitioningRef.current) return;
    savingRef.current = true; setSaving(true); setError('');
    try {
      await saveFiltersConfirmed(draft);
      if (!mountedRef.current) return;
      markComplete();
      navigate(path, { replace: true, state });
    } catch (failure) {
      if (mountedRef.current) setError(failure.message || 'Не удалось сохранить выбор — попробуй ещё раз');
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

  return <div className={`onboarding${step === 0 ? ' rp-welcome' : step === 2 ? ' onboarding--cities' : ''}`} aria-busy={saving}>
    {step === 0 && winterEnabled && <SnowOrnament />}
    <header className="rp-header">
      {step > 0 && <button type="button" className="rp-icon" aria-label="Предыдущий шаг" onClick={back} disabled={saving || transitioning}><ArrowLeft /></button>}
      <span className="rp-brand">рИТм</span>
      <button type="button" className="onboarding-close" aria-label="Закрыть онбординг" onClick={close} disabled={saving}>Закрыть</button>
    </header>
    {step > 0 && <div className="rp-progress" aria-label={`Шаг ${step} из 4`}>{[1, 2, 3, 4].map(value => <span key={value} className={value <= step ? 'rp-complete' : ''} />)}</div>}
    <div className="onboarding-body" ref={bodyRef}>
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <Motion.section key={step} id={`rp-screen-${step}`} className="rp-screen" custom={direction} variants={variants} initial="initial" animate="enter" exit="exit" transition={{ duration: reduced ? 0 : 0.22, ease: [0.25, 0.46, 0.45, 0.94] }} onAnimationComplete={state => { if (state === 'enter') { transitioningRef.current = false; setTransitioning(false); bodyRef.current?.scrollTo?.(0, 0); headingRef.current?.focus({ preventScroll: true }); } }}>
          {step === 0 ? <>
            <p className="rp-welcome-label">Мероприятия по твоим интересам</p>
            <h1 ref={headingRef} tabIndex={-1}>А куда<br /><span className="rp-highlight">пойдём?</span></h1>
            <p className="rp-intro">
              За новыми идеями? За полезными знакомствами?<br />
              Подберу мероприятия по твоим интересам
            </p>
            <EventPreview event={welcomeEvent} selected={openPreview && selectedEventId === welcomeEvent?.id}
              onSelect={() => setSelectedEventId(welcomeEvent.id)} />
          </> : <>
            {step !== 2 && <span className="rp-kicker">{['', 'Интересы', '', 'Форматы', 'Последний штрих'][step]}</span>}
            <h1 ref={headingRef} tabIndex={-1}>{TITLES[step]}</h1>
            <p className="rp-description">{['', 'Выбери одно или несколько направлений', 'Выбери города или «Онлайн»', 'Нажимай на карточки, чтобы добавить или убрать форматы и роли', 'Подключи Google или Яндекс Календарь — сохранённые события будут появляться там сами'][step]}</p>
            {step === 1 && <InterestPicker selected={draft.categories} onChange={values => setDraft(previous => ({ ...previous, categories: values }))} disabled={saving} />}
            {step === 2 && <CityPicker selected={draft.cities} onToggle={value => toggle('cities', value)} disabled={saving} quickCityLimit={6} />}
            {step === 3 && <>
              <h2 className="rp-section-label">Форматы мероприятий</h2>
              <EventTypePicker selected={draft.eventTypes} onChange={values => setDraft(previous => ({ ...previous, eventTypes: values }))} disabled={saving} />
              <h2 className="rp-section-label">Как хочешь участвовать?</h2>
              <ParticipationPicker selected={draft.participationTypes} onChange={values => setDraft(previous => ({ ...previous, participationTypes: values }))} disabled={saving} />
            </>}
            {step === 4 && <button type="button" className="rp-online" onClick={() => finish('/profile', { tab: 'myCalendars' })} disabled={saving || transitioning}>
              <span className="rp-online-icon"><CalendarDays aria-hidden="true" /></span>
              <span><strong>Подключить календарь</strong><small>Это можно сделать и позже в профиле</small></span>
              <ArrowRight aria-hidden="true" />
            </button>}
          </>}
        </Motion.section>
      </AnimatePresence>
    </div>
    <footer id="rp-footer">
      {error && <p className="onboarding-error" role="alert">{error}</p>}
      {!valid && <p id="rp-validation" className="rp-small">{step === 1 ? 'Выбери хотя бы одно направление' : step === 2 ? 'Выбери город или «Онлайн»' : 'Выбери хотя бы один тип мероприятия и роль'}</p>}
      <button type="button" className="rp-cta" onClick={next} disabled={!valid || saving || transitioning}><span>{saving ? 'Сохраняю выбор' : ['Настроить фильтры', 'Продолжить', 'Продолжить', 'Продолжить', openPreview ? 'Открыть событие' : 'Показать мероприятия'][step]}</span><ArrowRight aria-hidden="true" /></button>
      {step > 0 && <p className="rp-footer-note">Все настройки можно изменить в профиле</p>}
    </footer>
  </div>;
}
