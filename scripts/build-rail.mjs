// Builds Sri Lanka's railway network for the site from OpenStreetMap (© OpenStreetMap contributors, ODbL):
//   public/data/rail.json      tracks as a routable graph, named lines, every station and halt
//   public/js/rail-stations.js station list for the location search (small, loaded with the page)
// Lines are named from their end and junction stations; travel speeds are planning averages (stops included),
// not a timetable. Usage: node scripts/build-rail.mjs   (add --cached to reuse data/cache/rail-raw.json)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const RAW = path.join(ROOT, 'data', 'cache', 'rail-raw.json');
const BBOX = '5.85,79.5,9.9,82.0';
const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

// name, colour, average speed (km/h, stops included) and the stations it runs through, in order.
// Speeds are tuned so typical journeys match published intercity running times (e.g. Fort–Kandy ≈ 2 h 45 min).
const LINES = [
  { name: 'Main Line', color: '#1d4ed8', legs: [{ via: ['Colombo Fort', 'Polgahawela Junction', 'Peradeniya Junction'], speed: 46 }, { via: ['Peradeniya Junction', 'Nanu Oya'], speed: 26 }, { via: ['Nanu Oya', 'Ella', 'Badulla'], speed: 20 }] },
  { name: 'Matale Line', color: '#7c3aed', legs: [{ via: ['Peradeniya Junction', 'Kandy', 'Matale'], speed: 28 }] },
  { name: 'Coastal Line', color: '#0891b2', legs: [{ via: ['Colombo Fort', 'Galle', 'Matara'], speed: 44 }, { via: ['Matara', 'Beliatte'], speed: 50, optional: true }] },
  { name: 'Puttalam Line', color: '#059669', legs: [{ via: ['Ragama', 'Negombo', 'Puttalam'], speed: 34 }] },
  { name: 'Northern Line', color: '#dc2626', legs: [{ via: ['Polgahawela Junction', 'Kurunegala', 'Maho Junction', 'Anuradhapura', 'Medawachchiya', 'Vavuniya', 'Jaffna', 'Kankesanturai'], speed: 62 }] },
  { name: 'Mannar Line', color: '#ea580c', legs: [{ via: ['Medawachchiya', 'Mannar', 'Talaimannar'], speed: 35 }] },
  { name: 'Batticaloa Line', color: '#ca8a04', legs: [{ via: ['Maho Junction', 'Galoya Junction', 'Polonnaruwa', 'Batticaloa'], speed: 38 }] },
  { name: 'Trincomalee Line', color: '#db2777', legs: [{ via: ['Galoya Junction', 'Trincomalee'], speed: 30 }] },
  { name: 'Kelani Valley Line', color: '#65a30d', legs: [{ via: ['Maradana', 'Avissawella'], speed: 20 }] },
  { name: 'Mihintale Line', color: '#64748b', legs: [{ via: ['Anuradhapura', 'Mihintale'], speed: 30 }] }
];
const OTHER = { name: 'Other track', color: '#475569', speed: 30 };
// Main stations, where long-distance and express trains stop: the planner prefers these when one is close by
const MAJOR = ['Colombo Fort', 'Kandy', 'Galle', 'Matara', 'Beliatte', 'Ella', 'Badulla', 'Nanu Oya', 'Hatton', 'Talawakele', 'Haputale',
  'Bandarawela', 'Ohiya', 'Pattipola', 'Diyatalawa', 'Demodera', 'Anuradhapura', 'Jaffna', 'Kankesanturai', 'Trincomalee', 'Batticaloa', 'Polonnaruwa',
  'Habarana', 'Negombo', 'Kurunegala', 'Vavuniya', 'Matale', 'Peradeniya Junction', 'Polgahawela Junction', 'Maho Junction', 'Galoya Junction',
  'Hikkaduwa', 'Bentota', 'Aluthgama', 'Weligama', 'Mirissa', 'Unawatuna', 'Ambalangoda', 'Kalutara South', 'Mount Lavinia', 'Avissawella', 'Puttalam',
  'Mannar', 'Talaimannar', 'Ragama', 'Gampaha', 'Veyangoda', 'Rambukkana', 'Medawachchiya', 'Valaichchenai', 'Katunayake', 'Mihintale', 'Chilaw',
  'Panadura', 'Moratuwa', 'Wellawatta', 'Bambalapitiya', 'Dehiwala', 'China Bay', 'Kantale', 'Koggala'];

