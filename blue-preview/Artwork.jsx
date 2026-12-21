import React from 'react';

function Star({ x, y, size = 1, color = 'white' }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      fill={color}
      d="M0 -19 Q2 -2 17 0 Q2 2 0 19 Q-2 2 -17 0 Q-2 -2 0 -19"
    />
  );
}

function Tickets() {
  return (
    <>
      {[
        [-22, -9, -23, '#11ac8e'],
        [8, 8, 12, '#fbfff2'],
      ].map(([x, y, a, fill]) => (
        <g
          key={a}
          transform={`translate(${x} ${y}) rotate(${a} 147 82)`}
          stroke="var(--deep)"
          strokeWidth="3"
          strokeLinejoin="round"
        >
          <path fill={fill} d="M77 40H227V70a11 11 0 0 0 0 22V122H77V92a11 11 0 0 0 0-22Z" />
          <path d="M183 41V121" strokeDasharray="5 5" />
          {[191, 196, 199, 205, 212].map((i) => (
            <path key={i} d={`M${i} 53v56`} strokeWidth={(i % 3) + 1} />
          ))}
          <path fill="#40e7b5" d="M131 49l8 21 24-1-18 15 7 23-21-13-20 13 6-23-18-15 24 1Z" />
        </g>
      ))}
      <Star x={40} y={92} color="var(--brand)" />
      <Star x={208} y={24} size={0.7} />
      <Star x={59} y={115} size={0.45} color="var(--brand)" />
    </>
  );
}

function Sunset() {
  return (
    <>
      <circle cx="158" cy="93" r="67" fill="#ff846b" />
      <path d="M0 94H260V180H0Z" fill="var(--poster)" />
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          d={`M-8 ${91 + i * 8} q33 -17 66 0 t66 0 t66 0 t66 0`}
          fill="none"
          stroke="#2454a0"
          strokeWidth={2 + i * 0.42}
        />
      ))}
      <path
        d="M48 51q14 -2 20 9 2 -16 17 -19M97 29q9 0 13 7 2 -10 12 -12"
        stroke="var(--deep)"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <Star x={199} y={47} size={0.9} />
      <Star x={180} y={55} size={0.42} />
    </>
  );
}

function Orbit() {
  return (
    <>
      <g transform="rotate(22 144 87)" fill="none" stroke="#353f96" strokeWidth="2.5">
        <circle cx="144" cy="87" r="70" fill="#969ff9" />
        {[23, 48].map((rx) => (
          <ellipse key={rx} cx="144" cy="87" rx={rx} ry="70" />
        ))}
        <path d="M74 87h140M81 57q63 13 126 0M81 117q63-13 126 0M100 33q44 12 88 0M100 141q44-12 88 0" />
      </g>
      <path d="M189 33C316 5 64 175 43 139Q37 126 75 96" stroke="#fff" strokeWidth="5" fill="none" />
      <path
        d="M152 83l70 26-30 9 16 26-16 10-16-27-17 23Z"
        stroke="var(--deep)"
        strokeWidth="3"
        strokeLinejoin="round"
        fill="var(--mint)"
      />
      <Star x={57} y={48} color="#353f96" />
      <Star x={77} y={26} size={0.55} />
    </>
  );
}

export default function Artwork({ id }) {
  return (
    <svg className="poster" viewBox="0 0 254 174" aria-hidden="true">
      {[<Tickets key="tickets" />, <Sunset key="sunset" />, <Orbit key="orbit" />][id % 3]}
    </svg>
  );
}
