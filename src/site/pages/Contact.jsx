import React from 'react';
import { Button, Tbc, Photo } from '../components/ui.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';
import { contact, site, waLink } from '../../siteConfig.js';

export default function Contact() {
  return (
    <>
      <section className="con-open wrap">
        <h1>Contact us</h1>
        <ul className="con-lines">
          <li><span>Call</span><a href={contact.phoneHref}>{contact.phoneDisplay}</a></li>
          <li><span>WhatsApp</span><a href={waLink(`Hello ${site.name}, I have a question.`)} target="_blank" rel="noopener">{contact.whatsappDisplay}</a></li>
          <li><span>Email</span><a className="con-email" href={`mailto:${contact.email}`}>{contact.email.split('@')[0]}<wbr />@{contact.email.split('@')[1]}</a></li>
        </ul>
      </section>
      <section className="con-main">
        <div className="wrap con-grid">
          <div className="con-form"><h2>Send a message</h2><p>For anything about the school. To ask about a place for your child, the <a href="/admissions#enquire">admissions enquiry form</a> is quicker.</p><EnquiryForm type="contact" /></div>
          <div className="con-place">
            <Photo name="team-red" sizes="(min-width: 900px) 36vw, 90vw" alt="Members of staff standing at the entrance to the school" />
            <h2>Find us</h2>
            <address>{contact.address}</address>
            {contact.mapUrl
              ? <Button href={contact.mapUrl} target="_blank" rel="noopener">Get directions</Button>
              : <p>Map and directions: <Tbc /><br />Please message us before you travel and we will tell you how to find the gate.</p>}
            <h3>School hours</h3>
            <p>{contact.hours || <Tbc />}</p>
          </div>
        </div>
      </section>
    </>
  );
}
