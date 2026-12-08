import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext.jsx';
import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES, isUnrestricted } from '../data/filters.js';

const API_URL = 'https://ritmevents.ru/api/v1';
const FILTERS_KEY = 'user_filters_session';
const FILTERS_OWNER_KEY = 'user_filters_session_user';

const parseField = (v) =>
  v ? v.split(',').map(s => s.trim()).filter(s => s && s !== 'string') : [];

// Пустой раздел на сервере = «без ограничений», поэтому показываем его как «выбрано всё».
// Город остаётся выбором пользователя и не подставляется.
const parseFieldOrAll = (v, allValues) => {
  const values = parseField(v);
  return values.length ? values : [...allValues];
};

export const parseFiltersFromUserData = (userData) => ({
  cities: parseField(userData.city),
  categories: parseFieldOrAll(userData.track, CATEGORIES),
  eventTypes: parseFieldOrAll(userData.preferred_event_types, EVENT_TYPES),
  participationTypes: parseFieldOrAll(userData.preferred_participation_types, PARTICIPATION_TYPES),
});

// «Выбрано всё» и «ничего» уходят на сервер пустой строкой: для бэкенда это «без ограничений»,
// и полный список направлений не упирается в лимит поля (256 символов).
export const serializeSection = (values, allValues) =>
  isUnrestricted(values, allValues) ? '' : values.join(',');

const toRequestBody = (filters) => JSON.stringify({
  city: filters.cities.join(','),
  track: serializeSection(filters.categories, CATEGORIES),
  preferred_event_types: serializeSection(filters.eventTypes, EVENT_TYPES),
  preferred_participation_types: serializeSection(filters.participationTypes, PARTICIPATION_TYPES),
});

// Пустой раздел сохранён на сервере как «всё» — так и показываем. Город не трогаем.
const withEmptySectionsAsAll = (filters) => ({
  ...filters,
  categories: filters.categories.length ? filters.categories : [...CATEGORIES],
  eventTypes: filters.eventTypes.length ? filters.eventTypes : [...EVENT_TYPES],
  participationTypes: filters.participationTypes.length ? filters.participationTypes : [...PARTICIPATION_TYPES],
});

const EMPTY_FILTERS = { cities: [], categories: [], eventTypes: [], participationTypes: [] };

const getSessionFilters = userId => {
  try {
    if (userId == null || sessionStorage.getItem(FILTERS_OWNER_KEY) !== String(userId)) return null;
    const stored = JSON.parse(sessionStorage.getItem(FILTERS_KEY));
    return Object.keys(EMPTY_FILTERS).every(key => Array.isArray(stored?.[key]) && stored[key].every(value => typeof value === 'string')) ? stored : null;
  } catch { return null; }
};

const FiltersContext = createContext(null);

