/* A stand-in for the parts of Sanity's HTTP API that worker/cms/sanity.js uses:
   query with perspectives, transactions with revision checks, image upload and
   image delivery. Everything is in memory. */
import http from 'node:http';
import { createHash, randomUUID } from 'node:crypto';

export function mockSanity({ port, token }) {
  const state = { docs: new Map(), images: new Map(), down: false, log: [], refuse: false };
  const read = req => new Promise(done => { const parts = []; req.on('data', d => parts.push(d)); req.on('end', () => done(Buffer.concat(parts))); });

  function apply(mutations) {
    const docs = new Map(state.docs), rev = randomUUID();
    const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
    const put = d => {
      if (!d._id || !d._type || Object.keys(d).some(k => k.startsWith('_') && !['_id', '_type'].includes(k))) fail(400, `bad document ${JSON.stringify(Object.keys(d))}`);
      docs.set(d._id, { ...JSON.parse(JSON.stringify(d)), _rev: rev, _createdAt: 'x', _updatedAt: 'x' });
    };
    for (const m of mutations) {
      if (m.create) { if (docs.has(m.create._id)) fail(409, 'exists'); put(m.create); }
      else if (m.createIfNotExists) { if (!docs.has(m.createIfNotExists._id)) put(m.createIfNotExists); }
      else if (m.createOrReplace) put(m.createOrReplace);
      else if (m.delete) { docs.delete(m.delete.id); state.images.delete(m.delete.id); }
      else if (m.patch) {
        const d = docs.get(m.patch.id); if (!d) fail(409, 'not found');
        // the revision check sees the document as it was before this transaction
        if (m.patch.ifRevisionID && state.docs.get(m.patch.id)?._rev !== m.patch.ifRevisionID) fail(409, 'revision');
        const n = { ...d, ...m.patch.set, _rev: rev }; (m.patch.unset || []).forEach(k => delete n[k]); docs.set(m.patch.id, n);
      } else fail(400, 'unknown mutation');
    }
    state.docs = docs;
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const send = (status, body, type = 'application/json') => { res.writeHead(status, { 'Content-Type': type }); res.end(type === 'application/json' ? JSON.stringify(body) : body); };
    const img = /^\/images\/proj\/production\/([a-f0-9]+)-(\d+x\d+)\.jpg$/.exec(url.pathname);
    if (img) { const b = state.images.get(`image-${img[1]}-${img[2]}-jpg`); return b ? send(200, b, 'image/jpeg') : send(404, 'gone', 'text/plain'); }
    state.log.push(`${req.method} ${url.pathname}`);
    if (state.down) return send(500, { error: 'down' });
    if (state.refuse || req.headers.authorization !== `Bearer ${token}`) return send(401, { error: 'unauthorised' });
    const body = await read(req);
    if (url.pathname === '/v2025-02-19/data/query/production') {
      const live = url.searchParams.get('perspective') === 'published';
      const types = [...url.searchParams.get('query').matchAll(/"(\w+)"/g)].map(m => m[1]);
      return send(200, { result: [...state.docs.values()].filter(d => types.includes(d._type) && !(live && d._id.startsWith('drafts.'))) });
    }
    if (url.pathname === '/v2025-02-19/data/mutate/production' && req.method === 'POST') {
      try { apply(JSON.parse(body).mutations); return send(200, { transactionId: 't', results: [] }); } catch (e) { return send(e.status || 400, { error: { description: e.message } }); }
    }
    if (url.pathname === '/v2025-02-19/assets/images/production' && req.method === 'POST') {
      let size = '1x1';
      for (let i = 2; i + 9 < body.length; i += 2 + body.readUInt16BE(i + 2)) if (body[i + 1] >= 0xc0 && body[i + 1] <= 0xc2) { size = `${body.readUInt16BE(i + 7)}x${body.readUInt16BE(i + 5)}`; break; }
      const _id = `image-${createHash('sha1').update(body).digest('hex')}-${size}-jpg`;
      state.images.set(_id, body); return send(200, { document: { _id } });
    }
    send(404, { error: 'no such endpoint' });
  });
  return new Promise(done => server.listen(port, '127.0.0.1', () => done(Object.assign(state, { close: () => server.close() }))));
}
