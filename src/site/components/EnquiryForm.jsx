import React, { useEffect, useRef, useState } from 'react';
import { contact, site, turnstileSiteKey, waLink } from '../../siteConfig.js';

/* One form component for both enquiries. It posts to /api/enquiry (see
   worker/), which validates everything again on the server, checks a honeypot,
   a rate limit and Turnstile, and reports success only after the email provider
   has accepted the message. Limits below match MAX in the Worker. */

const CONTACT_FIELDS = [
  { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email', required: true, max: 200 },
  { name: 'phone', label: 'Phone or WhatsApp', type: 'tel', autoComplete: 'tel', max: 40 },
];
const FORMS = {
  application: {
    button: 'Send enquiry',
    fields: [
      { name: 'parent', label: 'Your name', autoComplete: 'name', required: true, max: 120 },
      ...CONTACT_FIELDS,
      { name: 'child', label: 'Child’s first name', autoComplete: 'off', required: true, max: 120 },
      { name: 'grade', label: 'Child’s age or class', autoComplete: 'off', required: true, max: 60, hint: 'For example, 4 years old' },
      { name: 'note', label: 'Anything you would like to ask?', area: true, max: 2000 },
    ],
  },
  contact: {
    button: 'Send message',
    fields: [
      { name: 'name', label: 'Your name', autoComplete: 'name', required: true, max: 120 },
      ...CONTACT_FIELDS,
      { name: 'message', label: 'Your message', area: true, required: true, max: 4000 },
    ],
  },
};

const EMAIL_RE = /^[^\s@,;:<>()[\]\\]+@[^\s@.,;:<>()[\]\\]+(\.[^\s@.,;:<>()[\]\\]+)+$/;
const PROBLEMS = {
  rate_limit: 'Several messages have been sent from this connection. Please wait ten minutes and try again, or contact us directly.',
  spam: 'We could not complete the security check. Please try it again.',
  default: 'We could not send your message just now, so the school has not received it. Your answers are still here: try again, or reach us directly.',
};

function check(fields, values, consent) {
  const errors = {};
  for (const f of fields) {
    const v = (values[f.name] || '').trim();
    if (f.required && !v) errors[f.name] = `Please fill in “${f.label}”.`;
    else if (v.length > f.max) errors[f.name] = `Please keep this under ${f.max} characters.`;
    else if (f.type === 'email' && v && !EMAIL_RE.test(v)) errors[f.name] = 'Please enter a valid email address, such as name@example.com.';
  }
  if (!consent) errors.consent = 'Please tick this box so that we can reply to you.';
  return errors;
}

export default function EnquiryForm({ type }) {
  const { fields, button } = FORMS[type];
  const form = useRef(null);
  const result = useRef(null);
  const widget = useRef(null);
  const busy = useRef(false);
  const [values, setValues] = useState({});
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle'); // idle | sending | sent | failed
  const [problem, setProblem] = useState('default');
  const [ready, setReady] = useState(false); // enabled only once React is running

  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (!turnstileSiteKey) return;
    let id;
    const render = () => { id = window.turnstile.render(widget.current, { sitekey: turnstileSiteKey }); };
    if (window.turnstile) render();
    else {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.onload = render;
      document.head.appendChild(s);
    }
    return () => { if (id) window.turnstile.remove(id); };
  }, []);

  useEffect(() => { if (state === 'sent' || state === 'failed') result.current?.focus(); }, [state]);

  const showErrors = found => {
    setErrors(found);
    const first = [...fields.map(f => f.name), 'consent'].find(n => found[n]);
    if (first) form.current.elements[first].focus();
  };
  const update = (name, value) => {
    setValues(v => ({ ...v, [name]: value }));
    if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest);
  };

  async function submit(e) {
    e.preventDefault();
    if (busy.current) return;
    const found = check(fields, values, consent);
    if (Object.keys(found).length) return showErrors(found);
    setErrors({});
    busy.current = true;
    setState('sending');
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 20000);
    try {
      const res = await fetch('/api/enquiry', {
        method: 'POST', signal: abort.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type, consent, ...values,
          website: form.current.elements.website.value,
          turnstileToken: form.current.querySelector('[name=cf-turnstile-response]')?.value || '',
          sourcePage: location.pathname,
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) { setValues({}); setConsent(false); setState('sent'); return; }
      if (out.error === 'validation' && out.fields && fields.some(f => out.fields[f.name])) { setState('idle'); return showErrors(out.fields); }
      setProblem(PROBLEMS[out.error] ? out.error : 'default');
      setState('failed');
    } catch {
      setProblem('default');
      setState('failed');
    } finally {
      clearTimeout(timer);
      busy.current = false;
      if (window.turnstile && turnstileSiteKey) window.turnstile.reset();
    }
  }

  if (state === 'sent') {
    return (
      <div className="form-sent" ref={result} tabIndex={-1} role="status">
        <h3>Thank you. Your message has been sent.</h3>
        <p>The school will reply using the contact details you gave.</p>
        <button type="button" className="btn btn-line" onClick={() => setState('idle')}><span>Send another message</span></button>
      </div>
    );
  }

  const whatsapp = waLink([`Hello ${site.name},`, ...fields.filter(f => values[f.name]?.trim()).map(f => `${f.label.replace(/\?$/, '')}: ${values[f.name].trim()}`)].join('\n'));
  const errorId = n => (errors[n] ? `${type}-${n}-error` : undefined);

  return (
    <form ref={form} className="form" noValidate onSubmit={submit} aria-busy={state === 'sending'}>
      {fields.map(f => {
        const id = `${type}-${f.name}`;
        const Tag = f.area ? 'textarea' : 'input';
        return (
          <div className={`field ${f.area ? 'field-wide' : ''}`} key={f.name}>
            <label htmlFor={id}>{f.label}{!f.required && <span> (optional)</span>}</label>
            <Tag id={id} name={f.name} type={f.area ? undefined : f.type || 'text'} rows={f.area ? 5 : undefined}
              autoComplete={f.autoComplete} required={f.required} value={values[f.name] || ''}
              onChange={e => update(f.name, e.target.value)} aria-invalid={errors[f.name] ? true : undefined}
              aria-describedby={[f.hint && `${id}-hint`, errorId(f.name)].filter(Boolean).join(' ') || undefined} />
            {f.hint && <p className="hint" id={`${id}-hint`}>{f.hint}</p>}
            {errors[f.name] && <p className="error" id={errorId(f.name)}>{errors[f.name]}</p>}
          </div>
        );
      })}
      <div className="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="field field-wide">
        <label className="consent">
          <input type="checkbox" name="consent" required checked={consent} aria-invalid={errors.consent ? true : undefined} aria-describedby={errorId('consent')}
            onChange={e => { setConsent(e.target.checked); setErrors(({ consent: _, ...rest }) => rest); }} />
          <span>The school may use these details to reply to me. See our <a href="/privacy">privacy policy</a>.</span>
        </label>
        {errors.consent && <p className="error" id={errorId('consent')}>{errors.consent}</p>}
      </div>
      {turnstileSiteKey && <div className="field-wide" ref={widget} />}
      <div className="field-wide form-end">
        <button type="submit" className="btn" disabled={!ready || state === 'sending'}><span>{state === 'sending' ? 'Sending…' : button}</span></button>
        <p className="sr" role="status">{state === 'sending' ? 'Sending your message' : ''}</p>
        <noscript><p>This form needs JavaScript. Please call {contact.phoneDisplay} or message us on WhatsApp instead.</p></noscript>
      </div>
      {state === 'failed' && (
        <div className="form-failed field-wide" ref={result} tabIndex={-1} role="alert">
          <p><b>Not sent.</b> {PROBLEMS[problem]}</p>
          <p><a className="arrow" href={whatsapp} target="_blank" rel="noopener">Send it on WhatsApp instead</a><a className="arrow" href={contact.phoneHref}>Call {contact.phoneDisplay}</a></p>
        </div>
      )}
    </form>
  );
}
