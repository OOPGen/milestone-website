import React from 'react';
import { Photo, Cuff, Arrow, Placeholder } from '../components/ui.jsx';
import { activities } from '../../content/academics.js';

const OUTFITS = [
  ['pupils-tracksuits', 'The tracksuit', 'Grey with purple panels, and room to run in.', 'Pupils in grey and purple tracksuits outside the school'],
  ['pupils-jerseys-2', 'The jersey', 'Grey knit with a double purple stripe at the neck and cuffs.', 'Pupils in grey jerseys with purple-striped collars'],
  ['pupils-blazers', 'The blazer', 'Deep burgundy with the school badge, and a hat to match.', 'Pupils in burgundy blazers and hats'],
];

export default function StudentLife() {
  return (
    <>
      <section className="sl-open">
        <Photo name="pupils-jerseys" priority sizes="100vw" alt="Pupils in grey school jerseys, some making peace signs, outside the school" />
        <div className="sl-title wrap"><h1>Student life</h1><p>Friends to sit with, games to join and somebody to tell about it when you get home.</p></div>
      </section>
      <Cuff />

      <section className="day wrap">
        <h2>The small things that make a school day</h2>
        <div className="day-text">
          <p>Ask a young child about school and you will hear about the swing, the story, who sat next to whom and what was in the lunchbox. We take those things seriously, because that is where children learn how to get along.</p>
          <p>Taking turns teaches patience. Climbing teaches courage. Looking after a younger friend teaches kindness, and nobody needs to call it a lesson.</p>
        </div>
      </section>

      <section className="outside">
        <div className="outside-text">
          <h2>Time outdoors</h2>
          <p>Fresh air and a climbing frame do a great deal for a small person. Outdoor play builds strength and balance, and it gives children space to make up their own games and settle their own rules.</p>
          <Arrow href="/gallery">See more photographs</Arrow>
        </div>
        <Photo name="playground" sizes="(min-width: 900px) 40vw, 100vw" alt="Pupils playing on a red, yellow and blue climbing frame in the school playground" />
      </section>

      <section className="outfits" aria-labelledby="outfits">
        <div className="wrap">
          <h2 id="outfits">Dressed for Milestone</h2>
          <p>Our colours are grey and purple. Look for the stripe.</p>
          <ul>{OUTFITS.map(([photo, name, text, alt]) => (
            <li key={photo}><Photo name={photo} sizes="(min-width: 900px) 40vw, 90vw" alt={alt} /><h3>{name}</h3><p>{text}</p></li>
          ))}</ul>
        </div>
      </section>

      <section className="clubs wrap">
        <div><h2>Activities and clubs</h2><Arrow href="/contact">Ask the school</Arrow></div>
        {activities.length
          ? <dl>{activities.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          : <Placeholder title="This year’s activities">The school is confirming which activities are running. They will be listed here. In the meantime, the office can tell you what is on offer.</Placeholder>}
      </section>
    </>
  );
}
