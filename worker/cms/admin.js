/* /api/admin/*: what staff can do. Every route except signing in needs a valid
   session, and every change must come from this website's own pages. */
import { MIN_PASSWORD, SETUP_ID, TYPES, assemble, check, pair, plainId, seeds, slugify } from '../../src/content/cms.js';
import { change, everything, imageBase, SanityError, storeImage } from './sanity.js';
import { account } from './password.js';
import { endCookie, newCookie, passwordIsRight, ready, whoIs } from './session.js';
import { forget } from './public.js';

const MAX_PHOTO = 8 * 1024 * 1024;
const ID = /^[A-Za-z0-9][A-Za-z0-9-]{0,110}$/; // no dots: a dot would reach a hidden or draft document
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra },
});
const no = (status, error, message, more) => json({ ok: false, error, message, ...more }, status);
const strip = ({ _createdAt, _updatedAt, _system, _rev, _originalId, ...doc }) => doc;

/** Reads everything once. Before staff first save, the site's built-in content stands in. */
async function load(env) {
  const docs = await everything(env);
  const isSetUp = docs.some(d => d._id === SETUP_ID);
  return { isSetUp, items: pair(isSetUp ? docs : [...seeds, ...docs]) };
}
/** The first save also copies the built-in content into Sanity. */
const setup = isSetUp => (isSetUp ? [] : [...seeds.map(d => ({ createIfNotExists: d })), { createIfNotExists: { _id: SETUP_ID, _type: 'websiteSetup' } }]);

const reply = async env => {
  const { items } = await load(env);
  return json({ ok: true, items, imageBase: imageBase(env) });
};
const stale = () => no(409, 'changed', 'Someone else has just changed this. Close it, look at the newest version and try again.');

async function save(env, data) {
  if (!TYPES.includes(data.type)) return no(400, 'validation', 'Unknown kind of content.');
  const { errors, clean } = check(data.type, data.fields);
  if (Object.keys(errors).length) return no(400, 'validation', 'Please check the marked fields.', { fields: errors });
  const { isSetUp, items } = await load(env);
  const now = data.id ? items.find(i => i.id === data.id && i.type === data.type) : null;
  if (data.id && !now) return no(404, 'missing', 'This no longer exists. It may have been deleted.');
  if (now && (now.draft?._rev || now.live?._rev || null) !== (data.rev || null)) return stale();

  const id = now?.id || `${data.type}-${crypto.randomUUID()}`;
  const before = now?.draft || now?.live;
  const doc = { ...clean, _id: `drafts.${id}`, _type: data.type };
  if (data.type === 'post') {
    doc.added = before?.added || new Date().toISOString();
    // a story keeps its address once it is public, so shared links go on working
    doc.slug = now?.live?.slug;
    if (!doc.slug) {
      const taken = new Set(items.filter(i => i.id !== id).flatMap(i => [i.live?.slug, i.draft?.slug]));
      const base = slugify(clean.title) || 'story';
      doc.slug = base;
      for (let n = 2; taken.has(doc.slug); n++) doc.slug = `${base}-${n}`;
    }
  }
  if (data.type === 'galleryPhoto') doc.order = before?.order ?? Math.min(0, ...items.map(i => Math.min(i.live?.order ?? 0, i.draft?.order ?? 0))) - 1;
  const guard = now?.draft ? [{ patch: { id: doc._id, ifRevisionID: now.draft._rev, unset: ['removed'] } }] : [];
  await change(env, [...setup(isSetUp), ...guard, now?.draft ? { createOrReplace: doc } : { create: doc }]);
  if (now?.draft && now.draft.photo !== doc.photo) await tidyPhotos(env, [now.draft.photo]);
  return json({ ok: true, id });
}

async function remove(env, data) {
  const { isSetUp, items } = await load(env);
  const now = items.find(i => i.id === data.id);
  if (!now) return no(404, 'missing', 'This has already been deleted.');
  if ((now.draft?._rev || now.live?._rev || null) !== (data.rev || null)) return stale();
  const draftId = `drafts.${now.id}`;
  await change(env, [...setup(isSetUp), now.live
    ? { createOrReplace: { ...strip(now.live), _id: draftId, removed: true } } // goes from the website when published
    : { delete: { id: draftId } }]);
  if (!now.live) await tidyPhotos(env, [now.draft?.photo]);
  return json({ ok: true });
}

