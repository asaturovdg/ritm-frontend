export default function FilterChips({ values, selected, onToggle, disabled, label }) {
  return <div className="rp-chips" role="group" aria-label={label}>{values.map(value => <button key={value} type="button" className="rp-chip" aria-pressed={selected.includes(value)} onClick={() => onToggle(value)} disabled={disabled}>{value}</button>)}</div>;
}
