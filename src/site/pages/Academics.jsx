import React from 'react';
import { Photo, Button } from '../components/ui.jsx';
import { classRange, stages, approach, environment } from '../../content/academics.js';

export default function Academics() {
  return (
    <>
      <section className="aca-open">
        <div className="wrap">
          <h1>Academics</h1>
          <p>We teach children from {classRange}. They grow up quickly, and rarely in a straight line, so our teaching follows three stages, giving each child time to get comfortable at one height before reaching for the next.</p>
        </div>
      </section>

      <section className="chart wrap" aria-labelledby="stages">
        <div className="chart-head">
          <h2 id="stages">Three stages of growing up</h2>
          <p>Think of the pencil marks on a door frame. These describe what children are usually working on, not a test they must pass.</p>
        </div>
        <ol>
          {stages.map(s => (
            <li key={s.id} id={s.id}>
              <div className="chart-name"><h3>{s.name}</h3><p>{s.summary}</p></div>
              <div className="chart-body">
                <ul>{s.focus.map(f => <li key={f}>{f}</li>)}</ul>
                {s.levels.length > 0 && <p className="chart-levels">Classes: {s.levels.map(l => `${l.name} (${l.ages})`).join(', ')}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="method">
        <div className="method-photo"><Photo name="row-jerseys" sizes="(min-width: 900px) 50vw, 100vw" alt="Pupils standing together outside the school in jackets, jerseys and tartan skirts" /></div>
        <div className="method-text">
          <h2>How a new idea is taught</h2>
          <ol>{approach.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
        </div>
      </section>

      <section className="places wrap">
        <h2>Where learning happens</h2>
        <dl>{environment.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        <div className="places-end">
          <p>Not sure which stage suits your child? Tell us their age and we will talk it through.</p>
          <Button href="/admissions#enquire">Ask about a place</Button>
        </div>
      </section>
    </>
  );
}
