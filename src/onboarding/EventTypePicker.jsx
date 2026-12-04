import { Tickets } from 'lucide-react';
import { EVENT_TYPES } from '../data/filters.js';
import FilterChips from './FilterChips.jsx';

export default function EventTypePicker({ selected, onChange, disabled }) {
  const count = EVENT_TYPES.filter(type => selected.includes(type)).length;
  const allSelected = count === EVENT_TYPES.length;
  return <div className="rp-format-box">
    <div className="rp-format-heading"><Tickets aria-hidden="true" /><strong>Какие мероприятия показывать?</strong></div>
    <p>{allSelected ? 'Все типы выбраны — нажми на ненужные, чтобы убрать.' : `Выбрано типов: ${count} из ${EVENT_TYPES.length}. Нажми на тип, чтобы добавить или убрать его.`}</p>
    <button type="button" className="rp-text-button" onClick={() => onChange(allSelected ? [] : [...new Set([...selected, ...EVENT_TYPES])])} disabled={disabled}>{allSelected ? 'Снять выбор со всех' : 'Выбрать все'}</button>
    <FilterChips values={EVENT_TYPES} selected={selected} onToggle={value => onChange(selected.includes(value) ? selected.filter(type => type !== value) : [...selected, value])} disabled={disabled} label="Типы мероприятий" />
  </div>;
}
