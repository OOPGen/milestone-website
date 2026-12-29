import React, { useState } from 'react';
import { MIN_PASSWORD } from '../../content/cms.js';
import { post } from './api.js';
import Sheet from './Sheet.jsx';

const FIELDS = [['current', 'Password you use now', 'current-password'], ['next', 'New password', 'new-password'], ['again', 'New password again', 'new-password']];

export default function Password({ email, send, done, close }) {
  const [v, setV] = useState({ current: '', next: '', again: '' });
  const [shown, setShown] = useState(false);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const wrong = found => { setErrors(found); requestAnimationFrame(() => form.querySelector('[aria-invalid]')?.focus()); };
    const found = {};
    if (!v.current) found.current = 'Please type the password you use now.';
    if (v.next.length < MIN_PASSWORD) found.next = `Please use at least ${MIN_PASSWORD} characters.`;
    else if (v.next === v.current) found.next = 'Please choose a different password from the one you use now.';
    if (v.again !== v.next) found.again = 'This is not the same as the new password.';
    setProblem(''); wrong(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try { await send(() => post('password', { current: v.current, next: v.next })); done(); } catch (err) {
      setProblem(err.message); setBusy(false);
      if (err.fields) wrong(err.fields);
    }
  }
  return (
    <Sheet small title="Change password" onClose={() => !busy && close()}>
      <form noValidate onSubmit={submit}>
        <div className="staff-fields">
          <p>Everybody who uses this sign-in will need the new password.</p>
          <input className="sr" type="email" name="email" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden="true" />
          {FIELDS.map(([k, label, auto]) => (
            <div className="field" key={k}>
              <label htmlFor={`staff-${k}`}>{label}</label>
              <input id={`staff-${k}`} type={shown ? 'text' : 'password'} autoComplete={auto} autoCapitalize="none" spellCheck={false} value={v[k]} onChange={e => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); }}
                aria-invalid={errors[k] ? true : undefined} aria-describedby={errors[k] ? `staff-${k}-error` : k === 'next' ? 'staff-next-hint' : undefined} />
              {k === 'next' && <p className="hint" id="staff-next-hint">At least {MIN_PASSWORD} characters. Three or four unrelated words work well.</p>}
              {errors[k] && <p className="error" id={`staff-${k}-error`}>{errors[k]}</p>}
            </div>
          ))}
          <div className="field"><label className="consent"><input type="checkbox" checked={shown} onChange={e => setShown(e.target.checked)} />Show the passwords</label></div>
        </div>
        <div className="staff-foot"><p className="staff-problem" role="alert">{problem}</p><button className="btn" disabled={busy}><span>{busy ? 'Changing…' : 'Change password'}</span></button></div>
      </form>
    </Sheet>
  );
}
