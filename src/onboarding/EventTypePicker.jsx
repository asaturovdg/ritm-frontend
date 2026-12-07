import { ChevronDown, Headphones, MessagesSquare, Sparkles, Trophy, Wrench } from 'lucide-react';
import { EVENT_TYPES } from '../data/filters.js';
import { EVENT_FORMAT_GROUPS, toggleFilterGroup } from './model.js';
import FilterCards from './FilterCards.jsx';
import FilterChips from './FilterChips.jsx';

const ICONS = { listen: Headphones, practice: Wrench, compete: Trophy, meet: MessagesSquare, explore: Sparkles };
const OPTIONS = EVENT_FORMAT_GROUPS.map(({ id, ...group }) => ({ ...group, Icon: ICONS[id] }));

export default function EventTypePicker({ selected, onChange, disabled, showDetails = false }) {
  return <>
    <FilterCards compact options={OPTIONS} label="Форматы мероприятий" mixedLabel="Выбрана часть форматов"
      selected={selected} onChange={onChange} disabled={disabled} />
    {showDetails && <details className="rp-details">
      <summary>Расширенные настройки форматов<ChevronDown aria-hidden="true" /></summary>
      <p className="rp-details-hint">Уточни, какие типы мероприятий выбрать в группах выше</p>
      <FilterChips values={EVENT_TYPES} selected={selected} onToggle={value => onChange(toggleFilterGroup(selected, [value]))}
        disabled={disabled} label="Типы мероприятий" />
    </details>}
  </>;
}
