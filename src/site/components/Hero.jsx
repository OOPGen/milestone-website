import React, { useState } from 'react';
import { Photo } from './ui.jsx';

/** Full-screen opening: a real photograph emerging from deep purple.
    `photos[0]` is the main picture; the others load only when chosen. */
export default function Hero({ eyebrow, headline, text, cta, photos }) {
  const [now, setNow] = useState(0);
  const [seen, setSeen] = useState([0]);
  const pick = i => { setSeen(s => (s.includes(i) ? s : [...s, i])); setNow(i); };
  const two = n => String(n).padStart(2, '0');

  return (
    <section className="hero" aria-label="Welcome">
      <link rel="preload" href="/fonts/dm-sans-display.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <div className="hero-stage">
        {photos.map((p, i) => seen.includes(i) && (
          <div className="hero-photo" key={p.name} data-on={i === now || undefined} aria-hidden={i !== now || undefined} style={{ '--x': p.x, '--y': p.y, '--mx': p.mobileX }}>
            <Photo name={p.name} alt={p.alt} priority sizes="(min-width: 900px) 78vw, 150vw" />
          </div>
        ))}
      </div>
      <div className="hero-light" aria-hidden="true" />

      <div className="wrap hero-text">
        <p className="hero-eyebrow">{eyebrow.map((w, i) => <React.Fragment key={w}>{i > 0 && <i aria-hidden="true" />}<span>{w} </span></React.Fragment>)}</p>
        <h1>
          {headline.map((line, i) => (
            <span className="line" key={i}><span style={{ '--i': i }}>{line.map(([word, tone]) => <span key={word} className={tone}>{word} </span>)}</span></span>
          ))}
        </h1>
        <p className="hero-intro">{text}</p>
        <a className="hero-cta" href={cta.href}>
          <span className="hero-ring" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" /></svg>
          </span>
          {cta.label}
        </a>
      </div>

      <div className="wrap hero-foot">
        <a className="hero-scroll" href="#about">Scroll to explore</a>
        {photos.length > 1 && (
          <div className="hero-slides" role="group" aria-label="Choose the photograph">
            {photos.map((p, i) => (
              <button type="button" key={p.name} aria-pressed={i === now} aria-label={`Photograph ${i + 1} of ${photos.length}`} onClick={() => pick(i)}>{two(i + 1)}</button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
