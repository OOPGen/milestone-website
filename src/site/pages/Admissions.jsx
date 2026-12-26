import React from 'react';
import { Photo, Button, Placeholder } from '../components/ui.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';
import { steps, requirements, faqs } from '../../content/admissions.js';
import { contact, site, waLink } from '../../siteConfig.js';

export default function Admissions() {
  return (
    <>
      <section className="adm-open">
        <div className="wrap">
          <div className="adm-title">
            <h1>Joining Milestone</h1>
            <p>Four steps, with a real person at each one. You do not need any paperwork to begin.</p>
            <Button href="#enquire" kind="btn-light">Start an enquiry</Button>
          </div>
          <Photo name="pupils-blazers" priority sizes="(min-width: 900px) 42vw, 90vw" alt="Pupils in burgundy blazers and matching hats smiling at the camera" />
        </div>
      </section>

      <section className="path wrap" aria-labelledby="process">
        <h2 id="process">How it works</h2>
        <ol className="road road-wide">{steps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </section>

      <section className="enquire" id="enquire">
        <div className="wrap enquire-grid">
          <div className="enquire-side">
            <h2>Tell us about your child</h2>
            <p>A few details are enough. The school will reply to arrange a conversation or a visit.</p>
            <h3>Prefer to talk?</h3>
            <p><a href={contact.phoneHref}>Call {contact.phoneDisplay}</a></p>
            <p><a href={waLink(`Hello ${site.name}, I would like to ask about admissions.`)} target="_blank" rel="noopener">WhatsApp {contact.whatsappDisplay}</a></p>
          </div>
          <EnquiryForm type="application" />
        </div>
      </section>

      <section className="needs wrap">
        <div>
          <h2>What you will need</h2>
          {requirements.length
            ? <ul className="ticks">{requirements.map(([t, d]) => <li key={t}><b>{t}</b> {d}</li>)}</ul>
            : <Placeholder title="Admission requirements">The school is confirming which documents and forms it asks for. Until they are listed here, please check with the office.</Placeholder>}
        </div>
        <div>
          <h2>Questions parents ask</h2>
          <div className="faqs">{faqs.map(([q, a]) => <details key={q} name="faq"><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </section>
    </>
  );
}
