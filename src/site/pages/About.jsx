import React from 'react';
import { Photo, Cuff, Arrow, Button, Placeholder } from '../components/ui.jsx';
import { vision, mission, values, philosophy, leadership } from '../../content/school.js';

export default function About() {
  return (
    <>
      <section className="about-open wrap">
        <h1>About Milestone</h1>
        <p className="about-lede">We are a junior school in Gweru, Zimbabwe, where young children find their feet, make their first school friends and learn that they can do more than they thought.</p>
      </section>
      <figure className="about-photo">
        <Photo name="pupils-blazers" priority sizes="(min-width: 900px) 78vw, 100vw" alt="Eight Milestone pupils in burgundy blazers and grey jerseys at the school entrance" />
        <figcaption>Blazers, grey jerseys and some very good hats.</figcaption>
      </figure>

      <section className="facing">
        <div className="facing-vision"><h2>Our vision</h2><p>{vision}</p></div>
        <div className="facing-mission"><h2>Our mission</h2><p>{mission}</p></div>
      </section>

      <section className="values wrap">
        <h2>What we value</h2>
        <ul>{values.map(([name, text]) => <li key={name}><h3>{name}</h3><p>{text}</p></li>)}</ul>
      </section>

      <section className="belief">
        <div className="belief-photo"><Photo name="playground" sizes="(min-width: 900px) 36vw, 100vw" alt="Pupils climbing and playing together outdoors" /></div>
        <div className="belief-text">
          <h2>How we think about education</h2>
          {philosophy.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}
          <Arrow href="/academics">Our approach to learning</Arrow>
        </div>
      </section>
      <Cuff />

      <section className="people wrap">
        <div>
          <h2>The people behind the school</h2>
          {leadership.length ? (
            <ul className="leaders">{leadership.map(l => (
              <li key={l.name}>{l.photo && <Photo name={l.photo} sizes="280px" alt={l.name} />}<h3>{l.name}</h3><p className="role">{l.role}</p><p>{l.bio}</p></li>
            ))}</ul>
          ) : (
            <>
              <p>Children do well when the adults around them are kind, steady and pleased to see them. We are looking forward to introducing ours properly.</p>
              <Placeholder title="School leadership">Names, roles and a short welcome from the head of school will be added when the school supplies them.</Placeholder>
            </>
          )}
          <Button href="/contact">Talk to the school</Button>
        </div>
        <Photo name="team-navy" sizes="(min-width: 900px) 34vw, 90vw" alt="Four members of the school team in navy shirts, standing together outside the school" />
      </section>
    </>
  );
}
