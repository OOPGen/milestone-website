import React from 'react';

/* One family of fine line icons, drawn on a 40 by 40 grid. */
const PATHS = {
  learning: 'M20 11c-3-3-8-4-14-4v23c6 0 11 1 14 4 3-3 8-4 14-4V7c-6 0-11 1-14 4Zm0 0v23',
  growth: 'M20 35V17M20 23c0-6-4-10-12-10 0 7 4 11 12 10ZM20 17c0-6 4-11 12-11 0 8-4 12-12 11ZM12 35h16',
  excellence: 'M20 5l4 9 10 1-7.5 6.700L28.7 32 20 27l-8.7 5 2.2-10.300L6 15l10-1 4-9Z',
  staff: 'M14 18a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM4 33v-3c0-4 4-7 10-7s10 3 10 7v3M27 18.500a4.5 4.5 0 1 0-2-8.500M29 23.500c4 .5 7 3 7 6.500v3',
  computers: 'M6 8h28v19H6zM15 34h10M20 27v7M13 14l-3 3.5 3 3.500M27 14l3 3.5-3 3.500M22 13l-4 9',
  robotics: 'M9 14h22v17H9zM20 14V8M20 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM15 21v2M25 21v2M16 27h8M5 19v7M35 19v7',
  music: 'M14 29V9l18-4v20M14 15l18-4M9.5 33.500a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM27.5 29.500a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z',
  languages: 'M20 35a15 15 0 1 0 0-30 15 15 0 0 0 0 30ZM5 20h30M20 5c5 4 7 9 7 15s-2 11-7 15c-5-4-7-9-7-15s2-11 7-15Z',
  golf: 'M17 31V5l14 6-14 6M8 31c0-2 5-3 12-3s12 1 12 3-5 4-12 4-12-2-12-4Z',
  meals: 'M5 20h30c0 7-5 12-11 13h-8C10 32 5 27 5 20ZM14 14c-2-2 2-4 0-7M20 14c-2-2 2-4 0-7M26 14c-2-2 2-4 0-7',
  excursions: 'M20 35c7-8 11-13 11-19a11 11 0 1 0-22 0c0 6 4 11 11 19ZM20 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  care: 'M20 33C10 26 5 21 5 15a7.5 7.5 0 0 1 15-2.500A7.5 7.5 0 0 1 35 15c0 6-5 11-15 18Z',
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 40 40" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path pathLength="1" d={PATHS[name]} />
    </svg>
  );
}
