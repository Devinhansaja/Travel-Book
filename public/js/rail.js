// Train routes on Sri Lanka's railway network. Data: /data/rail.json, built from OpenStreetMap by scripts/build-rail.mjs.
// Times come from average line speeds (stops included): planning estimates, never a timetable.

let railP;
export function loadRail() {
  return railP ??= fetch('/data/rail.json').then(r => { if (!r.ok) throw new Error('Railway data unavailable'); return r.json(); }).then(prepRail)
    .catch(e => { railP = null; throw e; });
}

export function prepRail(d) {
  d.adj = d.nodes.map(() => []);
  d.edges.forEach((e, i) => { d.adj[e[0]].push(i); d.adj[e[1]].push(i); });
  d.atNode = new Map(); d.stations.forEach(s => (d.atNode.get(s.node) || d.atNode.set(s.node, []).get(s.node)).push(s));
  return d;
}

// All lines (one colour each) and every station/halt, for a Leaflet map
const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function railMapLayer(d, layer = L.layerGroup()) {
  const other = d.lines.length - 1, byLine = new Map();
  d.edges.forEach(e => (byLine.get(e[3]) || byLine.set(e[3], []).get(e[3])).push(e[5]));
  for (const li of [...byLine.keys()].sort((a, b) => (a === other) - (b === other) || b - a))
    L.polyline(byLine.get(li), { color: d.lines[li].color, weight: li === other ? 2 : 4, opacity: .85 }).bindTooltip(escH(d.lines[li].name), { sticky: true }).addTo(layer);
  d.stations.forEach(s => L.circleMarker([s.lat, s.lng], { radius: s.kind === 'halt' ? 2.5 : 4, color: '#0f172a', weight: 1.5, fillColor: '#fff', fillOpacity: 1 })
    .bindTooltip(`<b>${escH(s.name)}</b> ${s.kind}${s.lines.length ? '<br>' + s.lines.map(i => escH(d.lines[i].name)).join(', ') : ''}`).addTo(layer));
  return layer;
}

const R = 6371000, rad = x => x * Math.PI / 180;
const hav = (a, b) => { const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng); const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const edgeSecs = e => e[2] / (e[4] / 3.6);
const ACCESS_KMH = 20, HALT_PENALTY = 900; // getting to/from the station by road; halts have far fewer trains

// Nearest stations to a point: up to n full stations, plus a halt if one is very close
export const MAX_STATION_M = 15000;
export function nearestStations(d, p, n = 5, maxM = MAX_STATION_M) {
  const all = d.stations.map(s => ({ s, m: hav(p, s) })).filter(x => x.m <= maxM).sort((a, b) => a.m - b.m);
  const full = all.filter(x => x.s.kind === 'station').slice(0, n), halt = all.find(x => x.s.kind === 'halt' && x.m < 2500);
  return halt && !full.includes(halt) ? [...full, halt] : full;
}

function dijkstra(d, src) {
  const t = new Float64Array(d.nodes.length).fill(Infinity), via = new Int32Array(d.nodes.length).fill(-1);
  t[src] = 0; const h = [[0, src]];
  const push = x => { h.push(x); let i = h.length - 1; while (i) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } };
  const pop = () => { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return top; };
  while (h.length) {
    const [tt, n] = pop(); if (tt > t[n]) continue;
    for (const ei of d.adj[n]) { const e = d.edges[ei], m = e[0] === n ? e[1] : e[0], nt = tt + edgeSecs(e); if (nt < t[m]) { t[m] = nt; via[m] = ei; push([nt, m]); } }
  }
  return { t, via };
}

