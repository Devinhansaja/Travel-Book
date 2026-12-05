// Travel Book Sri Lanka — zero-dependency Node server
// - Serves the SPA with real, SEO-friendly URLs (/destinations/kandy …) and per-page meta tags
// - Stores booking inquiries in data/inquiries.json
// - Protects the admin API with a bearer token (ADMIN_TOKEN env var)
import http from 'node:http';
import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
// Vercel's filesystem is read-only except /tmp, and /tmp does not survive between instances
const ON_VERCEL = !!process.env.VERCEL;
const WRITE_DIR = ON_VERCEL ? '/tmp/travelbook' : DATA_DIR;
const INQ_FILE = path.join(WRITE_DIR, 'inquiries.json');
const PORT = Number(process.env.PORT || 5173);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || crypto.randomBytes(12).toString('hex');
const SITE = process.env.SITE_URL || (ON_VERCEL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL}` : `http://localhost:${PORT}`);

if (!existsSync(WRITE_DIR)) mkdirSync(WRITE_DIR, { recursive: true });

const { DESTINATIONS, ATTRACTIONS } = await import('./public/js/data.js');
const atlas = await import('./db.js');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.woff2': 'font/woff2'
};

async function readInquiries() {
  try { return JSON.parse(await fs.readFile(INQ_FILE, 'utf8')); } catch { return []; }
}
let writeChain = Promise.resolve();
function saveInquiries(list) {
  writeChain = writeChain.then(() => fs.writeFile(INQ_FILE, JSON.stringify(list, null, 2)));
  return writeChain;
}

function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...headers
  });
  res.end(isObj ? JSON.stringify(body) : body);
}

async function readBody(req, limit = 50_000) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > limit) throw new Error('too large'); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

const clean = (v, max = 500) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const isAdmin = req => {
  const h = req.headers.authorization || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  return t.length === ADMIN_TOKEN.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(ADMIN_TOKEN));
};

// simple in-memory rate limit for public POSTs
const hits = new Map();
function limited(ip) {
  const now = Date.now(); const arr = (hits.get(ip) || []).filter(t => now - t < 60_000);
  arr.push(now); hits.set(ip, arr); return arr.length > 10;
}

// ---------- OpenStreetMap places proxy: mirror fallback + 24 h disk cache ----------
const CACHE_DIR = path.join(WRITE_DIR, 'cache');
if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true });
const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const inflight = new Map();
async function places(query) {
  const key = crypto.createHash('sha1').update(query).digest('hex'), file = path.join(CACHE_DIR, key + '.json');
  try { const st = await fs.stat(file); if (Date.now() - st.mtimeMs < 864e5) return await fs.readFile(file, 'utf8'); } catch {}
  if (inflight.has(key)) return inflight.get(key);
  // Hedged requests: start with the first mirror, add the next one every 5 s; first valid answer wins.
  const p = (async () => {
    const ctl = new AbortController();
    const tryMirror = (u, delay) => new Promise((resolve, reject) => setTimeout(async () => {
      if (ctl.signal.aborted) return reject(new Error('aborted'));
      try {
        const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(query), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'TravelBookSriLanka-platform/1.0' }, signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(60000)]) });
        const txt = await r.text();
        if (r.ok && txt.trimStart().startsWith('{') && !txt.includes('"remark": "runtime error')) resolve(txt); else reject(new Error(`${u} ${r.status}`));
      } catch (e) { reject(e); }
    }, delay));
    try {
      const txt = await Promise.any(MIRRORS.map((u, i) => tryMirror(u, i * 5000)));
      await fs.writeFile(file, txt); return txt;
    } finally { ctl.abort(); }
  })().finally(() => inflight.delete(key));
  inflight.set(key, p); return p;
}