const R = 6371000, rad = x => x * Math.PI / 180;
const hav = (a, b) => { const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]); const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

async function download() {
  const q = `[out:json][timeout:180];
way["railway"="rail"][!"service"]["usage"!="industrial"](${BBOX})->.w;
.w out body; .w >; out skel qt;
(nwr["railway"~"^(station|halt)$"](${BBOX}); node["railway"="stop"](${BBOX}););
out center tags;`;
  for (const u of MIRRORS) {
    try {
      const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'User-Agent': 'rail-data-build/1.0' }, signal: AbortSignal.timeout(240000) });
      const t = await r.text();
      if (r.ok && t.trimStart().startsWith('{')) { fs.mkdirSync(path.dirname(RAW), { recursive: true }); fs.writeFileSync(RAW, t); console.log('downloaded from', u); return JSON.parse(t); }
      console.log(u, r.status);
    } catch (e) { console.log(u, e.message); }
  }
  throw new Error('All OpenStreetMap servers failed; try again later');
}
const raw = process.argv.includes('--cached') && fs.existsSync(RAW) ? JSON.parse(fs.readFileSync(RAW, 'utf8')) : await download();

// ---------- track graph (OSM nodes) ----------
const coord = new Map(), adj = new Map();
for (const e of raw.elements) if (e.type === 'node' && e.lat != null && !e.tags) coord.set(e.id, [e.lat, e.lon]);
for (const e of raw.elements) if (e.type === 'node' && e.lat != null) coord.set(e.id, coord.get(e.id) || [e.lat, e.lon]);
const link = (a, b) => { if (a === b) return; (adj.get(a) || adj.set(a, new Set()).get(a)).add(b); (adj.get(b) || adj.set(b, new Set()).get(b)).add(a); };
const ways = raw.elements.filter(e => e.type === 'way' && e.tags?.railway === 'rail');
for (const w of ways) for (let i = 1; i < w.nodes.length; i++) if (coord.has(w.nodes[i - 1]) && coord.has(w.nodes[i])) link(w.nodes[i - 1], w.nodes[i]);

// Join track ends that stop just short of another track (common small mapping gaps)
const cell = c => `${Math.floor(c[0] / 0.002)},${Math.floor(c[1] / 0.002)}`, grid = new Map();
for (const id of adj.keys()) { const k = cell(coord.get(id)); (grid.get(k) || grid.set(k, []).get(k)).push(id); }
let joined = 0;
for (const [id, nb] of adj) {
  if (nb.size !== 1) continue;
  const c = coord.get(id), [gy, gx] = cell(c).split(',').map(Number); let best = null, bd = 40;
  for (let y = gy - 1; y <= gy + 1; y++) for (let x = gx - 1; x <= gx + 1; x++) for (const o of grid.get(`${y},${x}`) || []) {
    if (o === id || nb.has(o)) continue; const d = hav(c, coord.get(o)); if (d < bd) { bd = d; best = o; }
  }
  if (best) { link(id, best); joined++; }
}

// Keep the largest connected network
const comp = new Map(); let biggest = null, bsize = 0;
for (const s of adj.keys()) {
  if (comp.has(s)) continue; const stack = [s], members = []; comp.set(s, s);
  while (stack.length) { const n = stack.pop(); members.push(n); for (const m of adj.get(n)) if (!comp.has(m)) { comp.set(m, s); stack.push(m); } }
  if (members.length > bsize) { bsize = members.length; biggest = s; }
}
const onNet = id => comp.get(id) === biggest;

// ---------- stations ----------
const clean = n => n.replace(/\s*\(.*?\)\s*/g, ' ').replace(/^Railway Station,?\s*/i, '').replace(/\s*Railway Stat+ion$/i, '').replace(/\s+Stat+ion$/i, '').replace(/\s+(Railway|Train)$/i, '')
  .replace(/\bJct\.?$/i, 'Junction').replace(/^[^A-Za-z]+|[^A-Za-z.)]+$/g, '').replace(/\s+/g, ' ').trim();