export function FiltersProvider({ children }) {
  const { token, userId, userData, refreshUserData } = useAuth();
  const [filters, setFiltersState] = useState(() => getSessionFilters(userId) || EMPTY_FILTERS);
  const [isSaving, setIsSaving] = useState(false);
  const [autoSaveFailed, setAutoSaveFailed] = useState(false);
  const [initializedFor, setInitializedFor] = useState(null);

  const initializedRef = useRef(null);
  // Always-current values for use inside async callbacks / setTimeout
  const filtersRef = useRef(filters);
  const saveTimerRef = useRef(null);
  const lastPatchRef = useRef(null);
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  // patchRef points to the latest closure so setTimeout never captures stale token/userId
  const patchRef = useRef(null);

  patchRef.current = useCallback(async (filtersToSave, { refresh = true, keepalive = false } = {}) => {
    if (!token || !userId) return false;
    try {
      const res = await fetch(`${API_URL}/users/${userId}/filters`, {
        method: 'PATCH',
        ...(keepalive && { keepalive: true }),
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: toRequestBody(filtersToSave),
      });
      if (res.ok) {
        if (refresh && userId === userIdRef.current) await refreshUserData();
        return true;
      } else {
        console.error('Ошибка сохранения фильтров на сервер:', res.status, await res.text().catch(() => ''));
      }
    } catch (err) {
      console.error('Ошибка сохранения фильтров:', err);
    }
    return false;
  }, [token, userId, refreshUserData]);

  const queuePatch = useCallback((snapshot, options) => {
    const owner = userIdRef.current;
    const send = () => owner === userIdRef.current ? patchRef.current(snapshot, options) : Promise.resolve(false);
    const request = lastPatchRef.current ? lastPatchRef.current.then(send) : send();
    lastPatchRef.current = request;
    void request.finally(() => {
      if (lastPatchRef.current === request) lastPatchRef.current = null;
    });
    return request;
  }, []);

  const autosave = useCallback((keepalive = false) => {
    const owner = userIdRef.current;
    const snapshot = filtersRef.current;
    setAutoSaveFailed(false);
    void queuePatch(snapshot, { keepalive }).then(saved => {
      // Сравниваем то, что уходит на сервер: «пусто» и «всё» — один и тот же выбор.
      if (owner === userIdRef.current && toRequestBody(snapshot) === toRequestBody(filtersRef.current)) setAutoSaveFailed(!saved);
    });
  }, [queuePatch]);

  // Wait for this account's server data; never hydrate from another user's cache.
  useEffect(() => {
    if (!userData || userId == null || initializedRef.current === userId) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = null;
    setAutoSaveFailed(false);
    initializedRef.current = userId;
    // Снятый в этой сессии выбор переживает перезагрузку как есть: «всё» подставим, когда уйдёт с вкладки.
    const initial = getSessionFilters(userId) || parseFiltersFromUserData(userData);
    filtersRef.current = initial;
    setFiltersState(initial);
    setInitializedFor(userId);
    try {
      sessionStorage.setItem(FILTERS_KEY, JSON.stringify(initial));
      sessionStorage.setItem(FILTERS_OWNER_KEY, String(userId));
    } catch { /* Server filters remain available when storage is disabled. */ }
  }, [userData, userId]);

  // Publish immediately so a navigation in the same turn can flush the latest choice.
  const setFilters = useCallback((valueOrUpdater) => {
    const next = typeof valueOrUpdater === 'function' ? valueOrUpdater(filtersRef.current) : valueOrUpdater;
    filtersRef.current = next;
    setFiltersState(next);
    try { sessionStorage.setItem(FILTERS_KEY, JSON.stringify(next)); } catch { /* Continue saving without session storage. */ }
    clearTimeout(saveTimerRef.current);
    setAutoSaveFailed(false);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      autosave();
    }, 800);
  }, [autosave]);

  // PATCH не нужен: «пусто» и «всё» уходят на сервер одним и тем же телом.
  const showEmptySectionsAsAll = useCallback(() => {
    // До загрузки фильтров этого пользователя заполнять нечего: иначе в сессию попадёт заглушка.
    if (initializedRef.current == null || initializedRef.current !== userIdRef.current) return;
    const next = withEmptySectionsAsAll(filtersRef.current);
    filtersRef.current = next;
    setFiltersState(next);
    try { sessionStorage.setItem(FILTERS_KEY, JSON.stringify(next)); } catch { /* State is enough without session storage. */ }
  }, []);

  // Explicit save: cancels debounce and PATCHes immediately
  const saveFilters = useCallback(async (filtersToSave) => {
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = null;
    filtersRef.current = filtersToSave;
    sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filtersToSave));
    setFiltersState(filtersToSave);
    setIsSaving(true);
    try {
      await queuePatch(filtersToSave);
    } finally {
      setIsSaving(false);
    }
  }, [queuePatch]);

  // Onboarding keeps a local draft; publish it only after the API confirms it.
  const saveFiltersConfirmed = useCallback(async (filtersToSave) => {
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = null;
    const savingFor = userIdRef.current;
    setIsSaving(true);
    try {
      const saved = await queuePatch(filtersToSave, { refresh: false });
      if (!saved || savingFor !== userIdRef.current) {
        throw new Error('Не удалось сохранить выбор — попробуй ещё раз');
      }
      filtersRef.current = filtersToSave;
      try { sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filtersToSave)); } catch { /* API remains the source of truth. */ }
      setFiltersState(filtersToSave);
      setAutoSaveFailed(false);
    } finally {
      setIsSaving(false);
    }
  }, [queuePatch]);

  // Flush: fires any pending debounced PATCH immediately (call on component unmount)
  const flushPendingSave = useCallback((keepalive = false) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      autosave(keepalive);
    }
  }, [autosave]);

  // Save on app close — fires pending PATCH before the browser unloads
  useEffect(() => {
    const handle = () => flushPendingSave(true);
    window.addEventListener('beforeunload', handle);
    return () => window.removeEventListener('beforeunload', handle);
  }, [flushPendingSave]);

  return (
    <FiltersContext.Provider value={{ filters, filtersReady: userId != null && initializedFor === userId, setFilters, saveFilters, saveFiltersConfirmed, showEmptySectionsAsAll, flushPendingSave, autoSaveFailed, retryAutoSave: autosave, isSaving }}>
      {children}
    </FiltersContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useFilters must be used within FiltersProvider');
  return ctx;
}
