// Travel Book Sri Lanka tourism database (SQLite via node:sqlite) — places, destinations, town relationships, media
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const BUNDLED_DB = path.join(ROOT, 'data', 'kandorva.db');
// On Vercel the deployment is read-only: work on a copy in /tmp (admin edits there are temporary).
export const DB_FILE = process.env.KANDORVA_DB || (process.env.VERCEL ? (() => { const t = '/tmp/kandorva.db'; if (!fs.existsSync(t)) fs.copyFileSync(BUNDLED_DB, t); return t; })() : BUNDLED_DB);
export const db = new DatabaseSync(DB_FILE);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS destinations (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, region TEXT, province TEXT, district TEXT,
  lat REAL, lng REAL, osm TEXT);
CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT, category_group TEXT, description TEXT, extract TEXT,
  region TEXT, province TEXT, district TEXT, lat REAL, lng REAL,
  verification TEXT, verification_note TEXT, status TEXT DEFAULT 'draft',
  osm TEXT, osm_class TEXT, wiki TEXT, wikidata TEXT,
  opening_hours TEXT, fee TEXT, website TEXT, phone TEXT, wheelchair TEXT,
  map_search TEXT, image_research TEXT, verified_at TEXT, updated_at TEXT);
CREATE INDEX IF NOT EXISTS places_geo ON places(lat, lng);
CREATE INDEX IF NOT EXISTS places_status ON places(status);
CREATE TABLE IF NOT EXISTS place_destinations (
  place_id TEXT REFERENCES places(id) ON DELETE CASCADE, destination_id TEXT REFERENCES destinations(id) ON DELETE CASCADE,
  PRIMARY KEY (place_id, destination_id));
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT, place_id TEXT REFERENCES places(id) ON DELETE CASCADE,
  type TEXT, url TEXT, original TEXT, page TEXT, file TEXT, license TEXT, license_url TEXT,
  author TEXT, credit TEXT, alt TEXT, source TEXT, sort INTEGER);
