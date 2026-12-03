// Imports data/places-enriched.json (from enrich.mjs) into the SQLite tourism database.
// Publishing rule: records whose coordinates were cross-verified (OSM + Wikipedia agree) or found in one
// authoritative source are published; conflicting or unresolved records stay as drafts for admin review.
// Records an administrator has fixed (verification = 'manual') keep their coordinates and status on re-import.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, groupOf, hav } from '../db.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'places-enriched.json'), 'utf8'));
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_/]+/g, '-').replace(/-+/g, '-');

const upDest = db.prepare(`INSERT INTO destinations (id,name,region,province,district,lat,lng,osm) VALUES (?,?,?,?,?,?,?,?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name,region=excluded.region,province=excluded.province,district=excluded.district,lat=excluded.lat,lng=excluded.lng,osm=excluded.osm`);
const getP = db.prepare('SELECT verification,status FROM places WHERE id=?');
const upPlace = db.prepare(`INSERT INTO places (id,name,category,category_group,description,extract,region,province,district,lat,lng,verification,verification_note,status,osm,osm_class,wiki,wikidata,opening_hours,fee,website,phone,wheelchair,map_search,image_research,verified_at,updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(id) DO UPDATE SET name=excluded.name,category=excluded.category,category_group=excluded.category_group,description=excluded.description,extract=excluded.extract,region=excluded.region,
  province=excluded.province,district=excluded.district,lat=excluded.lat,lng=excluded.lng,verification=excluded.verification,verification_note=excluded.verification_note,status=excluded.status,
  osm=excluded.osm,osm_class=excluded.osm_class,wiki=excluded.wiki,wikidata=excluded.wikidata,opening_hours=excluded.opening_hours,fee=excluded.fee,website=excluded.website,phone=excluded.phone,
  wheelchair=excluded.wheelchair,map_search=excluded.map_search,image_research=excluded.image_research,verified_at=excluded.verified_at,updated_at=excluded.updated_at`);
const link = db.prepare('INSERT OR IGNORE INTO place_destinations (place_id,destination_id) VALUES (?,?)');
const delMedia = db.prepare('DELETE FROM media WHERE place_id=?');
const addMedia = db.prepare('INSERT INTO media (place_id,type,url,original,page,file,license,license_url,author,credit,alt,source,sort) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');

db.exec('BEGIN');
try {
  const regionOf = {}; for (const p of src.places) regionOf[p.destination] = p.region;
  let dests = 0;
  for (const [name, a] of Object.entries(src.anchors)) {
    upDest.run(slug(name), name, regionOf[name] || null, a?.province || null, a?.district || null, a?.lat ?? null, a?.lng ?? null, a?.osm || null); dests++;
  }
  // Deduplicate overlapping town associations: same name within 300 m = one place linked to several destinations
  const canonical = [];
  let imported = 0, merged = 0;
  for (const p of src.places) {
    const twin = p.lat != null && canonical.find(c => c.name.toLowerCase() === p.name.toLowerCase() && c.lat != null && hav(c, p) < 300);
    if (twin) { link.run(twin.id, slug(p.destination)); merged++; continue; }
    const prev = getP.get(p.id);
    if (prev?.verification === 'manual') { link.run(p.id, slug(p.destination)); canonical.push(p); continue; }
    const status = ['verified', 'single_source'].includes(p.verification) ? 'published' : 'draft';
    upPlace.run(p.id, p.name, p.category, groupOf(p.category), p.description, p.extract || null, p.region, p.province || null, p.district || null, p.lat ?? null, p.lng ?? null,
      p.verification, p.note || null, status, p.osm || null, p.osm_class || null, p.wiki || null, p.wikidata || null, p.opening_hours || null, p.fee || null, p.website || null,
      p.phone || null, p.wheelchair || null, p.map_search, p.image_research, p.verified_at || null, new Date().toISOString());
    link.run(p.id, slug(p.destination));
    delMedia.run(p.id); (p.media || []).forEach((m, i) => addMedia.run(p.id, ...[m.type, m.url, m.original, m.page, m.file, m.license, m.licenseUrl, m.author, m.credit, m.alt, m.source || 'wikimedia-commons'].map(v => v ?? null), i));
    canonical.push(p); imported++;
  }
  // Owner-supplied photos (scripts/local-media.py → data/local-media.built.json) join each gallery after the Commons media
  const lmFile = path.join(ROOT, 'data', 'local-media.built.json');
  const local = fs.existsSync(lmFile) ? JSON.parse(fs.readFileSync(lmFile, 'utf8')) : {};
  let localN = 0;
  for (const [id, items] of Object.entries(local)) {
    if (!getP.get(id)) { console.warn(`  ! local media: no place "${id}" yet`); continue; }
    db.prepare("DELETE FROM media WHERE place_id=? AND source='owner'").run(id);
    items.forEach((m, i) => { addMedia.run(id, 'image', m.url, m.url, null, m.file, 'All rights reserved', null, 'Travel Book Sri Lanka', 'Photo: Travel Book Sri Lanka guests', m.alt, 'owner', m.cover ? -1 : 100 + i); localN++; });
  }
  if (localN) console.log(`Added ${localN} owner-supplied photo(s)`);
  // Editorial overrides (renames, cover photos, corrections) survive every re-import
  const ovFile = path.join(ROOT, 'data', 'overrides.json');
  const overrides = fs.existsSync(ovFile) ? JSON.parse(fs.readFileSync(ovFile, 'utf8')) : {};
  let applied = 0;
  for (const [id, o] of Object.entries(overrides)) {
    if (id.startsWith('_') || !getP.get(id)) continue;
    const f = {};
    for (const k of ['name', 'description', 'lat', 'lng', 'district', 'opening_hours', 'fee', 'status']) if (o[k] != null) f[k] = o[k];
    if (o.aliases) f.aliases = o.aliases.join('|');
    if (Object.keys(f).length) db.prepare(`UPDATE places SET ${Object.keys(f).map(k => k + '=?').join(',')} WHERE id=?`).run(...Object.values(f), id);
    if (o.cover) {
      const files = db.prepare('SELECT id, file FROM media WHERE place_id=? ORDER BY sort').all(id);
      const ordered = [...files.filter(m => m.file === o.cover), ...files.filter(m => m.file !== o.cover)];
      if (ordered[0]?.file !== o.cover) console.warn(`  ! cover "${o.cover}" not found for ${id}`);
      ordered.forEach((m, i) => db.prepare('UPDATE media SET sort=? WHERE id=?').run(i, m.id));
    }
    applied++;
  }
  if (applied) console.log(`Applied ${applied} editorial override(s)`);
  db.exec('COMMIT');
  const c = db.prepare('SELECT verification, status, count(*) n FROM places GROUP BY verification, status').all();
  console.log(`Imported ${imported} places (${merged} duplicate town associations merged) into ${dests} destinations`);
  console.table(c.map(x => ({ ...x })));
  console.log('Media files:', db.prepare('SELECT count(*) n FROM media').get().n, '| places with photos:', db.prepare('SELECT count(DISTINCT place_id) n FROM media').get().n);
} catch (e) { db.exec('ROLLBACK'); throw e; }
