import React from 'react';
import { Tbc } from './ui.jsx';
import { formatDate, getEvents } from '../../content/news.js';
import { waLink } from '../../siteConfig.js';

export const Meta = ({ post }) => (
  <p className="meta">
    <span>{post.category}</span>
    {post.published_at ? <time dateTime={post.published_at}>{formatDate(post.published_at)}</time> : <Tbc>Date to be added</Tbc>}
  </p>
);

export function Events() {
  const events = getEvents();
  if (!events.length) {
    return (
      <div className="events-none">
        <p className="events-none-title">No dates to show yet</p>
        <p>Term dates and events will appear here once the school office confirms them.</p>
        <a className="arrow" href={waLink('Hello, could you tell me the school term dates?')} target="_blank" rel="noopener">Ask about term dates <span aria-hidden="true">→</span></a>
      </div>
    );
  }
  return (
    <ul className="events">
      {events.map(e => (
        <li key={e.title + e.start_date}>
          <time dateTime={e.start_date}>{formatDate(e.start_date)}{e.end_date && ` to ${formatDate(e.end_date)}`}</time>
          <div><h3>{e.title}</h3>{e.summary && <p>{e.summary}</p>}</div>
        </li>
      ))}
    </ul>
  );
}
