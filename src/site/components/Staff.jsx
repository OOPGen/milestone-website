import React from 'react';
import { useSite } from '../content.js';

/* The places on each page where editing buttons appear. For visitors these are
   empty; the buttons only ask, and the server decides (worker/cms/admin.js). */

const WORDS = { post: 'story', schoolEvent: 'date', galleryPhoto: 'photograph' };
const ADD = { post: 'Write a story', schoolEvent: 'Add a date', galleryPhoto: 'Add a photograph' };
const STATE = { new: 'Not published yet', changed: 'Unpublished changes', removed: 'Will be removed' };

export function Add({ type }) {
  const { tools } = useSite();
  return tools && <button type="button" className="staff-add" onClick={() => tools.edit(type)}><span aria-hidden="true">+</span> {ADD[type]}</button>;
}

export function Tools({ of, type }) {
  const { tools } = useSite();
  if (!tools) return null;
  const name = of.title || of.caption;
  return (
    <div className="staff-tools" data-item={of.id}>
      {of.state && <span className={`staff-state is-${of.state}`}>{STATE[of.state]}</span>}
      {of.state === 'removed'
        ? <button type="button" onClick={() => tools.discard(of.id)} aria-label={`Keep this ${WORDS[type]}: ${name}`}>Keep it</button>
        : <><button type="button" onClick={() => tools.edit(type, of.id)} aria-label={`Edit ${WORDS[type]}: ${name}`}>Edit</button>
            <button type="button" onClick={() => tools.remove(type, of.id)} aria-label={`Delete ${WORDS[type]}: ${name}`}>Delete</button></>}
    </div>
  );
}
