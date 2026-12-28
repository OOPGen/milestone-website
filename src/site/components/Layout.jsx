import React, { useEffect, useRef, useState } from 'react';
import Dock from './Dock.jsx';
import { ThemeButton, ThemeChoices } from './Theme.jsx';
import { Cuff, Logo, LogoPanel, Button } from './ui.jsx';
import { site, contact, social, waLink } from '../../siteConfig.js';

const NAV = [
  ['/', 'Home'], ['/about', 'Our School'], ['/academics', 'Academics'], ['/admissions', 'Admissions'],
  ['/student-life', 'Campus Life'], ['/news', 'News & Stories'], ['/contact', 'Contact'],
];
const MORE = [['/gallery', 'Gallery']]; // mobile menu and footer only
const ADMISSIONS_MESSAGE = `Hello ${site.name}, I would like to ask about admissions.`;

function NavLinks({ path, all }) {
  return (all ? [...NAV, ...MORE] : NAV).map(([href, label]) => {
    const active = href === '/' ? path === '/' : path === href || path.startsWith(href + '/');
    return <li key={href}><a href={href} aria-current={active ? (path === href ? 'page' : 'true') : undefined}>{label}</a></li>;
  });
}

function Header({ path }) {
  const menu = useRef(null);
  const [open, setOpen] = useState(false);
  const over = path === '/'; // transparent over the home page photograph
  const [stuck, setStuck] = useState(false);
  const show = () => { menu.current.showModal(); setOpen(true); };
  const hide = () => menu.current.close();

  // Leave the menu if the window grows into the desktop layout.
  useEffect(() => {
    const wide = matchMedia('(min-width: 1280px)');
    const onChange = () => wide.matches && menu.current?.open && menu.current.close();
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, []);

  // Past the photograph the header returns as a solid bar.
  useEffect(() => {
    const el = over && document.querySelector('.hero');
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [over]);

  return (
    <header className={`header${over ? ' header-over' : ''}${stuck ? ' is-stuck' : ''}`}>
      <div className="header-in wrap">
        <Logo />
        <nav className="nav" aria-label="Main"><ul><NavLinks path={path} /></ul></nav>
        <Button href="/admissions#enquire" kind="btn-small header-cta">Admissions enquiry</Button>
        <ThemeButton className="header-theme" />
        <button type="button" className="menu-btn" aria-haspopup="dialog" aria-expanded={open} onClick={show}>
          Menu<span className="menu-lines" aria-hidden="true" />
        </button>
      </div>
      <dialog ref={menu} className="menu" aria-label="Menu" onClose={() => setOpen(false)}>
        <div className="menu-top"><Logo /><button type="button" className="menu-btn" onClick={hide}>Close</button></div>
        <nav aria-label="Mobile"><ul onClick={e => e.target.closest('a') && hide()}><NavLinks path={path} all /></ul></nav>
        <div className="menu-theme"><ThemeChoices /></div>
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
        </div>
        <nav aria-label="Footer">
          <h2>Explore</h2>
          <ul>{[...NAV, ...MORE].map(([href, label]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
        </nav>
        <div>
          <h2>Admissions</h2>
          <ul>
            <li><a href="/admissions#enquire">Send an enquiry</a></li>
            <li><a href="/admissions">How to join</a></li>
          </ul>
          <h2>Contact</h2>
          <ul>
            <li className="footer-mail"><a href={`mailto:${contact.email}`}>{contact.email}</a></li>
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
      <Dock message={ADMISSIONS_MESSAGE} />
    </>
  );
}
