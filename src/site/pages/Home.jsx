import React from 'react';
import { Photo, Cuff, Button, Arrow, Tbc } from '../components/ui.jsx';
import { Events, Meta } from '../components/News.jsx';
import { hero, intro, hopes } from '../../content/school.js';
import { stages } from '../../content/academics.js';
import { steps } from '../../content/admissions.js';
import { getPosts } from '../../content/news.js';
import { site, contact, waLink } from '../../siteConfig.js';

function Stage({ stage }) {
  return (
    <>
      <h3>{stage.name}</h3>
      <p>{stage.summary}</p>
      <p className="step-levels">{stage.levels.length ? stage.levels.map(l => l.name).join(', ') : <Tbc>Class names to be confirmed</Tbc>}</p>
    </>
  );
}

export default function Home() {
  const [lead, ...more] = getPosts();
  return (
    <>
      <section className="hero">
        <div className="hero-head wrap">
          <h1>{hero.headline.map((line, i) => <span className="line" key={line}><span style={{ '--i': i }}>{line} </span></span>)}</h1>
          {site.tagline && <p className="hero-tag">{site.tagline.split('. ').map((s, i, a) => <span key={s}>{s}{i < a.length - 1 ? '. ' : ''}</span>)}</p>}
        </div>
        <div className="hero-stage">
          <div className="hero-slab">
            <p>{hero.intro}</p>
            <div className="hero-actions">
              <Button href="/admissions" kind="btn-light">Admissions</Button>
              <Arrow href="/about">Discover our school</Arrow>
            </div>
          </div>
          <div className="hero-photo">
            <Photo name="pupils-tracksuits" priority sizes="(min-width: 900px) 70vw, 125vw"
              alt="Milestone pupils in grey and purple tracksuits, smiling and waving together outside the school" />
          </div>
          <Cuff />
        </div>
      </section>

      <section className="intro wrap" id="about">
        <div className="intro-photo">
          <Photo name="pupil-blazer" sizes="(min-width: 900px) 40vw, 90vw" alt="A Milestone pupil in the school’s burgundy blazer, holding on to the climbing frame in the playground" />
        </div>
        <div className="intro-text">
          <h2>{intro.heading}</h2>
          {intro.body.map(p => <p key={p}>{p}</p>)}
          <blockquote>{intro.philosophy}</blockquote>
          <Arrow href="/about">More about Milestone</Arrow>
        </div>
      </section>

      <section className="steps" id="programs">
        <div className="wrap steps-head">
          <h2>Learning goes up in steps</h2>
          <div>
            <p>We think about the junior years as three stages. Each one gives a child what they need to be ready for the next.</p>
            <Arrow href="/academics">Explore academics</Arrow>
          </div>
        </div>
        <div className="wrap steps-stairs">
          <article className="step step-knit"><Stage stage={stages[0]} /></article>
          <article className="step step-photo">
            <Photo name="pupils-jerseys-2" sizes="(min-width: 900px) 33vw, 90vw" alt="Pupils in grey jerseys with purple-striped collars standing together" />
            <div><Stage stage={stages[1]} /></div>
          </article>
          <article className="step step-purple">
            <div><Stage stage={stages[2]} /></div>
            <ul className="step-focus">{stages[2].focus.map(f => <li key={f}>{f}</li>)}</ul>
          </article>
        </div>
      </section>

      <section className="hopes">
        <div className="wrap hopes-grid">
          <div className="hopes-head">
            <h2>We want every child to be…</h2>
            <p>These are the hopes that guide how we teach, how we speak to children and how we welcome families.</p>
          </div>
          <dl>{hopes.map(([word, text]) => <div key={word}><dt>{word}</dt><dd>{text}</dd></div>)}</dl>
        </div>
      </section>

      <section className="life" id="gallery">
        <div className="life-big">
          <Photo name="pupils-jerseys" sizes="(min-width: 900px) 62vw, 100vw" alt="Two rows of pupils in grey jerseys and purple-trimmed hats outside the school" />
        </div>
        <div className="life-text">
          <h2>Peace signs, playtime and plenty of friends</h2>
          <p>School is where children learn to share a climbing frame, wait their turn and pull a face for the camera. Those moments matter as much as the lessons.</p>
          <Arrow href="/student-life">See student life</Arrow>
          <Arrow href="/gallery">Open the gallery</Arrow>
        </div>
        <div className="life-small">
          <Photo name="friends" sizes="(min-width: 900px) 26vw, 45vw" alt="Friends in burgundy blazers posing for the camera" />
        </div>
        <div className="life-mid">
          <Photo name="pupils-jackets" sizes="(min-width: 900px) 34vw, 55vw" alt="Pupils in padded jackets and tartan skirts waving at the camera" />
        </div>
      </section>

      <section className="join" id="admissions">
        <div className="wrap join-grid">
          <div className="join-head">
            <h2>Start with a conversation</h2>
            <p>Choosing a first school is a big decision. Tell us about your child, ask us anything, and come and see the school before you decide.</p>
            <div className="join-actions">
              <Button href="/admissions#enquire">Send an enquiry</Button>
              <Arrow href="/admissions">How admissions work</Arrow>
            </div>
            <dl className="join-contact">
              <div><dt>Call</dt><dd><a href={contact.phoneHref}>{contact.phoneDisplay}</a></dd></div>
              <div><dt>WhatsApp</dt><dd><a href={waLink(`Hello ${site.name}, I would like to ask about admissions.`)} target="_blank" rel="noopener">{contact.whatsappDisplay}</a></dd></div>
              <div><dt>Documents needed</dt><dd><Tbc /></dd></div>
            </dl>
          </div>
          <ol className="road">{steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </div>
      </section>

      <section className="news" id="news-events">
        <div className="wrap">
          <div className="news-head"><h2>News and events</h2><Arrow href="/news">All news</Arrow></div>
          <div className="news-grid">
            <article className="news-lead">
              <a href={`/news/${lead.slug}`}>
                {lead.photo && <Photo name={lead.photo} sizes="(min-width: 900px) 50vw, 90vw" alt="" />}
                <h3>{lead.title}</h3>
              </a>
              <p>{lead.summary}</p>
              <Meta post={lead} />
            </article>
            <div className="news-side">
              {more.slice(0, 2).map(p => (
                <article key={p.slug}><h3><a href={`/news/${p.slug}`}>{p.title}</a></h3><p>{p.summary}</p><Meta post={p} /></article>
              ))}
              <div className="news-events"><h3>Coming up</h3><Events /></div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
