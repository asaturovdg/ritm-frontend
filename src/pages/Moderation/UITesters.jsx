import { useEffect, useState } from 'react';
import { useAuth } from '../../components/AuthContext.jsx';

const API_URL = 'https://ritmevents.ru/api/v1/admin/ui-testers';

export default function UITesters() {
  const { token, userId, refreshUserData } = useAuth();
  const [testers, setTesters] = useState(null);
  const [id, setId] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetch(API_URL, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Failed to load UI testers');
        return response.json();
      })
      .then(items => { if (!controller.signal.aborted) setTesters(items); })
      .catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [token, loadAttempt]);

  async function saveTester(targetId, enabled) {
    if (saving || !token) return;
    setSaving(true);
    setSaveError('');
    try {
      const response = await fetch(`${API_URL}/${targetId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_ui_tester: enabled }),
      });
      if (response.status === 404) {
        setSaveError('Пользователь с таким ID не найден');
        return;
      }
      if (!response.ok) throw new Error('Failed to update UI tester');
      const tester = await response.json();
      setTesters(previous => {
        const remaining = previous.filter(item => item.id !== tester.id);
        return tester.is_ui_tester ? [...remaining, tester].sort((a, b) => a.id - b.id) : remaining;
      });
      if (enabled) setId('');
      if (String(targetId) === String(userId)) refreshUserData();
    } catch {
      setSaveError('Не удалось изменить доступ. Попробуй ещё раз');
    } finally {
      setSaving(false);
    }
  }

  function addTester(event) {
    event.preventDefault();
    const target = id.trim();
    if (!/^[1-9]\d*$/.test(target) || Number(target) > 2_147_483_647) {
      setSaveError('Введи корректный ID пользователя');
      return;
    }
    saveTester(Number(target), true);
  }

  return <section className="ui-testers" aria-labelledby="ui-testers-title">
    <h2 id="ui-testers-title">Тестировщики UI</h2>
    <p>Пользователи из списка получают доступ к тестовому интерфейсу и онбордингу</p>
    {loadError ? <>
      <p role="alert">Не удалось загрузить список тестировщиков</p>
      <button type="button" className="ui-testers__secondary" onClick={() => {
        setLoadError(false);
        setLoadAttempt(previous => previous + 1);
      }}>Повторить</button>
    </> : testers === null ? <p role="status">Загружаю список</p> : <>
      <form className="ui-testers__form" onSubmit={addTester}>
        <label htmlFor="ui-tester-id">Внутренний ID пользователя</label>
        <div>
          <input id="ui-tester-id" inputMode="numeric" value={id} onChange={event => {
            setId(event.target.value);
            setSaveError('');
          }} required disabled={saving} />
          <button type="submit" className="ui-testers__primary" disabled={saving}>Добавить</button>
        </div>
      </form>
      {saveError && <p role="alert">{saveError}</p>}
      {testers.length ? <ul className="ui-testers__list">
        {testers.map(tester => <li key={tester.id}>
          <div>
            <strong>ID {tester.id}</strong>
            {tester.username && <span>@{tester.username}</span>}
          </div>
          <button type="button" className="ui-testers__secondary" aria-label={`Отозвать доступ у пользователя ${tester.id}`}
            disabled={saving} onClick={() => saveTester(tester.id, false)}>Отозвать доступ</button>
        </li>)}
      </ul> : <p>Тестировщиков пока нет</p>}
    </>}
  </section>;
}
