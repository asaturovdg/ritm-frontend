import { useState } from 'react';
import { Globe, Search } from 'lucide-react';
import { POPULAR_CITIES } from './model.js';
import { searchCities } from './cities.js';

export default function CityPicker({ selected, onToggle, disabled, quickCityLimit = POPULAR_CITIES.length }) {
  const [query, setQuery] = useState('');
  const matches = searchCities(query);
  const online = selected.includes('Онлайн');
  const selectedCities = selected.filter(city => city !== 'Онлайн');
  const quickCities = POPULAR_CITIES.slice(0, quickCityLimit).filter(city => !selected.includes(city));
  const searching = Boolean(query.trim());

  function focusSearch(event) {
    if (window.matchMedia?.('(pointer: coarse)').matches) {
      event.currentTarget.parentElement?.scrollIntoView?.({ block: 'start' });
    }
  }

  return <>
    <button type="button" className="rp-online" aria-pressed={online} onClick={() => onToggle('Онлайн')} disabled={disabled}>
      <span className="rp-online-icon"><Globe aria-hidden="true" /></span><span><strong>Онлайн</strong><small>Участвовать из любого города</small></span>
    </button>
    <label className="rp-city-search">
      <Search aria-hidden="true" />
      <input type="search" placeholder="Найти город" aria-label="Поиск города" autoComplete="off"
        value={query} onChange={event => setQuery(event.target.value)} onFocus={focusSearch} disabled={disabled} />
    </label>
    {searching && (matches.length ? <div className="rp-city-results" role="group" aria-label="Результаты поиска городов">
      {matches.map(city => <button key={city.name} type="button" className="rp-city-result" aria-pressed={selected.includes(city.name)} onClick={() => onToggle(city.name)} disabled={disabled}>
        <span>{city.name}{city.region !== city.name && <small className="rp-city-region">{city.region}</small>}</span>
        <span className="rp-city-action">{selected.includes(city.name) ? 'Выбран' : 'Выбрать'}</span>
      </button>)}
    </div> : <p className="rp-small" role="status">Город не найден. Попробуй другое название</p>)}
    {selectedCities.length > 0 && <div className="rp-city-options">
      <p className="rp-city-label">Мои города</p>
      <div className="rp-chips" role="group" aria-label="Выбранные города">
        {selectedCities.map(city => <button key={city} type="button" className="rp-chip" aria-pressed="true" onClick={() => onToggle(city)} disabled={disabled}>{city}</button>)}
      </div>
    </div>}
    {!searching && quickCities.length > 0 && <div className="rp-city-options">
      <p className="rp-city-label">Быстрый выбор</p>
      <div className="rp-chips" role="group" aria-label="Города для быстрого выбора">
        {quickCities.map(city => <button key={city} type="button" className="rp-chip" aria-pressed="false" onClick={() => onToggle(city)} disabled={disabled}>{city}</button>)}
      </div>
    </div>}
  </>;
}
