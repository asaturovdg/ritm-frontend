import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext.jsx';

const API_URL = 'https://ritmevents.ru/api/v1';
const FILTERS_KEY = 'user_filters_session';
const FILTERS_OWNER_KEY = 'user_filters_session_user';

const parseField = (v) =>
  v ? v.split(',').map(s => s.trim()).filter(s => s && s !== 'string') : [];

export const parseFiltersFromUserData = (userData) => ({
  cities: parseField(userData.city),
  categories: parseField(userData.track),
  eventTypes: parseField(userData.preferred_event_types),
  participationTypes: parseField(userData.preferred_participation_types),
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
  const [initializedFor, setInitializedFor] = useState(null);

  const initializedRef = useRef(null);
  // Always-current values for use inside async callbacks / setTimeout
  const filtersRef = useRef(filters);
  const saveTimerRef = useRef(null);
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  // patchRef points to the latest closure so setTimeout never captures stale token/userId
  const patchRef = useRef(null);

  patchRef.current = useCallback(async (filtersToSave, { refresh = true } = {}) => {
    if (!token || !userId) return false;
    try {
      const res = await fetch(`${API_URL}/users/${userId}/filters`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: filtersToSave.cities.join(','),
          track: filtersToSave.categories.join(','),
          preferred_event_types: filtersToSave.eventTypes.join(','),
          preferred_participation_types: filtersToSave.participationTypes.join(','),
        }),
      });
      if (res.ok) {
        if (refresh) await refreshUserData();
        return true;
      } else {
        console.error('Ошибка сохранения фильтров на сервер:', res.status, await res.text().catch(() => ''));
      }
    } catch (err) {
      console.error('Ошибка сохранения фильтров:', err);
    }
    return false;
  }, [token, userId, refreshUserData]);

  // Wait for this account's server data; never hydrate from another user's cache.
  useEffect(() => {
    if (!userData || userId == null || initializedRef.current === userId) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = null;
    initializedRef.current = userId;
    const initial = getSessionFilters(userId) || parseFiltersFromUserData(userData);
    filtersRef.current = initial;
    setFiltersState(initial);
    setInitializedFor(userId);
    try {
      sessionStorage.setItem(FILTERS_KEY, JSON.stringify(initial));
      sessionStorage.setItem(FILTERS_OWNER_KEY, String(userId));
    } catch { /* Server filters remain available when storage is disabled. */ }
  }, [userData, userId]);

  // setFilters: writes sessionStorage synchronously inside the state updater,
  // then schedules a debounced PATCH. The timer lives here in the context and
  // is never cancelled by component navigation — only by the next filter change.
  const setFilters = useCallback((valueOrUpdater) => {
    setFiltersState(prev => {
      const next = typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : valueOrUpdater;
      filtersRef.current = next;
      sessionStorage.setItem(FILTERS_KEY, JSON.stringify(next));
      return next;
    });
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => patchRef.current(filtersRef.current), 800);
  }, []);

  // Explicit save: cancels debounce and PATCHes immediately
  const saveFilters = useCallback(async (filtersToSave) => {
    clearTimeout(saveTimerRef.current);
    filtersRef.current = filtersToSave;
    sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filtersToSave));
    setFiltersState(filtersToSave);
    setIsSaving(true);
    try {
      await patchRef.current(filtersToSave);
    } finally {
      setIsSaving(false);
    }
  }, []);

  // Onboarding keeps a local draft; publish it only after the API confirms it.
  const saveFiltersConfirmed = useCallback(async (filtersToSave) => {
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = null;
    const savingFor = userIdRef.current;
    setIsSaving(true);
    try {
      const saved = await patchRef.current(filtersToSave, { refresh: false });
      if (!saved || savingFor !== userIdRef.current) {
        throw new Error('Не удалось сохранить выбор — попробуй ещё раз');
      }
      filtersRef.current = filtersToSave;
      try { sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filtersToSave)); } catch { /* API remains the source of truth. */ }
      setFiltersState(filtersToSave);
    } finally {
      setIsSaving(false);
    }
  }, []);

  // Flush: fires any pending debounced PATCH immediately (call on component unmount)
  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      patchRef.current(filtersRef.current);
    }
  }, []);

  // Save on app close — fires pending PATCH before the browser unloads
  useEffect(() => {
    const handle = () => {
      if (saveTimerRef.current) {
        patchRef.current(filtersRef.current);
      }
    };
    window.addEventListener('beforeunload', handle);
    return () => window.removeEventListener('beforeunload', handle);
  }, []);

  return (
    <FiltersContext.Provider value={{ filters, filtersReady: userId != null && initializedFor === userId, setFilters, saveFilters, saveFiltersConfirmed, flushPendingSave, isSaving }}>
      {children}
    </FiltersContext.Provider>
  );
}

export function useFilters() {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useFilters must be used within FiltersProvider');
  return ctx;
}