const key = n => clean(n).toLowerCase().replace(/[^a-z]/g, '');
const cands = [];
for (const e of raw.elements) {
  const t = e.tags; if (!t || !/^(station|halt|stop)$/.test(t.railway || '')) continue;
  const name = t['name:en'] || t.name; if (!name || /[^\x00-\x7F]/.test(name) || /^Train Halt\b/i.test(name)) continue;
  const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon; if (lat == null) continue;
  cands.push({ name: clean(name), key: key(name), lat, lng, kind: t.railway, rank: t.railway === 'stop' ? 2 : 1 });
}
// merge entries with the same name within 2 km (station node, station building, stop positions)
const stations = [];
for (const c of cands.sort((a, b) => a.rank - b.rank)) {
  // track stop points: same name within 5 km, or right next to another station, are the same place (or mislabelled)
  const s = stations.find(x => x.key === c.key && hav([x.lat, x.lng], [c.lat, c.lng]) < (c.rank === 2 ? 5000 : 2000));
  if (s) { if (c.kind === 'station' && s.kind !== 'station') s.kind = 'station'; continue; }
  if (c.rank === 2 && stations.some(x => hav([x.lat, x.lng], [c.lat, c.lng]) < 150)) continue;
  stations.push({ ...c, kind: c.kind === 'stop' ? 'station' : c.kind });
}
// snap each station to the nearest track node on the network
const netNodes = [...adj.keys()].filter(onNet);
const ngrid = new Map(); for (const id of netNodes) { const k = cell(coord.get(id)); (ngrid.get(k) || ngrid.set(k, []).get(k)).push(id); }
const nearestNode = (c, maxM) => {
  const [gy, gx] = cell(c).split(',').map(Number); let best = null, bd = maxM;
  for (let r = 0; r <= 4; r++) for (let y = gy - r; y <= gy + r; y++) for (let x = gx - r; x <= gx + r; x++) {
    if (Math.max(Math.abs(y - gy), Math.abs(x - gx)) !== r) continue;
    for (const o of ngrid.get(`${y},${x}`) || []) { const d = hav(c, coord.get(o)); if (d < bd) { bd = d; best = o; } }
  }
  return best;
};
const placed = [];
for (const s of stations) { const n = nearestNode([s.lat, s.lng], 700); if (n) placed.push({ ...s, osmNode: n }); }

// ---------- compress to junctions + stations ----------
const keep = new Set(netNodes.filter(id => adj.get(id).size !== 2));
for (const s of placed) keep.add(s.osmNode);
const idx = new Map(), nodes = [];
for (const id of keep) { idx.set(id, nodes.length); nodes.push(coord.get(id)); }
const simplify = (pts, tol = 20) => {
  if (pts.length < 3) return pts;
  const p0 = pts[0], kx = Math.cos(rad(p0[0])) * 111320, ky = 110540, xy = pts.map(p => [(p[1] - p0[1]) * kx, (p[0] - p0[0]) * ky]);
  const keepI = new Uint8Array(pts.length); keepI[0] = keepI[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1; const [ax, ay] = xy[a], [bx, by] = xy[b], L = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - xy[i][1]) - (ax - xy[i][0]) * (by - ay)) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keepI[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keepI[i]);
};
const edges = [], seen = new Set();
for (const start of keep) for (const first of adj.get(start)) {
  const ek = start + '>' + first; if (seen.has(ek)) continue;
  const chain = [start]; let prev = start, cur = first, len = 0;
  while (true) { len += hav(coord.get(prev), coord.get(cur)); chain.push(cur); if (keep.has(cur)) break; const nx = [...adj.get(cur)].find(n => n !== prev); if (nx == null) break; prev = cur; cur = nx; }
  if (!keep.has(cur)) continue;
  seen.add(start + '>' + chain[1]); seen.add(cur + '>' + chain[chain.length - 2]);
  edges.push({ a: idx.get(start), b: idx.get(cur), len, line: -1, speed: OTHER.speed, pts: simplify(chain.map(id => coord.get(id))) });
}

