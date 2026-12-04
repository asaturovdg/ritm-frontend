import { motion as Motion, useReducedMotion } from 'framer-motion';
import { Brain, Code, Compass, MessagesSquare, PenTool, Rocket } from 'lucide-react';
import { CATEGORIES } from '../data/filters.js';
import { getGroupState, INTEREST_GROUPS, toggleInterestGroup } from './model.js';
import FilterChips from './FilterChips.jsx';

const GROUP_ICONS = { code: Code, brain: Brain, rocket: Rocket, compass: Compass, pen: PenTool, messages: MessagesSquare };

export default function InterestPicker({ selected, onChange, disabled }) {
  const reduced = useReducedMotion();
  return <>
    <div className="rp-groups" role="group" aria-label="Направления интересов">{INTEREST_GROUPS.map(group => {
      const Icon = GROUP_ICONS[group.icon]; const pressed = getGroupState(selected, group.id);
      return <Motion.button type="button" key={group.id} className="rp-group" aria-pressed={pressed} whileTap={reduced || disabled ? undefined : { scale: 0.97 }} onClick={() => onChange(toggleInterestGroup(selected, group.id))} disabled={disabled}>
        <span className="rp-group-icon"><Icon /></span><strong>{group.title}</strong><small>{pressed === 'mixed' ? 'Выбрана часть тем' : group.note}</small>
      </Motion.button>;
    })}</div>
    <details className="rp-details"><summary>Хочу выбрать отдельные темы</summary><p className="rp-small rp-detail-hint">Направление выбирает сразу несколько тем. Здесь можно уточнить каждую.</p><FilterChips values={CATEGORIES} selected={selected} onToggle={value => onChange(selected.includes(value) ? selected.filter(topic => topic !== value) : [...selected, value])} disabled={disabled} label="Отдельные темы" /></details>
  </>;
}
