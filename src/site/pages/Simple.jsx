import React from 'react';
import { Button } from '../components/ui.jsx';
import { contact, site } from '../../siteConfig.js';

const Mail = () => <a href={`mailto:${contact.email}`}>{contact.email}</a>;

export const Privacy = () => (
  <div className="legal wrap">
    <h1>Privacy policy</h1>
    <p>We use information submitted through this website only to respond to enquiries, process admissions applications and communicate important school updates.</p>
    <h2>Information we collect</h2>
    <p>Our forms ask for a parent or guardian’s name. The admissions form also asks for your child’s first name and their age or class.</p>
    <h2>How your message reaches us</h2>
    <p>Our forms open WhatsApp with your message written for you. It reaches the school only when you press send, and the school will then see your WhatsApp number. This website does not receive or keep a copy. WhatsApp’s own terms and privacy policy apply.</p>
    <h2>News, dates and photographs</h2>
    <p>The school may keep its news, calendar dates and photographs with a storage service called Sanity. Your browser may load photographs from there. Staff who sign in to edit this website receive a cookie that keeps them signed in for up to eight hours. Visitors do not.</p>
    <h2>How we protect information</h2>
    <p>Access to admissions, messages and documents should be limited to authorised school administrators. We do not sell personal information.</p>
    <h2>Contact</h2>
    <p>For privacy questions, email <Mail />.</p>
  </div>
);

export const Terms = () => (
  <div className="legal wrap">
    <h1>Website terms</h1>
    <p>Website content is provided for general information about {site.name}, its programmes and its admissions process.</p>
    <h2>Applications</h2>
    <p>Submitting an enquiry or application does not guarantee a place. Admissions decisions are made by the school and are subject to availability and verification.</p>
    <h2>Photography and content</h2>
    <p>School photography is published with school-community permission. Please contact the school if you have a concern about an image.</p>
    <h2>Contact</h2>
    <p>Questions may be sent to <Mail />.</p>
  </div>
);

export const NotFound = () => (
  <div className="legal lost wrap">
    <h1>We can’t find that page</h1>
    <p>It may have moved when we rebuilt the website. The menu above will take you to every part of the school, or you can start again from the beginning.</p>
    <Button href="/">Go to the homepage</Button>
  </div>
);