// ---------- name the lines ----------
const eAdj = nodes.map(() => []); edges.forEach((e, i) => { eAdj[e.a].push(i); eAdj[e.b].push(i); });
function shortest(from, to) {
  const dist = new Float64Array(nodes.length).fill(Infinity), via = new Int32Array(nodes.length).fill(-1), done = new Uint8Array(nodes.length);
  dist[from] = 0; const heap = [[0, from]];
  while (heap.length) {
    let bi = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[bi][0]) bi = i;
    const [d, n] = heap.splice(bi, 1)[0]; if (done[n]) continue; done[n] = 1; if (n === to) break;
    for (const ei of eAdj[n]) { const e = edges[ei], m = e.a === n ? e.b : e.a, nd = d + e.len; if (nd < dist[m]) { dist[m] = nd; via[m] = ei; heap.push([nd, m]); } }
  }
  if (!isFinite(dist[to])) return null;
  const path = []; for (let n = to; n !== from;) { const ei = via[n]; path.push(ei); const e = edges[ei]; n = e.a === n ? e.b : e.a; }
  return path;
}
const byName = n => placed.find(s => s.key === key(n));
LINES.forEach((L, li) => {
  for (const leg of L.legs) {
    const st = leg.via.map(byName);
    if (st.some(s => !s)) { const miss = leg.via.filter((n, i) => !st[i]); if (!leg.optional) console.warn(`! ${L.name}: station not found: ${miss.join(', ')}`); continue; }
    for (let i = 1; i < st.length; i++) {
      const p = shortest(idx.get(st[i - 1].osmNode), idx.get(st[i].osmNode));
      if (!p) { console.warn(`! ${L.name}: no track between ${st[i - 1].name} and ${st[i].name}`); continue; }
      for (const ei of p) if (edges[ei].line < 0) { edges[ei].line = li; edges[ei].speed = leg.speed; }
    }
  }
});

// Parallel tracks, passing loops and station roads between two stretches of one line belong to that line
for (let changed = true; changed;) {
  changed = false;
  for (const e of edges) {
    if (e.line >= 0) continue;
    const at = n => eAdj[n].map(i => edges[i]).filter(x => x !== e && x.line >= 0);
    const A = at(e.a), B = at(e.b), common = A.find(x => B.some(y => y.line === x.line));
    if (common) { e.line = common.line; e.speed = common.speed; changed = true; }
  }
}

// ---------- write ----------
const r5 = x => Math.round(x * 1e5) / 1e5;
const out = {
  source: 'Railway network © OpenStreetMap contributors (ODbL). Lines named by Travel Book Sri Lanka; times are planning estimates.',
  built: new Date().toISOString().slice(0, 10),
  lines: [...LINES.map(l => ({ name: l.name, color: l.color })), { name: OTHER.name, color: OTHER.color }],
  nodes: nodes.map(c => [r5(c[0]), r5(c[1])]),
  // [nodeA, nodeB, metres, line index, km/h, [[lat, lng], …]]
  edges: edges.map(e => [e.a, e.b, Math.round(e.len), e.line < 0 ? LINES.length : e.line, e.speed, e.pts.map(c => [r5(c[0]), r5(c[1])])]),
  stations: placed.map(s => ({ name: s.name, kind: s.kind === 'halt' ? 'halt' : 'station', ...(MAJOR.some(m => key(m) === s.key) ? { major: 1 } : {}), lat: r5(s.lat), lng: r5(s.lng), node: idx.get(s.osmNode) })).sort((a, b) => a.name.localeCompare(b.name))
};
const missing = MAJOR.filter(m => !placed.some(s => s.key === key(m))); if (missing.length) console.warn('! main stations not found:', missing.join(', '));
for (const s of out.stations) s.lines = [...new Set(eAdj[s.node].map(ei => out.edges[ei][3]).filter(l => l < LINES.length))];
fs.mkdirSync(path.join(ROOT, 'public', 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'rail.json'), JSON.stringify(out));
fs.writeFileSync(path.join(ROOT, 'public', 'js', 'rail-stations.js'),
  `// Generated by scripts/build-rail.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL). Do not edit by hand.\nexport const RAIL_STATIONS = ${JSON.stringify(out.stations.map(s => [s.name, s.lat, s.lng, s.kind === 'halt' ? 1 : 0]))};\n`);
const km = edges.reduce((a, e) => a + e.len, 0) / 1000, named = edges.filter(e => e.line >= 0).reduce((a, e) => a + e.len, 0) / 1000;
console.log(`tracks ${ways.length} ways, ${joined} gaps joined; network ${Math.round(km)} km (${Math.round(named)} km on named lines), ${nodes.length} nodes, ${edges.length} edges`);
console.log(`stations ${out.stations.length} (${out.stations.filter(s => s.kind === 'halt').length} halts), ${stations.length - placed.length} skipped (not on the network)`);
console.log('rail.json', fs.statSync(path.join(ROOT, 'public', 'data', 'rail.json')).size, 'bytes');
