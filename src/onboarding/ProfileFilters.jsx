import { useRef, useState } from 'react';
import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../data/filters.js';
import InterestPicker from './InterestPicker.jsx';
import CityPicker from './CityPicker.jsx';
import EventTypePicker from './EventTypePicker.jsx';
import FilterChips from './FilterChips.jsx';

const FILTER_TABS = [
  { id: 'interests', label: 'Интересы' },
  { id: 'cities', label: 'Место' },
  { id: 'types', label: 'Форматы' },
  { id: 'roles', label: 'Роль' },
];

function selectionSummary(values, allValues, allLabel) {
  if (!values.length) return 'Пока ничего не выбрано';
  if (allValues && values.length === allValues.length && allValues.every(value => values.includes(value))) return allLabel;
  return 'Выбрано: ' + values.slice(0, 2).join(', ') + (values.length > 2 ? ` и ещё ${values.length - 2}` : '');
}

function FilterPanel({ id, active, summary, children }) {
  return <section id={`profile-filter-${id}`} className="profile-picker-panel" role="tabpanel" aria-labelledby={`profile-tab-${id}`} hidden={active !== id}>
    <p className="profile-picker-current" aria-live="polite">{summary}</p>
    {children}
  </section>;
}

export default function ProfileFilters({ filters, onChange, disabled }) {
  const [active, setActive] = useState('interests');
  const tabRefs = useRef([]);
  const handleTabKey = (event, index) => {
    let target;
    if (event.key === 'ArrowRight') target = (index + 1) % FILTER_TABS.length;
    else if (event.key === 'ArrowLeft') target = (index + FILTER_TABS.length - 1) % FILTER_TABS.length;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = FILTER_TABS.length - 1;
    else return;
    event.preventDefault();
    setActive(FILTER_TABS[target].id);
    tabRefs.current[target]?.focus();
  };
  const update = (key, values) => onChange(previous => ({ ...previous, [key]: values }));
  const toggle = (key, value) => onChange(previous => ({ ...previous, [key]: previous[key].includes(value) ? previous[key].filter(item => item !== value) : [...previous[key], value] }));
  const allTopics = CATEGORIES.every(topic => filters.categories.includes(topic));
  return <div className="profile-filter-picker">
    <div className="profile-filter-tabs" role="tablist" aria-label="Разделы фильтров" aria-orientation="horizontal">{FILTER_TABS.map((tab, index) => <button key={tab.id} ref={element => { tabRefs.current[index] = element; }} id={`profile-tab-${tab.id}`} type="button" role="tab" className="profile-filter-tab" aria-selected={active === tab.id} aria-controls={`profile-filter-${tab.id}`} tabIndex={active === tab.id ? 0 : -1} onClick={() => setActive(tab.id)} onKeyDown={event => handleTabKey(event, index)}>{tab.label}</button>)}</div>
    <FilterPanel id="interests" active={active} summary={selectionSummary(filters.categories, CATEGORIES, 'Выбраны все направления')}>
      <button type="button" className="rp-text-button" disabled={disabled} onClick={() => update('categories', allTopics ? [] : [...new Set([...filters.categories, ...CATEGORIES])])}>{allTopics ? 'Снять выбор со всех' : 'Выбрать все'}</button>
      <p className="rp-description">Выбирай направления или настраивай отдельные темы.</p>
      <InterestPicker selected={filters.categories} onChange={values => update('categories', values)} disabled={disabled} />
    </FilterPanel>
    <FilterPanel id="cities" active={active} summary={selectionSummary(filters.cities)}><h3 className="profile-filter-title">Где участвовать?</h3><CityPicker selected={filters.cities} onToggle={value => toggle('cities', value)} disabled={disabled} /></FilterPanel>
    <FilterPanel id="types" active={active} summary={selectionSummary(filters.eventTypes, EVENT_TYPES, 'Выбраны все типы')}><EventTypePicker selected={filters.eventTypes} onChange={values => update('eventTypes', values)} disabled={disabled} /></FilterPanel>
    <FilterPanel id="roles" active={active} summary={selectionSummary(filters.participationTypes, PARTICIPATION_TYPES, 'Выбраны все роли')}><h3 className="profile-filter-title">Роль участия</h3><p className="rp-description">Можно выбрать несколько ролей.</p><FilterChips values={PARTICIPATION_TYPES} selected={filters.participationTypes} onToggle={value => toggle('participationTypes', value)} disabled={disabled} label="Роли участия" /></FilterPanel>
  </div>;
}
