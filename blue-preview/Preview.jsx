import React, { useEffect, useState } from 'react';
import { useAuth } from '../src/components/AuthContext.jsx';
import { App } from './App.jsx';
import { api, loadCatalog } from './catalog.js';

export function Preview() {
  const { token, userId, userData, isCheckingAuth } = useAuth();
  const [login, setLogin] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    if (!token || userId == null) return;
    const controller = new AbortController();
    loadCatalog(token, userId, controller.signal)
      .then(setCatalog)
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Не удалось загрузить каталог рИТма. Попробуйте обновить страницу.');
      });
    return () => controller.abort();
  }, [token, userId]);

  async function signIn(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(api + '/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      if ([400, 401, 403, 404].includes(response.status)) {
        setError('Код не принят. Получите новый код у бота.');
        return;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const tokens = await response.json();
      localStorage.setItem('access_token', tokens.access_token);
      localStorage.setItem('refresh_token', tokens.refresh_token);
      location.reload();
    } catch {
      setError('Не удалось связаться с API рИТма.');
    } finally {
      setSubmitting(false);
    }
  }

  function signOut() {
    for (const key of ['access_token', 'refresh_token', 'user_id']) localStorage.removeItem(key);
    location.reload();
  }

  if (isCheckingAuth || (token && !catalog) || login) {
    return (
      <main className="preview-login">
        {error && <p role="alert">{error}</p>}
        {isCheckingAuth || (token && !catalog) ? (
          <>
            {!error && <p role="status">Загружаем каталог рИТма</p>}
            {error && (
              <button className="action" onClick={signOut}>
                Выйти
              </button>
            )}
          </>
        ) : (
          <form onSubmit={signIn}>
            <h1>Вход в рИТм</h1>
            <p>
              Отправьте /login боту{' '}
              <a href="https://t.me/ritmevents_bot" target="_blank" rel="noreferrer">
                @ritmevents_bot
              </a>{' '}
              и введите полученный код.
            </p>
            <label>
              Код входа
              <input
                value={code}
                onChange={(event) => setCode(event.target.value)}
                autoComplete="one-time-code"
                maxLength={6}
                required
              />
            </label>
            <button type="submit" className="action" disabled={submitting}>
              Войти
            </button>
            <button
              type="button"
              className="action"
              onClick={() => {
                setLogin(false);
                setError('');
              }}
            >
              Назад
            </button>
          </form>
        )}
      </main>
    );
  }
  return (
    <App userData={userData} catalog={catalog} accountAction={catalog ? signOut : () => setLogin(true)} />
  );
}
