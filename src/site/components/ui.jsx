import React from 'react';
import photos from '../../content/photos.json';
import { site } from '../../siteConfig.js';

/** A real school photograph with responsive sources. */
export function Photo({ name, alt, sizes = '100vw', priority = false, className }) {
  const p = photos[name];
  const src = w => `/img/${name}-${w}.webp`;
  return (
    <img
      className={className}
      src={src(p.widths[Math.min(1, p.widths.length - 1)])}
      srcSet={p.widths.map(w => `${src(w)} ${w}w`).join(', ')}
      sizes={sizes} width={p.width} height={p.height} alt={alt}
      loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async"
    />
  );
}

/** The knitted cuff from the school jersey: the site's signature divider. */
export const Cuff = ({ className = '' }) => <div className={`cuff ${className}`} aria-hidden="true" />;

/** Visible label for anything the school has not confirmed yet. */
export const Tbc = ({ children = 'To be confirmed' }) => <span className="tbc">{children}</span>;

export function Placeholder({ title, children }) {
  return (
    <div className="placeholder">
      <Tbc />
      <p className="placeholder-title">{title}</p>
      <p>{children}</p>
    </div>
  );
}

export const Button = ({ href, kind = '', children, ...rest }) => (
  <a className={`btn ${kind}`} href={href} {...rest}><span>{children}</span></a>
);

export const Arrow = ({ href, children, ...rest }) => (
  <a className="arrow" href={href} {...rest}>{children} <span aria-hidden="true">→</span></a>
);

/** Temporary typographic logo: a milestone wearing the uniform stripe.
    To use the official logo, replace the contents of this component. */
export function Logo() {
  return (
    <a className="logo" href="/" aria-label={`${site.name}, home`}>
      <svg viewBox="0 0 36 46" width="36" height="46" aria-hidden="true">
        <path d="M0 46V18a18 18 0 0 1 36 0v28z" className="logo-stone" />
        <path d="M0 31h36v3H0zM0 37h36v3H0z" className="logo-stripe" />
        <path d="M10 25V13.5l8 7 8-7V25" className="logo-m" />
      </svg>
      <span className="logo-type"><b>Milestone</b><span>Junior Academy</span></span>
    </a>
  );
}
