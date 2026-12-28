/* The only place that talks to Sanity. The token stays in the Worker.
   Secrets: SANITY_PROJECT_ID, SANITY_TOKEN (Editor). Optional: SANITY_DATASET. */
const VERSION = 'v2025-02-19';
export const dataset = env => env.SANITY_DATASET || 'production';
export const imageBase = env => `${env.SANITY_IMAGE_BASE || 'https://cdn.sanity.io'}/images/${env.SANITY_PROJECT_ID}/${dataset(env)}`;

const FIELDS = '*[_type in ["post","schoolEvent","galleryPhoto","websiteSetup"]]';

export class SanityError extends Error {
  constructor(status, detail) { super(`sanity ${status} ${detail}`); this.status = status; }
}

async function call(env, host, path, init = {}) {
  const base = env.SANITY_API_BASE || `https://${env.SANITY_PROJECT_ID}.${host}.sanity.io`; // SANITY_API_BASE: tests only
  const res = await fetch(`${base}/${VERSION}${path}`, {
    ...init, headers: { ...init.headers, Authorization: `Bearer ${env.SANITY_TOKEN}` }, signal: AbortSignal.timeout(init.wait || 15000),
  });
  if (!res.ok) throw new SanityError(res.status, (await res.text().catch(() => '')).slice(0, 300));
  return res.json();
}

const query = (env, host, perspective, wait) =>
  call(env, host, `/data/query/${dataset(env)}?perspective=${perspective}&query=${encodeURIComponent(FIELDS)}`, { wait }).then(r => r.result);
/** What visitors may see. */
export const published = env => query(env, 'apicdn', 'published', 4000);
/** Everything, including unpublished versions. Staff only. */
export const everything = env => query(env, 'api', 'raw');

/** All of these changes happen, or none of them. */
export const change = (env, mutations) => call(env, 'api', `/data/mutate/${dataset(env)}?returnIds=true&visibility=sync`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mutations }),
});

export const storeImage = (env, bytes) => call(env, 'api', `/assets/images/${dataset(env)}?filename=photo.jpg`, {
  method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: bytes, wait: 60000,
}).then(r => r.document._id);
