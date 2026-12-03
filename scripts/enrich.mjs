// Travel Book Sri Lanka atlas enrichment: resolves the 442 seed records (which carry no coordinates) into verified places.
//  1. Destination groups  -> anchor coordinates + district/province (Nominatim / OpenStreetMap)
//  2. Each record         -> candidate coordinates from OpenStreetMap (Nominatim) AND Wikipedia, cross-checked
//  3. Administrative area -> district + province from OpenStreetMap address data
//  4. Visitor info        -> opening_hours / fee / website from OpenStreetMap tags where present
//  5. Media               -> freely licensed Wikimedia Commons photos/videos: the place's Wikipedia article media,
//                            plus Commons files geotagged at the place; licence + author stored per file
// Output: data/places-enriched.json (consumed by scripts/import.mjs). Every request is cached in
// data/enrich-cache.json, so the run can be resumed or re-run cheaply.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEED = path.join(ROOT, 'data', 'seed.json');
const OUT = path.join(ROOT, 'data', 'places-enriched.json');
const CACHE_F = path.join(ROOT, 'data', 'enrich-cache.json');
const UA = 'TravelBookSriLanka-platform/1.0 (destination atlas enrichment)';
const cache = fs.existsSync(CACHE_F) ? JSON.parse(fs.readFileSync(CACHE_F, 'utf8')) : {};
let dirty = 0; const saveCache = (force) => { if (force || ++dirty % 25 === 0) fs.writeFileSync(CACHE_F, JSON.stringify(cache)); };

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getJSON(url, key) {
  if (key in cache) return cache[key];
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(30000) });
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (attempt + 1)); continue; }
      const j = r.ok ? await r.json() : null; cache[key] = j; saveCache(); return j;
    } catch { await sleep(2000 * (attempt + 1)); }
  }
  return null;
}
// Nominatim usage policy: max 1 request / second
let lastNom = 0;
async function nominatim(pathQ) {
  const key = 'nom:' + pathQ; if (key in cache) return cache[key];
  const wait = lastNom + 1100 - Date.now(); if (wait > 0) await sleep(wait); lastNom = Date.now();
  return getJSON('https://nominatim.openstreetmap.org/' + pathQ, key);
}
const wiki = (params, key) => getJSON('https://en.wikipedia.org/w/api.php?format=json&origin=*&' + params, 'wp:' + (key || params));
const commons = (params, key) => getJSON('https://commons.wikimedia.org/w/api.php?format=json&origin=*&' + params, 'cm:' + (key || params));

