import React, { useState } from 'react';
import { KINDS } from '../../content/cms.js';
import { formatDate } from '../../content/news.js';
import { AskForDates, EventItem, isComing } from '../components/News.jsx';
import { Add } from '../components/Staff.jsx';
import { useSite } from '../content.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const at = iso => new Date(iso + 'T12:00:00Z');
const iso = d => d.toISOString().slice(0, 10);
const monthName = m => at(m + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const step = (m, by) => { const d = at(m + '-01'); d.setUTCMonth(d.getUTCMonth() + by); return iso(d).slice(0, 7); };
// a day inside a term shows the exam, holiday or event that falls on it
const special = list => list.find(e => e.kind !== 'term') || list[0];
const on = (e, day) => e.start_date <= day && (e.end_date || e.start_date) >= day;

/** The weeks of a month, Monday first, with null outside it. */
function weeks(month) {
  const first = at(month + '-01');
  const days = Array((first.getUTCDay() + 6) % 7).fill(null);
  for (const d = first; iso(d).startsWith(month); d.setUTCDate(d.getUTCDate() + 1)) days.push(iso(d));
  while (days.length % 7) days.push(null);
  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
}

function Month({ events, today, day, pick }) {
  const next = events.find(e => isComing(e, today));
  const [month, setMonth] = useState((next && next.start_date > today ? next.start_date : today).slice(0, 7));
  return (
    <section className="month" aria-label="Month view">
      <div className="month-top">
        <button type="button" onClick={() => setMonth(step(month, -1))} aria-label="Previous month"><span aria-hidden="true">←</span></button>
        <h2 aria-live="polite">{monthName(month)}</h2>
        <button type="button" onClick={() => setMonth(step(month, 1))} aria-label="Next month"><span aria-hidden="true">→</span></button>
      </div>
      <table>
        <thead><tr>{DAYS.map(d => <th scope="col" key={d}><abbr title={d}>{d.slice(0, 2)}</abbr></th>)}</tr></thead>
        <tbody>
          {weeks(month).map((week, i) => (
            <tr key={i}>
              {week.map((d, j) => {
                if (!d) return <td key={j} />;
                const here = events.filter(e => on(e, d));
                const n = +d.slice(8);
                return (
                  <td key={j} aria-current={d === today ? 'date' : undefined}>
                    {here.length
                      ? <button type="button" className={`is-${special(here).kind}`} aria-pressed={day === d} onClick={() => pick(day === d ? null : d)} aria-label={`${formatDate(d)}: ${here.map(e => e.title).join(', ')}`}>{n}</button>
                      : <span>{n}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const Dates = ({ events }) => {
  const months = new Map();
  for (const e of events) { const m = e.start_date.slice(0, 7); months.set(m, [...(months.get(m) || []), e]); }
  return [...months].map(([m, list]) => (
    <section className="cal-month" key={m}><h2>{monthName(m)}</h2><ul className="events">{list.map(e => <EventItem event={e} key={e.id} />)}</ul></section>
  ));
};

export default function Calendar() {
  const { events, today } = useSite().content;
  const [kind, setKind] = useState('all');
  const [day, setDay] = useState(null);
  const kinds = Object.entries(KINDS).filter(([k]) => events.some(e => e.kind === k));
  const some = events.filter(e => (kind === 'all' || e.kind === kind) && (!day || on(e, day)));
  const coming = day ? some : some.filter(e => isComing(e, today));
  const past = day ? [] : some.filter(e => !isComing(e, today)).reverse();

  return (
    <div className="cal wrap">
      <header>
        <h1>School Calendar</h1>
        <p>Term dates, examinations, holidays and school events.</p>
        <Add type="schoolEvent" />
      </header>
      {!events.length ? <AskForDates /> : (
        <div className="cal-grid">
          <Month events={events.filter(e => kind === 'all' || e.kind === kind)} today={today} day={day} pick={setDay} />
          <div>
            {kinds.length > 1 && (
              <div className="filters" role="group" aria-label="Show">
                {[['all', 'All dates'], ...kinds].map(([k, label]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setDay(null); }}>{label}</button>)}
              </div>
            )}
            <p className="sr" role="status">{coming.length} dates shown</p>
            {day && <p className="cal-day">Showing {formatDate(day)}. <button type="button" onClick={() => setDay(null)}>Show all dates</button></p>}
            {coming.length ? <Dates events={coming} /> : <p className="cal-none">There are no more dates of this kind at the moment.</p>}
            {past.length > 0 && <details className="cal-past"><summary>Earlier dates</summary><Dates events={past} /></details>}
          </div>
        </div>
      )}
    </div>
  );
}
