import React, { useEffect, useRef, useState } from 'react';
import { CATEGORIES, KINDS, TAGS, check, toPhoto } from '../../content/cms.js';
import { Photo } from '../components/ui.jsx';
import { preparePhoto, sendPhoto } from './api.js';
import Sheet from './Sheet.jsx';

const NAMES = { post: ['Write a story', 'Edit story'], schoolEvent: ['Add a date', 'Edit date'], galleryPhoto: ['Add a photograph', 'Edit photograph'] };
const BLANK = {
  post: { title: '', category: 'Announcement', summary: '', body: '', published_at: '', photo: null },
  schoolEvent: { title: '', kind: '', start_date: '', end_date: '', time: '', summary: '' },
  galleryPhoto: { photo: null, caption: '', alt: '', tags: [] },
};
/** Only the fields of this kind of content, ready for a form. */
const fill = (type, doc) => Object.fromEntries(Object.entries(BLANK[type]).map(([k, blank]) => {
  const v = doc?.[k];
  return [k, k === 'body' && Array.isArray(v) ? v.join('\n\n') : v ?? blank];
}));

function Field({ name, label, hint, error, optional, children }) {
  const id = `staff-${name}`;
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span> (optional)</span>}</label>
      {children({ id, name, 'aria-invalid': error ? true : undefined, 'aria-describedby': described })}
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

function PhotoField({ value, imageBase, onChange, error, choices, required, onBusy, onProblem }) {
  const input = useRef(null);
  const [state, setState] = useState('');
  const [picking, setPicking] = useState(false);
  async function take(file) {
    if (!file) return;
    onBusy(true);
    try {
      setState('Preparing the photograph…');
      const blob = await preparePhoto(file);
      setState('Uploading the photograph…');
      onChange((await sendPhoto(blob)).photo);
      setState('Photograph uploaded.');
    } catch (err) { setState(''); onProblem(err); }
    finally { onBusy(false); input.current.value = ''; }
  }
  return (
    <div className="field staff-photo" role="group" aria-label="Photograph">
      <p className="staff-label">Photograph{!required && <span> (optional)</span>}</p>
      {value && <Photo name={toPhoto(value, imageBase)} alt="The chosen photograph" sizes="480px" />}
      <div className="staff-row">
        <input ref={input} id="staff-photo" className="sr" type="file" accept="image/jpeg,image/png,image/webp,image/heic" onChange={e => take(e.target.files[0])} aria-describedby={error ? 'staff-photo-error' : undefined} />
        <label className="staff-btn" htmlFor="staff-photo">{value ? 'Replace the photograph' : 'Choose a photograph'}</label>
        {choices.length > 0 && <button type="button" className="staff-btn" aria-expanded={picking} onClick={() => setPicking(p => !p)}>Use one from the gallery</button>}
        {value && !required && <button type="button" className="staff-btn" onClick={() => onChange(null)}>Remove</button>}
      </div>
      {picking && <ul className="staff-pick">{choices.map(c => (
        <li key={c.photo}><button type="button" aria-pressed={value === c.photo} aria-label={c.caption} onClick={() => { onChange(c.photo); setPicking(false); }}><Photo name={toPhoto(c.photo, imageBase)} alt="" sizes="120px" /></button></li>
      ))}</ul>}
      <p className="hint" role="status">{state}</p>
      {error && <p className="error" id="staff-photo-error">{error}</p>}
    </div>
  );
}

