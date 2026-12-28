import React from 'react';
import photos from '../../content/photos.json';
import { site } from '../../siteConfig.js';

const WIDTHS = [480, 800, 1080, 1600];

/** A real school photograph with responsive sources: `name` is one from
    photos.json, or one uploaded by staff ({ src, width, height }). */
export function Photo({ name, alt, sizes = '100vw', priority = false, later = false, className }) {
  const sent = typeof name === 'object';
  const p = sent ? { ...name, widths: WIDTHS.filter((w, i) => !i || w < name.width) } : photos[name];
  const src = w => (sent ? `${name.src}?w=${w}&q=75&fit=max&auto=format` : `/img/${name}-${w}.webp`);
  return (
    <img
      className={className}
      src={src(p.widths[Math.min(1, p.widths.length - 1)])}
      srcSet={p.widths.map(w => `${src(w)} ${w}w`).join(', ')}
      sizes={sizes} width={p.width} height={p.height} alt={alt}
      loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : later ? 'low' : undefined} decoding="async"
    />
  );
}

/** The knitted cuff from the school jersey: the site's signature divider. */
export const Cuff = ({ className = '' }) => <div className={`cuff ${className}`} aria-hidden="true" />;

export const Button = ({ href, kind = '', children, ...rest }) => (
  <a className={`btn ${kind}`} href={href} {...rest}><span>{children}</span></a>
);

/** Small gold-ruled line above a section heading. */
export const Label = ({ children }) => <p className="label">{children}</p>;

export const Arrow = ({ href, children, ...rest }) => (
  <a className="arrow" href={href} {...rest}>{children} <span aria-hidden="true">→</span></a>
);

/** The tree from the school's logo beside the school's name. The logo's own
    lettering is unreadable at this size; LogoPanel shows it whole. */
export function Logo() {
  return (
    <a className="logo" href="/" aria-label={`${site.name}, home`}>
      <img src="/img/logo-tree.webp" width="170" height="140" alt="" />
      <span className="logo-type"><b>Milestone Junior</b><span>Level Up Academy</span></span>
    </a>
  );
}

/** The complete official logo. It needs a white background. */
export const LogoPanel = () => (
  <a className="logo-panel" href="/" aria-label={`${site.name}, home`}>
    <img src="/img/logo-full.webp" width="520" height="417" alt="" loading="lazy" />
  </a>
);
