import React from 'react';
import { formatDate, formatRange } from '../../content/news.js';
import { KINDS } from '../../content/cms.js';
import { Arrow } from './ui.jsx';
import { Add, Tools } from './Staff.jsx';
import { useSite } from '../content.js';
import { waLink } from '../../siteConfig.js';

export const Meta = ({ post }) => (
  <p className="meta">
    <span>{post.category}</span>
    {post.published_at && <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>}
  </p>
);

export const isComing = (e, today) => (e.end_date || e.start_date) >= today;

export function EventsHeading({ as: Tag, ...rest }) {
  const { events, today } = useSite().content;
  return <Tag {...rest}>{events.some(e => isComing(e, today)) ? 'Coming up' : 'Term dates'}</Tag>;
}

export const AskForDates = () => (
  <div className="events-none">
    <p>The school office can give you the dates for this year’s terms and holidays.</p>
    <a className="arrow" href={waLink('Hello, could you tell me the school term dates?')} target="_blank" rel="noopener">Ask about term dates <span aria-hidden="true">→</span></a>
  </div>
);

export const EventItem = ({ event: e }) => (
  <li className={`event is-${e.kind}`}>
    <p className="event-when"><time dateTime={e.start_date}>{formatRange(e)}</time>{e.time && <span>{e.time}</span>}</p>
    <div><p className="event-kind">{KINDS[e.kind]}</p><h3>{e.title}</h3>{e.summary && <p className="event-text">{e.summary}</p>}<Tools of={e} type="schoolEvent" /></div>
  </li>
);

/** The next few dates, for the home and news pages. */
export function Events() {
  const { events, today } = useSite().content;
  const coming = events.filter(e => isComing(e, today));
  return (
    <div className="events-short">
      {coming.length ? <ul className="events">{coming.slice(0, 4).map(e => <EventItem event={e} key={e.id} />)}</ul> : <AskForDates />}
      {events.length > 0 && <Arrow href="/calendar">See the school calendar</Arrow>}
      <Add type="schoolEvent" />
    </div>
  );
}
