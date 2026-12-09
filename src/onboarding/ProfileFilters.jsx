import { useEffect, useRef, useState } from 'react';
import { MapPin, Sparkles, Tickets, Users } from 'lucide-react';
import { CATEGORIES, EVENT_TYPES, PARTICIPATION_TYPES } from '../data/filters.js';
import { getGroupState, toggleFilterGroup } from './model.js';
import InterestPicker from './InterestPicker.jsx';
import CityPicker from './CityPicker.jsx';
import EventTypePicker from './EventTypePicker.jsx';
import ParticipationPicker from './ParticipationPicker.jsx';

const FILTER_TABS = [
  { id: 'interests', label: 'Интересы', Icon: Sparkles },
  { id: 'cities', label: 'Место', Icon: MapPin },
  { id: 'types', label: 'Форматы', Icon: Tickets },
  { id: 'roles', label: 'Роль', Icon: Users },
];

function FilterPanel({ id, title, children }) {
  return <section id={`profile-filter-${id}`} className="profile-picker-panel" aria-label={FILTER_TABS.find(tab => tab.id === id).label}>
    <h3 className="profile-filter-title">{title}</h3>
    {children}
  </section>;
}

function SelectAllButton({ options, selected, onChange, disabled }) {
  const allSelected = getGroupState(selected, options) === true;
  return <button type="button" className="rp-text-button" disabled={disabled}
    onClick={() => onChange(allSelected ? [] : toggleFilterGroup(selected, options))}>
    {allSelected ? 'Снять выбор со всех' : 'Выбрать все'}
  </button>;
}

export default function ProfileFilters({ filters, onChange, disabled, children }) {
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
  return <div className="profile-filter-picker" ref={rootRef}>
    <nav ref={navRef} className="profile-filter-tabs" aria-label="Разделы фильтров">
      {FILTER_TABS.map((tab, index) => {
        const { id, label, Icon } = tab;
        return <button key={id} type="button" className="profile-filter-tab" aria-current={active === index ? 'location' : undefined} aria-controls={`profile-filter-${id}`} onClick={() => scrollToSection(index)}>
          <Icon aria-hidden="true" />
          {label}
        </button>;
      })}
    </nav>
    {children}
    <div className="profile-filter-flow">
      <FilterPanel id="interests" title="Интересы">
        <SelectAllButton options={CATEGORIES} selected={filters.categories} onChange={values => update('categories', values)} disabled={disabled} />
        <p className="rp-description">Выбирай направления или настраивай отдельные темы</p>
        <InterestPicker showDetails selected={filters.categories} onChange={values => update('categories', values)} disabled={disabled} />
      </FilterPanel>
      <FilterPanel id="cities" title="Где участвовать?"><CityPicker selected={filters.cities} onToggle={value => toggle('cities', value)} disabled={disabled} /></FilterPanel>
      <FilterPanel id="types" title="Форматы">
        <SelectAllButton options={EVENT_TYPES} selected={filters.eventTypes} onChange={values => update('eventTypes', values)} disabled={disabled} />
        <EventTypePicker showDetails selected={filters.eventTypes} onChange={values => update('eventTypes', values)} disabled={disabled} />
      </FilterPanel>
      <FilterPanel id="roles" title="Роль участия">
        <SelectAllButton options={PARTICIPATION_TYPES} selected={filters.participationTypes} onChange={values => update('participationTypes', values)} disabled={disabled} />
        <ParticipationPicker selected={filters.participationTypes} onChange={values => update('participationTypes', values)} disabled={disabled} />
      </FilterPanel>
    </div>
  </div>;
}