async function api(req, res, url) {
  // ---------- Atlas tourism database ----------
  if (url.pathname.startsWith('/api/atlas/') && req.method === 'GET') {
    const sp = url.searchParams; let m;
    if (url.pathname === '/api/atlas/destinations') return send(res, 200, atlas.listDestinations(), { 'Cache-Control': 'public, max-age=300' });
    if (url.pathname === '/api/atlas/categories') return send(res, 200, atlas.CATEGORY_GROUPS);
    if (url.pathname === '/api/atlas/nearby') {
      const lat = +sp.get('lat'), lng = +sp.get('lng'), radius = Math.min(100000, Math.max(500, +sp.get('radius') || 25000));
      if (!sp.get('lat') || !sp.get('lng') || !Number.isFinite(lat) || !Number.isFinite(lng)) return send(res, 400, { error: 'lat and lng are required' });
      const groups = (sp.get('groups') || '').split(',').filter(Boolean);
      return send(res, 200, { center: { lat, lng }, radius, places: atlas.nearby(lat, lng, radius, groups) });
    }
    if (url.pathname === '/api/atlas/search') return send(res, 200, atlas.searchPlaces(String(sp.get('q') || '').slice(0, 80)));
    if ((m = url.pathname.match(/^\/api\/atlas\/places\/([\w-]+)$/))) { const p = atlas.getPlace(m[1]); return p ? send(res, 200, p) : send(res, 404, { error: 'Place not found' }); }
    if ((m = url.pathname.match(/^\/api\/atlas\/destinations\/([\w-]+)$/))) { const d = atlas.getDestination(m[1]); return d ? send(res, 200, d) : send(res, 404, { error: 'Destination not found' }); }
  }
  if (url.pathname === '/api/atlas/corridor' && req.method === 'POST') {
    let b; try { b = await readBody(req, 60000); } catch { return send(res, 400, { error: 'Invalid body' }); }
    const line = (Array.isArray(b.line) ? b.line : []).slice(0, 400).filter(p => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1])).map(p => [+p[0], +p[1]]);
    return send(res, 200, { places: atlas.corridor(line, Math.min(15000, Math.max(500, +b.buffer || 5000))) });
  }
  if (url.pathname.startsWith('/api/admin/atlas')) {
    if (!isAdmin(req)) return send(res, 401, { error: 'Unauthorized' });
    if (url.pathname === '/api/admin/atlas' && req.method === 'GET') return send(res, 200, { stats: atlas.stats(), places: atlas.adminList(url.searchParams.get('status')) });
    const m = url.pathname.match(/^\/api\/admin\/atlas\/([\w-]+)$/);
    if (m && req.method === 'PATCH') { const b = await readBody(req).catch(() => ({})); const p = atlas.adminUpdate(m[1], b); return p ? send(res, 200, p) : send(res, 404, { error: 'Not found' }); }
  }
  if (url.pathname === '/api/places' && req.method === 'POST') {
    let b; try { b = await readBody(req, 20000); } catch { return send(res, 400, { error: 'Invalid body' }); }
    const q = String(b.q || '');
    if (!q.startsWith('[out:json]') || q.length > 12000 || /\b(out\s+body\s+geom|recurse|>;)/.test(q)) return send(res, 400, { error: 'Query not allowed' });
    try { const txt = await places(q); res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }); return res.end(txt); }
    catch (e) { return send(res, 503, { error: 'OpenStreetMap place servers are busy. Please try again shortly.' }); }
  }
  if (url.pathname === '/api/inquiries' && req.method === 'POST') {
    if (limited(req.socket.remoteAddress)) return send(res, 429, { error: 'Too many requests, try again in a minute.' });
    let b; try { b = await readBody(req); } catch { return send(res, 400, { error: 'Invalid request body' }); }
    const inq = {
      id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: 'new',
      type: clean(b.type, 40) || 'general', name: clean(b.name, 120), email: clean(b.email, 160),
      phone: clean(b.phone, 40), country: clean(b.country, 80), travelers: Math.max(1, Math.min(99, parseInt(b.travelers) || 1)),
      startDate: clean(b.startDate, 20), days: Math.max(0, Math.min(90, parseInt(b.days) || 0)), budget: clean(b.budget, 40),
      subject: clean(b.subject, 200), message: clean(b.message, 3000), context: clean(b.context, 2000)
    };
    if (!inq.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inq.email)) return send(res, 400, { error: 'Please provide your name and a valid email.' });
    const list = await readInquiries(); list.unshift(inq); await saveInquiries(list);
    return send(res, 201, { ok: true, id: inq.id, storage: ON_VERCEL ? 'temporary' : 'saved' });
  }
  if (url.pathname.startsWith('/api/admin/')) {
    if (!isAdmin(req)) return send(res, 401, { error: 'Unauthorized' });
    if (url.pathname === '/api/admin/inquiries' && req.method === 'GET') return send(res, 200, await readInquiries());
    const m = url.pathname.match(/^\/api\/admin\/inquiries\/([\w-]+)$/);
    if (m && req.method === 'PATCH') {
      const b = await readBody(req).catch(() => ({}));
      const list = await readInquiries(); const it = list.find(x => x.id === m[1]);
      if (!it) return send(res, 404, { error: 'Not found' });
      if (['new', 'contacted', 'quoted', 'confirmed', 'closed'].includes(b.status)) it.status = b.status;
      if (typeof b.note === 'string') it.note = clean(b.note, 2000);
      it.updatedAt = new Date().toISOString(); await saveInquiries(list); return send(res, 200, it);
    }
    if (m && req.method === 'DELETE') {
      const list = await readInquiries(); const next = list.filter(x => x.id !== m[1]);
      await saveInquiries(next); return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/admin/check') return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'Not found' });
}

// ---------- SEO: per-route meta ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function metaFor(p) {
  const base = { title: 'Travel Book Sri Lanka — One Island. Endless Journeys.', desc: 'Plan your Sri Lanka journey: real routes, destinations, stays, attractions and curated itineraries. Discover Sri Lanka beyond the ordinary.' };
  let m;
  if ((m = p.match(/^\/destinations\/([\w-]+)\/?$/))) {
    const d = DESTINATIONS.find(x => x.slug === m[1]);
    if (d) return { title: `${d.name}, Sri Lanka — Travel Guide | Travel Book Sri Lanka`, desc: d.tagline + ' ' + d.overview.slice(0, 140), ld: { '@context': 'https://schema.org', '@type': 'TouristDestination', name: d.name, description: d.overview, geo: { '@type': 'GeoCoordinates', latitude: d.lat, longitude: d.lng }, url: SITE + p } };
    return null;
  }
  if ((m = p.match(/^\/attractions\/([\w-]+)\/?$/))) {
    const a = ATTRACTIONS.find(x => x.slug === m[1]);
    if (a) return { title: `${a.name} — Sri Lanka | Travel Book Sri Lanka`, desc: a.desc.slice(0, 160), ld: { '@context': 'https://schema.org', '@type': 'TouristAttraction', name: a.name, description: a.desc, geo: { '@type': 'GeoCoordinates', latitude: a.lat, longitude: a.lng } } };
    return null;
  }
  if ((m = p.match(/^\/discover\/([\w-]+)$/))) {
    const d = atlas.getDestination(m[1]);
    return d ? { title: `Discover ${d.name} — attractions, stays & map | Travel Book Sri Lanka`, desc: `Interactive map of attractions, hotels, restaurants and activities around ${d.name}${d.district ? ', ' + d.district : ''}, Sri Lanka.` } : null;
  }
  if ((m = p.match(/^\/places\/([\w-]+)$/))) {
    const pl = atlas.getPlace(m[1]);
    return pl ? { title: `${pl.name} — ${pl.category}, ${pl.district || 'Sri Lanka'} | Travel Book Sri Lanka`, desc: pl.description, ld: { '@context': 'https://schema.org', '@type': 'TouristAttraction', name: pl.name, description: pl.description, geo: { '@type': 'GeoCoordinates', latitude: pl.lat, longitude: pl.lng }, image: pl.media.filter(x => x.type === 'image').map(x => x.url).slice(0, 3), url: SITE + p } } : null;
  }
  const map = { '/discover': 'Discover Sri Lanka', '/plan': 'Journey Planner', '/destinations': 'Destinations', '/trip': 'My Trip', '/itineraries': 'Itineraries', '/inquire': 'Plan With Us', '/about': 'About Us', '/gallery': 'Gallery', '/credits': 'Media & Data Credits', '/admin': 'Admin' };
  if (map[p]) return { ...base, title: `${map[p]} | Travel Book Sri Lanka` };
  if (p === '/' || p.startsWith('/stay/')) return base;
  return null;
}

