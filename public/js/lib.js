// Shared helpers and live data services (all keyless, CORS-enabled open services)
import { DESTINATIONS, ATTRACTIONS, AIRPORTS } from './data.js';
import { RAIL_STATIONS } from './rail-stations.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtKm = m => (m / 1000 >= 100 ? Math.round(m / 1000) : (m / 1000).toFixed(1)) + ' km';
export function fmtDur(s) { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; }
export function lkr(n) { return 'LKR ' + (Math.round(n / 100) * 100).toLocaleString('en-US'); }
export function hav(a, b) {
  const R = 6371e3, t = x => x * Math.PI / 180;
  const dLat = t(b.lat - a.lat), dLng = t(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); }

async function getJSON(url, opts = {}, timeout = 20000) {
  const ctl = new AbortController(); const id = setTimeout(() => ctl.abort(), timeout);
  try { const r = await fetch(url, { ...opts, signal: ctl.signal }); if (!r.ok) throw new Error(`${r.status} ${r.statusText}`); return await r.json(); }
  finally { clearTimeout(id); }
}

// ---------------- Wikipedia / Wikimedia Commons images ----------------
const imgCache = new Map();
export function wikiImage(title, width = 1600) {
  const key = title + '|' + width;
  if (imgCache.has(key)) return imgCache.get(key);
  const p = (async () => {
    const ss = sessionStorage.getItem('wi2:' + key); if (ss) return JSON.parse(ss);
    try {
      const d = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
      const o = d.originalimage; if (!o?.source) return null;
      const orig = o.source.split('?')[0];
      // Only use freely licensed Commons media (never en.wikipedia-local, possibly non-free files) and never SVG maps/logos
      if (!orig.includes('/wikipedia/commons/') || /\.svg(\/|$)/i.test(orig)) return null;
      const thumb = (d.thumbnail?.source || '').split('?')[0];
      // the file name is the path segment after the hash dirs: .../commons/(thumb/)a/ab/File.jpg(/NNNpx-File.jpg)
      const m = orig.match(/\/commons\/(?:thumb\/)?\w\/\w\w\/([^/]+)/);
      const file = decodeURIComponent(m ? m[1] : orig.split('/').pop());
      // Wikimedia only serves standard thumbnail widths
      const std = [330, 500, 960, 1280, 1920, 3840].find(s => s >= width) || 3840;
      let src = orig;
      if (o.width > std && thumb) src = thumb.replace(/\/\d+px-/, `/${std}px-`);
      const r = { src, file, title: d.title, page: d.content_urls?.desktop?.page, commons: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}` };
      sessionStorage.setItem('wi2:' + key, JSON.stringify(r)); return r;
    } catch { return null; }
  })();
  imgCache.set(key, p); return p;
}
export async function commonsMeta(file) {
  try {
    const d = await getJSON(`https://commons.wikimedia.org/w/api.php?action=query&titles=File:${encodeURIComponent(file)}&prop=imageinfo&iiprop=extmetadata&format=json&origin=*`);
    const page = Object.values(d.query.pages)[0]; const m = page.imageinfo?.[0]?.extmetadata || {};
    const strip = s => (s || '').replace(/<[^>]+>/g, '').trim();
    return { artist: strip(m.Artist?.value), license: strip(m.LicenseShortName?.value), licenseUrl: m.LicenseUrl?.value || '' };
  } catch { return null; }
}
// Replace every <img data-wiki="Title"> in root with its real photo; on failure keep the brand gradient
export function hydrateImages(root = document) {
  $$('img[data-wiki]:not([data-done])', root).forEach(async img => {
    img.dataset.done = '1';
    const r = await wikiImage(img.dataset.wiki, Number(img.dataset.w) || 1200);
    if (r) { img.src = r.src; img.decoding = 'async'; img.loading = img.dataset.eager ? 'eager' : 'lazy'; if (img.dataset.credit) { const c = document.getElementById(img.dataset.credit); if (c) c.innerHTML = `Photo: <a href="${esc(r.commons)}" target="_blank" rel="noopener">Wikimedia Commons</a>`; } }
    else img.remove();
    img.addEventListener('error', () => img.remove(), { once: true });
  });
}
export const wimg = (title, alt, w = 1200, extra = '') => `<img data-wiki="${esc(title)}" data-w="${w}" alt="${esc(alt)}" ${extra}>`;

// ---------------- Routing (OSRM) ----------------
const ROUTERS = {
  driving: ['https://router.project-osrm.org/route/v1/driving/', 'https://routing.openstreetmap.de/routed-car/route/v1/driving/'],
  foot: ['https://routing.openstreetmap.de/routed-foot/route/v1/foot/'],
  bike: ['https://routing.openstreetmap.de/routed-bike/route/v1/bike/']
};
export async function route(points, { profile = 'driving', alternatives = false, steps = true } = {}) {
  const coords = points.map(p => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  const q = `?overview=full&geometries=geojson&steps=${steps}&alternatives=${alternatives ? 3 : false}`;
  let lastErr;
  for (const base of ROUTERS[profile]) {
    try {
      const d = await getJSON(base + coords + q, {}, 25000);
      if (d.code !== 'Ok' || !d.routes?.length) throw new Error(d.message || d.code);
      return d.routes;
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('Routing unavailable');
}
export function routeRoads(r) {
  const refs = new Map();
  for (const leg of r.legs || []) for (const s of leg.steps || []) {
    const name = (s.ref || '').split(';')[0] || s.name; if (!name) continue;
    refs.set(name, (refs.get(name) || 0) + s.distance);
  }
  return [...refs.entries()].sort((a, b) => b[1] - a[1]);
}
// Down-sample a polyline to n points ([lat,lng])
export function sample(coords, n = 40) {
  if (coords.length <= n) return coords;
  const out = []; for (let i = 0; i < n; i++) out.push(coords[Math.round(i * (coords.length - 1) / (n - 1))]); return out;
}

// ---------------- Overpass (OpenStreetMap places) ----------------
// Goes through the Travel Book Sri Lanka server, which falls back across public mirrors and caches results for 24 h
export async function overpass(query) {
  const q = query.replace(/\s*\n\s*/g, '');
  const get = () => getJSON('/api/places', { method: 'POST', body: JSON.stringify({ q }), headers: { 'Content-Type': 'application/json' } }, 130000);
  // The public OpenStreetMap servers sometimes all refuse at once (503); one retry after a pause usually succeeds
  let d; try { d = await get(); } catch { await new Promise(r => setTimeout(r, 4000)); d = await get(); }
  return d.elements || [];
}
export const elPos = e => ({ lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon });

// ---------------- Geocoding (Nominatim) ----------------
export async function geocode(q) {
  const d = await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=lk&limit=6&accept-language=en&q=${encodeURIComponent(q)}`);
  return d.map(x => ({ name: x.name || x.display_name.split(',')[0], detail: x.display_name, lat: +x.lat, lng: +x.lon, kind: 'address' }));
}
export async function reverse(lat, lng) {
  try { const d = await getJSON(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=en&lat=${lat}&lon=${lng}`); return d.name || d.display_name?.split(',').slice(0, 2).join(','); }
  catch { return null; }
}

// ---------------- Weather (Open-Meteo) ----------------
const WMO = { 0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm' };
export async function weather(lat, lng) {
  const d = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FColombo&forecast_days=5`);
  return { now: { t: d.current.temperature_2m, h: d.current.relative_humidity_2m, w: WMO[d.current.weather_code] || '—' },
    days: d.daily.time.map((t, i) => ({ date: t, max: d.daily.temperature_2m_max[i], min: d.daily.temperature_2m_min[i], rain: d.daily.precipitation_probability_max[i], w: WMO[d.daily.weather_code[i]] || '—' })) };
}

// ---------------- Local place index (for the location picker) ----------------
export function localPlaces() {
  return [
    ...AIRPORTS.map(a => ({ name: a.name, lat: a.lat, lng: a.lng, kind: 'Airport' })),
    ...DESTINATIONS.map(d => ({ name: d.name, lat: d.lat, lng: d.lng, kind: 'Destination', slug: d.slug })),
    ...ATTRACTIONS.map(a => ({ name: a.name, lat: a.lat, lng: a.lng, kind: 'Attraction', slug: a.slug })),
    ...RAIL_STATIONS.map(([name, lat, lng, halt]) => ({ name: name + (halt ? ' Railway Halt' : ' Railway Station'), lat, lng, kind: halt ? 'Railway halt' : 'Railway station' }))
  ];
}
export const placeStr = p => `${p.name}|${(+p.lat).toFixed(5)}|${(+p.lng).toFixed(5)}`;
export function parsePlace(s) { if (!s) return null; const [name, lat, lng] = s.split('|'); if (isNaN(+lat) || isNaN(+lng)) return null; return { name, lat: +lat, lng: +lng }; }
export function nearestDest(p, maxM = 25000) {
  let best = null, bd = Infinity; for (const d of DESTINATIONS) { const m = hav(p, d); if (m < bd) { bd = m; best = d; } }
  return bd <= maxM ? best : null;
}

// ---------------- My Trip (localStorage) ----------------
const TK = 'kandorva.trip';
export const trip = {
  get() { try { return JSON.parse(localStorage.getItem(TK)) || []; } catch { return []; } },
  set(v) { localStorage.setItem(TK, JSON.stringify(v)); updateTripBadge(); },
  add(p) { const t = trip.get(); if (t.some(x => Math.abs(x.lat - p.lat) < 1e-4 && Math.abs(x.lng - p.lng) < 1e-4)) { toast(`${p.name} is already in your trip`); return; } t.push({ name: p.name, lat: p.lat, lng: p.lng, slug: p.slug || null }); trip.set(t); toast(`Added ${p.name} to My Trip`); }
};
export function updateTripBadge() { const n = trip.get().length, b = $('#tripCount'); if (b) { b.hidden = !n; b.textContent = n; } }

// ---------------- Leaflet helpers ----------------
export function baseMap(el, opts = {}) {
  const map = L.map(el, { zoomControl: true, scrollWheelZoom: false, ...opts }).setView([7.85, 80.7], 7);
  // Development tiles: OpenStreetMap standard. For production traffic, set window.KANDORVA_TILES to a keyed provider URL.
  L.tileLayer(window.KANDORVA_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  map.on('focus', () => map.scrollWheelZoom.enable()); map.on('blur', () => map.scrollWheelZoom.disable());
  return map;
}
export const dot = (color, big) => L.divIcon({ className: '', html: `<div class="kmarker${big ? ' big' : ''}" style="background:${color}"></div>`, iconSize: big ? [22, 22] : [16, 16], iconAnchor: big ? [11, 11] : [8, 8] });
export const gmapsDir = (a, b, mode = 'driving') => `https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}&travelmode=${mode}`;
export const osmDir = (a, b) => `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${a.lat}%2C${a.lng}%3B${b.lat}%2C${b.lng}`;
