import React, { useEffect, useRef, useState } from 'react';
import { contact, site, waLink } from '../../siteConfig.js';

/* One form component for both enquiries. It turns the answers into a WhatsApp
   message to the school and opens WhatsApp with it ready to send. The parent
   presses send there, so the form never claims that a message was delivered.
   Nothing passes through this website. The email endpoint (/api/enquiry in
   worker/) still exists but is not used by the forms. */

const FORMS = {
  application: {
    opening: `Hello ${site.name}, I would like to ask about a place for my child.`,
    fields: [
      { name: 'parent', label: 'Your name', autoComplete: 'name', required: true, max: 120 },
      { name: 'child', label: 'Child’s first name', autoComplete: 'off', required: true, max: 120 },
      { name: 'grade', label: 'Child’s age or class', autoComplete: 'off', required: true, max: 60, hint: 'For example, 4 years old' },
      { name: 'note', label: 'Anything you would like to ask?', short: 'Question', area: true, max: 1500 },
    ],
  },
  contact: {
    opening: `Hello ${site.name}, I have a message from the website.`,
    fields: [
      { name: 'name', label: 'Your name', autoComplete: 'name', required: true, max: 120 },
      { name: 'message', label: 'Your message', short: 'Message', area: true, required: true, max: 1500 },
    ],
  },
};

function check(fields, values, consent) {
  const errors = {};
  for (const f of fields) {
    const v = (values[f.name] || '').trim();
    if (f.required && !v) errors[f.name] = `Please fill in “${f.label}”.`;
    else if (v.length > f.max) errors[f.name] = `Please keep this under ${f.max} characters.`;
  }
  if (!consent) errors.consent = 'Please tick this box so that we can reply to you.';
  return errors;
}

export default function EnquiryForm({ type }) {
  const { fields, opening } = FORMS[type];
  const form = useRef(null);
  const result = useRef(null);
  const [values, setValues] = useState({});
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [opened, setOpened] = useState(false);
  const [ready, setReady] = useState(false); // enabled only once React is running

  useEffect(() => setReady(true), []);
  useEffect(() => { if (opened) result.current?.focus(); }, [opened]);

  const link = waLink([opening, '', ...fields.filter(f => values[f.name]?.trim())
    .map(f => `${(f.short || f.label).replace('Your name', 'My name')}: ${values[f.name].trim()}`)].join('\n'));

  const update = (name, value) => {
    setValues(v => ({ ...v, [name]: value }));
    if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest);
  };

  function submit(e) {
    e.preventDefault();
    const found = check(fields, values, consent);
    setErrors(found);
    const first = [...fields.map(f => f.name), 'consent'].find(n => found[n]);
    if (first) return form.current.elements[first].focus();
    window.open(link, '_blank', 'noopener');
    setOpened(true);
  }

  if (opened) {
    return (
      <div className="form-sent" ref={result} tabIndex={-1} role="status">
        <h3>Now press send in WhatsApp</h3>
        <p>Your message is written and waiting there. The school receives it only when you press send, and will reply in the same chat.</p>
        <p>Did WhatsApp not open? <a href={link} target="_blank" rel="noopener">Open it here</a> or <a href={contact.phoneHref}>call {contact.phoneDisplay}</a>.</p>
        <button type="button" className="btn btn-line" onClick={() => setOpened(false)}><span>Change my message</span></button>
      </div>
    );
  }

  const errorId = n => (errors[n] ? `${type}-${n}-error` : undefined);

  return (
    <form ref={form} className="form" noValidate onSubmit={submit}>
      {fields.map(f => {
        const id = `${type}-${f.name}`;
        const Tag = f.area ? 'textarea' : 'input';
        return (
          <div className={`field ${f.area || f.name === fields[0].name ? 'field-wide' : ''}`} key={f.name}>
            <label htmlFor={id}>{f.label}{!f.required && <span> (optional)</span>}</label>
            <Tag id={id} name={f.name} type={f.area ? undefined : 'text'} rows={f.area ? 5 : undefined}
              autoComplete={f.autoComplete} required={f.required} value={values[f.name] || ''}
              onChange={e => update(f.name, e.target.value)} aria-invalid={errors[f.name] ? true : undefined}
              aria-describedby={[f.hint && `${id}-hint`, errorId(f.name)].filter(Boolean).join(' ') || undefined} />
            {f.hint && <p className="hint" id={`${id}-hint`}>{f.hint}</p>}
            {errors[f.name] && <p className="error" id={errorId(f.name)}>{errors[f.name]}</p>}
          </div>
        );
      })}
      <div className="field field-wide">
        <label className="consent">
          <input type="checkbox" name="consent" required checked={consent} aria-invalid={errors.consent ? true : undefined} aria-describedby={errorId('consent')}
            onChange={e => { setConsent(e.target.checked); setErrors(({ consent: _, ...rest }) => rest); }} />
          <span>The school may use these details to reply to me. See our <a href="/privacy">privacy policy</a>.</span>
        </label>
        {errors.consent && <p className="error" id={errorId('consent')}>{errors.consent}</p>}
      </div>
      <div className="field-wide form-end">
        <button type="submit" className="btn" disabled={!ready}><span>Continue in WhatsApp</span></button>
        <p className="hint">Opens WhatsApp with your message ready to send to {contact.whatsappDisplay}.</p>
        <noscript><p>This form needs JavaScript. Please call {contact.phoneDisplay} or message us on WhatsApp instead.</p></noscript>
      </div>
    </form>
  );
}
