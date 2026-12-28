/* Requests to /api/admin. The browser holds no password and no Sanity key;
   the session cookie cannot be read by scripts. */
export class Problem extends Error {
  constructor(body, status) { super(body.message || 'Something went wrong. Please try again.'); this.code = body.error; this.fields = body.fields; this.status = status; }
}

async function ask(action, init) {
  let res, body;
  try {
    res = await fetch(`/api/admin/${action}`, { credentials: 'same-origin', ...init });
    body = await res.json();
  } catch { throw new Problem({ error: 'offline', message: 'The website could not be reached. Check your connection, then try again.' }); }
  if (!res.ok) throw new Problem(body, res.status);
  return body;
}
export const get = action => ask(action);
export const post = (action, data = {}) => ask(action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });

const LONGEST = 2200; // px

/** Makes a photograph a sensible size and redraws it as a plain JPEG. That also
    leaves behind hidden details such as where the picture was taken. */
export async function preparePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, LONGEST / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale); canvas.height = Math.round(img.naturalHeight * scale);
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', .88));
    if (!blob) throw new Error('empty');
    return blob;
  } catch { throw new Problem({ error: 'photo', message: 'This file could not be opened as a photograph. Please choose a JPG, PNG or WebP picture.' }); }
  finally { URL.revokeObjectURL(url); }
}
export const sendPhoto = blob => ask('upload', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