// Best train journey between two places, or null (no station within reach, or both ends share a station)
export function trainRoute(d, a, b) {
  const A = nearestStations(d, a), B = nearestStations(d, b);
  if (!A.length || !B.length) return { none: !A.length ? 'start' : 'end' };
  const access = m => m * 1.3 / (ACCESS_KMH / 3.6);
  let best = null;
  for (const x of A) {
    const { t, via } = dijkstra(d, x.s.node);
    for (const y of B) {
      if (y.s.node === x.s.node || !isFinite(t[y.s.node])) continue;
      const cost = access(x.m) + t[y.s.node] + access(y.m) + (x.s.kind === 'halt' ? HALT_PENALTY : 0) + (y.s.kind === 'halt' ? HALT_PENALTY : 0);
      if (!best || cost < best.cost) best = { cost, x, y, via, secs: t[y.s.node] };
    }
  }
  if (!best) return { none: 'same' };
  // Travellers use the station nearest their place unless another one saves a lot of time (avoids odd picks such as a
  // small station just before the town because the train reaches it a little sooner)
  const usual = L => L.find(x => x.s.major && x.m <= L[0].m + 2500) || L.find(x => x.s.kind === 'station') || L[0];
  const a0 = usual(A), b0 = usual(B);
  if ((a0 !== best.x || b0 !== best.y) && a0.s.node !== b0.s.node) {
    const { t, via } = dijkstra(d, a0.s.node);
    const cost = access(a0.m) + t[b0.s.node] + access(b0.m);
    if (isFinite(cost) && cost <= best.cost + 3600) best = { cost, x: a0, y: b0, via, secs: t[b0.s.node] };
  }

  // Walk back from the arrival station, then orient everything start → end
  const path = []; for (let n = best.y.s.node; n !== best.x.s.node;) { const ei = best.via[n]; const e = d.edges[ei]; const from = e[0] === n ? e[1] : e[0]; path.push({ ei, from, to: n }); n = from; }
  path.reverse();
  const coords = [], segments = [];
  let meters = 0;
  for (const { ei, from, to } of path) {
    const e = d.edges[ei], pts = e[0] === from ? e[5] : [...e[5]].reverse();
    coords.push(...(coords.length ? pts.slice(1) : pts)); meters += e[2];
    const last = segments[segments.length - 1];
    if (last && last.line === e[3]) { last.meters += e[2]; last.secs += edgeSecs(e); last.end = to; last.coords.push(...pts.slice(1)); }
    else segments.push({ line: e[3], name: d.lines[e[3]].name, color: d.lines[e[3]].color, meters: e[2], secs: edgeSecs(e), start: from, end: to, coords: [...pts] });
  }
  // Fold short pieces (station loops, junction curves) into the neighbouring line so the summary stays readable
  for (let i = 0; i < segments.length && segments.length > 1;) {
    const s = segments[i]; if (s.meters >= 1500) { i++; continue; }
    const into = segments[i - 1] || segments[i + 1];
    into.meters += s.meters; into.secs += s.secs;
    if (into === segments[i - 1]) { into.end = s.end; into.coords.push(...s.coords.slice(1)); } else { into.start = s.start; into.coords = [...s.coords, ...into.coords.slice(1)]; }
    segments.splice(i, 1);
    const prev = segments[i - 1], next = segments[i]; // two pieces of one line may now touch
    if (prev && next && prev.line === next.line) { prev.meters += next.meters; prev.secs += next.secs; prev.end = next.end; prev.coords.push(...next.coords.slice(1)); segments.splice(i, 1); }
    i = Math.max(0, i - 1);
  }
  // Stations passed: those within 250 m of the route line (on double track a station may sit on the other track),
  // in the order the train reaches them
  const kx = 111320 * Math.cos(rad(coords[0][0])), ky = 110540, P = coords.map(c => [c[1] * kx, c[0] * ky]);
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const lats = coords.map(c => c[0]), lngs = coords.map(c => c[1]);
  const box = [Math.min(...lats) - .004, Math.max(...lats) + .004, Math.min(...lngs) - .004, Math.max(...lngs) + .004];
  const found = [];
  for (const s of d.stations) {
    if (s === best.x.s || s === best.y.s || s.lat < box[0] || s.lat > box[1] || s.lng < box[2] || s.lng > box[3]) continue;
    const q = [s.lng * kx, s.lat * ky]; let bd = 250, at = -1;
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], [bx, by] = P[i], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      const t = L2 ? Math.max(0, Math.min(1, ((q[0] - ax) * dx + (q[1] - ay) * dy) / L2)) : 0;
      const dd = Math.hypot(q[0] - (ax + t * dx), q[1] - (ay + t * dy)); if (dd < bd) { bd = dd; at = cum[i - 1] + t * Math.sqrt(L2); }
    }
    if (at >= 0) found.push({ s, at });
  }
  const stops = [best.x.s, ...found.sort((u, v) => u.at - v.at).map(f => f.s), best.y.s];
  const nameAt = n => { const here = d.atNode.get(n); if (here) return here.find(s => s.kind === 'station')?.name || here[0].name; const p = { lat: d.nodes[n][0], lng: d.nodes[n][1] }; return d.stations.map(s => ({ s, m: hav(p, s) })).sort((u, v) => u.m - v.m)[0]?.s.name; };
  segments.forEach((s, i) => { s.from = i ? nameAt(s.start) : best.x.s.name; s.to = i < segments.length - 1 ? nameAt(s.end) : best.y.s.name; });
  return { board: best.x.s, boardM: best.x.m, alight: best.y.s, alightM: best.y.m, meters, secs: best.secs, accessSecs: best.cost - best.secs, coords, segments, stops };
}