let shell;
async function renderShell(p) {
  shell ??= await fs.readFile(path.join(PUBLIC, 'index.html'), 'utf8');
  const meta = metaFor(p);
  const m = meta || { title: 'Page not found | Travel Book Sri Lanka', desc: 'This page does not exist.' };
  const ld = m.ld ? `<script type="application/ld+json">${JSON.stringify(m.ld).replace(/</g, '\\u003c')}</script>` : '';
  const html = shell
    .replace('<title>Travel Book Sri Lanka</title>', `<title>${esc(m.title)}</title>`)
    .replace('<!--META-->', `<meta name="description" content="${esc(m.desc || '')}"><meta property="og:title" content="${esc(m.title)}"><meta property="og:description" content="${esc(m.desc || '')}"><meta property="og:type" content="website"><link rel="canonical" href="${SITE}${p}">${ld}${p === '/admin' ? '<meta name="robots" content="noindex">' : ''}`);
  return { html, status: meta ? 200 : 404 };
}

function sitemap() {
  const urls = ['/', '/plan', '/destinations', '/itineraries', '/inquire', '/about', '/gallery', ...DESTINATIONS.map(d => `/destinations/${d.slug}`), ...ATTRACTIONS.map(a => `/attractions/${a.slug}`),
    '/discover', ...atlas.listDestinations().filter(d => d.count).map(d => `/discover/${d.id}`), ...atlas.db.prepare("SELECT id FROM places WHERE status='published'").all().map(p => `/places/${p.id}`)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>`;
}

export async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (p.startsWith('/api/')) return await api(req, res, url);
    if (p === '/sitemap.xml') return send(res, 200, sitemap(), { 'Content-Type': MIME['.xml'] });
    if (p === '/robots.txt') return send(res, 200, `User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
    // static files
    if (path.extname(p)) {
      const file = path.normalize(path.join(PUBLIC, p));
      if (!file.startsWith(PUBLIC)) return send(res, 403, 'Forbidden');
      try {
        const buf = await fs.readFile(file);
        return send(res, 200, buf, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': p.startsWith('/media/') ? 'public, max-age=604800' : 'no-cache' });
      } catch { return send(res, 404, 'Not found'); }
    }
    const { html, status } = await renderShell(p.replace(/\/$/, '') || '/');
    send(res, status, html, { 'Content-Type': MIME['.html'] });
  } catch (e) {
    console.error(e); send(res, 500, { error: 'Server error' });
  }
}
export default handler;

// Local / self-hosted: run a normal HTTP server. On Vercel, this module's default export (handler) is the function entry point.
if (!ON_VERCEL) {
  http.createServer(handler).listen(PORT, () => {
    console.log(`Travel Book Sri Lanka running at http://localhost:${PORT}`);
    if (!process.env.ADMIN_TOKEN) console.log(`Admin token for this run (set ADMIN_TOKEN to fix it): ${ADMIN_TOKEN}`);
  });
}
