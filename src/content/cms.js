/* The content staff can edit: news, calendar entries and gallery photographs.

   Shared by the Worker (which checks every save) and the website (which shows
   the same messages before sending). Nothing here is secret.

   In Sanity a published item has a plain id and its unpublished version has
   the id `drafts.<id>`, so both can exist side by side. */
import photos from './photos.json' with { type: 'json' };
import { posts } from './news.js';
import { gallery } from './gallery.js';

export const KINDS = { term: 'Term dates', exam: 'Examinations', holiday: 'Holidays', event: 'School events' };
export const CATEGORIES = ['Announcement', 'Notice', 'School news', 'School life'];
export const TAGS = { uniform: 'In uniform', outdoors: 'Outdoors', team: 'Our team' };
export const TYPES = ['post', 'schoolEvent', 'galleryPhoto'];
export const MIN_PASSWORD = 12;
export const SETUP_ID = 'websiteSetup';

/* ---- What the site starts with, until staff save something ---- */
const seedPosts = posts.map(({ slug, category, title, summary, photo, published_at, body }, i) => ({
  _id: `post-${slug}`, _type: 'post', slug, category, title, summary, photo, body, published_at, added: `2026-01-0${9 - i}T00:00:00Z`,
}));
const seedPhotos = gallery.map(({ photo, alt, caption, tags }, i) => ({
  _id: `photo-${photo}`, _type: 'galleryPhoto', photo, alt, caption, tags, order: i,
}));
export const seeds = [...seedPosts, ...seedPhotos];

/* ---- Dates ---- */
export const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
/** Today in Zimbabwe, as YYYY-MM-DD. */
export const today = () => new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);

/* ---- Checking ---- */
const ASSET = /^image-[a-f0-9]{20,64}-(\d{1,5})x(\d{1,5})-(jpg|png|webp)$/;
export const isPhoto = p => typeof p === 'string' && (Object.hasOwn(photos, p) || ASSET.test(p));

const text = v => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim() : '');
export const slugify = s => text(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');

/** Returns { errors, clean }. `clean` holds only known fields, tidied. */
export function check(type, data) {
  const errors = {}, clean = {};
  const words = (key, label, max, required = true) => {
    const v = text(data?.[key]);
    if (!v && required) errors[key] = `Please fill in “${label}”.`;
    else if (v.length > max) errors[key] = `Please keep this under ${max} characters.`;
    clean[key] = v;
  };
  const day = (key, label, required) => {
    const v = text(data?.[key]);
    if (!v && required) errors[key] = `Please choose the ${label}.`;
    else if (v && !isDate(v)) errors[key] = 'Please choose a real date.';
    clean[key] = v || null;
  };
  const picture = required => {
    const v = data?.photo || null;
    if (v ? !isPhoto(v) : required) errors.photo = 'Please choose a photograph.';
    clean.photo = v;
  };

  if (type === 'schoolEvent') {
    words('title', 'Title', 120); words('time', 'Time', 60, false); words('summary', 'Details', 600, false);
    if (!Object.hasOwn(KINDS, data?.kind)) errors.kind = 'Please choose what kind of date this is.'; else clean.kind = data.kind;
    day('start_date', 'first day', true); day('end_date', 'last day', false);
    if (!errors.start_date && !errors.end_date && clean.end_date && clean.end_date < clean.start_date) errors.end_date = 'The last day cannot be before the first day.';
    if (clean.end_date === clean.start_date) clean.end_date = null;
  } else if (type === 'post') {
    words('title', 'Headline', 140); words('summary', 'Short summary', 300);
    if (!CATEGORIES.includes(data?.category)) errors.category = 'Please choose a category.'; else clean.category = data.category;
    const body = text(Array.isArray(data?.body) ? data.body.join('\n\n') : data?.body);
    if (!body) errors.body = 'Please write the story.'; else if (body.length > 20000) errors.body = 'Please keep this under 20,000 characters.';
    clean.body = body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    day('published_at', 'date', false); picture(false);
  } else if (type === 'galleryPhoto') {
    words('caption', 'Caption', 120); words('alt', 'Description', 250); picture(true);
    clean.tags = [...new Set(Array.isArray(data?.tags) ? data.tags : [])].filter(t => Object.hasOwn(TAGS, t));
  } else errors.form = 'Unknown kind of content.';
  return { errors, clean };
}

/* ---- From stored documents to what the pages show ---- */
const DRAFT = 'drafts.';
export const plainId = id => (id.startsWith(DRAFT) ? id.slice(DRAFT.length) : id);

/** A photograph the pages can draw: a name from photos.json, or a Sanity image. */
export function toPhoto(ref, imageBase) {
  const m = ASSET.exec(ref || '');
  return m ? { src: `${imageBase}/${ref.slice(6).replace(/-(\w+)$/, '.$1')}`, width: +m[1], height: +m[2] } : ref || null;
}

/** Groups documents by item: { id, type, live, draft }. */
export function pair(docs) {
  const items = new Map();
  for (const d of docs) {
    if (!TYPES.includes(d._type)) continue;
    const id = plainId(d._id);
    const item = items.get(id) || { id, type: d._type, live: null, draft: null };
    item[d._id === id ? 'live' : 'draft'] = d;
    items.set(id, item);
  }
  return [...items.values()];
}

/** Everything the pages need. With `drafts`, unpublished changes are applied
    and each changed item carries a `state` of new, changed or removed. */
export function assemble(items, { imageBase, drafts = false, day = today() }) {
  const out = { posts: [], events: [], gallery: [], today: day };
  const into = { post: out.posts, schoolEvent: out.events, galleryPhoto: out.gallery };
  for (const { id, type, live, draft } of items) {
    const doc = drafts ? (draft?.removed ? live : draft || live) : live;
    if (!doc) continue;
    const { _id, _type, _rev, _createdAt, _updatedAt, _system, _originalId, removed, ...fields } = doc;
    const item = { ...fields, id };
    if ('photo' in item) item.photo = toPhoto(item.photo, imageBase);
    if (drafts && draft) item.state = draft.removed ? 'removed' : live ? 'changed' : 'new';
    into[type].push(item);
  }
  const when = p => p.published_at || (p.added || '').slice(0, 10);
  out.posts.sort((a, b) => when(b).localeCompare(when(a)) || (b.added || '').localeCompare(a.added || '') || a.id.localeCompare(b.id));
  out.events.sort((a, b) => a.start_date.localeCompare(b.start_date) || a.title.localeCompare(b.title));
  out.gallery.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  return out;
}

export const startingContent = day => assemble(pair(seeds), { imageBase: '', day });