async function discard(env, data) {
  const { items } = await load(env);
  const now = items.find(i => i.id === data.id);
  if (!now?.draft) return json({ ok: true });
  if (now.draft._rev !== data.rev) return stale();
  await change(env, [{ delete: { id: `drafts.${now.id}` } }]);
  await tidyPhotos(env, [now.draft.photo]);
  return json({ ok: true });
}

/** Publishes exactly the versions the member of staff was looking at. */
async function publish(env, data) {
  const wanted = Array.isArray(data.items) ? data.items.slice(0, 200) : [];
  if (!wanted.length) return no(400, 'validation', 'There is nothing to publish.');
  const { items } = await load(env);
  const mutations = [], photos = [];
  for (const { id, rev } of wanted) {
    const now = items.find(i => i.id === id);
    if (!now?.draft || now.draft._rev !== rev) return stale();
    const draftId = `drafts.${id}`;
    mutations.push({ patch: { id: draftId, ifRevisionID: rev, set: { publishing: true } } }); // fails if it changed since
    if (now.draft.removed) mutations.push({ delete: { id } });
    else {
      const { errors } = check(now.type, now.draft);
      if (Object.keys(errors).length) return no(400, 'validation', `“${now.draft.title || now.draft.caption}” is not complete. Open it and check the fields.`);
      mutations.push({ createOrReplace: { ...strip(now.draft), _id: id } });
    }
    mutations.push({ delete: { id: draftId } });
    photos.push(now.live?.photo);
  }
  await change(env, mutations);
  forget();
  await tidyPhotos(env, photos);
  return json({ ok: true, published: wanted.length });
}

/** Deletes uploaded photographs that nothing uses any more, so a removed
    picture of a child does not stay reachable at its old address. */
async function tidyPhotos(env, refs) {
  const uploads = [...new Set(refs)].filter(r => r?.startsWith('image-'));
  if (!uploads.length) return;
  try {
    const used = new Set((await everything(env)).map(d => d.photo));
    const gone = uploads.filter(r => !used.has(r));
    if (gone.length) await change(env, gone.map(id => ({ delete: { id } })));
  } catch (err) { console.error('cms: could not delete an unused photograph:', err.message); }
}

/** The JPEG without its hidden notes (Exif, XMP, comments), which can hold the
    place where it was taken, or null if this is not a JPEG. Safari adds such a
    block to every picture it makes, so it is removed here, not refused. */
function cleanJpeg(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const keep = [b.subarray(0, 2)];
  for (let i = 2; i + 4 < b.length;) {
    const kind = b[i + 1], size = 2 + (b[i + 2] << 8) + b[i + 3];
    if (b[i] !== 0xff || size < 4) return null;
    if (kind === 0xda) return new Blob([...keep, b.subarray(i)]).arrayBuffer();
    const notes = kind === 0xfe || (kind >= 0xe1 && kind <= 0xef && kind !== 0xe2 && kind !== 0xee); // e2: colours, ee: colour format
    if (!notes) keep.push(b.subarray(i, i + size));
    i += size;
  }
  return null;
}
async function upload(request, env) {
  if (request.headers.get('Content-Type') !== 'image/jpeg') return no(415, 'photo', 'Only photographs can be uploaded.');
  if (Number(request.headers.get('Content-Length')) > MAX_PHOTO) return no(413, 'photo', 'This photograph is too large.');
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_PHOTO) return no(413, 'photo', 'This photograph is too large.');
  const clean = await cleanJpeg(bytes);
  if (!clean) return no(400, 'photo', 'This file could not be read as a photograph.');
  const photo = await storeImage(env, clean);
  return json({ ok: true, photo, imageBase: imageBase(env) });
}

