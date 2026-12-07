import { useEffect, useRef, useState } from 'react';
import { MapPin, Sparkles, Tickets, Users } from 'lucide-react';
import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../data/filters.js';
import InterestPicker from './InterestPicker.jsx';
import CityPicker from './CityPicker.jsx';
import EventTypePicker from './EventTypePicker.jsx';
import FilterChips from './FilterChips.jsx';

const FILTER_TABS = [
  { id: 'interests', label: 'Интересы', Icon: Sparkles },
  { id: 'cities', label: 'Место', Icon: MapPin },
  { id: 'types', label: 'Форматы', Icon: Tickets },
  { id: 'roles', label: 'Роль', Icon: Users },
];

function selectionSummary(values, allValues, allLabel) {
  if (!values.length) return 'Пока ничего не выбрано';
  if (allValues && values.length === allValues.length && allValues.every(value => values.includes(value))) return allLabel;
  return 'Выбрано: ' + values.slice(0, 2).join(', ') + (values.length > 2 ? ` и ещё ${values.length - 2}` : '');
}

function FilterPanel({ id, title, summary, children }) {
  return <section id={`profile-filter-${id}`} className="profile-picker-panel" aria-label={FILTER_TABS.find(tab => tab.id === id).label}>
    <h3 className="profile-filter-title">{title}</h3>
    <p className="profile-picker-current">{summary}</p>
    {children}
  </section>;
}

export default function ProfileFilters({ filters, onChange, disabled }) {
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const navRef = useRef(null);
  const scrollRef = useRef(null);
  const panelsRef = useRef([]);

  useEffect(() => {
    const root = rootRef.current;
    const nav = navRef.current;
    const scroller = root.closest('.profile-subtab-panel');
    if (!scroller) return;
    const panels = [...root.querySelectorAll('.profile-picker-panel')];
    scrollRef.current = scroller;
    panelsRef.current = panels;

    function updateCurrentSection() {
      const threshold = scroller.getBoundingClientRect().top + nav.offsetHeight + 1;
      const firstTop = panels[0].getBoundingClientRect().top;
      let index = 0;
      for (let next = 1; next < panels.length; next += 1) {
        const top = panels[next].getBoundingClientRect().top;
        if (top <= firstTop || top > threshold) break;
        index = next;
      }
      const atBottom = scroller.scrollTop > 0
        && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1
        && scroller.scrollHeight > scroller.clientHeight;
      setActive(atBottom ? panels.length - 1 : index);
    }

    function updateLayout() {
      root.style.setProperty('--last-filter-min-height', `${scroller.clientHeight - nav.offsetHeight}px`);
      updateCurrentSection();
    }

    scroller.addEventListener('scroll', updateCurrentSection, { passive: true });
    updateLayout();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(updateLayout) : null;
    observer?.observe(scroller);
    observer?.observe(nav);
    panels.forEach(panel => observer?.observe(panel));
    return () => {
      scroller.removeEventListener('scroll', updateCurrentSection);
      observer?.disconnect();
    };
  }, []);

  function scrollToSection(index) {
    const scroller = scrollRef.current;
    const panel = panelsRef.current[index];
    if (!scroller || !panel) return;
    const top = scroller.scrollTop + panel.getBoundingClientRect().top
      - scroller.getBoundingClientRect().top - navRef.current.offsetHeight;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (scroller.scrollTo) scroller.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    else scroller.scrollTop = top;
  }

  const update = (key, values) => onChange(previous => ({ ...previous, [key]: values }));
  const toggle = (key, value) => onChange(previous => ({ ...previous, [key]: previous[key].includes(value) ? previous[key].filter(item => item !== value) : [...previous[key], value] }));
  const allTopics = CATEGORIES.every(topic => filters.categories.includes(topic));
  return <div className="profile-filter-picker" ref={rootRef}>
    <nav ref={navRef} className="profile-filter-tabs" aria-label="Разделы фильтров" style={{ '--active-filter': active }}>
      <span className="profile-filter-marker" aria-hidden="true" />
      {FILTER_TABS.map((tab, index) => {
        const { id, label, Icon } = tab;
        return <button key={id} type="button" className="profile-filter-tab" aria-current={active === index ? 'location' : undefined} aria-controls={`profile-filter-${id}`} onClick={() => scrollToSection(index)}>
          <Icon aria-hidden="true" />
          {label}
        </button>;
      })}
    </nav>
    <div className="profile-filter-flow">
      <FilterPanel id="interests" title="Интересы" summary={selectionSummary(filters.categories, CATEGORIES, 'Выбраны все направления')}>
        <button type="button" className="rp-text-button" disabled={disabled} onClick={() => update('categories', allTopics ? [] : [...new Set([...filters.categories, ...CATEGORIES])])}>{allTopics ? 'Снять выбор со всех' : 'Выбрать все'}</button>
        <p className="rp-description">Выбирай направления или настраивай отдельные темы</p>
        <InterestPicker selected={filters.categories} onChange={values => update('categories', values)} disabled={disabled} />
      </FilterPanel>
      <FilterPanel id="cities" title="Где участвовать?" summary={selectionSummary(filters.cities)}><CityPicker selected={filters.cities} onToggle={value => toggle('cities', value)} disabled={disabled} /></FilterPanel>
      <FilterPanel id="types" title="Форматы" summary={selectionSummary(filters.eventTypes, EVENT_TYPES, 'Выбраны все типы')}><EventTypePicker selected={filters.eventTypes} onChange={values => update('eventTypes', values)} disabled={disabled} /></FilterPanel>
      <FilterPanel id="roles" title="Роль участия" summary={selectionSummary(filters.participationTypes, PARTICIPATION_TYPES, 'Выбраны все роли')}><p className="rp-description">Можно выбрать несколько ролей</p><FilterChips values={PARTICIPATION_TYPES} selected={filters.participationTypes} onToggle={value => toggle('participationTypes', value)} disabled={disabled} label="Роли участия" /></FilterPanel>
    </div>
  </div>;
}