CREATE INDEX IF NOT EXISTS media_place ON media(place_id);`);
// migrations
if (!db.prepare('PRAGMA table_info(places)').all().some(c => c.name === 'aliases')) db.exec('ALTER TABLE places ADD COLUMN aliases TEXT');

export const CATEGORY_GROUPS = {
  heritage: { label: 'Heritage & temples', color: '#b45309', cats: ['Buddhist heritage', 'Temple', 'Heritage', 'Religious heritage', 'Pilgrimage', 'Archaeology', 'Church', 'Memorial', 'Architecture', 'Landmark'] },
  nature: { label: 'Nature & parks', color: '#15803d', cats: ['Nature', 'Garden', 'Park', 'Landscape', 'River', 'Island', 'Marine nature'] },
  beach: { label: 'Beaches & coast', color: '#0891b2', cats: ['Beach', 'Waterfront', 'Surfing'] },
  waterfall: { label: 'Waterfalls', color: '#0e7490', cats: ['Waterfall'] },
  lake: { label: 'Lakes & reservoirs', color: '#2563eb', cats: ['Lake'] },
  wildlife: { label: 'Wildlife & safari', color: '#65a30d', cats: ['Wildlife', 'Wildlife tours', 'Safari gateway'] },
  hills: { label: 'Mountains, hikes & views', color: '#173E35', cats: ['Mountain', 'Hiking', 'Viewpoint'] },
  culture: { label: 'Museums & culture', color: '#be185d', cats: ['Museum', 'Culture', 'Market', 'Village', 'Urban experience', 'Tea', 'Sports'] },
  rail: { label: 'Railways & transport', color: '#475569', cats: ['Railway', 'Railway heritage', 'Transport', 'Infrastructure'] },
  adventure: { label: 'Adventure', color: '#dc2626', cats: ['Adventure'] }
};
export const groupOf = cat => Object.entries(CATEGORY_GROUPS).find(([, g]) => g.cats.includes(cat))?.[0] || 'nature';

export function hav(a, b) { const R = 6371e3, t = x => x * Math.PI / 180; const h = Math.sin(t(b.lat - a.lat) / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(t(b.lng - a.lng) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }

const qDest = db.prepare(`SELECT d.*, (SELECT count(*) FROM place_destinations pd JOIN places p ON p.id=pd.place_id WHERE pd.destination_id=d.id AND p.status='published') AS count FROM destinations d WHERE d.lat IS NOT NULL ORDER BY d.name`);
export const listDestinations = () => qDest.all();
export const getDestination = id => db.prepare('SELECT * FROM destinations WHERE id=?').get(id);

const qBox = db.prepare(`SELECT p.id,p.name,p.category,p.category_group,p.lat,p.lng,p.district,p.province,p.verification,
  (SELECT url FROM media m WHERE m.place_id=p.id AND m.type='image' ORDER BY sort LIMIT 1) AS thumb,
  (SELECT count(*) FROM media m WHERE m.place_id=p.id) AS media_count
  FROM places p WHERE p.status='published' AND p.lat BETWEEN ? AND ? AND p.lng BETWEEN ? AND ?`);
// Geographic radius search: bounding-box prefilter on the index, then exact great-circle distance
export function nearby(lat, lng, radius, groups) {
  const dLat = radius / 111320, dLng = radius / (111320 * Math.cos(lat * Math.PI / 180));
  return qBox.all(lat - dLat, lat + dLat, lng - dLng, lng + dLng)
    .map(p => ({ ...p, distance: Math.round(hav({ lat, lng }, p)) }))
    .filter(p => p.distance <= radius && (!groups?.length || groups.includes(p.category_group)))
    .sort((a, b) => a.distance - b.distance);
}
// Places within `buffer` metres of a route polyline ([[lat,lng], ...]); `along` = position (0..1) on the route
export function corridor(line, buffer = 5000) {
  if (!line.length) return [];
  const lats = line.map(p => p[0]), lngs = line.map(p => p[1]);
  const dLat = buffer / 111320, dLng = buffer / (111320 * Math.cos(lats[0] * Math.PI / 180));
  const cand = qBox.all(Math.min(...lats) - dLat, Math.max(...lats) + dLat, Math.min(...lngs) - dLng, Math.max(...lngs) + dLng);
  const out = [];
  for (const p of cand) {
    let best = Infinity, bi = 0;
    line.forEach(([lat, lng], i) => { const d = hav({ lat, lng }, p); if (d < best) { best = d; bi = i; } });
    if (best <= buffer) out.push({ ...p, offRoute: Math.round(best), along: +(bi / Math.max(1, line.length - 1)).toFixed(3) });
  }
  return out.sort((a, b) => a.along - b.along);
}
export function getPlace(id, includeDraft = false) {
  const p = db.prepare(`SELECT * FROM places WHERE id=? ${includeDraft ? '' : "AND status='published'"}`).get(id); if (!p) return null;
  p.media = db.prepare('SELECT type,url,original,page,file,license,license_url,author,credit,alt,source FROM media WHERE place_id=? ORDER BY sort').all(id);
  p.destinations = db.prepare('SELECT d.id,d.name FROM place_destinations pd JOIN destinations d ON d.id=pd.destination_id WHERE pd.place_id=?').all(id);
  p.nearby = nearby(p.lat, p.lng, 15000).filter(x => x.id !== id).slice(0, 8);
  return p;
}
export function searchPlaces(q, limit = 12) {
  const like = '%' + q.replace(/[%_]/g, '') + '%';
  return db.prepare(`SELECT id,name,category,lat,lng,district FROM places WHERE status='published' AND (name LIKE ? OR aliases LIKE ? OR district LIKE ?) ORDER BY name LIMIT ?`).all(like, like, like, limit);
}
export function adminList(status) {
  return db.prepare(`SELECT p.id,p.name,p.category,p.district,p.province,p.lat,p.lng,p.verification,p.verification_note,p.status,p.map_search,p.image_research,
    (SELECT group_concat(d.name, ', ') FROM place_destinations pd JOIN destinations d ON d.id=pd.destination_id WHERE pd.place_id=p.id) AS destinations,
    (SELECT count(*) FROM media m WHERE m.place_id=p.id) AS media_count FROM places p ${status ? 'WHERE p.status=? OR p.verification=?' : ''} ORDER BY p.verification, p.name`).all(...(status ? [status, status] : []));
}
export function adminUpdate(id, b) {
  const p = db.prepare('SELECT * FROM places WHERE id=?').get(id); if (!p) return null;
  const f = {};
  if (Number.isFinite(+b.lat) && Number.isFinite(+b.lng) && b.lat !== '' && b.lng !== '') { f.lat = +b.lat; f.lng = +b.lng; f.verification = 'manual'; f.verification_note = 'Coordinates set by an administrator'; }
  for (const k of ['status', 'opening_hours', 'fee', 'district', 'province', 'website', 'description']) if (typeof b[k] === 'string') f[k] = b[k].slice(0, 2000);
  if (f.status && !['published', 'draft'].includes(f.status)) delete f.status;
  if (f.status === 'published' && (f.lat ?? p.lat) == null) delete f.status;
  f.updated_at = new Date().toISOString(); if (f.verification || f.status === 'published') f.verified_at = new Date().toISOString().slice(0, 10);
  const keys = Object.keys(f); db.prepare(`UPDATE places SET ${keys.map(k => k + '=?').join(',')} WHERE id=?`).run(...keys.map(k => f[k]), id);
  return db.prepare('SELECT * FROM places WHERE id=?').get(id);
}
export function stats() {
  return { places: db.prepare('SELECT count(*) n FROM places').get().n, published: db.prepare("SELECT count(*) n FROM places WHERE status='published'").get().n,
    byVerification: db.prepare('SELECT verification, count(*) n FROM places GROUP BY verification').all(),
    destinations: db.prepare('SELECT count(*) n FROM destinations').get().n, media: db.prepare('SELECT count(*) n FROM media').get().n };
}
