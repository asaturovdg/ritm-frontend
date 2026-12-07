import { Brain, ChevronDown, Code, Compass, MessagesSquare, PenTool, Rocket } from 'lucide-react';
import { CATEGORIES } from '../data/filters.js';
import { INTEREST_GROUPS, toggleFilterGroup } from './model.js';
import FilterCards from './FilterCards.jsx';
import FilterChips from './FilterChips.jsx';

const GROUP_ICONS = { code: Code, brain: Brain, rocket: Rocket, compass: Compass, pen: PenTool, messages: MessagesSquare };
const OPTIONS = INTEREST_GROUPS.map(({ topics, icon, ...group }) => ({ ...group, values: topics, Icon: GROUP_ICONS[icon] }));

export default function InterestPicker({ selected, onChange, disabled, showDetails = false }) {
  return <>
    <FilterCards options={OPTIONS} label="Направления интересов" mixedLabel="Выбрана часть тем"
      selected={selected} onChange={onChange} disabled={disabled} />
    {showDetails && <details className="rp-details">
      <summary>Расширенные настройки тем<ChevronDown aria-hidden="true" /></summary>
      <p className="rp-details-hint">Уточни, какие темы выбрать в направлениях выше</p>
      <FilterChips values={CATEGORIES} selected={selected} onToggle={value => onChange(toggleFilterGroup(selected, [value]))}
        disabled={disabled} label="Отдельные темы" />
    </details>}
  </>;
}
