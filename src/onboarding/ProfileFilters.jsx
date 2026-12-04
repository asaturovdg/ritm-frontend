import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../data/filters.js';
import InterestPicker from './InterestPicker.jsx';
import CityPicker from './CityPicker.jsx';
import EventTypePicker from './EventTypePicker.jsx';
import FilterChips from './FilterChips.jsx';

function selectionSummary(values, allValues, allLabel) {
  if (!values.length) return 'Не выбрано';
  if (allValues && values.length === allValues.length && allValues.every(value => values.includes(value))) return allLabel;
  return values.slice(0, 2).join(', ') + (values.length > 2 ? ` и ещё ${values.length - 2}` : '');
}

function FilterSection({ id, title, summary, expanded, onToggle, children }) {
  return <section className="profile-picker-section">
    <h3 className="profile-picker-title"><button type="button" className="profile-picker-toggle" aria-expanded={expanded} aria-controls={`profile-filter-${id}`} onClick={onToggle}>
      <span><span className="profile-picker-name">{title}</span><span className="profile-picker-summary">{summary}</span></span><ChevronDown aria-hidden="true" />
    </button></h3>
    <div id={`profile-filter-${id}`} className="profile-picker-content" hidden={!expanded}>{children}</div>
  </section>;
}

export default function ProfileFilters({ filters, onChange, disabled }) {
  const [expanded, setExpanded] = useState(null);
  const section = (id, title, summary) => ({ id, title, summary, expanded: expanded === id, onToggle: () => setExpanded(current => current === id ? null : id) });
  const update = (key, values) => onChange(previous => ({ ...previous, [key]: values }));
  const toggle = (key, value) => onChange(previous => ({ ...previous, [key]: previous[key].includes(value) ? previous[key].filter(item => item !== value) : [...previous[key], value] }));
  const allTopics = CATEGORIES.every(topic => filters.categories.includes(topic));
  return <div className="profile-filter-picker">
    <FilterSection {...section('interests', 'Интересы', selectionSummary(filters.categories, CATEGORIES, 'Все направления'))}>
      <button type="button" className="rp-text-button" disabled={disabled} onClick={() => update('categories', allTopics ? [] : [...new Set([...filters.categories, ...CATEGORIES])])}>{allTopics ? 'Снять выбор со всех' : 'Выбрать все'}</button>
      <p className="rp-description">Выбирай направления или настраивай отдельные темы.</p>
      <InterestPicker selected={filters.categories} onChange={values => update('categories', values)} disabled={disabled} />
    </FilterSection>
    <FilterSection {...section('cities', 'Города и онлайн', selectionSummary(filters.cities))}><CityPicker selected={filters.cities} onToggle={value => toggle('cities', value)} disabled={disabled} /></FilterSection>
    <FilterSection {...section('types', 'Типы мероприятий', selectionSummary(filters.eventTypes, EVENT_TYPES, 'Все типы'))}><EventTypePicker selected={filters.eventTypes} onChange={values => update('eventTypes', values)} disabled={disabled} /></FilterSection>
    <FilterSection {...section('roles', 'Роль участия', selectionSummary(filters.participationTypes, PARTICIPATION_TYPES, 'Все роли'))}><p className="rp-description">Можно выбрать несколько ролей.</p><FilterChips values={PARTICIPATION_TYPES} selected={filters.participationTypes} onToggle={value => toggle('participationTypes', value)} disabled={disabled} label="Роли участия" /></FilterSection>
  </div>;
}
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
