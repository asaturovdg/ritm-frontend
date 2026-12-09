const lamps = [
  { x: 5, y: 7, tilt: -15, color: 'ice' },
  { x: 14, y: 10, tilt: 12, color: 'berry' },
  { x: 24, y: 8, tilt: -9, color: 'pine' },
  { x: 33, y: 6, tilt: 17, color: 'lilac' },
  { x: 42, y: 9, tilt: -16, color: 'ice' },
  { x: 52, y: 12, tilt: 8, color: 'berry' },
  { x: 62, y: 9, tilt: -12, color: 'pine' },
  { x: 72, y: 6, tilt: 15, color: 'ice' },
  { x: 81, y: 7, tilt: -17, color: 'lilac' },
  { x: 90, y: 10, tilt: 11, color: 'berry' },
  { x: 96, y: 8, tilt: -10, color: 'pine' },
];

export default function WinterGarland() {
  return (
    <span className="winter-garland" aria-hidden="true">
      <svg className="winter-garland__wire" viewBox="0 0 100 24" preserveAspectRatio="none">
        <path
          d="M0 5 Q3 6 5 7 C8 8.5 10 10 14 10 S20 9 24 8 S29 6 33 6
             S39 8 42 9 S48 12 52 12 S58 10 62 9 S68 6 72 6 S78 6 81 7
             S87 10 90 10 S94 9 96 8 Q99 7 100 6"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {lamps.map(({ x, y, tilt, color }, index) => (
        <svg
          key={x}
          className="winter-garland__lamp"
          data-color={color}
          style={{ left: `${x}%`, top: y, '--lamp-tilt': `${tilt}deg`, '--lamp-delay': `${-3600 - index * 1700}ms` }}
          width="8"
          height="11"
          viewBox="0 0 8 11"
        >
          <path className="winter-garland__bulb" d="M2.6 2.8C1.5 4 1.6 6.8 2.6 8.4c.5.8 1.1 1.2 1.5 1.1C5.4 9 6.5 6.2 6.2 4.7c-.1-.8-.5-1.6-1-2Z" />
          <rect className="winter-garland__socket" x="2.15" y=".3" width="3.7" height="2.7" rx=".7" />
          <path
            className="winter-garland__sparkle"
            d="M4 1.6Q4.7 5.4 8.5 6.1Q4.7 6.8 4 10.6Q3.3 6.8 -.5 6.1Q3.3 5.4 4 1.6Z"
          />
        </svg>
      ))}
    </span>
  );
}
