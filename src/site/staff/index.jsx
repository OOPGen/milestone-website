/* The editing tools. Downloaded only when somebody asks to sign in, or has
   signed in on this browser before. They decide nothing: every request is
   checked again by the Worker. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { assemble } from '../../content/cms.js';
import { formatRange } from '../../content/news.js';
import { get, post } from './api.js';
import Editor from './Editor.jsx';
import Password from './Password.jsx';
import Sheet from './Sheet.jsx';
import './staff.css';

const WORDS = { post: 'story', schoolEvent: 'date', galleryPhoto: 'photograph' };
const WHERE = { schoolEvent: '/calendar', galleryPhoto: '/gallery' };
const remember = on => { try { on ? localStorage.setItem('staff', '1') : localStorage.removeItem('staff'); } catch { /* private browsing */ } };
const nameOf = i => { const d = i.draft?.removed ? i.live : i.draft || i.live; return d.title || d.caption; };
const revOf = i => i.draft?._rev || i.live?._rev || null;

function SignIn({ ready, again, done, close }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    setBusy(true); setProblem('');
    try { await done(await post('login', { email: f.get('email'), password: f.get('password') })); } catch (err) { setProblem(err.message); setBusy(false); }
  }
  return (
    <Sheet small title={again ? 'Please sign in again' : 'Staff sign in'} onClose={close}>
      {ready === false ? <div className="staff-fields"><p>Staff sign-in is not switched on yet. Whoever set up the website needs to connect it first.</p></div> : (
        <form onSubmit={submit}>
          <div className="staff-fields">
            <p>{again ? 'Your session has ended. What you were writing is still here.' : 'For school staff who look after this website.'}</p>
            <div className="field"><label htmlFor="staff-email">Email</label><input id="staff-email" name="email" type="email" autoComplete="username" required autoFocus /></div>
            <div className="field"><label htmlFor="staff-password">Password</label><input id="staff-password" name="password" type="password" autoComplete="current-password" required /></div>
          </div>
          <div className="staff-foot"><p className="staff-problem" role="alert">{problem}</p><button className="btn" disabled={busy}><span>{busy ? 'Signing in…' : 'Sign in'}</span></button></div>
        </form>
      )}
    </Sheet>
  );
}

const STATE = i => (i.draft.removed ? 'will be removed' : i.live ? 'changed' : 'new');

function Review({ changes, publish, discard, edit, close, busy, problem }) {
  return (
    <Sheet title="Ready to publish" onClose={close}>
      <div className="staff-fields">
        <p>{changes.length ? 'Visitors will see these changes once you publish.' : 'Everything is published.'}</p>
        <ul className="staff-list">{changes.map(i => (
          <li key={i.id}>
            <div><b>{nameOf(i)}</b><span className="staff-what">{WORDS[i.type]}: {STATE(i)}{i.type === 'schoolEvent' && `, ${formatRange(i.draft)}`}</span></div>
            <div className="staff-row">
              {!i.draft.removed && <button type="button" className="staff-btn" onClick={() => edit(i.type, i.id)} aria-label={`Edit ${nameOf(i)}`}>Edit</button>}
              <button type="button" className="staff-btn" disabled={busy} onClick={() => discard(i.id)} aria-label={`Undo the changes to ${nameOf(i)}`}>Undo</button>
            </div>
          </li>
        ))}</ul>
      </div>
      <div className="staff-foot"><p className="staff-problem" role="alert">{problem}</p>
        {changes.length > 0 && <button type="button" className="btn" disabled={busy} onClick={() => publish(changes)}><span>{busy ? 'Publishing…' : `Publish ${changes.length === 1 ? 'this change' : `all ${changes.length}`}`}</span></button>}
      </div>
    </Sheet>
  );
}

/** A button in the bar that opens a few choices above it. */
function Menu({ name, label, quiet, open, setOpen, items }) {
  const on = open === name;
  return (
    <div className="staff-menu" onBlur={e => !e.currentTarget.contains(e.relatedTarget) && on && setOpen('')} onKeyDown={e => e.key === 'Escape' && setOpen('')}>
      <button type="button" className={`staff-btn ${quiet ? 'is-quiet' : ''}`} aria-expanded={on} onClick={() => setOpen(on ? '' : name)}>{label}</button>
      {on && <div className="staff-pop">{items.map(([text, go]) => <button type="button" key={text} onClick={() => { setOpen(''); go(); }}>{text}</button>)}</div>}
    </div>
  );
}

