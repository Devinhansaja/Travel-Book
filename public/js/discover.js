// Travel Book Sri Lanka Discover: database-driven, location-based discovery map for every destination in Sri Lanka
import { $, $$, esc, fmtKm, fmtDur, hav, toast, route, overpass, elPos, placeStr, parsePlace, trip, baseMap, gmapsDir, weather } from './lib.js';
import { onLeave, locField, bindLocFields, readPlace } from './app.js';

const api = async u => { const r = await fetch(u); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.statusText); return r.json(); };
const PREF = 'kandorva.discover';
const prefs = () => { try { return { radius: 25000, groups: [], layers: ['places'], ...JSON.parse(localStorage.getItem(PREF) || '{}') }; } catch { return { radius: 25000, groups: [], layers: ['places'] }; } };
const savePrefs = p => localStorage.setItem(PREF, JSON.stringify(p));
const RADII = [5000, 10000, 25000, 50000, 100000];
const LIVE = {
  hotels: { label: 'Hotels & stays', color: '#163B6D', icon: '⌂', q: 'nwr["tourism"~"^(hotel|guest_house|hostel|motel|apartment|chalet|camp_site)$"]["name"]', max: 25000 },
  food: { label: 'Restaurants & cafés', color: '#c2410c', icon: '◍', q: 'nwr["amenity"~"^(restaurant|cafe)$"]["name"]', max: 10000 },
  activities: { label: 'Activities & operators', color: '#7c3aed', icon: '✦', q: 'nwr[~"^(sport|tourism|leisure)$"~"^(surfing|scuba_diving|diving|climbing|canoe|rafting|kitesurfing|swimming|water_park|theme_park|zoo|aquarium|nature_reserve)$"]["name"]', max: 25000 }
};
const ROUTE_CACHE = new Map();

let CATS = null, DESTS = null;
async function meta() { [CATS, DESTS] = await Promise.all([CATS || api('/api/atlas/categories'), DESTS || api('/api/atlas/destinations')]); }

