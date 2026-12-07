import { motion as Motion, useReducedMotion } from 'framer-motion';
import { getGroupState, toggleFilterGroup } from './model.js';

export default function FilterCards({ options, label, selected, onChange, disabled, mixedLabel, compact = false }) {
  const reduced = useReducedMotion();
  return <div className={`rp-groups${compact ? ' rp-groups--compact' : ''}`} role="group" aria-label={label}>
    {options.map(option => {
      const { title, note, Icon, values } = option;
      const pressed = getGroupState(selected, values);
      return <Motion.button type="button" key={title} className="rp-group" aria-pressed={pressed}
        whileTap={reduced || disabled ? undefined : { scale: 0.97 }} disabled={disabled}
        onClick={() => onChange(toggleFilterGroup(selected, values))}>
        <span className="rp-group-icon"><Icon aria-hidden="true" /></span>
        <strong>{title}</strong>
        <small>{pressed === 'mixed' ? mixedLabel : note}</small>
      </Motion.button>;
    })}
  </div>;
}