/** One form for all three kinds of content. `save(fields, then)` resolves when stored. */
export default function Editor({ type, item, imageBase, choices, save, close, remove }) {
  const start = useRef(fill(type, item?.draft?.removed ? item.live : item?.draft || item?.live));
  const [v, setV] = useState(start.current);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [leaving, setLeaving] = useState(false);
  const form = useRef(null);
  const dirty = JSON.stringify(v) !== JSON.stringify(start.current);

  useEffect(() => {
    if (!dirty) return;
    const warn = e => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (k, value) => { setV(o => ({ ...o, [k]: value })); setErrors(({ [k]: _, ...rest }) => rest); setProblem(''); };
  const bind = k => ({ value: v[k], onChange: e => set(k, e.target.value) });
  const wrong = found => {
    setErrors(found);
    requestAnimationFrame(() => form.current?.querySelector(found.photo ? '#staff-photo' : '[aria-invalid]')?.focus());
  };

  async function go(then) {
    const { errors: found } = check(type, v);
    if (Object.keys(found).length) { setProblem('Please check the marked fields.'); return wrong(found); }
    setBusy(then); setProblem('');
    try { await save(v, then); start.current = v; close(); } catch (err) { setProblem(err.message); if (err.fields) wrong(err.fields); setBusy(''); }
  }
  const tryClose = () => (busy ? null : dirty ? setLeaving(true) : close());

  return (
    <Sheet title={NAMES[type][item ? 1 : 0]} onClose={tryClose}>
      <form ref={form} noValidate onSubmit={e => { e.preventDefault(); go('draft'); }}>
        <div className="staff-fields">
          {type === 'schoolEvent' && <>
            <Field name="title" label="Title" error={errors.title} hint="For example, First term begins">{a => <input {...a} {...bind('title')} />}</Field>
            <fieldset className="field"><legend>What kind of date is it?</legend>
              <div className="staff-choices">{Object.entries(KINDS).map(([k, label]) => <label key={k}><input type="radio" name="kind" value={k} checked={v.kind === k} aria-invalid={errors.kind ? true : undefined} onChange={() => set('kind', k)} /><span>{label}</span></label>)}</div>
              {errors.kind && <p className="error">{errors.kind}</p>}
            </fieldset>
            <div className="staff-two">
              <Field name="start_date" label="First day" error={errors.start_date}>{a => <input type="date" {...a} {...bind('start_date')} />}</Field>
              <Field name="end_date" label="Last day" optional error={errors.end_date}>{a => <input type="date" min={v.start_date || undefined} {...a} {...bind('end_date')} />}</Field>
            </div>
            <Field name="time" label="Time" optional error={errors.time} hint="For example, 9:00am to 12:00pm">{a => <input {...a} {...bind('time')} />}</Field>
            <Field name="summary" label="Details" optional error={errors.summary}>{a => <textarea rows="4" {...a} {...bind('summary')} />}</Field>
          </>}
          {type === 'post' && <>
            <Field name="title" label="Headline" error={errors.title}>{a => <input {...a} {...bind('title')} />}</Field>
            <Field name="category" label="Category" error={errors.category}>{a => <select {...a} {...bind('category')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>}</Field>
            <Field name="summary" label="Short summary" error={errors.summary} hint="One or two sentences, shown in the list of stories">{a => <textarea rows="3" {...a} {...bind('summary')} />}</Field>
            <Field name="body" label="Story" error={errors.body} hint="Leave an empty line to start a new paragraph">{a => <textarea rows="10" {...a} {...bind('body')} />}</Field>
          </>}
          {type !== 'schoolEvent' && <PhotoField value={v.photo} imageBase={imageBase} error={errors.photo} required={type === 'galleryPhoto'} choices={type === 'post' ? choices : []}
            onChange={p => set('photo', p)} onBusy={on => setBusy(on ? 'photo' : '')} onProblem={err => setProblem(err.message)} />}
          {type === 'post' && <Field name="published_at" label="Date to show" optional error={errors.published_at} hint="Leave empty to show no date">{a => <input type="date" {...a} {...bind('published_at')} />}</Field>}
          {type === 'galleryPhoto' && <>
            <Field name="caption" label="Caption" error={errors.caption} hint="Shown under the photograph. Please do not name any child.">{a => <input {...a} {...bind('caption')} />}</Field>
            <Field name="alt" label="Description" error={errors.alt} hint="What the picture shows, for people who cannot see it">{a => <textarea rows="2" {...a} {...bind('alt')} />}</Field>
            <fieldset className="field"><legend>Show it under <span>(optional)</span></legend>
              <div className="staff-choices">{Object.entries(TAGS).map(([k, label]) => <label key={k}><input type="checkbox" checked={v.tags.includes(k)} onChange={e => set('tags', e.target.checked ? [...v.tags, k] : v.tags.filter(t => t !== k))} /><span>{label}</span></label>)}</div>
            </fieldset>
          </>}
        </div>
        <div className="staff-foot">
          <p className="staff-problem" role="alert">{problem}</p>
          {leaving ? (
            <div className="staff-row"><p>Leave without saving your changes?</p><button type="button" className="staff-btn" autoFocus onClick={() => setLeaving(false)}>Keep editing</button><button type="button" className="staff-btn is-danger" onClick={close}>Leave without saving</button></div>
          ) : (
            <div className="staff-row">
              <button type="button" className="btn btn-small" disabled={!!busy} onClick={() => go('publish')}><span>{busy === 'publish' ? 'Publishing…' : 'Publish'}</span></button>
              <button type="button" className="staff-btn" disabled={!!busy} onClick={() => go('preview')}>{busy === 'preview' ? 'Saving…' : 'Preview'}</button>
              <button type="submit" className="staff-btn" disabled={!!busy}>{busy === 'draft' ? 'Saving…' : 'Save for later'}</button>
              {item && !item.draft?.removed && <button type="button" className="staff-btn is-danger" disabled={!!busy} onClick={remove}>Delete</button>}
            </div>
          )}
        </div>
      </form>
    </Sheet>
  );
}