export async function discoverPage(el, destId) {
  el.innerHTML = `<div class="disc"><div class="disc-side"><div class="skeleton"></div><div class="skeleton"></div></div><div class="disc-map"></div></div>`;
  try { await meta(); } catch { el.innerHTML = '<section class="page-top wrap"><h1>Discover is unavailable</h1><p class="lead">The tourism database could not be reached.</p></section>'; return; }
  if (!DESTS.length) { el.innerHTML = '<section class="page-top wrap"><h1>No destinations yet</h1><p class="lead">Run <code>node scripts/enrich.mjs</code> and <code>node scripts/import.mjs</code> to load the atlas.</p></section>'; return; }
  const P = prefs(); const qs = new URLSearchParams(location.search);
  const state = { center: null, radius: P.radius, groups: new Set(P.groups), layers: new Set(P.layers), places: [], times: new Map(), selected: null, origin: P.origin ? parsePlace(P.origin) : null };
  const persist = () => savePrefs({ radius: state.radius, groups: [...state.groups], layers: [...state.layers], origin: state.origin ? placeStr(state.origin) : null });

  el.innerHTML = `<div class="disc">
    <aside class="disc-side" aria-label="Discovery controls">
      <div class="eyebrow">Discover Sri Lanka</div>
      <h1 class="disc-title" id="dTitle">…</h1>
      <p class="small muted" id="dSub"></p>
      <label class="f" for="dPick">Destination
        <span class="loc-row"><input id="dPick" autocomplete="off" placeholder="Search ${DESTS.length} destinations or any attraction" role="combobox" aria-expanded="false" aria-controls="dPickList"></span>
        <div class="suggest" id="dPickList" hidden role="listbox"></div></label>
      <details class="disc-from" ${state.origin ? 'open' : ''}><summary>Travelling from <span class="small muted" id="fromName">${state.origin ? esc(state.origin.name) : '(optional)'}</span></summary>${locField('dFrom', 'Starting point', state.origin)}<div id="routeBox" class="small" aria-live="polite"></div></details>
      <div class="disc-block"><div class="lbl">Search radius <span class="muted">(straight-line)</span></div><div class="filters" id="radii">${RADII.map(r => `<button class="chip" aria-pressed="${r === state.radius}" data-r="${r}">${r / 1000} km</button>`).join('')}</div></div>
      <div class="disc-block"><div class="lbl">Categories</div><div class="filters" id="cats"></div></div>
      <div class="disc-block"><div class="lbl">Also show (live from OpenStreetMap)</div><div class="filters" id="layers">${Object.entries(LIVE).map(([k, v]) => `<button class="chip" aria-pressed="${state.layers.has(k)}" data-l="${k}"><span class="dotc" style="background:${v.color}"></span>${v.label}</button>`).join('')}</div><p class="small muted" id="liveNote"></p></div>
      <div class="disc-block"><div class="lbl" id="countLbl">Attractions</div><ol class="disc-list" id="dList" aria-live="polite"></ol></div>
    </aside>
    <div class="disc-map" id="discMap" role="region" aria-label="Map of attractions"></div>
    <section class="disc-panel" id="dPanel" aria-hidden="true" aria-label="Attraction details" tabindex="-1"></section>
  </div>`;

  const map = baseMap('discMap', { scrollWheelZoom: true }); onLeave(() => map.remove());
  const clusterOpts = color => ({ showCoverageOnHover: false, maxClusterRadius: 48, disableClusteringAtZoom: 14, iconCreateFunction: c => L.divIcon({ className: '', html: `<div class="kcluster" style="--c:${color}">${c.getChildCount()}</div>`, iconSize: [38, 38] }) });
  const placeLayer = L.markerClusterGroup(clusterOpts('#163B6D')).addTo(map);
  const liveLayers = Object.fromEntries(Object.entries(LIVE).map(([k, v]) => [k, L.markerClusterGroup(clusterOpts(v.color))]));
  Object.entries(liveLayers).forEach(([k, l]) => state.layers.has(k) && l.addTo(map));
  const centerLayer = L.layerGroup().addTo(map), routeLayer = L.layerGroup().addTo(map);
  const markers = new Map();

  // ---------- destination picker (destinations + any published attraction) ----------
  const pick = $('#dPick'), list = $('#dPickList'); let opts = [], t;
  const drawPick = async q => {
    const ql = q.toLowerCase();
    const ds = DESTS.filter(d => d.name.toLowerCase().includes(ql) || (d.district || '').toLowerCase().includes(ql)).slice(0, 8).map(d => ({ kind: 'dest', ...d }));
    let ps = []; if (q.length >= 2) try { ps = (await api('/api/atlas/search?q=' + encodeURIComponent(q))).slice(0, 8).map(p => ({ kind: 'place', ...p })); } catch {}
    if (pick.value.toLowerCase() !== ql) return;
    opts = [...ds, ...ps];
    list.innerHTML = (ds.length ? '<div class="grp">DESTINATIONS</div>' : '') + ds.map((d, i) => `<button type="button" role="option" data-i="${i}">${esc(d.name)}<small>${esc([d.district, d.region].filter(Boolean).join(' · '))} · ${d.count} places</small></button>`).join('')
      + (ps.length ? '<div class="grp">ATTRACTIONS</div>' : '') + ps.map((p, i) => `<button type="button" role="option" data-i="${i + ds.length}">${esc(p.name)}<small>${esc(p.category)} · ${esc(p.district || '')}</small></button>`).join('') || '<div class="grp">No matches</div>';
    list.hidden = false; pick.setAttribute('aria-expanded', 'true');
  };
  pick.addEventListener('focus', () => drawPick(pick.value));
  pick.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => drawPick(pick.value.trim()), 200); });
  pick.addEventListener('blur', () => setTimeout(() => { list.hidden = true; pick.setAttribute('aria-expanded', 'false'); }, 160));
  list.addEventListener('mousedown', e => { const b = e.target.closest('[data-i]'); if (!b) return; e.preventDefault(); const o = opts[+b.dataset.i]; list.hidden = true; pick.value = ''; pick.blur();
    if (o.kind === 'dest') setDestination(o); else setCenterOnPlace(o.id, true); });
  pick.addEventListener('keydown', e => { if (e.key === 'Enter' && opts[0]) { e.preventDefault(); const o = opts[0]; list.hidden = true; pick.value = ''; o.kind === 'dest' ? setDestination(o) : setCenterOnPlace(o.id, true); } });

  // ---------- origin (travelling from) ----------
  bindLocFields($('.disc-from'));
  $('#dFrom').addEventListener('placechange', e => { state.origin = readPlace(e.target); $('#fromName').textContent = state.origin?.name || '(optional)'; persist(); drawRoute(); });

  // ---------- filters ----------
  $('#radii').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; state.radius = +b.dataset.r; $$('#radii .chip').forEach(c => c.setAttribute('aria-pressed', c === b)); persist(); load(); });
  $('#cats').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g;
    if (g === '*') state.groups.clear(); else state.groups.has(g) ? state.groups.delete(g) : state.groups.add(g); persist(); drawPlaces(); });
  $('#layers').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const k = b.dataset.l, on = !state.layers.has(k);
    on ? state.layers.add(k) : state.layers.delete(k); b.setAttribute('aria-pressed', on); on ? liveLayers[k].addTo(map) : liveLayers[k].remove(); persist(); if (on) loadLive(k); });

  // ---------- core: change destination without reloading ----------
  async function setDestination(d, { push = true, keepPanel = false } = {}) {
    state.center = { id: d.id, name: d.name, lat: d.lat, lng: d.lng, district: d.district, region: d.region, province: d.province };
    if (push) history.pushState({}, '', `/discover/${d.id}`);
    document.title = `Discover ${d.name} | Travel Book Sri Lanka`;
    if (!keepPanel) closePanel(false);
    await load(); drawRoute();
  }
  async function setCenterOnPlace(id, open) {
    const p = await api('/api/atlas/places/' + id);
    state.center = { id: null, placeId: p.id, name: p.name, lat: p.lat, lng: p.lng, district: p.district, region: p.region, province: p.province };
    history.pushState({}, '', `/discover?at=${p.id}`); document.title = `Discover around ${p.name} | Travel Book Sri Lanka`;
    await load(); drawRoute(); if (open) openPlace(p.id);
  }

  let loadId = 0;
  async function load() {
    const c = state.center, my = ++loadId;
    $('#dTitle').textContent = c.name;
    $('#dSub').textContent = [c.district, c.province || c.region].filter(Boolean).join(' · ');
    centerLayer.clearLayers();
    L.circle([c.lat, c.lng], { radius: state.radius, color: '#163B6D', weight: 1.5, fillOpacity: .04, dashArray: '6 6', interactive: false }).addTo(centerLayer);
    L.marker([c.lat, c.lng], { icon: L.divIcon({ className: '', html: `<div class="kcenter"><span></span></div>`, iconSize: [30, 30], iconAnchor: [15, 15] }), zIndexOffset: 1000 }).bindTooltip(c.name, { permanent: false }).addTo(centerLayer);
    map.flyToBounds(L.latLng(c.lat, c.lng).toBounds(state.radius * 2.1), { duration: .8 });
    $('#dList').innerHTML = '<li class="skeleton"></li><li class="skeleton"></li>';
    try {
      const r = await api(`/api/atlas/nearby?lat=${c.lat}&lng=${c.lng}&radius=${state.radius}`);
      if (my !== loadId) return;
      state.places = r.places.filter(p => p.id !== c.placeId);
    } catch (e) { $('#dList').innerHTML = `<li class="notice err">${esc(e.message)}</li>`; return; }
    drawCats(); drawPlaces(); travelTimes(my);
    for (const k of state.layers) if (LIVE[k]) loadLive(k);
  }

  function drawCats() {
    const counts = {}; state.places.forEach(p => counts[p.category_group] = (counts[p.category_group] || 0) + 1);
    $('#cats').innerHTML = `<button class="chip" aria-pressed="${!state.groups.size}" data-g="*">All · ${state.places.length}</button>` + Object.entries(CATS).filter(([k]) => counts[k] || state.groups.has(k))
      .map(([k, g]) => `<button class="chip" aria-pressed="${state.groups.has(k)}" data-g="${k}"><span class="dotc" style="background:${g.color}"></span>${esc(g.label)} · ${counts[k] || 0}</button>`).join('');
  }
  const visible = () => state.places.filter(p => !state.groups.size || state.groups.has(p.category_group));
  function drawPlaces() {
    drawCats(); placeLayer.clearLayers(); markers.clear();
    const vis = visible();
    for (const p of vis) {
      const g = CATS[p.category_group] || { color: '#163B6D' };
      const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="kpin" style="--c:${g.color}">${p.thumb ? `<img src="${esc(p.thumb.replace(/\/\d+px-/, '/120px-').replace('/1280px-', '/120px-'))}" alt="" loading="lazy">` : ''}</div>`, iconSize: [34, 34], iconAnchor: [17, 34] }), title: p.name, alt: p.name, keyboard: true });
      m.bindTooltip(`${p.thumb ? `<img class="tipimg" src="${esc(thumbUrl(p.thumb, 330))}" alt="">` : ''}<b>${esc(p.name)}</b><br><small>${esc(p.category)} · ${fmtKm(p.distance)}</small>`, { direction: 'top', offset: [0, -30], className: 'ktip' });
      m.on('click', () => openPlace(p.id));
      markers.set(p.id, m); placeLayer.addLayer(m);
    }
    $('#countLbl').textContent = `${vis.length} attraction${vis.length === 1 ? '' : 's'} within ${state.radius / 1000} km`;
    $('#dList').innerHTML = vis.map(p => `<li><button data-open="${p.id}" class="${state.selected === p.id ? 'sel' : ''}">
      <span class="th">${p.thumb ? `<img src="${esc(thumbUrl(p.thumb, 120))}" alt="" loading="lazy">` : ''}</span>
      <span class="tx"><b>${esc(p.name)}</b><small>${esc(p.category)} · ${fmtKm(p.distance)} away${p.verification === 'verified' ? ' · <span class="vok">✓ verified</span>' : ''}</small><small class="tt" data-tt="${p.id}">${ttText(p.id)}</small></span></button></li>`).join('')
      || `<li class="muted small">No published attractions within ${state.radius / 1000} km${state.groups.size ? ' for these categories' : ''}. Try a larger radius.</li>`;
    $$('#dList [data-open]').forEach(b => b.onclick = () => openPlace(b.dataset.open));
  }
  const ttText = id => { const t = state.times.get(id); return t ? `🚗 ${fmtDur(t.duration)} · ${fmtKm(t.distance)} by road` : ''; };

  // Actual road travel times from the selected destination to every visible attraction (OSRM table service)
  async function travelTimes(my) {
    const c = state.center, todo = state.places.filter(p => !ROUTE_CACHE.has(key(c, p))).slice(0, 300);
    for (let i = 0; i < todo.length; i += 80) {
      const chunk = todo.slice(i, i + 80);
      const coords = [c, ...chunk].map(p => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(';');
      try {
        const r = await fetch(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration,distance`).then(r => r.json());
        if (r.code !== 'Ok') continue;
        chunk.forEach((p, k) => { const du = r.durations[0][k + 1], di = r.distances[0][k + 1]; if (du != null) ROUTE_CACHE.set(key(c, p), { duration: du, distance: di }); });
      } catch {}
      if (my !== loadId) return;
    }
    state.places.forEach(p => { const t = ROUTE_CACHE.get(key(c, p)); if (t) state.times.set(p.id, t); });
    $$('[data-tt]').forEach(s => s.textContent = ttText(s.dataset.tt));
  }
  const key = (a, b) => `${a.lat.toFixed(4)},${a.lng.toFixed(4)}>${b.lat.toFixed(4)},${b.lng.toFixed(4)}`;

  // Live hotels / restaurants / activities from OpenStreetMap
  async function loadLive(k) {
    const c = state.center, cfg = LIVE[k], r = Math.min(state.radius, cfg.max);
    liveLayers[k].clearLayers(); const note = $('#liveNote'); note.textContent = `Loading ${cfg.label.toLowerCase()}…`;
    try {
      const els = await overpass(`[out:json][timeout:30];(${cfg.q}(around:${r},${c.lat.toFixed(5)},${c.lng.toFixed(5)}););out center 400;`);
      if (c !== state.center) return;
      els.forEach(e => { const p = elPos(e); if (!p.lat) return;
        L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="klive" style="--c:${cfg.color}">${cfg.icon}</div>`, iconSize: [24, 24], iconAnchor: [12, 12] }), title: e.tags.name })
          .bindPopup(`<b>${esc(e.tags.name)}</b><br><small>${esc([e.tags.tourism, e.tags.amenity, e.tags.sport, e.tags.leisure, e.tags.cuisine].filter(Boolean).join(' · '))}</small><br><small>${fmtKm(hav(c, p))} from ${esc(c.name)}</small><br>${k === 'hotels' ? `<a href="/stay/${e.type}/${e.id}">View details</a> · ` : ''}<a target="_blank" rel="noopener" href="${gmapsDir(c, p)}">Directions ↗</a>`)
          .addTo(liveLayers[k]); });
      note.textContent = `${cfg.label}: ${els.length} within ${r / 1000} km${r < state.radius ? ` (live search capped at ${r / 1000} km)` : ''}. © OpenStreetMap contributors.`;
    } catch { note.textContent = `${cfg.label} could not be loaded right now — OpenStreetMap servers are busy.`; }
  }

  async function drawRoute() {
    routeLayer.clearLayers(); const box = $('#routeBox'); const o = state.origin, c = state.center;
    if (!o || !c) { box.textContent = ''; return; }
    if (hav(o, c) < 300) { box.textContent = 'You are already here.'; return; }
    box.textContent = 'Routing…';
    try {
      const r = (await route([o, c], { steps: false }))[0];
      L.geoJSON(r.geometry, { style: { color: '#F4B04A', weight: 5, opacity: .9 } }).addTo(routeLayer);
      box.innerHTML = `<b>${fmtKm(r.distance)}</b> by road · about <b>${fmtDur(r.duration)}</b> by car<br><a href="/plan?from=${encodeURIComponent(placeStr(o))}&to=${encodeURIComponent(placeStr(c))}">Compare routes &amp; transport →</a>`;
    } catch { box.textContent = 'Routing is unavailable right now.'; }
  }

  // ---------- detail panel ----------
  const panel = $('#dPanel');
  async function openPlace(id) {
    state.selected = id; $$('#dList [data-open]').forEach(b => b.classList.toggle('sel', b.dataset.open === id));
    const u = new URL(location.href); u.searchParams.set('place', id); history.replaceState({}, '', u);
    panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false');
    panel.innerHTML = `<div class="dp-head"><button class="dp-grab" aria-label="Expand details"></button><button class="dp-close" aria-label="Close details">✕</button></div><div class="dp-body"><div class="skeleton" style="height:240px"></div><div class="skeleton"></div></div>`;
    wirePanel();
    let p; try { p = await api('/api/atlas/places/' + id); } catch (e) { $('.dp-body', panel).innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
    if (state.selected !== id) return;
    const m = markers.get(id); if (m) { placeLayer.zoomToShowLayer(m, () => m.openTooltip()); }
    renderPlaceDetail($('.dp-body', panel), p, state.center, { onNext: () => setCenterOnPlace(p.id, false), panel: true });
    panel.focus({ preventScroll: true });
  }
  function closePanel(updateUrl = true) {
    state.selected = null; panel.classList.remove('open', 'expanded'); panel.setAttribute('aria-hidden', 'true');
    if (updateUrl) { const u = new URL(location.href); u.searchParams.delete('place'); history.replaceState({}, '', u); }
    $$('#dList .sel').forEach(b => b.classList.remove('sel'));
  }
  function wirePanel() {
    $('.dp-close', panel).onclick = () => closePanel();
    $('.dp-grab', panel).onclick = () => panel.classList.toggle('expanded');
  }
  const esc_ = e => { if (e.key === 'Escape' && panel.classList.contains('open')) closePanel(); };
  document.addEventListener('keydown', esc_); onLeave(() => document.removeEventListener('keydown', esc_));

  // ---------- initial destination ----------
  const at = qs.get('at');
  if (at) { try { await setCenterOnPlace(at, false); history.replaceState({}, '', `/discover?at=${at}`); } catch { await setDestination(DESTS.find(d => d.id === 'kandy') || DESTS[0], { push: false }); } }
  else {
    const d = DESTS.find(x => x.id === destId) || DESTS.find(x => x.id === 'kandy') || DESTS[0];
    if (destId && d.id !== destId) toast('Destination not found — showing ' + d.name);
    await setDestination(d, { push: false });
  }
  if (qs.get('place')) openPlace(qs.get('place'));
}

const thumbUrl = (u, w) => /\/\d+px-/.test(u) ? u.replace(/\/\d+px-/, `/${w}px-`) : u;

// ---------- Reusable pieces for other maps (journey planner) ----------
export async function categories() { if (!CATS) CATS = await api('/api/atlas/categories'); return CATS; }
export function placeMarker(p, cats, onClick, note = '') {
  const g = cats[p.category_group] || { color: '#163B6D' };
  const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="kpin" style="--c:${g.color}">${p.thumb ? `<img src="${esc(thumbUrl(p.thumb, 120))}" alt="" loading="lazy">` : ''}</div>`, iconSize: [34, 34], iconAnchor: [17, 34] }), title: p.name, alt: p.name, keyboard: true });
  m.bindTooltip(`${p.thumb ? `<img class="tipimg" src="${esc(thumbUrl(p.thumb, 330))}" alt="">` : ''}<b>${esc(p.name)}</b><br><small>${esc(p.category)}${note ? ' · ' + esc(note) : ''}</small>`, { direction: 'top', offset: [0, -30], className: 'ktip' });
  m.on('click', () => onClick(p.id)); return m;
}
export const placeThumb = (p, w = 120) => p.thumb ? thumbUrl(p.thumb, w) : null;
// Slide-in detail panel (bottom sheet on mobile) mounted inside `host`
export function placePanel(host, { getCenter, extra = () => [], onNext, onTrip, tripLabel } = {}) {
  const panel = document.createElement('section');
  panel.className = 'disc-panel jpanel'; panel.setAttribute('aria-hidden', 'true'); panel.setAttribute('aria-label', 'Attraction details'); panel.tabIndex = -1;
  host.append(panel); let current = null;
  const close = () => { current = null; panel.classList.remove('open', 'expanded'); panel.setAttribute('aria-hidden', 'true'); };
  const onKey = e => { if (e.key === 'Escape' && current) close(); }; document.addEventListener('keydown', onKey);
  async function open(id) {
    current = id; panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false');
    panel.innerHTML = `<div class="dp-head"><button class="dp-grab" aria-label="Expand details"></button><button class="dp-close" aria-label="Close details">✕</button></div><div class="dp-body"><div class="skeleton" style="height:240px"></div><div class="skeleton"></div></div>`;
    $('.dp-close', panel).onclick = close; $('.dp-grab', panel).onclick = () => panel.classList.toggle('expanded');
    let p; try { p = await api('/api/atlas/places/' + id); } catch (e) { $('.dp-body', panel).innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
    if (current !== id) return;
    renderPlaceDetail($('.dp-body', panel), p, getCenter?.(id), { panel: true, onNext: onNext ? () => onNext(p) : null, extra: extra(p), onTrip: onTrip ? () => onTrip(p) : null, tripLabel });
    panel.focus({ preventScroll: true });
  }
  return { open, close, destroy: () => { document.removeEventListener('keydown', onKey); panel.remove(); } };
}

// Shared renderer: used by the map panel and the full /places/:id page
export function renderPlaceDetail(box, p, center, { onNext, panel, extra = [], onTrip, tripLabel = '+ Add to Trip' } = {}) {
  const imgs = p.media.filter(m => m.type === 'image'), vids = p.media.filter(m => m.type === 'video');
  const dist = center ? hav(center, p) : null;
  const fee = p.fee ? ({ yes: 'Entrance fee charged — amount not verified', no: 'Free entry (OpenStreetMap)' }[p.fee] || p.fee) : null;
  box.innerHTML = `
    <div class="gal" ${imgs.length ? '' : 'hidden'}>
      <div class="gal-main">${imgs.map((m, i) => `<figure class="${i ? '' : 'on'}"><img src="${esc(i ? '' : m.url)}" data-src="${esc(m.url)}" alt="${esc(m.alt || p.name)}"></figure>`).join('')}
        ${imgs.length > 1 ? `<button class="gal-nav prev" aria-label="Previous photo">‹</button><button class="gal-nav next" aria-label="Next photo">›</button><span class="gal-count"><b>1</b> / ${imgs.length}</span>` : ''}</div>
      <p class="gal-credit small muted"></p>
      ${imgs.length > 1 ? `<div class="gal-thumbs">${imgs.map((m, i) => `<button data-g="${i}" aria-label="Photo ${i + 1}" class="${i ? '' : 'on'}"><img src="${esc(thumbUrl(m.url, 120))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
    </div>
    ${imgs.length ? '' : `<div class="notice">No freely licensed photograph of this place has been verified yet. <a target="_blank" rel="noopener" href="${esc(p.image_research)}">Research images ↗</a></div>`}
    <div class="dp-in">
      <div class="dp-tags"><span class="tag">${esc(p.category)}</span>${vbadge(p)}</div>
      <h2 class="dp-name">${esc(p.name)}</h2>
      <p class="dp-loc">${esc([p.district, p.province].filter(Boolean).join(', ') || p.region)} · ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</p>
      <div class="dp-actions">
        <a class="btn btn-gold sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1${center ? `&origin=${center.lat},${center.lng}` : ''}&destination=${p.lat},${p.lng}">Get Directions</a>
        <button class="btn btn-plum sm" data-act="trip">${esc(tripLabel)}</button>
        ${onNext ? '<button class="btn btn-line sm" data-act="next">Set as Next Destination</button>' : `<a class="btn btn-line sm" href="/discover?at=${p.id}">Explore around here</a>`}
        ${extra.map((x, i) => `<button class="btn btn-line sm" data-extra="${i}">${esc(x.label)}</button>`).join('')}
        ${panel ? `<a class="btn btn-line sm" href="/places/${p.id}">View full details</a>` : ''}
      </div>
      <p class="dp-desc">${esc(p.description)}</p>
      ${p.extract ? `<p class="dp-desc small">${esc(p.extract)} <a class="muted" target="_blank" rel="noopener" href="https://en.wikipedia.org/wiki/${encodeURIComponent(p.wiki.replace(/ /g, '_'))}">— Wikipedia (CC BY-SA)</a></p>` : ''}
      <div class="dp-grid">
        ${center ? `<div><span>Distance from ${esc(center.name)}</span><b>${fmtKm(dist)} straight-line</b></div><div><span>Travel time by road</span><b data-road>Calculating…</b></div>` : ''}
        <div><span>Opening hours</span><b>${esc(p.opening_hours || 'Not verified')}</b></div>
        <div><span>Entrance fee</span><b>${esc(fee || 'Not verified')}</b></div>
        <div><span>Accessibility</span><b>${esc(p.wheelchair ? { yes: 'Wheelchair accessible', limited: 'Limited wheelchair access', no: 'Not wheelchair accessible' }[p.wheelchair] || p.wheelchair : 'Not verified')}</b></div>
        <div><span>Last verified</span><b>${esc(p.verified_at || 'Not verified')}</b></div>
      </div>
      ${center ? `<h3>Getting there from ${esc(center.name)}</h3><table class="tx" data-modes><tbody><tr><td colspan="3" class="muted small">Routing…</td></tr></tbody></table>` : ''}
      ${vids.length ? `<h3>Video</h3>${vids.map(v => `<video controls preload="none" src="${esc(v.url)}" style="width:100%;border-radius:12px"></video><p class="small muted">${esc(v.author)} · <a target="_blank" rel="noopener" href="${esc(v.page)}">${esc(v.license)}</a></p>`).join('')}` : ''}
      <h3>Hotels nearby</h3><div data-hotels class="small muted">Finding stays within 3 km…</div>
      <h3>Nearby attractions</h3>${p.nearby.length ? `<ul class="list dp-near">${p.nearby.map(n => `<li><a href="/discover?at=${n.id}" data-near="${n.id}">${n.thumb ? `<img src="${esc(thumbUrl(n.thumb, 120))}" alt="" loading="lazy">` : '<span class="ph0"></span>'}<span><b>${esc(n.name)}</b><small>${esc(n.category)}</small></span></a><span class="small muted">${fmtKm(n.distance)}</span></li>`).join('')}</ul>` : '<p class="small muted">No other published attractions within 15 km.</p>'}
      ${p.website || p.phone ? `<h3>Contact</h3><p class="small">${p.website ? `<a target="_blank" rel="noopener" href="${esc(/^https?:/.test(p.website) ? p.website : 'https://' + p.website)}">Official website ↗</a>` : ''} ${p.phone ? ` · <a href="tel:${esc(p.phone)}">${esc(p.phone)}</a>` : ''}</p>` : ''}
      <h3>Sources</h3><p class="small muted">${esc(p.verification_note || '')}${p.osm ? ` · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/${esc(p.osm)}">OpenStreetMap</a>` : ''}${p.wikidata ? ` · <a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/${esc(p.wikidata)}">Wikidata</a>` : ''} · <a target="_blank" rel="noopener" href="${esc(p.map_search)}">Google Maps search</a>${p.destinations?.length ? `<br>Listed under: ${p.destinations.map(d => `<a href="/discover/${d.id}">${esc(d.name)}</a>`).join(', ')}` : ''}</p>
    </div>`;
  // gallery
  let gi = 0; const figs = $$('.gal-main figure', box), thumbs = $$('.gal-thumbs button', box);
  const credit = i => { const m = imgs[i]; if (!m) return; $('.gal-credit', box).innerHTML = m.source === 'owner' ? `${esc(m.credit)} · © ${esc(m.author)}` : `Photo: ${esc(m.author)} · <a target="_blank" rel="noopener" href="${esc(m.license_url || m.page)}">${esc(m.license)}</a> · <a target="_blank" rel="noopener" href="${esc(m.page)}">Wikimedia Commons</a>`; };
  const show = i => { gi = (i + imgs.length) % imgs.length; figs.forEach((f, k) => { f.classList.toggle('on', k === gi); const im = $('img', f); if (k === gi && !im.getAttribute('src')) im.src = im.dataset.src; }); thumbs.forEach((t, k) => t.classList.toggle('on', k === gi)); const c = $('.gal-count b', box); if (c) c.textContent = gi + 1; credit(gi); };
  if (imgs.length) { credit(0); $('.gal-nav.prev', box)?.addEventListener('click', () => show(gi - 1)); $('.gal-nav.next', box)?.addEventListener('click', () => show(gi + 1)); thumbs.forEach(t => t.onclick = () => show(+t.dataset.g));
    let sx = null; const gm = $('.gal-main', box); gm.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true }); gm.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(gi + (dx < 0 ? 1 : -1)); sx = null; }); }
  $('[data-act=trip]', box).onclick = onTrip || (() => trip.add({ name: p.name, lat: p.lat, lng: p.lng }));
  const nx = $('[data-act=next]', box); if (nx) nx.onclick = onNext;
  $$('[data-extra]', box).forEach(b => b.onclick = () => extra[+b.dataset.extra].fn());
  // road routing + transport options
  if (center && dist > 50) {
    route([center, p], { steps: false }).then(async rr => {
      const r = rr[0], road = $('[data-road]', box); if (road) road.textContent = `${fmtDur(r.duration)} · ${fmtKm(r.distance)}`;
      const km = r.distance / 1000; let foot = null, bike = null;
      if (km <= 8) foot = await route([center, p], { profile: 'foot', steps: false }).then(x => x[0]).catch(() => null);
      if (km <= 40) bike = await route([center, p], { profile: 'bike', steps: false }).then(x => x[0]).catch(() => null);
      const rows = [['🚗 Car / taxi', fmtDur(r.duration), 'Routed'], km <= 40 ? ['🛺 Tuk-tuk', fmtDur(r.duration * 1.45), 'Estimate'] : null, ['🚌 Public bus', fmtDur(r.duration * 1.5) + ' + waiting', 'Estimate — check NTC/SLTB'],
        bike ? ['🚲 Bicycle', fmtDur(bike.duration), 'Routed'] : null, foot ? ['🚶 Walking', fmtDur(foot.duration), 'Routed'] : null].filter(Boolean);
      const t = $('[data-modes] tbody', box); if (t) t.innerHTML = rows.map(([a, b, c]) => `<tr><td>${a}</td><td><b>${b}</b></td><td><span class="tag ${c === 'Routed' ? 'live' : 'est'}">${c}</span></td></tr>`).join('');
    }).catch(() => { const road = $('[data-road]', box); if (road) road.textContent = 'Routing unavailable'; const t = $('[data-modes] tbody', box); if (t) t.innerHTML = '<tr><td class="muted small">Routing is unavailable right now.</td></tr>'; });
  } else if (center) { const road = $('[data-road]', box); if (road) road.textContent = 'You are here'; const t = $('[data-modes]', box); if (t) t.remove(); }
  // nearby hotels (live OSM)
  overpass(`[out:json][timeout:25];nwr["tourism"~"^(hotel|guest_house|hostel|motel|apartment|chalet|camp_site)$"]["name"](around:3000,${p.lat.toFixed(5)},${p.lng.toFixed(5)});out center 60;`).then(els => {
    const h = $('[data-hotels]', box); if (!h) return;
    const ls = els.map(e => ({ e, d: hav(p, elPos(e)) })).sort((a, b) => a.d - b.d).slice(0, 6);
    h.outerHTML = ls.length ? `<ul class="list">${ls.map(({ e, d }) => `<li><a href="/stay/${e.type}/${e.id}">${esc(e.tags.name)}</a><span class="small muted">${esc(e.tags.tourism.replace('_', ' '))} · ${fmtKm(d)}</span></li>`).join('')}</ul><p class="small muted">Rates and availability on request — no unverified prices shown.</p>` : '<p class="small muted">No stays listed in OpenStreetMap within 3 km.</p>';
  }).catch(() => { const h = $('[data-hotels]', box); if (h) h.textContent = 'Hotels could not be loaded right now.'; });
}
function vbadge(p) {
  return { verified: '<span class="tag live">✓ Location verified</span>', single_source: '<span class="tag">Location: single source</span>', manual: '<span class="tag live">✓ Verified by editor</span>' }[p.verification] || '<span class="tag est">Unverified</span>';
}