/** Asks for the present password again, so an unattended screen is not enough. */
async function changePassword(request, env, who, { current, next }) {
  if (typeof current !== 'string' || typeof next !== 'string') return no(400, 'bad_request', 'Not understood.');
  if (next.length < MIN_PASSWORD || next.length > 200) return no(400, 'validation', 'Please check the marked fields.', { fields: { next: `Please use between ${MIN_PASSWORD} and 200 characters.` } });
  if (next === current) return no(400, 'validation', 'Please check the marked fields.', { fields: { next: 'Please choose a different password from the one you use now.' } });
  if (await tooMany(env, request)) return no(429, 'wait', 'Too many tries. Please wait a minute, then try again.');
  if (!(await passwordIsRight(env, who.email, current))) return no(400, 'validation', 'The password was not changed.', { fields: { current: 'This is not the password you use now.' } });
  await account(env).choose(next);
  return json({ ok: true }, 200, { 'Set-Cookie': await newCookie(env) });
}

async function tooMany(env, request) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  for (const [limit, key] of [[env.SIGN_IN_LIMIT, ip], [env.SIGN_IN_LIMIT_ALL, 'all']]) {
    if (limit && !(await limit.limit({ key })).success) return true;
  }
  return false;
}

export async function admin(request, env, path) {
  const action = path.slice('/api/admin/'.length);
  if (action === 'session' && request.method === 'GET') {
    const who = await whoIs(request, env);
    return json({ ok: true, ready: ready(env), email: who?.email || null });
  }
  if (!ready(env)) return no(503, 'not_ready', 'Staff sign-in is not switched on yet.');

  if (action !== 'content') {
    if (request.method !== 'POST') return no(405, 'method', 'Not allowed.');
    if (request.headers.get('Origin') !== new URL(request.url).origin) return no(403, 'origin', 'Not allowed.');
  }
  try {
    if (action === 'upload') return (await whoIs(request, env)) ? await upload(request, env) : no(401, 'signed_out', 'Please sign in again.');

    let data = {};
    if (request.method === 'POST') {
      if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return no(415, 'bad_request', 'Not allowed.');
      const raw = await request.text();
      if (raw.length > 60000) return no(413, 'bad_request', 'This is too long.');
      try { data = JSON.parse(raw); } catch { return no(400, 'bad_request', 'Not understood.'); }
      if (!data || typeof data !== 'object') return no(400, 'bad_request', 'Not understood.');
    }
    if (action === 'login') {
      if (await tooMany(env, request)) return no(429, 'wait', 'Too many tries. Please wait a minute, then try again.');
      if (!(await passwordIsRight(env, data.email ?? '', data.password ?? ''))) return no(401, 'wrong', 'The email or password is not right.');
      return json({ ok: true, email: env.ADMIN_EMAIL.trim() }, 200, { 'Set-Cookie': await newCookie(env) });
    }
    if (action === 'logout') return json({ ok: true }, 200, { 'Set-Cookie': endCookie });

    const who = await whoIs(request, env);
    if (!who) return no(401, 'signed_out', 'Please sign in again.');
    if (action === 'password') return await changePassword(request, env, who, data);
    if (data.id !== undefined && data.id !== null && (typeof data.id !== 'string' || !ID.test(data.id))) return no(400, 'bad_request', 'Not understood.');

    if (action === 'content' && request.method === 'GET') return await reply(env);
    if (action === 'save') return await save(env, data);
    if (action === 'remove') return await remove(env, data);
    if (action === 'discard') return await discard(env, data);
    if (action === 'publish') return await publish(env, data);
    return no(404, 'not_found', 'Not found.');
  } catch (err) {
    console.error('cms:', err instanceof Error ? err.message : err);
    if (err instanceof SanityError && err.status === 409) return stale();
    if (err instanceof SanityError && [401, 403].includes(err.status)) return no(502, 'storage', 'Sanity did not accept the website’s key. Nothing was saved. Please ask whoever set up the website to check it.');
    if (['login', 'password'].includes(action)) return no(502, 'storage', 'The password could not be checked just now. Please try again.');
    return no(502, 'storage', 'The content store could not be reached. Nothing was saved. Please try again.');
  }
}