function hav(a, b) { const R = 6371e3, t = x => x * Math.PI / 180; const h = Math.sin(t(b.lat - a.lat) / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(t(b.lng - a.lng) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
const inSL = p => p && p.lat > 5.85 && p.lat < 9.9 && p.lng > 79.5 && p.lng < 82.0;
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-');
const STOP = new Set(['the', 'of', 'and', 'sri', 'lanka', 'a', 'at', 'in', 'de', 'la', 'temple', 'lake', 'falls', 'fall', 'ella', 'beach', 'park', 'national', 'museum', 'fort', 'church', 'tank', 'wewa', 'viharaya', 'vihara', 'rajamaha', 'kovil', 'devalaya', 'road', 'river', 'forest', 'reserve', 'rock', 'mountain', 'garden', 'gardens']);
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean);
function nameMatch(name, cand) {
  const a = norm(name), b = new Set(norm(cand));
  const key = a.filter(t => !STOP.has(t)); const toks = key.length ? key : a;
  const hit = toks.filter(t => b.has(t) || [...b].some(x => x.length > 4 && (x.startsWith(t.slice(0, 5)) || t.startsWith(x.slice(0, 5))))).length;
  return hit / toks.length;
}
const radiusFor = cat => /wildlife|nature|landscape|mountain|hiking|safari|marine|river|island|surf/i.test(cat) ? 60000 : 35000;
const FREE = /^(cc|public domain|pd|cc0|gfdl|attribution|no restrictions)/i;

async function anchorFor(group, region) {
  // Spelling variants used in OpenStreetMap for atlas group names
  const ALIAS = { 'Deegavapi': ['Dighavapi', 'Deeghavapi'], "Giant's Tank Region": ["Giant's Tank", 'Yoda Wewa', 'Murunkan'] };
  const parts = group.split('/').map(s => s.trim());
  for (const q of [...(ALIAS[group] || []), ...parts, group.replace(/ Region$/, '')]) {
    const r = await nominatim(`search?format=jsonv2&countrycodes=lk&limit=1&addressdetails=1&q=${encodeURIComponent(q + ', Sri Lanka')}`);
    if (r?.[0]) { const p = { lat: +r[0].lat, lng: +r[0].lon }; if (inSL(p)) return { ...p, district: r[0].address?.state_district || r[0].address?.county || null, province: r[0].address?.state || null, osm: `${r[0].osm_type}/${r[0].osm_id}` }; }
  }
  return null;
}

async function wikiCandidate(rec, anchor) {
  const q = `${rec.name} ${rec.destination.split('/')[0].trim()}`;
  const d = await wiki(`action=query&generator=search&gsrlimit=6&gsrsearch=${encodeURIComponent(q + ' Sri Lanka')}&prop=coordinates|pageprops|description&ppprop=wikibase_item&coprimary=primary`);
  const pages = Object.values(d?.query?.pages || {}).sort((a, b) => a.index - b.index);
  for (const p of pages) {
    const c = p.coordinates?.[0]; if (!c) continue; const pos = { lat: c.lat, lng: c.lon };
    if (!inSL(pos) || hav(pos, anchor) > radiusFor(rec.category)) continue;
    if (nameMatch(rec.name, p.title) < 0.5) continue;
    return { title: p.title, lat: pos.lat, lng: pos.lng, qid: p.pageprops?.wikibase_item || null, wdesc: p.description || null };
  }
  return null;
}

async function osmCandidate(rec, anchor) {
  const vb = `${anchor.lng - 0.5},${anchor.lat + 0.5},${anchor.lng + 0.5},${anchor.lat - 0.5}`;
  const tries = [
    `search?format=jsonv2&countrycodes=lk&limit=5&addressdetails=1&extratags=1&viewbox=${vb}&bounded=1&q=${encodeURIComponent(rec.name)}`,
    `search?format=jsonv2&countrycodes=lk&limit=5&addressdetails=1&extratags=1&q=${encodeURIComponent(rec.name + ', ' + rec.destination.split('/')[0].trim())}`
  ];
  for (const t of tries) {
    const r = await nominatim(t);
    for (const x of r || []) {
      const pos = { lat: +x.lat, lng: +x.lon };
      if (!inSL(pos) || hav(pos, anchor) > radiusFor(rec.category)) continue;
      if (nameMatch(rec.name, x.name || x.display_name.split(',')[0]) < 0.5) continue;
      return { ...pos, name: x.name, osm: `${x.osm_type}/${x.osm_id}`, cls: `${x.category}=${x.type}`, district: x.address?.state_district || x.address?.county || null, province: x.address?.state || null, tags: x.extratags || {} };
    }
  }
  return null;
}

async function media(place) {
  const files = new Map(); // title -> source
  if (place.wiki) {
    const ml = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(place.wiki.replace(/ /g, '_'))}`, 'ml:' + place.wiki);
    for (const it of ml?.items || []) {
      if (!['image', 'video'].includes(it.type) || !it.title?.startsWith('File:')) continue;
      if (/\.svg$|logo|flag|map|locator|icon|coat_of_arms|emblem|seal/i.test(it.title)) continue;
      files.set(it.title, 'wikipedia-article');
    }
  }
  // Commons files geotagged within 1 km of the place AND named after it (location + title must both match)
  const gs = await commons(`action=query&list=geosearch&gscoord=${place.lat}|${place.lng}&gsradius=1000&gsnamespace=6&gslimit=60`);
  for (const g of gs?.query?.geosearch || []) {
    if (/\.svg$|map|locator|hotel|resort|pool|restaurant|selfie/i.test(g.title)) continue;
    if (nameMatch(place.name, g.title.replace(/^File:|\.\w+$/g, '').replace(/[_-]/g, ' ')) >= 0.6 && !files.has(g.title)) files.set(g.title, 'commons-geotagged');
  }
  const titles = [...files.keys()].slice(0, 14); if (!titles.length) return [];
  const info = await commons(`action=query&prop=imageinfo&iiprop=url|extmetadata|mime|size&iiurlwidth=1280&titles=${encodeURIComponent(titles.join('|'))}`);
  const out = [];
  for (const p of Object.values(info?.query?.pages || {})) {
    const ii = p.imageinfo?.[0]; if (!ii) continue; const m = ii.extmetadata || {};
    const strip = s => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const lic = strip(m.LicenseShortName?.value);
    if (!FREE.test(lic) && !/^cc[- ]/i.test(lic)) continue;               // free licences only
    const isVideo = /^video\//.test(ii.mime);
    if (!isVideo && (ii.width < 600 || !/^image\/(jpeg|png|webp)/.test(ii.mime))) continue; // real photos, not diagrams
    out.push({
      type: isVideo ? 'video' : 'image', file: p.title.replace(/^File:/, ''), source: files.get(p.title),
      url: isVideo ? ii.url : (ii.thumburl || ii.url), original: ii.url, page: ii.descriptionurl,
      license: lic, licenseUrl: m.LicenseUrl?.value || null, author: strip(m.Artist?.value).slice(0, 200) || 'Unknown',
      credit: strip(m.Credit?.value).slice(0, 200) || null, alt: strip(m.ImageDescription?.value).slice(0, 300) || place.name
    });
  }
  // article images first, then geotagged ones; images before videos
  return out.sort((a, b) => (a.type === 'video') - (b.type === 'video') || (a.source !== 'wikipedia-article') - (b.source !== 'wikipedia-article')).slice(0, 10);
}

async function extract(title) {
  const d = await wiki(`action=query&prop=extracts&exintro=1&explaintext=1&exsentences=5&titles=${encodeURIComponent(title)}`, 'ex:' + title);
  const p = Object.values(d?.query?.pages || {})[0]; return p?.extract?.trim() || null;
}

async function main() {
  const seed = JSON.parse(fs.readFileSync(SEED, 'utf8')).places;
  const groups = [...new Map(seed.map(r => [r.destination, r.region])).entries()];
  console.log(`Seed: ${seed.length} records, ${groups.length} destination groups`);
  const anchors = {};
  for (const [g, region] of groups) { anchors[g] = await anchorFor(g, region); if (!anchors[g]) console.log('  ! no anchor for', g); }
  saveCache(true); console.log('Anchors resolved:', Object.values(anchors).filter(Boolean).length);

  const today = new Date().toISOString().slice(0, 10); const out = []; let i = 0;
  for (const rec of seed) {
    i++; const anchor = anchors[rec.destination];
    const base = { id: slug(`${rec.name}-${rec.destination.split('/')[0]}`), ...rec, seed_status: rec.status };
    if (!anchor) { out.push({ ...base, verification: 'unresolved', note: 'Destination group could not be located' }); continue; }
    const [w, o] = await Promise.all([wikiCandidate(rec, anchor), osmCandidate(rec, anchor)]);
    let pos = null, verification = 'unresolved', note = '';
    if (w && o) {
      const gap = hav(w, o);
      if (gap <= 3000) { pos = o; verification = 'verified'; note = `OpenStreetMap and Wikipedia agree within ${Math.round(gap)} m`; }
      else { pos = hav(o, anchor) <= hav(w, anchor) ? o : w; verification = 'review'; note = `Sources disagree by ${(gap / 1000).toFixed(1)} km`; }
    } else if (o) { pos = o; verification = 'single_source'; note = 'Located in OpenStreetMap only'; }
    else if (w) { pos = w; verification = 'single_source'; note = 'Located via Wikipedia coordinates only'; }
    if (!pos) { out.push({ ...base, verification, note: 'No matching place found in OpenStreetMap or Wikipedia', anchor }); continue; }
    let district = o?.district, province = o?.province;
    if (!district || !province) {
      const rv = await nominatim(`reverse?format=jsonv2&zoom=10&addressdetails=1&lat=${pos.lat.toFixed(5)}&lon=${pos.lng.toFixed(5)}`);
      district ||= rv?.address?.state_district || rv?.address?.county || null; province ||= rv?.address?.state || null;
    }
    const place = { ...base, lat: +pos.lat.toFixed(6), lng: +pos.lng.toFixed(6), district, province, verification, note,
      osm: o?.osm || null, osm_class: o?.cls || null, wiki: w?.title || o?.tags?.wikipedia?.replace(/^en:/, '') || null, wikidata: w?.qid || o?.tags?.wikidata || null,
      opening_hours: o?.tags?.opening_hours || null, fee: o?.tags?.fee || o?.tags?.charge || null, website: o?.tags?.website || o?.tags?.['contact:website'] || null,
      phone: o?.tags?.phone || o?.tags?.['contact:phone'] || null, wheelchair: o?.tags?.wheelchair || null, verified_at: today, anchor };
    if (place.wiki) place.extract = await extract(place.wiki);
    place.media = await media(place);
    out.push(place);
    if (i % 20 === 0) { console.log(`${i}/${seed.length}  verified=${out.filter(x => x.verification === 'verified').length} single=${out.filter(x => x.verification === 'single_source').length} review=${out.filter(x => x.verification === 'review').length} unresolved=${out.filter(x => x.verification === 'unresolved').length}`); saveCache(true); fs.writeFileSync(OUT, JSON.stringify({ generated: today, anchors, places: out }, null, 1)); }
  }
  saveCache(true);
  fs.writeFileSync(OUT, JSON.stringify({ generated: today, anchors, places: out }, null, 1));
  const c = s => out.filter(x => x.verification === s).length;
  console.log(`DONE ${out.length}: verified=${c('verified')} single_source=${c('single_source')} review=${c('review')} unresolved=${c('unresolved')} withMedia=${out.filter(x => x.media?.length).length}`);
}
main().catch(e => { saveCache(true); console.error(e); process.exit(1); });