// Full, indexable place page
export async function placePage(el, id) {
  el.innerHTML = `<section class="page-top"><div class="wrap"><div class="skeleton" style="height:300px"></div></div></section>`;
  let p; try { p = await api('/api/atlas/places/' + id); } catch { el.innerHTML = `<section class="page-top wrap"><h1>Place not found</h1><p class="lead">It may still be awaiting verification.</p><a class="btn btn-plum" href="/discover">Open the map</a></section>`; return; }
  document.title = `${p.name} | Travel Book Sri Lanka`;
  const home = p.destinations?.[0];
  el.innerHTML = `<section class="page-top"><div class="wrap"><p class="small"><a href="/discover">Discover</a>${home ? ` / <a href="/discover/${home.id}">${esc(home.name)}</a>` : ''} / ${esc(p.name)}</p>
    <div class="cols"><div class="place-main"></div><div><div class="panel"><div class="mini-map" id="pMap" style="height:340px"></div></div><div class="panel"><h3>Weather</h3><div id="pWx" class="small muted">Loading…</div></div></div></div></div></section>`;
  let center = null; if (home) try { const d = await api('/api/atlas/destinations/' + home.id); center = { name: d.name, lat: d.lat, lng: d.lng }; } catch {}
  renderPlaceDetail($('.place-main', el), p, center);
  const map = baseMap('pMap'); onLeave(() => map.remove()); map.setView([p.lat, p.lng], 13);
  L.marker([p.lat, p.lng]).bindTooltip(p.name).addTo(map); p.nearby.forEach(n => L.circleMarker([n.lat, n.lng], { radius: 6, color: '#173E35' }).bindTooltip(n.name).addTo(map));
  weather(p.lat, p.lng).then(w => { if (!$('#pWx')) return; $('#pWx').innerHTML = `<b style="font-size:1.3rem;color:var(--char)">${Math.round(w.now.t)}°C</b> · ${esc(w.now.w)}<br>${w.days.slice(1, 4).map(x => `${new Date(x.date).toLocaleDateString('en-GB', { weekday: 'short' })}: ${Math.round(x.min)}–${Math.round(x.max)}°C, rain ${x.rain ?? '—'}%`).join('<br>')}`; }).catch(() => { if ($('#pWx')) $('#pWx').textContent = 'Unavailable.'; });
}
