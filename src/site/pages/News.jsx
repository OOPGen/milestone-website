import React from 'react';
import { Photo, Arrow, Button } from '../components/ui.jsx';
import { Events, EventsHeading, Meta } from '../components/News.jsx';
import { useSite } from '../content.js';
import { Add, Tools } from '../components/Staff.jsx';

export function News() {
  const posts = useSite().content.posts;
  return (
    <div className="paper wrap">
      <header><h1>News &amp; Stories</h1><p>Announcements, notices and stories from school.</p><Add type="post" /></header>
      <div className="paper-grid">
        <div className="paper-posts">
          {posts.map((p, i) => (
            <article key={p.slug} className={p.photo ? 'has-photo' : ''}>
              {p.photo && <a href={`/news/${p.slug}`} tabIndex={-1} aria-hidden="true"><Photo name={p.photo} alt="" priority={i === 0} sizes="(min-width: 900px) 40vw, 90vw" /></a>}
              <div><Meta post={p} /><h2><a href={`/news/${p.slug}`}>{p.title}</a></h2><p>{p.summary}</p><Tools of={p} type="post" /></div>
            </article>
          ))}
          {!posts.length && <p>There are no stories to show at the moment.</p>}
        </div>
        <aside aria-labelledby="events"><EventsHeading as="h2" id="events" /><Events /></aside>
      </div>
    </div>
  );
}

export function Article({ post }) {
  const posts = useSite().content.posts;
  const next = posts[(posts.findIndex(p => p.slug === post.slug) + 1) % posts.length];
  return (
    <article className="story wrap">
      <p className="story-back"><a href="/news"><span aria-hidden="true">←</span> News &amp; Stories</a></p>
      <h1>{post.title}</h1>
      <Meta post={post} />
      <Tools of={post} type="post" />
      {post.photo && <Photo name={post.photo} priority alt="" sizes="(min-width: 900px) 70vw, 100vw" />}
      <div className="story-body">
        <p className="story-summary">{post.summary}</p>
        {post.body.map((p, i) => <p key={i}>{p}</p>)}
        <Button href="/contact">Contact the school</Button>
      </div>
      {next.slug !== post.slug && <div className="story-next"><p>Read next</p><Arrow href={`/news/${next.slug}`}>{next.title}</Arrow></div>}
    </article>
  );
}
