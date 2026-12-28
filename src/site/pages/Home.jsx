import React from 'react';
import { Photo, Button, Arrow, Label } from '../components/ui.jsx';
import Hero from '../components/Hero.jsx';
import Icon from '../components/Icon.jsx';
import { Events, EventsHeading, Meta } from '../components/News.jsx';
import { hero, intro, pillars, values } from '../../content/school.js';
import { classRange, stages, strengths } from '../../content/academics.js';
import { steps } from '../../content/admissions.js';
import { useSite } from '../content.js';
import { Add, Tools } from '../components/Staff.jsx';
import { site, contact, waLink } from '../../siteConfig.js';

const STAGE_PHOTOS = [
  ['row-tracksuits', 'Young pupils in grey and purple tracksuits, smiling and waving together'],
  ['row-jerseys', 'Two rows of pupils in grey jerseys with purple-striped collars'],
  ['row-blazers', 'Pupils in burgundy blazers, grey hats and wide-brimmed school hats'],
];

// [photo, place in the layout, sizes, description]
const LIFE = [
  ['close-tartan', 'a', '(min-width: 900px) 36vw, 92vw', 'Pupils in school jackets and tartan skirts, one waving at the camera'],
  ['playground', 'b', '(min-width: 900px) 34vw, 60vw', 'A pupil in a burgundy blazer on the climbing frame, with friends behind'],
  ['row-jackets', 'c', '(min-width: 900px) 64vw, 120vw', 'Pupils in padded school jackets gathered on the grass'],
  ['close-hat', 'd', '(min-width: 900px) 20vw, 40vw', 'Two pupils in grey jerseys, one in a knitted school hat'],
  ['close-jerseys', 'e', '(min-width: 900px) 38vw, 92vw', 'Pupils in grey jerseys making peace signs'],
];

export default function Home() {
  const { posts } = useSite().content;
  return (
    <>
      <Hero {...hero} />

      <section className="welcome" id="about">
        <div className="wrap welcome-grid">
          <figure className="welcome-photo px"><Photo name="entrance" sizes="(min-width: 900px) 44vw, 92vw" alt="Four members of staff at the school entrance, beneath the painted Level Up Academy sign" /></figure>
          <div className="welcome-text">
            <Label>Welcome to Milestone</Label>
            <h2>{intro.heading}</h2>
            <div className="welcome-body">{intro.body.map(p => <p key={p}>{p}</p>)}<Arrow href="/about">More about our school</Arrow></div>
          </div>
          <blockquote>{intro.philosophy}</blockquote>
        </div>
      </section>

      <section className="pillars">
        <div className="wrap">
          <div className="pillars-head"><Label>Our educational philosophy</Label><h2>Small steps, taken well</h2></div>
          <ul>{pillars.map(([name, text, icon]) => <li className="card" key={name}><Icon name={icon} /><h3>{name}</h3><p>{text}</p></li>)}</ul>
        </div>
      </section>

      <section className="prog" id="programs">
        <div className="wrap prog-head">
          <Label>Academics</Label>
          <h2>From {classRange.replace('Baby Class', 'Baby\u00a0Class').replace('Grade 2', 'Grade\u00a02')}</h2>
          <div><p>We think about the junior years as three stages. Each one gives a child what they need to be ready for the next.</p><Arrow href="/academics">Explore academics</Arrow></div>
        </div>
        {stages.map((s, i) => (
          <article className="prog-row" key={s.id}>
            <div className="prog-photo px"><Photo name={STAGE_PHOTOS[i][0]} sizes="(min-width: 900px) 62vw, 130vw" alt={STAGE_PHOTOS[i][1]} /></div>
            <div className="prog-text"><h3>{s.name}</h3><p>{s.summary}</p><ul>{s.focus.map(f => <li key={f}>{f}</li>)}</ul></div>
          </article>
        ))}
      </section>

      <section className="why dark">
        <div className="wrap">
          <div className="why-head"><h2>Why families choose Milestone</h2><p>What the school offers, inside the classroom and beyond it.</p></div>
          <ul>{strengths.map(([name, text, icon]) => <li className="card" key={name}><Icon name={icon} /><div><h3>{name}</h3><p>{text}</p></div></li>)}</ul>
        </div>
      </section>

      <section className="life" id="gallery">
        <div className="life-text">
          <h2>Peace signs, playtime and plenty of friends</h2>
          <p>School is where children learn to share a climbing frame, wait their turn and pull a face for the camera. Those moments matter as much as the lessons.</p>
          <div><Arrow href="/student-life">See campus life</Arrow><Arrow href="/gallery">Open the gallery</Arrow></div>
        </div>
        {LIFE.map(([name, area, sizes, alt]) => <a className={`px life-${area}`} href="/gallery" aria-label={`${alt}. Open the gallery`} key={name}><Photo name={name} sizes={sizes} alt="" /></a>)}
      </section>

      <section className="words">
        <div className="wrap">
          <h2>What we value</h2>
          <dl>{values.map(([word, text], i) => <div key={word} style={{ '--i': i }}><dt>{word}</dt><dd>{text}</dd></div>)}</dl>
        </div>
      </section>

      <section className="join dark" id="admissions">
        <div className="wrap join-grid">
          <div className="join-head">
            <Label>Admissions, {classRange}</Label>
            <h2>Start with a conversation</h2>
            <p>Choosing a first school is a big decision. Tell us about your child, ask us anything, and come and see the school before you decide.</p>
            <div className="join-actions">
              <Button href="/admissions#enquire" kind="btn-gold">Send an enquiry</Button>
              <Arrow href="/admissions">How admissions work</Arrow>
            </div>
          </div>
          <figure className="join-photo px"><Photo name="team-close" sizes="(min-width: 900px) 34vw, 90vw" alt="Four members of the school team in navy shirts, smiling outside the school" /></figure>
          <ol>{steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
          <dl className="join-contact">
            <div><dt>Call the school</dt><dd><a href={contact.phoneHref}>{contact.phoneDisplay}</a></dd></div>
            <div><dt>WhatsApp</dt><dd><a href={waLink(`Hello ${site.name}, I would like to ask about admissions.`)} target="_blank" rel="noopener">{contact.whatsappDisplay}</a></dd></div>
            <div><dt>School hours</dt><dd>{contact.hours}</dd></div>
          </dl>
        </div>
      </section>

      <section className="news" id="news-events">
        <div className="wrap">
          <div className="news-head"><h2>News and stories</h2><Arrow href="/news">All stories</Arrow><Add type="post" /></div>
          <div className="news-grid">
            {posts.slice(0, 3).map((p, i) => (
              <article key={p.slug}>
                <a href={`/news/${p.slug}`}>
                  {p.photo && <span className="px"><Photo name={p.photo} sizes={i ? '(min-width: 900px) 24vw, 90vw' : '(min-width: 900px) 48vw, 90vw'} alt="" /></span>}
                  <h3>{p.title}</h3>
                </a>
                <p>{p.summary}</p>
                <Meta post={p} />
                <Tools of={p} type="post" />
              </article>
            ))}
          </div>
          <div className="news-events"><EventsHeading as="h3" /><Events /></div>
        </div>
      </section>
    </>
  );
}
