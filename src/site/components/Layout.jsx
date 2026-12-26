import React, { useEffect, useRef, useState } from 'react';
import { Cuff, Logo, LogoPanel, Button } from './ui.jsx';
import { site, contact, social, waLink } from '../../siteConfig.js';

const NAV = [
  ['/', 'Home'], ['/about', 'About Us'], ['/academics', 'Academics'], ['/admissions', 'Admissions'],
  ['/student-life', 'Student Life'], ['/gallery', 'Gallery'], ['/news', 'News & Events'], ['/contact', 'Contact'],
];
const ADMISSIONS_MESSAGE = `Hello ${site.name}, I would like to ask about admissions.`;

function NavLinks({ path }) {
  return NAV.map(([href, label]) => {
    const active = href === '/' ? path === '/' : path === href || path.startsWith(href + '/');
    return <li key={href}><a href={href} aria-current={active ? (path === href ? 'page' : 'true') : undefined}>{label}</a></li>;
  });
}

function Header({ path }) {
  const menu = useRef(null);
  const [open, setOpen] = useState(false);
  const show = () => { menu.current.showModal(); setOpen(true); };
  const hide = () => menu.current.close();

  // Leave the menu if the window grows into the desktop layout.
  useEffect(() => {
    const wide = matchMedia('(min-width: 1280px)');
    const onChange = () => wide.matches && menu.current?.open && menu.current.close();
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, []);

  return (
    <header className="header">
      <div className="header-in wrap">
        <Logo />
        <nav className="nav" aria-label="Main"><ul><NavLinks path={path} /></ul></nav>
        <Button href="/admissions#enquire" kind="btn-small header-cta">Admissions enquiry</Button>
        <button type="button" className="menu-btn" aria-haspopup="dialog" aria-expanded={open} onClick={show}>
          Menu<span className="menu-lines" aria-hidden="true" />
        </button>
      </div>
      <dialog ref={menu} className="menu" aria-label="Menu" onClose={() => setOpen(false)}>
        <div className="menu-top"><Logo /><button type="button" className="menu-btn" onClick={hide}>Close</button></div>
        <nav aria-label="Mobile"><ul onClick={e => e.target.closest('a') && hide()}><NavLinks path={path} /></ul></nav>
        <div className="menu-foot">
          <Button href="/admissions#enquire" kind="btn-light" onClick={hide}>Admissions enquiry</Button>
          <a href={waLink(ADMISSIONS_MESSAGE)} target="_blank" rel="noopener">WhatsApp {contact.whatsappDisplay}</a>
          <a href={contact.phoneHref}>Call {contact.phoneDisplay}</a>
        </div>
        <Cuff />
      </dialog>
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <Cuff />
      {site.tagline && <p className="wrap footer-tag">{site.tagline.split(/(?<=\.) /).map(s => <span key={s}>{s} </span>)}</p>}
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <LogoPanel />
          <p>A welcoming junior school nurturing children’s potential, building confidence and laying strong foundations for lifelong learning.</p>
          <Button href="/admissions" kind="btn-light">Admissions</Button>
        </div>
        <nav aria-label="Footer">
          <h2>Explore</h2>
          <ul>{NAV.map(([href, label]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
        </nav>
        <div>
          <h2>Contact</h2>
          <ul>
            <li><a href={contact.phoneHref}>{contact.phoneDisplay}</a></li>
            <li><a href={waLink(ADMISSIONS_MESSAGE)} target="_blank" rel="noopener">WhatsApp {contact.whatsappDisplay}</a></li>
            <li>{contact.address}</li>
            {contact.hours && <li>School hours: {contact.hours}</li>}
          </ul>
          {social.length > 0 && (
            <>
              <h2>Follow us</h2>
              <ul>{social.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noopener">{s.label}</a></li>)}</ul>
            </>
          )}
        </div>
      </div>
      <div className="wrap footer-end">
        <p suppressHydrationWarning>© {new Date().getFullYear()} {site.name}</p>
        <p><a href="/privacy">Privacy</a><a href="/terms">Terms</a></p>
      </div>
    </footer>
  );
}

export default function Layout({ path, children }) {
  return (
    <>
      <a className="skip" href="#main">Skip to main content</a>
      <Header path={path} />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
