// Journey planner results: live routing, route comparison, transport options and along-route discovery
import { DESTINATIONS, ATTRACTIONS, TRANSPORT, SCENIC_WAYPOINTS, COMPANY } from './data.js';
import { $, $$, esc, fmtKm, fmtDur, lkr, hav, toast, route, routeRoads, sample, overpass, elPos, weather, placeStr, parsePlace, nearestDest, trip, baseMap, dot, gmapsDir, osmDir, hydrateImages, wimg } from './lib.js';
import { locField, bindLocFields, readPlace, go, onLeave } from './app.js';
import { categories, placeMarker, placePanel, placeThumb } from './discover.js';
import { loadRail, trainRoute } from './rail.js';

export async function renderJourney(el) {
  const q = new URLSearchParams(location.search);
  const from = parsePlace(q.get('from')), to = parsePlace(q.get('to')), vias = q.getAll('via').map(parsePlace).filter(Boolean);
  const opts = { date: q.get('date') || new Date().toISOString().slice(0, 10), time: q.get('time') || '08:00', pax: Math.max(1, +q.get('pax') || 2), days: Math.max(1, +q.get('days') || 7), mode: q.get('mode') || 'car', budget: q.get('budget') || 'mid', pref: q.get('pref') || 'fastest' };

  el.innerHTML = `<div class="journey">
    <aside aria-label="Journey details">
      <form id="jForm" novalidate>
        <div class="eyebrow">Journey planner</div>
        <h2 style="font-size:2.1rem;margin:.1em 0 .6em">${from && to ? `${esc(short(from.name))} → ${esc(short(to.name))}` : 'Plan your journey'}</h2>
        ${from && to && vias.length ? `<p class="small muted" style="margin:-.4rem 0 .8rem">Your tour: ${[from, ...vias, to].map(p => esc(short(p.name))).join(' → ')}</p>` : ''}
        ${locField('jFrom', 'From', from, 'Choose an airport or type any place', { airports: true })}
        <ol class="stops" id="viaList" aria-label="Places on this tour, in order">${vias.map((v, i) => viaItem(v, i, vias.length)).join('')}</ol>
        ${locField('jTo', vias.length ? 'Last place on the tour' : 'To', to)}
        <div id="viaAdd" style="margin:.5rem 0 .2rem">${locField('jVia', '+ Add another place to this tour', null, 'A town, attraction or hotel — use ↑ ↓ to change the order')}</div>
        <div class="grid-form" style="grid-template-columns:1fr 1fr;margin-top:.7rem">
          <label class="f">Date<input type="date" name="date" value="${esc(opts.date)}"></label>
          <label class="f">Time<input type="time" name="time" value="${esc(opts.time)}"></label>
          <label class="f">Travellers<input type="number" name="pax" min="1" max="60" value="${opts.pax}"></label>
          <label class="f">Route<select name="pref">${['fastest', 'shortest', 'scenic'].map(p => `<option ${p === opts.pref ? 'selected' : ''} value="${p}">${p[0].toUpperCase() + p.slice(1)}</option>`).join('')}</select></label>
        </div>
        <input type="hidden" name="mode" value="${esc(opts.mode)}"><input type="hidden" name="days" value="${opts.days}"><input type="hidden" name="budget" value="${esc(opts.budget)}">
        <button class="btn btn-plum" style="width:100%;justify-content:center;margin-top:1rem">Explore My Journey</button>
      </form>
      <div id="results" style="margin-top:1.4rem"></div>
    </aside>
    <div class="map-pane" id="jPane"><div id="jMap" style="height:100%" role="region" aria-label="Route map"></div></div>
  </div>`;

  bindLocFields(el);
  const map = baseMap('jMap', { scrollWheelZoom: true }); onLeave(() => map.remove());
  const trainLayer = L.layerGroup().addTo(map); // train route, shown while the "Train & bus" tab is open
  // The tour is From → stops (viaArr, in order) → To. A newly added place goes after the current last place;
  // ↑ ↓ change the order (moving the last stop down swaps it with the final place) and every change re-plans the route.
  const viaArr = [...vias];
  const toInp = $('#jTo'), setPlace = (inp, p) => { inp.value = p.name; inp.dataset.place = placeStr(p); };
  const drawVias = () => { $('#viaList').innerHTML = viaArr.map((v, i) => viaItem(v, i, viaArr.length)).join(''); };
  const replan = () => { if (readPlace($('#jFrom')) && readPlace(toInp)) $('#jForm').requestSubmit(); };
  $('#jVia').addEventListener('placechange', e => {
    const p = readPlace(e.target); if (!p) return; e.target.value = ''; e.target.dataset.place = '';
    const last = readPlace(toInp); if (last) viaArr.push(last); setPlace(toInp, p); drawVias(); toast(`Added ${short(p.name)} to this tour`); replan();
  });
  $('#viaList').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return; const i = +b.dataset.i;
    if (b.dataset.act === 'rm') viaArr.splice(i, 1);
    else if (b.dataset.act === 'up' && i > 0) [viaArr[i - 1], viaArr[i]] = [viaArr[i], viaArr[i - 1]];
    else if (b.dataset.act === 'dn' && i < viaArr.length - 1) [viaArr[i], viaArr[i + 1]] = [viaArr[i + 1], viaArr[i]];
    else if (b.dataset.act === 'dn') { const last = readPlace(toInp); if (!last) return; setPlace(toInp, viaArr[i]); viaArr[i] = last; }
    drawVias(); replan();
  });
  $('#jForm').addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(e.target); const a = readPlace($('#jFrom')), b = readPlace($('#jTo'));
    if (!a || !b) return toast('Choose both a start and a destination from the suggestions');
    const p = new URLSearchParams({ from: placeStr(a), to: placeStr(b) }); viaArr.forEach(v => p.append('via', placeStr(v)));
    for (const k of ['date', 'time', 'pax', 'pref', 'mode', 'days', 'budget']) p.set(k, f.get(k));
    go('/plan?' + p);
  });

  if (!from || !to) { $('#results').innerHTML = `<p class="muted">Choose where you're starting and where you'd like to go. Distances, durations and routes are calculated live on the real road network.</p>`; if (from || to) { const p = from || to; L.marker([p.lat, p.lng], { icon: dot('#163B6D', true) }).addTo(map); map.setView([p.lat, p.lng], 10); } return; }

  const res = $('#results');
  res.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  const pts = [from, ...vias, to];
  // Start, stops and destination: labelled pins that are always visible (never clustered)
  const stopMarkers = pts.map((p, i) => {
    const kind = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'via';
    const label = kind === 'start' ? 'Start' : kind === 'end' ? 'Destination' : `Stop ${i}`;
    const m = L.marker([p.lat, p.lng], { zIndexOffset: 2000, title: p.name, icon: L.divIcon({ className: '', html: `<div class="kstop ${kind}">${kind === 'via' ? i : kind === 'start' ? 'A' : 'B'}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }) })
      .bindTooltip(`<b>${esc(short(p.name))}</b><br><small>${label}</small>`, { permanent: true, direction: 'right', offset: [14, 0], className: 'kstop-label' }).addTo(map);
    return { p, m };
  });
  map.fitBounds(L.latLngBounds(pts.map(p => [p.lat, p.lng])).pad(0.3));

  if (hav(from, to) < 50 && !vias.length) { res.innerHTML = `<div class="notice">Start and destination are the same place. Choose a different destination.</div>`; return; }

  let routes;
  try { routes = await buildRoutes(from, to, vias); }
  catch (e) { res.innerHTML = `<div class="notice err">Live routing is unavailable right now (${esc(e.message)}). Please try again in a moment. We never show straight-line distance as road distance.</div>`; return; }

  const alongCache = new Map();

  // ---------- Tourist places at the destination and along the selected route (atlas database) ----------
  const destC = { name: short(to.name), lat: to.lat, lng: to.lng }, startC = { name: short(from.name), lat: from.lat, lng: from.lng };
  const tLayer = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 44, disableClusteringAtZoom: 14, iconCreateFunction: c => L.divIcon({ className: '', html: `<div class="kcluster" style="--c:#163B6D">${c.getChildCount()}</div>`, iconSize: [38, 38] }) }).addTo(map);
  const tMarkers = new Map(); const atDest = new Set(); let tView = 'dest', tData = { dest: [], along: [] }, tReq = 0;
  const tPanel = placePanel($('#jPane'), {
    getCenter: id => atDest.has(id) ? destC : startC,
    onTrip: p => addNext(p), tripLabel: '+ Add to this tour',
    extra: p => [{ label: '+ Add as a stop before ' + short(to.name), fn: () => addStop(p) }]
  });
  onLeave(() => tPanel.destroy());
  // Add a place to this tour: after the current last place (addNext) or as a stop just before it (addStop)
  function addNext(p) { if (hav(p, to) < 80) return toast(`${short(p.name)} is already on this tour`); const q = new URLSearchParams(location.search); q.append('via', placeStr(to)); q.set('to', placeStr(p)); toast(`Added ${short(p.name)} to this tour`); go('/plan?' + q); }
  function addStop(p) { if (pts.some(x => hav(x, p) < 80)) return toast(`${short(p.name)} is already on this tour`); const q = new URLSearchParams(location.search); q.append('via', placeStr(p)); toast(`Added ${short(p.name)} to this tour`); go('/plan?' + q); }
  const openT = id => { tPanel.open(id); const m = tMarkers.get(id); if (m) tLayer.zoomToShowLayer(m, () => m.openTooltip()); };
  async function tourPlaces(r) {
    const my = ++tReq, box = $('#tPlaces'); if (!box) return;
    box.innerHTML = '<h3>Places to visit</h3><div class="skeleton"></div>';
    let cats;
    try {
      const line = sample(r.geometry.coordinates, 150).map(([lng, lat]) => [+lat.toFixed(5), +lng.toFixed(5)]);
      const [near, cor] = await Promise.all([
        fetch(`/api/atlas/nearby?lat=${to.lat}&lng=${to.lng}&radius=25000`).then(x => x.json()),
        fetch('/api/atlas/corridor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ line, buffer: 5000 }) }).then(x => x.json()),
        categories().then(c => cats = c)
      ]);
      if (my !== tReq) return;
      atDest.clear(); near.places.forEach(p => atDest.add(p.id));
      tData = { dest: near.places, along: cor.places.filter(p => !atDest.has(p.id) && hav(p, from) > 3000) };
    } catch { box.innerHTML = '<h3>Places to visit</h3><p class="small muted">Tourist places could not be loaded right now.</p>'; return; }
    tLayer.clearLayers(); tMarkers.clear();
    // A place that is already a stop is shown by its labelled stop pin; clicking that pin opens its details
    const isStop = p => stopMarkers.some(s => hav(s.p, p) < 80);
    stopMarkers.forEach(s => { const hit = [...tData.dest, ...tData.along].find(p => hav(s.p, p) < 80); s.m.off('click'); if (hit) s.m.on('click', () => tPanel.open(hit.id)); });
    tData.dest = tData.dest.filter(p => !isStop(p)); tData.along = tData.along.filter(p => !isStop(p));
    tData.dest.forEach(p => { const m = placeMarker(p, cats, openT, `${fmtKm(p.distance)} from ${destC.name}`); tMarkers.set(p.id, m); tLayer.addLayer(m); });
    tData.along.forEach(p => { const m = placeMarker(p, cats, openT, `${fmtKm(p.offRoute)} off the route`); tMarkers.set(p.id, m); tLayer.addLayer(m); });
    drawTList();
  }
  function drawTList() {
    const box = $('#tPlaces'); const list = tData[tView];
    box.innerHTML = `<h3>Places to visit</h3><p class="small muted">From the Travel Book Sri Lanka atlas — click a place on the map or below for photos and details.</p>
      <div class="tabs" role="tablist"><button role="tab" data-tv="dest" aria-selected="${tView === 'dest'}">Around ${esc(destC.name)} · ${tData.dest.length}</button><button role="tab" data-tv="along" aria-selected="${tView === 'along'}">Along the route · ${tData.along.length}</button></div>
      <ol class="disc-list">${list.slice(0, 40).map(p => `<li><button data-po="${p.id}"><span class="th">${placeThumb(p) ? `<img src="${esc(placeThumb(p))}" alt="" loading="lazy">` : ''}</span><span class="tx"><b>${esc(p.name)}</b><small>${esc(p.category)} · ${tView === 'dest' ? `${fmtKm(p.distance)} from ${esc(destC.name)}` : `${fmtKm(p.offRoute)} off the route`}</small></span></button></li>`).join('')
        || `<li class="small muted">${tView === 'dest' ? `No published places within 25 km of ${esc(destC.name)} yet.` : 'No published places within 5 km of this route.'}</li>`}</ol>
      ${tView === 'dest' && tData.dest.length ? `<a class="btn btn-line sm" href="/discover?${''}">Open full discovery map</a>` : ''}`;
    const dl = $('a[href^="/discover"]', box); if (dl) { const n = nearestAtlasDest(); dl.href = n ? `/discover/${n}` : '/discover'; }
    $$('[data-tv]', box).forEach(b => b.onclick = () => { tView = b.dataset.tv; drawTList(); });
    $$('[data-po]', box).forEach(b => b.onclick = () => openT(b.dataset.po));
  }
  const nearestAtlasDest = () => { const d = nearestDest(to, 15000); return d?.slug || null; };

  const layers = routes.map(r => L.geoJSON(r.geometry, { style: { color: '#9aa3ab', weight: 5, opacity: .7 } }).addTo(map));
  let sel = Math.max(0, routes.findIndex(r => r.tags.includes(opts.pref)));
  const choose = i => {
    sel = i; layers.forEach((l, k) => { l.setStyle(k === i ? { color: '#163B6D', weight: 7, opacity: .95 } : { color: '#9aa3ab', weight: 5, opacity: .6 }); if (k === i) l.bringToFront(); });
    map.fitBounds(layers[i].getBounds().pad(0.12));
    $$('.route-card', res).forEach((c, k) => { c.classList.toggle('sel', k === i); c.setAttribute('aria-pressed', k === i); });
    details(routes[i]); tourPlaces(routes[i]);
  };
  layers.forEach((l, i) => l.on('click', () => choose(i)));

  res.innerHTML = `<h3>Compare routes</h3><p class="small muted">Road distance and duration from OSRM on OpenStreetMap data. Durations assume typical free-flow conditions.</p>
    ${routes.map((r, i) => `<button class="route-card" aria-pressed="false" data-i="${i}">
      <div style="display:flex;justify-content:space-between;gap:.6rem;align-items:baseline"><strong>${esc(r.label)}</strong><span class="tag live">Live route</span></div>
      <div style="display:flex;gap:1.2rem;margin:.4rem 0"><span class="big">${fmtKm(r.distance)}</span><span class="big" style="color:var(--plum)">${fmtDur(r.duration)}</span></div>
      <div class="small muted">By road · ${esc(r.roads.slice(0, 3).map(x => x[0]).join(' · ') || 'local roads')}${r.toll ? ' · <b>Expressway (toll)</b>' : ''}</div>
      <div class="small" style="margin-top:.3rem">${esc(r.reason)}</div></button>`).join('')}
    <div id="tPlaces" class="panel" style="margin:1rem 0"></div>
    <div id="detail"></div>`;
  $$('.route-card', res).forEach(c => c.addEventListener('click', () => choose(+c.dataset.i)));
  if (vias.length) sel = 0;
  choose(sel);

  function details(r) {
    const box = $('#detail');
    box.innerHTML = `<div class="tabs" role="tablist">${['Overview', 'Transport', 'Train & bus', 'Along the route', 'At destination', 'Book / inquire'].map((t, i) => `<button role="tab" aria-selected="${i === 0}" data-t="${i}">${t}</button>`).join('')}</div><div id="tabBody"></div>`;
    const tabs = [overviewTab, transportTab, publicTab, alongTab, destTab, inquireTab];
    const show = i => { $$('[role=tab]', box).forEach((b, k) => b.setAttribute('aria-selected', k === i)); trainLayer.clearLayers(); tabs[i]($('#tabBody'), r); };
    $$('[role=tab]', box).forEach(b => b.addEventListener('click', () => show(+b.dataset.t)));
    show(0);
  }

  // ---------- tabs ----------
  function overviewTab(b, r) {
    const dep = new Date(`${opts.date}T${opts.time}:00`), arr = new Date(dep.getTime() + r.duration * 1000);
    const stops = recommendedStops(r);
    const destD = nearestDest(to);
    const sugg = destD ? destD.nearby.map(s => DESTINATIONS.find(d => d.slug === s)).filter(Boolean).slice(0, 3) : [];
    b.innerHTML = `<div class="panel"><dl class="facts">
      <dt>Distance</dt><dd>${fmtKm(r.distance)} by road</dd>
      <dt>Driving time</dt><dd>${fmtDur(r.duration)}</dd>
      <dt>Depart</dt><dd>${dep.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</dd>
      <dt>Arrive (approx.)</dt><dd>${arr.toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })} <span class="small muted">plus stops</span></dd>
      <dt>Main roads</dt><dd>${esc(r.roads.slice(0, 5).map(x => `${x[0]} (${fmtKm(x[1])})`).join(', ') || '—')}</dd>
      <dt>Tolls</dt><dd>${r.toll ? `Uses ${esc(r.toll)} — a tolled expressway. Toll amounts are set by the Road Development Authority; pay at the exit plaza.` : 'No expressway sections detected on this route.'}</dd>
      <dt>Traffic</dt><dd>Live traffic is not available from open routing data. Allow extra time around Colombo, Kandy and Galle at peak hours.</dd>
      <dt>Road conditions</dt><dd>No reliable live feed. Hill-country roads are narrow and winding; landslide closures can occur in monsoon seasons — check with your driver or local news.</dd></dl>
      <div class="actions"><a class="btn btn-gold sm" target="_blank" rel="noopener" href="${gmapsDir(from, to)}${vias.length ? '&waypoints=' + vias.map(v => `${v.lat},${v.lng}`).join('%7C') : ''}">Navigate in Google Maps</a><a class="btn btn-line sm" target="_blank" rel="noopener" href="${osmDir(from, to)}">Open in OpenStreetMap</a><button class="btn btn-line sm" data-addtrip>Save this tour to My Trip</button></div></div>
      <div class="panel"><h3>Towns along the way</h3><div id="towns" class="small muted">Finding towns along the route…</div></div>
      <div class="panel"><h3>Recommended stops</h3>${stops.length ? `<ul class="list">${stops.map((s, i) => `<li><span><a href="${s.url}">${esc(s.name)}</a><br><small class="muted">${esc(s.note)}</small></span><span class="small muted" style="text-align:right">${fmtKm(s.off)} off route<br><button class="btn btn-line sm" data-stop="${i}">+ Add stop</button></span></li>`).join('')}</ul>` : '<p class="small muted">No curated highlights within 8 km of this route. See “Along the route” for live viewpoints and cafés.</p>'}</div>
      ${sugg.length ? `<div class="panel"><h3>Recommended for you</h3><p class="small muted">Based on your destination and ${opts.days} travel days.</p><ul class="list">${sugg.map(d => `<li><span><a href="/destinations/${d.slug}">${esc(d.name)}</a><br><small class="muted">${esc(d.tagline)}</small></span><button class="btn btn-line sm" data-sug="${d.slug}">+ Add to tour</button></li>`).join('')}</ul></div>` : ''}`;
    $('[data-addtrip]', b).onclick = () => {
      const t = trip.get(); let n = 0;
      pts.forEach(p => { if (!t.some(x => hav(x, p) < 80)) { t.push({ name: p.name, lat: p.lat, lng: p.lng, slug: nearestDest(p, 3000)?.slug || null }); n++; } });
      trip.set(t); toast(n ? `Saved ${n} place${n > 1 ? 's' : ''} to My Trip` : 'This tour is already in My Trip');
    };
    $$('[data-stop]', b).forEach(x => x.onclick = () => addStop(stops[+x.dataset.stop]));
    $$('[data-sug]', b).forEach(x => x.onclick = () => addNext(DESTINATIONS.find(d => d.slug === x.dataset.sug)));
    along(r).then(a => { const t = $('#towns'); if (t) t.innerHTML = a.towns.length ? a.towns.map(x => esc(x.tags.name)).join(' → ') : 'No towns found along this route in OpenStreetMap.'; }).catch(() => { const t = $('#towns'); if (t) t.textContent = 'Could not load towns right now.'; });
  }

  function transportTab(b, r) {
    const km = r.distance / 1000;
    const rows = TRANSPORT.map(t => {
      const tooFar = t.maxKm && km > t.maxKm;
      const dur = t.profile === 'driving' ? fmtDur(r.duration * t.speedFactor) : `<span data-prof="${t.profile}">${tooFar ? '—' : 'calculating…'}</span>`;
      const durTag = t.profile !== 'driving' ? '<span class="tag live">Routed</span>' : t.speedFactor === 1 ? '<span class="tag live">Routed</span>' : '<span class="tag est">Estimate</span>';
      let cost = '—';
      if (t.perKm) cost = t.perPerson ? `${lkr(t.base + t.perKm * km)} pp` : `${lkr(t.base + t.perKm * km)}`;
      else if (t.key === 'moto') cost = 'Daily rental';
      else cost = 'Free';
      return `<tr style="${t.key === opts.mode ? 'background:rgba(244,176,74,.15)' : ''}"><td><strong>${esc(t.label)}</strong><br><small class="muted">${esc(t.who)}</small></td>
        <td>${tooFar ? '<span class="muted">Not practical for this distance</span>' : `${dur} ${durTag}`}</td>
        <td>${tooFar ? '—' : `${cost}${t.perKm ? ' <span class="tag est">Estimate</span>' : ''}`}</td>
        <td><small>${esc(t.capacity)} pax<br>Comfort ${'●'.repeat(t.comfort)}${'○'.repeat(5 - t.comfort)}<br>Luggage: ${esc(t.luggage)}</small></td>
        <td>${tooFar || ['walk', 'bike'].includes(t.key) ? '' : `<button class="btn btn-line sm" data-inq="${t.key}">Inquire</button>`}</td></tr>`;
    }).join('');
    b.innerHTML = `<div class="panel" style="padding:1rem;overflow-x:auto"><h3>Compare ways to travel</h3>
      <div class="notice"><b>Routed</b> durations are calculated on the road network. <b>Estimate</b> values are Travel Book Sri Lanka planning figures (typical per-km rates and average speeds) — not quotes. Always confirm the price with the driver or operator.</div>
      <table class="tx"><thead><tr><th>Mode</th><th>Duration</th><th>Est. cost</th><th>Fit</th><th></th></tr></thead><tbody>${rows}</tbody></table>
      <p class="small muted">Train travel: see the “Train &amp; bus” tab — car routing is never used as a train or bus schedule.</p></div>`;
    $$('[data-inq]', b).forEach(x => x.onclick = () => { $$('[role=tab]')[5].click(); const s = $('#inqType'); if (s) s.value = 'transport'; const m = $('#inqMsg'); if (m) m.value = `I'd like a quote for: ${TRANSPORT.find(t => t.key === x.dataset.inq).label}.`; });
    for (const prof of ['foot', 'bike']) {
      const t = TRANSPORT.find(x => x.profile === prof); if (km > t.maxKm) continue;
      route(pts, { profile: prof, steps: false }).then(rr => { const s = $(`[data-prof="${prof}"]`, b); if (s) s.textContent = `${fmtDur(rr[0].duration)} · ${fmtKm(rr[0].distance)}`; })
        .catch(() => { const s = $(`[data-prof="${prof}"]`, b); if (s) s.textContent = 'Unavailable'; });
    }
  }

  // Train: the best route on the real railway network for each leg of the tour. Times are estimates; no live timetable exists.
  async function publicTab(b) {
    const bus = `<div class="panel"><h3>By public bus</h3><p>Sri Lanka has an extensive network of SLTB (state) and private buses, including expressway services between major cities. We do not have a verified live bus timetable or route-number feed, so we don't invent one.</p>
        <p class="small muted">Check route numbers, terminals and times with the National Transport Commission or SLTB, or ask your hotel. Long-distance buses usually leave from central bus stands (e.g. Colombo Central / Bastian Mawatha, Kandy Goods Shed).</p>
        <div class="actions"><a class="btn btn-line sm" href="https://www.ntc.gov.lk/" target="_blank" rel="noopener">National Transport Commission</a><a class="btn btn-line sm" href="https://www.sltb.lk/" target="_blank" rel="noopener">SLTB</a></div></div>`;
    b.innerHTML = `<div class="panel" id="trainBox"><h3>By train</h3><div class="skeleton"></div></div>${bus}`;
    let d; try { d = await loadRail(); } catch { const t = $('#trainBox', b); if (t) t.innerHTML = '<h3>By train</h3><p class="muted">Railway data could not be loaded right now. Please try again shortly.</p>'; return; }
    const box = $('#trainBox', b); if (!box || !box.isConnected) return;
    const legs = pts.slice(1).map((p, i) => ({ a: pts[i], c: p, t: trainRoute(d, pts[i], p) })), ok = legs.filter(l => l.t.segments);
    trainLayer.clearLayers();
    for (const { t } of ok) {
      t.segments.forEach(sg => L.polyline(sg.coords, { color: sg.color, weight: 5, opacity: .9, dashArray: '10 7' }).bindTooltip(`${esc(sg.name)}: ${esc(sg.from)} → ${esc(sg.to)}`, { sticky: true }).addTo(trainLayer));
      t.stops.filter(x => x.kind === 'station' && x !== t.board && x !== t.alight).forEach(x => L.circleMarker([x.lat, x.lng], { radius: 3, color: '#0f172a', weight: 1, fillColor: '#fff', fillOpacity: 1 }).bindTooltip(esc(x.name)).addTo(trainLayer));
      for (const x of [t.board, t.alight]) L.circleMarker([x.lat, x.lng], { radius: 7, color: '#0f172a', weight: 2, fillColor: '#f4b04a', fillOpacity: 1 }).bindTooltip(esc(x.name) + ' station').addTo(trainLayer);
    }
    if (ok.length) map.fitBounds(L.featureGroup(trainLayer.getLayers()).getBounds().pad(0.12));
    const swatch = c => `<span aria-hidden="true" style="display:inline-block;width:.8em;height:.8em;border-radius:2px;background:${c};vertical-align:-.05em"></span>`;
    const scenicStops = /^(Hatton|Nanu Oya|Pattipola|Ohiya|Idalgashinna|Haputale|Bandarawela|Ella|Demodara|Badulla)$/;
    const legHtml = (l, i) => {
      const head = legs.length > 1 ? `<h4 style="margin:1rem 0 .3rem">Leg ${i + 1}: ${esc(short(l.a.name))} → ${esc(short(l.c.name))}</h4>` : '';
      const t = l.t;
      if (!t.segments) return head + `<p class="muted">${t.none === 'same' ? 'No train for this leg: both places are closest to the same station.' : `No railway station within 15 km of ${esc(short((t.none === 'start' ? l.a : l.c).name))}.`}</p>`;
      // the well-known stations along the way (where express trains stop), else the next few stations
      const between = t.stops.filter(x => x.kind === 'station' && x !== t.board && x !== t.alight), main = between.filter(x => x.major);
      const mid = main.length ? main : between;
      const shown = mid.length > 12 ? [...mid.slice(0, 6), null, ...mid.slice(-5)] : mid;
      const meet = t.segments.slice(1).map(sg => sg.from);
      const scenic = t.segments.some(sg => sg.name === 'Main Line') && t.stops.filter(x => scenicStops.test(x.name)).length >= 2;
      return head + `<dl class="facts">
        <dt>Board at</dt><dd><b>${esc(t.board.name)}</b>${t.board.kind === 'halt' ? ' (halt)' : ''} station <small class="muted">· ${fmtKm(t.boardM)} from ${esc(short(l.a.name))}</small></dd>
        <dt>Get off at</dt><dd><b>${esc(t.alight.name)}</b>${t.alight.kind === 'halt' ? ' (halt)' : ''} station <small class="muted">· ${fmtKm(t.alightM)} from ${esc(short(l.c.name))}</small></dd>
        <dt>Rail distance</dt><dd>${fmtKm(t.meters)}</dd>
        <dt>Time on the train</dt><dd>about ${fmtDur(t.secs)} <span class="tag est">Estimate</span></dd>
        <dt>Line${t.segments.length > 1 ? 's' : ''}</dt><dd>${t.segments.map(sg => `${swatch(sg.color)} ${esc(sg.name)} <small class="muted">(${fmtKm(sg.meters)})</small>`).join(' → ')}${meet.length ? `<br><small class="muted">The lines meet at ${meet.map(esc).join(', ')}. Some trains run straight through; on others you change there. Check when you book.</small>` : ''}</dd>
        <dt>Main stations on the way</dt><dd><small>${shown.map(x => x ? esc(x.name) : '…').join(' · ') || 'None: the next station along'}</small><br><small class="muted">${Math.max(0, t.stops.length - 2)} stations and halts in between</small></dd></dl>
        ${scenic ? `<div class="notice">This leg runs on the <b>Main Line through the hill country</b>, one of the world's great scenic rail journeys (tea estates, tunnels, the Nine Arch Bridge near Ella). Reserved seats sell out early.</div>` : ''}`;
    };
    box.innerHTML = `<h3>By train</h3>${legs.map(legHtml).join('')}
      ${ok.length ? `<p class="small muted" style="margin-top:.8rem">The train route is drawn as a dashed line on the map. Times use average speeds for each line, stops included. Real trains can be faster or slower, and some lines have only a few trains a day.</p>` : ''}
      <dl class="facts"><dt>Ticket classes</dt><dd>1st class (A/C or observation saloon, reserved), 2nd class (reserved or unreserved), 3rd class (unreserved). Not every train carries every class.</dd>
        <dt>Timetable &amp; fares</dt><dd>We do not have a live, verified Sri Lanka Railways timetable feed. <b>Verify departure times and fares with Sri Lanka Railways before you travel.</b></dd></dl>
      <div class="actions"><a class="btn btn-gold sm" href="https://seatreservation.railway.gov.lk/" target="_blank" rel="noopener">Official seat reservations</a><a class="btn btn-line sm" href="https://railway.gov.lk/" target="_blank" rel="noopener">Sri Lanka Railways</a></div>`;
  }

  async function alongTab(b, r) {
    b.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';
    try {
      const a = await along(r);
      const sec = (title, arr, fmt) => `<div class="panel"><h3>${title} <small class="muted" style="font-family:var(--sans);font-size:.8rem">(${arr.length})</small></h3>${arr.length ? `<ul class="list">${arr.slice(0, 12).map(fmt).join('')}</ul>` : '<p class="small muted">None found in OpenStreetMap along this route.</p>'}</div>`;
      const item = e => { const p = elPos(e); return `<li><span>${esc(e.tags.name || e.tags.brand || 'Unnamed')}<br><small class="muted">${esc([e.tags.tourism, e.tags.amenity, e.tags.cuisine, e.tags['addr:city']].filter(Boolean).join(' · '))}</small></span><a class="small" target="_blank" rel="noopener" href="https://www.openstreetmap.org/${e.type}/${e.id}">Map ↗</a></li>`; };
      b.innerHTML = sec('Sights &amp; viewpoints', a.sights, item) + sec('Restaurants &amp; cafés', a.food, item) + sec('Fuel stations', a.fuel, item) + sec('Rest areas &amp; services', a.rest, item) + `<p class="small muted">Live data © OpenStreetMap contributors, ordered from start to destination.</p>`;
    } catch { b.innerHTML = '<div class="notice err">Places along the route could not be loaded right now (OpenStreetMap Overpass is busy). Please try again.</div>'; }
  }

  async function destTab(b) {
    const d = nearestDest(to, 30000);
    b.innerHTML = `<div class="panel"><h3>Weather at ${esc(short(to.name))}</h3><div id="wx" class="small muted">Loading forecast…</div></div>
      ${d ? `<div class="panel"><h3>${esc(d.name)}</h3>${wimg(d.wiki, d.name, 800, 'style="border-radius:12px;margin:.4rem 0;aspect-ratio:16/9;object-fit:cover;width:100%"')}<p class="small">${esc(d.overview)}</p><p class="small"><b>Stay:</b> ${esc(d.stay)} · <b>Best time:</b> ${esc(d.seasons)}</p>
        <div class="actions"><a class="btn btn-plum sm" href="/destinations/${d.slug}">Full guide</a><a class="btn btn-line sm" href="/destinations/${d.slug}#stay">Hotels &amp; stays</a><a class="btn btn-line sm" href="/destinations/${d.slug}#attractions">Attractions</a></div></div>` : ''}`;
    hydrateImages(b);
    try { const w = await weather(to.lat, to.lng); $('#wx').innerHTML = `<p style="font-size:1.1rem;color:var(--char)"><b>${Math.round(w.now.t)}°C</b> · ${esc(w.now.w)} · humidity ${w.now.h}%</p><ul class="list">${w.days.map(x => `<li><span>${new Date(x.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span><span>${esc(x.w)} · ${Math.round(x.min)}–${Math.round(x.max)}°C · rain ${x.rain ?? '—'}%</span></li>`).join('')}</ul><small>Forecast by Open-Meteo.</small>`; }
    catch { $('#wx').textContent = 'Forecast unavailable right now.'; }
  }

  function inquireTab(b, r) {
    b.innerHTML = `<form class="panel" id="inqForm"><h3>Book or inquire</h3><p class="small muted">Travel Book Sri Lanka replies with confirmed availability and prices. No payment is taken here.</p>
      <div class="grid-form" style="grid-template-columns:1fr 1fr">
        <label class="f">Name<input name="name" required autocomplete="name"></label><label class="f">Email<input name="email" type="email" required autocomplete="email"></label>
        <label class="f">Phone / WhatsApp<input name="phone" autocomplete="tel"></label>
        <label class="f">Inquiry<select name="type" id="inqType"><option value="transport">Transport / driver</option><option value="hotel">Hotels</option><option value="itinerary">Full itinerary</option><option value="general">General</option></select></label>
        <label class="f span2">Message<textarea name="message" id="inqMsg" rows="3"></textarea></label></div>
      <button class="btn btn-plum" style="margin-top:.8rem">Send inquiry</button></form>`;
    $('#inqForm').addEventListener('submit', async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      const ctx = `${from.name} → ${vias.map(v => v.name + ' → ').join('')}${to.name} | ${r.label} | ${fmtKm(r.distance)}, ${fmtDur(r.duration)} | pref mode: ${opts.mode}`;
      await submitInquiry({ ...f, travelers: opts.pax, startDate: opts.date, days: opts.days, budget: opts.budget, subject: `Journey: ${short(from.name)} to ${short(to.name)}`, context: ctx }, e.target);
    });
  }

  // ---------- helpers ----------
  function recommendedStops(r) {
    const line = sample(r.geometry.coordinates, 120).map(([lng, lat]) => ({ lat, lng }));
    const near = p => Math.min(...line.map(x => hav(x, p)));
    const cands = [...DESTINATIONS.map(d => ({ name: d.name, lat: d.lat, lng: d.lng, url: `/destinations/${d.slug}`, note: d.tagline })), ...ATTRACTIONS.map(a => ({ name: a.name, lat: a.lat, lng: a.lng, url: `/attractions/${a.slug}`, note: a.desc }))];
    return cands.map(c => ({ ...c, off: near(c) })).filter(c => c.off < 8000 && hav(c, from) > 4000 && hav(c, to) > 4000).sort((a, b) => a.off - b.off).slice(0, 8);
  }
  function along(r) {
    if (alongCache.has(r)) return alongCache.get(r);
    const pts2 = sample(r.geometry.coordinates, 60);
    const list = pts2.map(([lng, lat]) => `${lat.toFixed(5)},${lng.toFixed(5)}`).join(',');
    const p = overpass(`[out:json][timeout:40];(
      nwr["amenity"="fuel"](around:700,${list});
      nwr["amenity"~"^(restaurant|cafe)$"]["name"](around:500,${list});
      nwr["tourism"~"^(attraction|viewpoint|museum)$"]["name"](around:2500,${list});
      nwr["highway"~"^(rest_area|services)$"](around:1000,${list});
      node["place"~"^(city|town)$"]["name"](around:3000,${list}););out center 600;`).then(els => {
      const idx = e => { const p = elPos(e); let bi = 0, bd = Infinity; pts2.forEach(([lng, lat], i) => { const d = (lat - p.lat) ** 2 + (lng - p.lng) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
      els.forEach(e => e._i = idx(e)); els.sort((a, b) => a._i - b._i);
      const thin = (arr, n) => { if (arr.length <= n) return arr; const out = []; for (let i = 0; i < n; i++) out.push(arr[Math.floor(i * arr.length / n)]); return out; };
      return {
        fuel: thin(els.filter(e => e.tags?.amenity === 'fuel'), 12), food: thin(els.filter(e => /restaurant|cafe/.test(e.tags?.amenity)), 12),
        sights: els.filter(e => e.tags?.tourism), rest: els.filter(e => e.tags?.highway), towns: els.filter(e => e.tags?.place)
      };
    });
    alongCache.set(r, p); p.catch(() => alongCache.delete(r)); return p;
  }
}

async function buildRoutes(from, to, vias) {
  const out = [];
  const direct = await route([from, to], { alternatives: true });
  direct.forEach(r => out.push(r));
  if (vias.length) { const v = await route([from, ...vias, to]); out.unshift({ ...v[0], _via: true }); }
  // Scenic: only when a curated scenic waypoint lies on a sensible detour (≤ 35% extra straight-line)
  const base = hav(from, to);
  const wp = SCENIC_WAYPOINTS.map(w => ({ ...w, ratio: (hav(from, w) + hav(w, to)) / base }))
    .filter(w => hav(from, w) > 8000 && hav(to, w) > 8000 && w.ratio < 1.35 && base > 25000).sort((a, b) => a.ratio - b.ratio)[0];
  if (wp && !vias.length) { try { const s = await route([from, wp, to]); out.push({ ...s[0], _scenic: wp }); } catch {} }
  // dedupe near-identical alternatives
  const uniq = []; for (const r of out) if (!uniq.some(u => Math.abs(u.distance - r.distance) / r.distance < 0.01 && Math.abs(u.duration - r.duration) / r.duration < 0.02 && !r._scenic && !r._via)) uniq.push(r);
  const fastest = uniq.filter(r => !r._scenic).reduce((a, b) => (b.duration < a.duration ? b : a));
  const shortest = uniq.filter(r => !r._scenic).reduce((a, b) => (b.distance < a.distance ? b : a));
  return uniq.map((r, i) => {
    const roads = routeRoads(r); const tags = [];
    const tollRef = roads.find(([n, m]) => m > 2000 && (/\bE0\d\b/.test(n) || /expressway/i.test(n)))?.[0];
    let label, reason;
    if (r._via) { label = 'Through your selected stops'; reason = `Visits ${vias.length} stop${vias.length > 1 ? 's' : ''} in the order you chose.`; tags.push('via'); }
    else if (r._scenic) { label = `Scenic — via ${r._scenic.name}`; reason = `Passes a curated scenic waypoint; ${fmtKm(Math.max(0, r.distance - fastest.distance))} and ${fmtDur(Math.max(0, r.duration - fastest.duration))} more than the fastest route.`; tags.push('scenic'); }
    else if (r === fastest && r === shortest) { label = 'Fastest & shortest'; reason = 'Quickest travel time and least distance of the routes found.'; tags.push('fastest', 'shortest'); }
    else if (r === fastest) { label = 'Fastest route'; reason = 'Quickest estimated travel time.'; tags.push('fastest'); }
    else if (r === shortest) { label = 'Shortest route'; reason = `Least distance — saves ${fmtKm(fastest.distance - r.distance)} but takes ${fmtDur(r.duration - fastest.duration)} longer.`; tags.push('shortest'); }
    else { label = `Alternative ${i}`; reason = `${fmtDur(Math.abs(r.duration - fastest.duration))} ${r.duration >= fastest.duration ? 'slower' : 'faster'} than the fastest route${roads[0] ? `, mainly on ${roads[0][0]}` : ''}.`; }
    if (tollRef && !/toll/i.test(reason)) reason += ' Includes a tolled expressway section.';
    return { geometry: r.geometry, distance: r.distance, duration: r.duration, legs: r.legs, roads, toll: tollRef, label, reason, tags };
  });
}

const short = n => String(n).split(/[,(]/)[0].trim();
const viaItem = (v, i, n) => `<li><span class="n">${i + 1}</span><span class="grow">${esc(v.name)}</span><button type="button" data-act="up" data-i="${i}" aria-label="Move ${esc(v.name)} earlier" ${i ? '' : 'disabled'}>↑</button><button type="button" data-act="dn" data-i="${i}" aria-label="Move ${esc(v.name)} later">↓</button><button type="button" data-act="rm" data-i="${i}" aria-label="Remove ${esc(v.name)}">✕</button></li>`;

export async function submitInquiry(data, form) {
  const btn = form.querySelector('button:not([type=button])'); btn.disabled = true; btn.textContent = 'Sending…';
  try {
    const r = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Could not send');
    const ref = j.id.slice(0, 8).toUpperCase();
    const wa = encodeURIComponent([`Hi Travel Book Sri Lanka, I sent an inquiry (ref ${ref}).`, 'Name: ' + (data.name || ''), data.subject, data.startDate && 'Arrival: ' + data.startDate, data.days && 'Days: ' + data.days, data.message].filter(Boolean).join(String.fromCharCode(10)).slice(0, 1500));
    form.innerHTML = `<h3>Thank you${data.name ? ', ' + esc(String(data.name).split(' ')[0]) : ''}.</h3><p>Your inquiry is with Travel Book Sri Lanka. For the fastest reply, also send it to us on WhatsApp:</p><p><a class="btn btn-gold sm" href="https://wa.me/${COMPANY.whatsapp}?text=${wa}" target="_blank" rel="noopener">Send on WhatsApp</a> <a class="btn btn-line sm" href="mailto:${COMPANY.email}?subject=${encodeURIComponent('Tour inquiry ' + ref)}&body=${wa}">Email us</a></p><p class="small muted">Reference: ${esc(ref)}</p>`;
  } catch (e) { toast(e.message); btn.disabled = false; btn.textContent = 'Send inquiry'; }
}
