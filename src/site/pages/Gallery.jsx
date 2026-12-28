import React, { useEffect, useRef, useState } from 'react';
import { Photo } from '../components/ui.jsx';
import { categories } from '../../content/gallery.js';
import { useSite } from '../content.js';
import { Add, Tools } from '../components/Staff.jsx';

export default function Gallery() {
  const [filter, setFilter] = useState('all');
  const [index, setIndex] = useState(null);
  const box = useRef(null);
  const touch = useRef(0);
  const { gallery } = useSite().content;
  const shown = gallery.filter(g => filter === 'all' || g.tags.includes(filter));
  const current = index === null ? null : shown[index] ?? null;
  const move = by => setIndex(i => (i + by + shown.length) % shown.length);

  useEffect(() => { if (current && !box.current.open) box.current.showModal(); }, [current]);

  const onKey = e => {
    if (e.key === 'ArrowRight') move(1);
    if (e.key === 'ArrowLeft') move(-1);
  };

  return (
    <>
      <section className="gal-open wrap">
        <h1>Gallery</h1>
        <p>Our own pupils, our own playground, our own team.</p>
        <div className="filters" role="group" aria-label="Filter photographs">
          {categories.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
        <p className="sr" role="status">{shown.length} photographs shown</p>
        <Add type="galleryPhoto" />
      </section>

      <ul className="gal wrap">
        {shown.map((g, i) => (
          <li key={g.id}>
            <button type="button" onClick={() => setIndex(i)} aria-label={`Enlarge: ${g.alt}`}>
              <Photo name={g.photo} alt="" priority={i === 0} later={i > 1} sizes="(min-width: 1000px) 32vw, (min-width: 600px) 46vw, 60vw" />
            </button>
            <p>{g.caption}</p>
            <Tools of={g} type="galleryPhoto" />
          </li>
        ))}
      </ul>
      {!shown.length && <p className="wrap gal-empty">There are no photographs to show here at the moment.</p>}
      <p className="gal-note wrap">Photographs are shared by the school. If you have a concern about a picture of your child, please <a href="/contact">contact us</a> and we will look into it.</p>

      <dialog ref={box} className="lightbox" aria-label="Photograph viewer" onClose={() => setIndex(null)} onKeyDown={onKey}
        onClick={e => e.target === box.current && box.current.close()}
        onTouchStart={e => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={e => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) move(d < 0 ? 1 : -1); }}>
        {current && (
          <>
            <Photo key={current.id} name={current.photo} alt={current.alt} sizes="100vw" priority />
            <div className="lightbox-bar">
              <p aria-live="polite">{current.caption} <span>{index + 1} of {shown.length}</span></p>
              <button type="button" onClick={() => move(-1)} disabled={shown.length < 2}>Previous</button>
              <button type="button" onClick={() => move(1)} disabled={shown.length < 2}>Next</button>
              <button type="button" onClick={() => box.current.close()}>Close</button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
