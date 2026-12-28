import React, { useEffect, useRef, useState } from 'react';
import Dock from './Dock.jsx';
import { ThemeButton, ThemeChoices } from './Theme.jsx';
import { Cuff, Logo, LogoPanel, Button } from './ui.jsx';
import { useSite } from '../content.js';
import { site, contact, social, waLink } from '../../siteConfig.js';

const NAV = [
  ['/', 'Home'], ['/about', 'Our School'], ['/academics', 'Academics'], ['/admissions', 'Admissions'],
  ['/student-life', 'Campus Life'], ['/news', 'News & Stories'], ['/contact', 'Contact'],
];
const MORE = [['/gallery', 'Gallery'], ['/calendar', 'Calendar']]; // full menu and footer only
const ADMISSIONS_MESSAGE = `Hello ${site.name}, I would like to ask about admissions.`;

function NavLinks({ path, all }) {
  return (all ? [...NAV, ...MORE] : NAV).map(([href, label], i) => {
    const active = href === '/' ? path === '/' : path === href || path.startsWith(href + '/');
    return <li key={href} style={all && { '--i': i }}><a href={href} aria-current={active ? (path === href ? 'page' : 'true') : undefined}><span>{label}</span></a></li>;
  });
}

const MENU_CLOSE = 700; // ms: the closing animation in styles/menu.css

const MenuButton = ({ word, ...rest }) => (
  <button type="button" className="menu-btn" {...rest}><span className="menu-word">{word}</span><span className="menu-lines" aria-hidden="true" /></button>
);

function Header({ path }) {
  const menu = useRef(null);
  const timer = useRef(0);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const over = path === '/'; // transparent over the home page photograph
  const [stuck, setStuck] = useState(false);
  // focus starts on the menu itself, so no link looks chosen; Tab moves on to the first one
  const show = () => { menu.current.showModal(); menu.current.focus(); setOpen(true); };
  const shut = () => { clearTimeout(timer.current); setClosing(false); setOpen(false); if (menu.current?.open) menu.current.close(); };
  const hide = () => {
    if (closing) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return shut();
    setClosing(true);
    timer.current = setTimeout(shut, MENU_CLOSE);
  };
  // A link to another page leaves the menu up: the page curtain takes over from it.
  const follow = e => { const a = e.target.closest('a'); if (a && !a.target && a.pathname === location.pathname) hide(); };

  // The Back button can restore this page with the menu still open.
  useEffect(() => {
    const onShow = e => e.persisted && shut();
    addEventListener('pageshow', onShow);
    return () => { removeEventListener('pageshow', onShow); clearTimeout(timer.current); };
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
        <MenuButton word="Menu" aria-haspopup="dialog" aria-expanded={open} onClick={show} />
      </div>
      <dialog ref={menu} className="menu" tabIndex={-1} aria-label="Menu" data-closing={closing || undefined} onClick={follow}
        onCancel={e => { e.preventDefault(); hide(); }} onClose={shut}>
        <p className="menu-ghost" aria-hidden="true"><span>Milestone</span></p>
        <div className="menu-top wrap"><Logo /><MenuButton word="Close" onClick={hide} /></div>
        <div className="menu-body wrap">
          <nav aria-label="Full menu"><ul><NavLinks path={path} all /></ul></nav>
          <div className="menu-side">
            <p className="menu-motto" aria-hidden="true"><span>Learn.</span><span>Grow.</span><span>Excel.</span></p>
            <div className="menu-theme"><ThemeChoices /></div>
            <div className="menu-foot">
              <Button href="/admissions#enquire" kind="btn-light">Admissions enquiry</Button>
              <a href={waLink(ADMISSIONS_MESSAGE)} target="_blank" rel="noopener">WhatsApp {contact.whatsappDisplay}</a>
              <a href={contact.phoneHref}>Call {contact.phoneDisplay}</a>
            </div>
          </div>
        </div>
        <Cuff />
      </dialog>
    </header>
  );
}

function Footer() {
  const { signedIn, openStaff } = useSite();
  const [ready, setReady] = useState(false); // works only once React is running
  useEffect(() => setReady(true), []);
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
        <p><a href="/privacy">Privacy</a><a href="/terms">Terms</a>{!signedIn && <button type="button" className="staff-link" disabled={!ready} onClick={openStaff}>Staff sign in</button>}</p>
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
