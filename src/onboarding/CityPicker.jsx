import { useState } from 'react';
import { Check, Globe, Plus, Search } from 'lucide-react';
import { POPULAR_CITIES } from './model.js';
import { searchCities } from './cities.js';

export default function CityPicker({ selected, onToggle, disabled }) {
  const [query, setQuery] = useState('');
  const matches = searchCities(query);
  const online = selected.includes('Онлайн');
  const visibleCities = [...new Set([...POPULAR_CITIES, ...selected])].filter(city => city !== 'Онлайн');
  return <>
    <button type="button" className="rp-online" aria-pressed={online} onClick={() => onToggle('Онлайн')} disabled={disabled}>
      <span className="rp-online-icon"><Globe /></span><span><strong>Онлайн</strong><small>Участвовать из любого города</small></span><span className="rp-select-mark" aria-hidden="true">{online ? <Check /> : <Plus />}</span>
    </button>
    <div className="rp-section-label">Города</div>
    <div className="rp-chips" role="group" aria-label="Выбранные и основные города">
      {visibleCities.map(city => <button key={city} type="button" className="rp-chip" aria-pressed={selected.includes(city)} onClick={() => onToggle(city)} disabled={disabled}>{city}</button>)}
    </div>
    <label className="rp-city-search"><Search aria-hidden="true" /><input type="search" placeholder="Найти другой город" aria-label="Поиск города" autoComplete="off" value={query} onChange={event => setQuery(event.target.value)} disabled={disabled} /></label>
    {query.trim() && <>
      <div className="rp-city-results" role="group" aria-label="Результаты поиска городов">
        {matches.map(city => <button key={city.name} type="button" className="rp-city-result" aria-pressed={selected.includes(city.name)} onClick={() => onToggle(city.name)} disabled={disabled}>
          <span>{city.name}<small className="rp-city-region">{city.region}</small></span>{selected.includes(city.name) ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
        </button>)}
      </div>
      <p className="rp-small" role="status">{matches.length ? 'Выбери город из результатов поиска.' : 'Город не найден. Попробуй другое название.'}</p>
    </>}
  </>;
}