export default function Staff({ asked, setContent, setTools, setSignedIn }) {
  const [email, setEmail] = useState(null);
  const [ready, setReady] = useState(true);
  const [signIn, setSignIn] = useState(false);
  const [store, setStore] = useState(null); // { items, imageBase }
  const [editing, setEditing] = useState(true); // or seeing the page as a visitor
  const [sheet, setSheet] = useState(null); // { name: 'edit' | 'review' | 'delete', … }
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [note, setNote] = useState({ text: '' });
  const [menu, setMenu] = useState(''); // 'add' | 'account'
  const waiting = useRef(null);
  const say = (text, kind = 'done') => setNote({ text, kind, at: Date.now() });

  const load = useCallback(async () => { const s = await get('content'); setStore(s); return s; }, []);

  // Runs one request; if the session has ended, asks for the password first.
  const guarded = useCallback(async job => {
    try { return await job(); } catch (err) {
      if (err.code !== 'signed_out') throw err;
      await new Promise((resolve, reject) => { waiting.current = { resolve, reject: () => reject(err) }; setSignIn(true); });
      return job();
    }
  }, []);

  // On arrival: is this browser still signed in?
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const s = await get('session');
        if (!live) return;
        setReady(s.ready);
        if (s.email) { remember(true); setEmail(s.email); await load(); } else { remember(false); if (asked) setSignIn(true); }
      } catch (err) { if (live) { say(err.message, 'bad'); if (asked) setSignIn(true); } }
    })();
    return () => { live = false; };
  }, []);
  const firstAsk = useRef(asked);
  useEffect(() => { if (asked !== firstAsk.current && !email) setSignIn(true); }, [asked]);

  async function entered(who) {
    remember(true);
    await load();
    setEmail(who.email); setSignIn(false);
    waiting.current?.resolve(); waiting.current = null;
    say('You are signed in.');
  }
  const signOut = async () => {
    try { await post('logout'); } catch (err) { return say(err.message, 'bad'); }
    remember(false);
    location.reload();
  };

  const items = store?.items;
  const find = id => items?.find(i => i.id === id);
  const changes = useMemo(() => (items || []).filter(i => i.draft), [items]);

  const act = async (doing, job, done) => {
    setBusy(true); setProblem(''); say(doing, 'busy');
    try { await guarded(job); await load(); say(done); return true; } catch (err) { setProblem(err.message); say(err.message, 'bad'); return false; } finally { setBusy(false); }
  };
  const publishAll = list => act('Publishing…', () => post('publish', { items: list.map(i => ({ id: i.id, rev: i.draft._rev })) }), 'Published. Visitors will see it within a minute.');

  async function save(type, id, fields, then) {
    say('Saving…', 'busy');
    try {
      const { id: saved } = await guarded(() => post('save', { type, id, fields, rev: id ? revOf(find(id)) : null }));
      const now = await guarded(load);
      const item = now.items.find(i => i.id === saved);
      if (then === 'publish') {
        // it is stored by now, so a failure here must not look like lost work
        if (!(await publishAll([item]))) say('Saved, but not published. Open “changes to publish” to try again.', 'bad');
      } else say('Saved. Visitors cannot see it until you publish.');
      if (then === 'preview') {
        const path = type === 'post' ? `/news/${item.draft.slug}` : WHERE[type];
        if (location.pathname !== path) { setTimeout(() => location.assign(path + (type === 'post' ? '' : `#item=${saved}`))); return; }
        setEditing(true); setTimeout(() => show(saved), 60);
      }
    } catch (err) { say(err.message, 'bad'); throw err; }
  }

  // Give the pages their content and buttons.
  useEffect(() => {
    if (!items || !email) return;
    setSignedIn(true);
    setContent(assemble(items, { imageBase: store.imageBase, drafts: editing }));
    setTools(editing ? {
      edit: (type, id) => setSheet({ name: 'edit', type, id }),
      remove: (type, id) => { setProblem(''); setSheet({ name: 'delete', type, id }); },
      discard: id => undo(id),
    } : null);
  }, [store, editing, email]);
  const undo = id => act('Undoing…', () => post('discard', { id, rev: find(id)?.draft?._rev }), 'The unpublished change has been undone.');

  // After “Preview” on another page: go to the item.
  useEffect(() => {
    const id = /^#item=([\w-]+)$/.exec(location.hash)?.[1];
    if (items && id) { history.replaceState(null, '', location.pathname); setTimeout(() => show(id), 60); }
  }, [Boolean(items)]);

  useEffect(() => { document.documentElement.classList.toggle('has-staff', Boolean(email)); }, [email]);
  // a finished message leaves by itself; a problem stays until the next action
  useEffect(() => { if (note.kind !== 'done' || !note.text) return; const t = setTimeout(() => setNote({ text: '' }), 7000); return () => clearTimeout(t); }, [note]);

  const choices = (items || []).filter(i => i.type === 'galleryPhoto' && i.live).map(i => i.live);
  const item = sheet?.id ? find(sheet.id) : null;
  return (
    <>
      {email && (
        <aside className="staff-bar" aria-label="Website editing">
          <div className="staff-seg" role="group" aria-label="How to see the website">
            <button type="button" aria-pressed={editing} onClick={() => setEditing(true)}>Editing</button>
            <button type="button" aria-pressed={!editing} onClick={() => setEditing(false)}>As a visitor</button>
          </div>
          <p className={`staff-note is-${note.kind}`} role="status">{note.text || (editing ? 'You can see unpublished changes.' : 'This is what visitors see.')}</p>
          <div className="staff-bar-end">
            <Menu name="add" label="Add" open={menu} setOpen={setMenu} items={[['schoolEvent', 'A date in the calendar'], ['post', 'A story or announcement'], ['galleryPhoto', 'A gallery photograph']].map(([type, label]) => [label, () => setSheet({ name: 'edit', type })])} />
            <button type="button" className="staff-btn is-main" onClick={() => { setProblem(''); setSheet({ name: 'review' }); }}>{changes.length ? `Publish (${changes.length})` : 'Published'}</button>
            <Menu name="account" label="Account" quiet open={menu} setOpen={setMenu} items={[['Change password', () => setSheet({ name: 'password' })], ['Sign out', signOut]]} />
          </div>
        </aside>
      )}
      {sheet?.name === 'edit' && (!sheet.id || item) && (
        <Editor key={sheet.id || sheet.type} type={sheet.type} item={item} imageBase={store.imageBase} choices={choices}
          save={(fields, then) => save(sheet.type, sheet.id, fields, then)} close={() => setSheet(null)} remove={() => { setProblem(''); setSheet({ ...sheet, name: 'delete' }); }} />
      )}
      {sheet?.name === 'password' && <Password email={email} send={guarded} close={() => setSheet(null)} done={() => { setSheet(null); say('Password changed. Anybody else who was signed in has been signed out.'); }} />}
      {sheet?.name === 'review' && <Review changes={changes} busy={busy} problem={problem} close={() => setSheet(null)} edit={(type, id) => setSheet({ name: 'edit', type, id })}
        discard={undo} publish={async list => { if (await publishAll(list)) setSheet(null); }} />}
      {sheet?.name === 'delete' && item && (
        <Sheet small title={`Delete this ${WORDS[item.type]}?`} onClose={() => setSheet(null)}>
          <div className="staff-fields"><p><b>{nameOf(item)}</b></p><p>{item.live ? 'It stays on the website until you publish. Until then you can change your mind.' : 'It has never been published, so it is deleted straight away.'}</p></div>
          <div className="staff-foot"><p className="staff-problem" role="alert">{problem}</p>
            <div className="staff-row"><button type="button" className="staff-btn is-danger" disabled={busy} onClick={async () => { if (await act('Deleting…', () => post('remove', { id: item.id, rev: revOf(item) }), item.live ? 'Marked for removal. Publish to take it off the website.' : 'Deleted.')) setSheet(null); }}>Delete</button>
              <button type="button" className="staff-btn" onClick={() => setSheet(null)}>Keep it</button></div></div>
        </Sheet>
      )}
      {signIn && <SignIn ready={ready} again={Boolean(email)} done={entered} close={() => { setSignIn(false); waiting.current?.reject(); waiting.current = null; }} />}
    </>
  );
}

/** Brings an item on this page into view and marks it for a moment. */
function show(id) {
  const el = document.querySelector(`[data-item="${CSS.escape(id)}"]`)?.closest('li, article');
  if (!el) return;
  const past = el.closest('details'); if (past) past.open = true;
  el.scrollIntoView({ block: 'center' });
  el.classList.add('staff-here'); setTimeout(() => el.classList.remove('staff-here'), 2600);
}
