// Destination, attraction, accommodation, itinerary, trip, inquiry, credits and admin pages
import { DESTINATIONS, ATTRACTIONS, EXPERIENCES, ITINERARIES, HERO_SEQUENCE, CATEGORY_META, EMERGENCY, STATIONS, COMPANY, TOUR_STYLES } from './data.js';
import { $, $$, esc, fmtKm, fmtDur, hav, toast, hydrateImages, wimg, wikiImage, commonsMeta, overpass, elPos, weather, route, placeStr, trip, updateTripBadge, baseMap, dot, gmapsDir, nearestDest } from './lib.js';
import { go, onLeave, locField, bindLocFields, readPlace } from './app.js';
import { submitInquiry } from './journey.js';

const D = slug => DESTINATIONS.find(d => d.slug === slug);

// ---------------- Itineraries ----------------
export function itineraryRail(filter = () => true) {
  return `<div class="itins">${ITINERARIES.filter(filter).map(it => {
    const uniq = it.days.filter((d, i, a) => a.indexOf(d) === i); const hero = D(uniq[Math.min(1, uniq.length - 1)]);
    return `<article class="itin reveal"><div class="ph">${wimg(hero.wiki, hero.name, 800)}</div><div class="b">
      <div class="days">${it.days.length}<small style="font-size:1rem"> days</small></div>${it.by ? `<span class="tag">${esc(it.by)}</span>` : ''}<h3>${esc(it.title)}</h3><p class="small muted" style="margin:0">${esc(it.mood)}</p>
      <p class="route-line">${uniq.map(s => esc(D(s).name)).join(' → ')}</p>
      <div class="row" style="display:flex;gap:.5rem;margin-top:auto"><button class="btn btn-plum sm" data-itin="${it.id}">Customize this trip</button><button class="btn btn-line sm" data-itin-view="${it.id}">Day by day</button></div></div></article>`;
  }).join('')}</div>`;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-itin]'); const v = e.target.closest('[data-itin-view]');
  if (c) { const it = ITINERARIES.find(x => x.id === c.dataset.itin); const uniq = it.days.filter((d, i, a) => a.indexOf(d) === i);
    trip.set(uniq.map(s => { const d = D(s); return { name: d.name, lat: d.lat, lng: d.lng, slug: d.slug }; })); toast(`${it.title} loaded into My Trip`); go('/trip'); }
  if (v) go('/itineraries#' + v.dataset.itinView);
});
export function itinerariesPage(el) {
  el.innerHTML = `<section class="page-top"><div class="wrap"><div class="eyebrow">Your Sri Lanka, your way</div><h1>Itineraries</h1><p class="lead">Curated journeys you can load into My Trip and reshape freely. Routes between stops are calculated live.</p></div></section>
  <section style="padding-top:0"><div class="wrap">${itineraryRail()}
  ${ITINERARIES.map(it => `<div class="panel" id="${it.id}" style="margin-top:2rem"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;align-items:center"><div><h2 style="margin:0">${esc(it.title)}</h2><p class="muted" style="margin:0">${esc(it.mood)}</p></div><button class="btn btn-plum sm" data-itin="${it.id}">Customize this trip</button></div>
    <ol class="list" style="margin-top:1rem">${it.days.map((s, i) => { const d = D(s); const stay = it.days[i - 1] === s; return `<li><span><b>Day ${i + 1}</b> · <a href="/destinations/${s}">${esc(d.name)}</a> ${it.plan?.[i] ? `<br><small class="muted">${esc(it.plan[i])}</small>` : `<small class="muted">${stay ? 'Explore: ' + esc(d.activities.slice(1, 3).join(', ')) : esc(d.activities[0])}</small>`}</span><span class="small muted">${stay ? 'Stay' : i ? 'Travel day' : 'Arrive'}</span></li>`; }).join('')}</ol>
    ${it.by ? `<p class="small muted" style="margin:.75rem 0 0">A sample tour by ${esc(it.by)}. Every day can be changed: <a href="/inquire?tour=${it.id}">ask for this tour</a> or <a href="https://wa.me/${COMPANY.whatsapp}?text=${encodeURIComponent('Hi, I am interested in the ' + it.title)}" target="_blank" rel="noopener">chat on WhatsApp</a>.</p>` : ''}</div>`).join('')}
  </div></section>`;
}

// ---------------- Destination list ----------------
export function destinationsList(el) {
  const exp = new URLSearchParams(location.search).get('exp'); const X = EXPERIENCES.find(x => x.key === exp);
  el.innerHTML = `<section class="page-top"><div class="wrap"><div class="eyebrow">${X ? esc(X.title) : 'Destinations'}</div><h1>${X ? esc(X.line) : 'Where will you wake up?'}</h1>
    <div class="filters" style="margin-top:1.5rem"><a class="chip" ${!X ? 'aria-pressed="true"' : ''} href="/destinations">All</a>${[...EXPERIENCES].sort((a, b) => (b.key === 'adventure') - (a.key === 'adventure')).map(x => `<a class="chip" href="/destinations?exp=${x.key}" ${x.key === exp ? 'aria-pressed="true"' : ''}>${esc(x.title)}</a>`).join('')}</div>
    <input id="dq" placeholder="Search destinations…" aria-label="Search destinations" style="max-width:360px;margin-top:.6rem"></div></section>
  <section style="padding-top:0"><div class="wrap cards" id="dgrid"></div></section>`;
  const list = X ? [...X.dests.map(D), ...DESTINATIONS.filter(d => !X.dests.includes(d.slug) && d.cats.some(c => c === X.key))] : DESTINATIONS;
  const draw = q => { $('#dgrid').innerHTML = list.filter(d => !q || (d.name + d.region + d.cats.join()).toLowerCase().includes(q)).map(destCard).join(''); hydrateImages($('#dgrid')); };
  draw(''); $('#dq').addEventListener('input', e => draw(e.target.value.toLowerCase()));
}
const destCard = d => `<article class="card2"><a class="ph" href="/destinations/${d.slug}" aria-label="${esc(d.name)}">${wimg(d.wiki, d.name, 800)}<span class="noimg">${esc(d.name)}</span></a><div class="b"><span class="small muted">${esc(d.region)}</span><h4><a href="/destinations/${d.slug}" style="text-decoration:none">${esc(d.name)}</a></h4><p class="small muted" style="margin:0">${esc(d.tagline)}</p><div class="row">${d.cats.slice(0, 3).map(c => `<span class="tag">${esc(CATEGORY_META[c]?.label || c)}</span>`).join('')}</div></div></article>`;

// ---------------- Destination guide ----------------
const STAY_TYPES = { hotel: 'Hotel', guest_house: 'Guesthouse / homestay', hostel: 'Hostel', motel: 'Budget hotel', apartment: 'Villa / apartment', chalet: 'Villa / chalet', camp_site: 'Camping & glamping', resort: 'Resort' };
export async function destinationPage(el, slug) {
  const d = D(slug);
  if (!d) { el.innerHTML = `<section class="page-top wrap"><h1>Destination not found</h1><a href="/destinations" class="btn btn-plum">All destinations</a></section>`; return; }
  const attrs = ATTRACTIONS.filter(a => a.dest === slug || hav(a, d) < 15000);
  const st = d.station ? STATIONS[d.station] : null;
  el.innerHTML = `<header class="cover">${wimg(d.wiki, d.name, 1920, 'data-eager="1" data-credit="cvCredit"')}<div class="wrap"><div class="eyebrow" style="color:var(--gold)">${esc(d.region)}</div><h1>${esc(d.name)}</h1><p style="font-size:1.25rem;max-width:50ch">${esc(d.tagline)}</p>
    <div class="hero-ctas"><a class="btn btn-gold" href="/plan?to=${encodeURIComponent(placeStr(d))}">Travel to ${esc(d.name)}</a><a class="btn btn-ghost" href="/discover/${d.slug}">Discover map</a><button class="btn btn-ghost" id="addD">+ Add to My Trip</button></div></div><span class="credit" id="cvCredit"></span></header>
  <section><div class="wrap cols">
    <div>
      <div class="eyebrow">Overview</div><p style="font-size:1.2rem">${esc(d.overview)}</p>
      <h2 id="attractions">Things to see &amp; do</h2>
      <div class="cards">${attrs.map(attrCard).join('') || '<p class="muted">See live places below.</p>'}</div>
      <h3 style="margin-top:2rem">More places nearby <small class="muted" style="font-family:var(--sans);font-size:.8rem">live from OpenStreetMap</small></h3><div id="liveAttr" class="small muted">Loading…</div>
      <h2 id="stay" style="margin-top:3rem">Where to stay</h2>
      <div class="notice">Accommodation is listed from OpenStreetMap. We don't show prices, star ratings or reviews unless a verified source provides them — open a stay for its official website and contacts, or send an inquiry for confirmed rates.</div>
      <div class="filters" id="stayFilters">
        <select id="fType" aria-label="Accommodation type" style="width:auto"><option value="">All types</option>${Object.entries(STAY_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <select id="fDist" aria-label="Distance" style="width:auto"><option value="3000">Within 3 km</option><option value="8000" selected>Within 8 km</option><option value="15000">Within 15 km</option></select>
        ${[['wifi', 'Wi-Fi'], ['ac', 'Air conditioning'], ['pool', 'Swimming pool'], ['breakfast', 'Breakfast'], ['access', 'Accessible'], ['web', 'Has website']].map(([k, v]) => `<button class="chip" aria-pressed="false" data-f="${k}">${v}</button>`).join('')}
      </div>
      <p class="small muted">Facility filters use the facilities tagged in OpenStreetMap; untagged facilities may still exist. Guest rating, family-friendly, beachfront and view filters need a licensed hotel-data partner and are not yet available.</p>
      <div class="cards" id="stays"><div class="skeleton"></div><div class="skeleton"></div></div>
      <h2 style="margin-top:3rem">Restaurants &amp; cafés</h2><div id="food" class="small muted">Loading…</div>
    </div>
    <div>
      <div class="panel"><h3>At a glance</h3><dl class="facts"><dt>Recommended stay</dt><dd>${esc(d.stay)}</dd><dt>Best time</dt><dd>${esc(d.seasons)}</dd><dt>Nearest rail</dt><dd>${st ? esc(st.name) + ' station' : 'No railway station nearby — travel by road'}</dd><dt>Coordinates</dt><dd>${d.lat.toFixed(4)}, ${d.lng.toFixed(4)}</dd></dl></div>
      <div class="panel"><h3>Weather now</h3><div id="wx" class="small muted">Loading…</div></div>
      <div class="panel"><div class="mini-map" id="dMap"></div></div>
      <div class="panel"><h3>Experiences</h3><ul class="list">${d.activities.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>
      <div class="panel"><h3>Getting around</h3><p class="small">Tuk-tuks (agree the fare or use a metered/app tuk-tuk), private drivers and local buses serve ${esc(d.name)}.${st ? ` Trains stop at ${esc(st.name)}.` : ''}</p><a class="btn btn-line sm" href="/plan?to=${encodeURIComponent(placeStr(d))}">Plan a route here</a></div>
      <div class="panel"><h3>Travel tips</h3><ul class="list">${d.tips.map(t => `<li class="small">${esc(t)}</li>`).join('')}</ul></div>
      <div class="panel"><h3>Emergency</h3><ul class="list">${EMERGENCY.map(([n, v]) => `<li class="small"><span>${n}</span><a href="tel:${v}"><b>${v}</b></a></li>`).join('')}</ul><div id="hosp" class="small muted"></div></div>
      <div class="panel"><h3>Nearby destinations</h3><ul class="list">${d.nearby.map(D).map(n => `<li><a href="/destinations/${n.slug}">${esc(n.name)}</a><span class="small muted">${fmtKm(hav(d, n))} away (straight line)</span></li>`).join('')}</ul></div>
    </div></div></section>`;
  $('#addD').onclick = () => trip.add(d);
  const map = baseMap('dMap'); onLeave(() => map.remove()); map.setView([d.lat, d.lng], 12);
  L.marker([d.lat, d.lng], { icon: dot('#163B6D', true) }).bindTooltip(d.name).addTo(map);
  attrs.forEach(a => L.marker([a.lat, a.lng], { icon: dot(CATEGORY_META[a.cat]?.color || '#173E35') }).bindTooltip(a.name).addTo(map));
  // Live data can arrive after the visitor has left this page: each callback stops if its section is gone
  weather(d.lat, d.lng).then(w => { if (!$('#wx')) return; $('#wx').innerHTML = `<p style="font-size:1.6rem;color:var(--char);margin:.2rem 0" class="serif">${Math.round(w.now.t)}°C · ${esc(w.now.w)}</p>${w.days.slice(1, 4).map(x => `<div>${new Date(x.date).toLocaleDateString('en-GB', { weekday: 'short' })}: ${Math.round(x.min)}–${Math.round(x.max)}°C, rain ${x.rain ?? '—'}%</div>`).join('')}<small>Open-Meteo forecast</small>`; }).catch(() => { if ($('#wx')) $('#wx').textContent = 'Forecast unavailable right now.'; });

  let all = [];
  overpass(`[out:json][timeout:30];(nwr["tourism"~"^(hotel|guest_house|hostel|motel|apartment|chalet|camp_site)$"]["name"](around:15000,${d.lat},${d.lng});nwr["leisure"="resort"]["name"](around:15000,${d.lat},${d.lng}););out center 300;`)
    .then(els => { if (!$('#stays')) return; all = els.map(e => ({ ...e, pos: elPos(e), kind: e.tags.tourism || 'resort' })).map(e => ({ ...e, dist: hav(e.pos, d) })).sort((a, b) => a.dist - b.dist); drawStays(); all.slice(0, 80).forEach(e => L.circleMarker([e.pos.lat, e.pos.lng], { radius: 4, color: '#163B6D' }).bindTooltip(e.tags.name).addTo(map)); })
    .catch(() => { if ($('#stays')) $('#stays').innerHTML = '<div class="notice err">Accommodation data could not be loaded right now. Please try again shortly.</div>'; });
  const flags = new Set();
  const has = (e, f) => { const t = e.tags; return { wifi: /yes|wlan|wifi/.test(t.internet_access || ''), ac: t.air_conditioning === 'yes', pool: t.swimming_pool === 'yes' || t['leisure:swimming_pool'] === 'yes', breakfast: t.breakfast === 'yes', access: t.wheelchair === 'yes', web: !!(t.website || t['contact:website']) }[f]; };
  function drawStays() {
    const type = $('#fType').value, max = +$('#fDist').value;
    const list = all.filter(e => (!type || e.kind === type) && e.dist <= max && [...flags].every(f => has(e, f)));
    $('#stays').innerHTML = list.slice(0, 24).map(e => `<article class="card2"><div class="ph"><span class="noimg">${esc(e.tags.name)}</span></div><div class="b"><span class="tag">${esc(STAY_TYPES[e.kind] || e.kind)}</span><h4>${esc(e.tags.name)}</h4>
      <span class="small muted">${fmtKm(e.dist)} from ${esc(d.name)} centre${e.tags.stars ? ` · ${esc(e.tags.stars)}★ (OSM tag)` : ''}</span>
      <span class="small muted">Rating: not available · Price: on request</span>
      <div class="row"><a class="btn btn-plum sm" href="/stay/${e.type}/${e.id}">View details</a>${e.tags.website || e.tags['contact:website'] ? `<a class="btn btn-line sm" target="_blank" rel="noopener" href="${esc(safeUrl(e.tags.website || e.tags['contact:website']))}">Website ↗</a>` : ''}</div></div></article>`).join('') || '<p class="muted">No stays match these filters.</p>';
    if (list.length > 24) $('#stays').insertAdjacentHTML('beforeend', `<p class="small muted">Showing 24 of ${list.length}. Narrow the filters to see more.</p>`);
  }
  $('#fType').onchange = drawStays; $('#fDist').onchange = drawStays;
  $$('[data-f]').forEach(b => b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); on ? flags.add(b.dataset.f) : flags.delete(b.dataset.f); drawStays(); });

  overpass(`[out:json][timeout:30];(nwr["amenity"~"^(restaurant|cafe)$"]["name"](around:4000,${d.lat},${d.lng});nwr["tourism"~"^(attraction|viewpoint|museum|gallery)$"]["name"](around:10000,${d.lat},${d.lng});nwr["amenity"="hospital"]["name"](around:15000,${d.lat},${d.lng});nwr["shop"~"^(mall|department_store|gift|tea)$"]["name"](around:5000,${d.lat},${d.lng}););out center 300;`)
    .then(els => {
      if (!$('#food')) return;
      const near = e => hav(elPos(e), d);
      const food = els.filter(e => e.tags.amenity === 'restaurant' || e.tags.amenity === 'cafe').sort((a, b) => near(a) - near(b)).slice(0, 14);
      $('#food').innerHTML = food.length ? `<ul class="list">${food.map(e => `<li><span>${esc(e.tags.name)}<br><small class="muted">${esc([e.tags.amenity, e.tags.cuisine?.replace(/;/g, ', ')].filter(Boolean).join(' · '))}</small></span><a target="_blank" rel="noopener" href="https://www.openstreetmap.org/${e.type}/${e.id}">Map ↗</a></li>`).join('')}</ul>` : 'No restaurants listed in OpenStreetMap nearby.';
      const names = new Set(attrs.map(a => a.name.toLowerCase()));
      const sights = els.filter(e => e.tags.tourism && !names.has(e.tags.name.toLowerCase())).sort((a, b) => near(a) - near(b)).slice(0, 12);
      const shops = els.filter(e => e.tags.shop).slice(0, 5);
      $('#liveAttr').innerHTML = sights.length ? `<ul class="list">${sights.map(e => `<li><span>${esc(e.tags.name)}<br><small class="muted">${esc(e.tags.tourism)} · ${fmtKm(near(e))} away</small></span><span><a href="${gmapsDir(d, elPos(e))}" target="_blank" rel="noopener">Directions ↗</a></span></li>`).join('')}</ul>${shops.length ? `<p class="small"><b>Shopping:</b> ${shops.map(s => esc(s.tags.name)).join(', ')}</p>` : ''}` : 'No additional places listed nearby.';
      const h = els.filter(e => e.tags.amenity === 'hospital').sort((a, b) => near(a) - near(b))[0];
      if (h) $('#hosp').innerHTML = `Nearest hospital (OSM): <b>${esc(h.tags.name)}</b>, ${fmtKm(near(h))} away.`;
    }).catch(() => { if (!$('#food')) return; $('#food').textContent = 'Could not load live places right now.'; $('#liveAttr').textContent = ''; });
}
const safeUrl = u => /^https?:\/\//i.test(u) ? u : 'https://' + String(u).replace(/^\/*/, '');
const attrCard = a => `<article class="card2"><a class="ph" href="/attractions/${a.slug}">${wimg(a.wiki, a.name, 800)}<span class="noimg">${esc(a.name)}</span></a><div class="b"><span class="tag">${esc(CATEGORY_META[a.cat]?.label || a.cat)}</span><h4>${esc(a.name)}</h4><p class="small muted" style="margin:0">${esc(a.desc)}</p>
  <div class="row"><a class="btn btn-plum sm" href="/attractions/${a.slug}">View details</a><button class="btn btn-line sm" onclick="this.dispatchEvent(new CustomEvent('addtrip',{bubbles:true,detail:'${a.slug}'}))">+ Trip</button></div></div></article>`;
document.addEventListener('addtrip', e => trip.add(ATTRACTIONS.find(a => a.slug === e.detail)));

// ---------------- Attraction detail ----------------
export async function attractionPage(el, slug) {
  const a = ATTRACTIONS.find(x => x.slug === slug);
  if (!a) { el.innerHTML = `<section class="page-top wrap"><h1>Attraction not found</h1></section>`; return; }
  const d = D(a.dest); const nearby = ATTRACTIONS.filter(x => x !== a).map(x => ({ ...x, m: hav(a, x) })).sort((p, q) => p.m - q.m).slice(0, 4);
  el.innerHTML = `<header class="cover">${wimg(a.wiki, a.name, 1920, 'data-eager="1" data-credit="cvCredit"')}<div class="wrap"><div class="eyebrow" style="color:var(--gold)">${esc(CATEGORY_META[a.cat]?.label || a.cat)} · ${esc(d.name)}</div><h1>${esc(a.name)}</h1></div><span class="credit" id="cvCredit"></span></header>
  <section><div class="wrap cols"><div>
    <p style="font-size:1.25rem">${esc(a.desc)}</p>
    <div class="actions"><button class="btn btn-plum" id="addA">+ Add to my trip</button><a class="btn btn-gold" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lng}">Get directions</a><a class="btn btn-line" href="/plan?to=${encodeURIComponent(placeStr(a))}">Set as next destination</a></div>
    <div class="panel" style="margin-top:2rem"><h3>How far is it from you?</h3><p class="small muted">Uses your location only in your browser, with your permission, to calculate the road route.</p><button class="btn btn-line sm" id="fromMe">Use my location</button><div id="me" style="margin-top:.6rem"></div></div>
    <div class="panel"><div class="mini-map" id="aMap" style="height:380px"></div></div>
    <h2>Nearby attractions</h2><div class="cards">${nearby.map(attrCard).join('')}</div>
  </div><div>
    <div class="panel"><h3>Visitor information</h3><dl class="facts">
      <dt>Visit duration</dt><dd>${esc(a.visit)}</dd><dt>Best time</dt><dd>${esc(a.best)}</dd>
      <dt>Opening hours</dt><dd>Check the official source before visiting</dd>
      <dt>Entrance fee</dt><dd>Not verified — confirm with the official source${a.official ? '' : ' or on site'}</dd>
      ${a.dress ? `<dt>Dress code</dt><dd>${esc(a.dress)}</dd>` : ''}${a.photo ? `<dt>Photography</dt><dd>${esc(a.photo)}</dd>` : ''}
      <dt>Accessibility</dt><dd>${['adventure'].includes(a.cat) || /Rock|Peak|World/.test(a.name) ? 'Involves steep steps or hiking — not wheelchair accessible.' : 'Ask on site; uneven ground is common at heritage sites.'}</dd>
      <dt>Distance from ${esc(d.name)}</dt><dd>${fmtKm(hav(a, d))} (straight line)</dd>
      <dt>Coordinates</dt><dd>${a.lat.toFixed(4)}, ${a.lng.toFixed(4)}</dd></dl>
      ${a.official ? `<a class="btn btn-line sm" target="_blank" rel="noopener" href="${a.official}" style="margin-top:.8rem">Official source ↗</a>` : ''}
      <a class="btn btn-line sm" target="_blank" rel="noopener" href="https://en.wikipedia.org/wiki/${encodeURIComponent(a.wiki.replace(/ /g, '_'))}" style="margin-top:.8rem">Wikipedia ↗</a></div>
    <div class="panel"><h3>Part of</h3><a href="/destinations/${d.slug}">${esc(d.name)} travel guide →</a></div>
  </div></div></section>`;
  $('#addA').onclick = () => trip.add(a);
  const map = baseMap('aMap'); onLeave(() => map.remove()); map.setView([a.lat, a.lng], 13);
  L.marker([a.lat, a.lng], { icon: dot('#163B6D', true) }).bindTooltip(a.name).addTo(map);
  nearby.forEach(n => L.marker([n.lat, n.lng], { icon: dot('#173E35') }).bindTooltip(n.name).addTo(map));
  $('#fromMe').onclick = () => navigator.geolocation?.getCurrentPosition(async p => {
    const me = { lat: p.coords.latitude, lng: p.coords.longitude }; $('#me').textContent = 'Calculating road route…';
    try { const r = (await route([me, a], { steps: false }))[0]; $('#me').innerHTML = `<b>${fmtKm(r.distance)}</b> by road · about <b>${fmtDur(r.duration)}</b> by car. <a href="/plan?from=${encodeURIComponent(placeStr({ ...me, name: 'My location' }))}&to=${encodeURIComponent(placeStr(a))}">Full journey options →</a>`; L.geoJSON(r.geometry, { style: { color: '#163B6D', weight: 5 } }).addTo(map); map.fitBounds(L.latLngBounds([[me.lat, me.lng], [a.lat, a.lng]]).pad(.2)); }
    catch { $('#me').textContent = 'No road route found from your location (are you in Sri Lanka?).'; }
  }, () => toast('Location permission was declined'));
}

// ---------------- Accommodation detail ----------------
export async function stayPage(el, type, id) {
  el.innerHTML = `<section class="page-top"><div class="wrap"><div class="skeleton" style="height:120px"></div></div></section>`;
  let e;
  try { e = (await overpass(`[out:json][timeout:25];${type}(${id});out center tags;`))[0]; } catch {}
  if (!e?.tags) { el.innerHTML = `<section class="page-top wrap"><h1>Stay not found</h1><p class="lead">We couldn't load this listing from OpenStreetMap right now.</p></section>`; return; }
  const t = e.tags, p = elPos(e), d = nearestDest(p, 60000);
  const web = t.website || t['contact:website'], phone = t.phone || t['contact:phone'], mail = t.email || t['contact:email'];
  const addr = [t['addr:housenumber'], t['addr:street'], t['addr:city'] || t['addr:place']].filter(Boolean).join(', ');
  const fac = [['internet_access', 'Internet'], ['air_conditioning', 'Air conditioning'], ['swimming_pool', 'Swimming pool'], ['breakfast', 'Breakfast'], ['wheelchair', 'Wheelchair access'], ['rooms', 'Rooms'], ['beds', 'Beds'], ['check_in', 'Check-in'], ['check_out', 'Check-out']].filter(([k]) => t[k]);
  el.innerHTML = `<section class="page-top"><div class="wrap cols"><div>
    <div class="eyebrow">${esc(STAY_TYPES[t.tourism || 'resort'] || 'Stay')}${d ? ' · ' + esc(d.name) : ''}</div><h1>${esc(t.name || 'Unnamed stay')}</h1>
    ${addr ? `<p class="lead">${esc(addr)}</p>` : ''}
    <div class="notice">Ratings, reviews, room availability and prices are not shown because no verified source is connected for this property. Use the official website or send an inquiry for confirmed rates.</div>
    <div class="panel"><div class="mini-map" id="sMap" style="height:360px"></div></div>
    ${d ? `<p>${fmtKm(hav(p, d))} from ${esc(d.name)} centre. <a href="/destinations/${d.slug}">Explore ${esc(d.name)} →</a></p>` : ''}
  </div><div>
    <div class="panel"><h3>Details</h3><dl class="facts">${t.stars ? `<dt>Stars</dt><dd>${esc(t.stars)} (OpenStreetMap tag)</dd>` : ''}${fac.map(([k, v]) => `<dt>${v}</dt><dd>${esc(t[k])}</dd>`).join('')}${phone ? `<dt>Phone</dt><dd><a href="tel:${esc(phone)}">${esc(phone)}</a></dd>` : ''}${mail ? `<dt>Email</dt><dd><a href="mailto:${esc(mail)}">${esc(mail)}</a></dd>` : ''}<dt>Source</dt><dd><a target="_blank" rel="noopener" href="https://www.openstreetmap.org/${type}/${id}">OpenStreetMap ↗</a></dd></dl>
      <div class="actions">${web ? `<a class="btn btn-gold sm" target="_blank" rel="noopener" href="${esc(safeUrl(web))}">Official website ↗</a>` : ''}<a class="btn btn-line sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}">Directions ↗</a><button class="btn btn-line sm" id="addS">+ Add to trip</button></div></div>
    <form class="panel" id="sInq"><h3>Booking inquiry</h3><div class="grid-form" style="grid-template-columns:1fr 1fr">
      <label class="f">Name<input name="name" required></label><label class="f">Email<input name="email" type="email" required></label>
      <label class="f">Check-in<input name="startDate" type="date"></label><label class="f">Nights<input name="days" type="number" min="1" value="2"></label>
      <label class="f">Guests<input name="travelers" type="number" min="1" value="2"></label><label class="f">Phone<input name="phone"></label>
      <label class="f span2">Message<textarea name="message" rows="3"></textarea></label></div><button class="btn btn-plum" style="margin-top:.8rem">Send inquiry</button></form>
  </div></div></section>`;
  const map = baseMap('sMap'); onLeave(() => map.remove()); map.setView([p.lat, p.lng], 15); L.marker([p.lat, p.lng], { icon: dot('#163B6D', true) }).addTo(map);
  $('#addS').onclick = () => trip.add({ name: t.name, lat: p.lat, lng: p.lng });
  $('#sInq').addEventListener('submit', ev => { ev.preventDefault(); submitInquiry({ ...Object.fromEntries(new FormData(ev.target)), type: 'hotel', subject: `Stay: ${t.name}`, context: `${type}/${id} ${t.name}` }, ev.target); });
}

// ---------------- My Trip ----------------
export function tripPage(el) {
  el.innerHTML = `<section class="page-top"><div class="wrap"><div class="eyebrow">My Trip</div><h1>Shape your journey</h1><p class="lead">Reorder, remove or add stops. Each leg is routed live on the road network. Saved in this browser — no account needed.</p></div></section>
  <section style="padding-top:0"><div class="wrap cols"><div>
    <div class="panel"><div class="mini-map" id="tMap" style="height:460px"></div></div>
    <div class="panel"><h3>Legs</h3><div id="legs" class="small muted">Add at least two stops.</div></div>
  </div><div>
    <div class="panel"><h3>Stops</h3><ol class="stops" id="tStops"></ol>${locField('tAdd', 'Add a stop', null, 'Destination, attraction, hotel or address')}
      <div class="actions"><button class="btn btn-gold sm" id="tPlan">Open in planner</button><button class="btn btn-line sm" id="tClear">Clear trip</button></div></div>
    <form class="panel" id="tInq"><h3>Send this trip to a travel designer</h3><div class="grid-form" style="grid-template-columns:1fr 1fr">
      <label class="f">Name<input name="name" required></label><label class="f">Email<input name="email" type="email" required></label>
      <label class="f">Start date<input name="startDate" type="date"></label><label class="f">Travellers<input name="travelers" type="number" min="1" value="2"></label>
      <label class="f">Budget<select name="budget"><option>Budget</option><option selected>Mid-range</option><option>Premium</option><option>Luxury</option></select></label><label class="f">Days<input name="days" type="number" min="1" value="7"></label>
      <label class="f span2">Anything else?<textarea name="message" rows="3"></textarea></label></div><button class="btn btn-plum" style="margin-top:.8rem">Send inquiry</button></form>
  </div></div></section>`;
  bindLocFields(el);
  const map = baseMap('tMap', { scrollWheelZoom: true }); onLeave(() => map.remove());
  const lay = L.layerGroup().addTo(map); let rid = 0;
  const draw = async () => {
    const t = trip.get(); lay.clearLayers();
    $('#tStops').innerHTML = t.map((s, i) => `<li><span class="n">${i + 1}</span><span class="grow">${s.slug ? `<a href="/destinations/${s.slug}">${esc(s.name)}</a>` : esc(s.name)}</span><button data-up="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button data-dn="${i}" aria-label="Move down" ${i < t.length - 1 ? '' : 'disabled'}>↓</button><button data-rm="${i}" aria-label="Remove">✕</button></li>`).join('') || '<li class="muted">Your trip is empty. Add a stop below or load an itinerary.</li>';
    t.forEach((s, i) => L.marker([s.lat, s.lng], { icon: L.divIcon({ className: '', html: `<div style="background:#163B6D;color:#fff;border:2px solid #fff;border-radius:50%;width:26px;height:26px;display:grid;place-items:center;font:600 12px Inter">${i + 1}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }) }).bindTooltip(s.name).addTo(lay));
    if (t.length) map.fitBounds(L.latLngBounds(t.map(s => [s.lat, s.lng])).pad(.2));
    if (t.length < 2) { $('#legs').textContent = 'Add at least two stops.'; return; }
    const my = ++rid; $('#legs').textContent = 'Routing…';
    try {
      const r = (await route(t, { steps: false }))[0]; if (my !== rid) return;
      L.geoJSON(r.geometry, { style: { color: '#163B6D', weight: 5 } }).addTo(lay);
      $('#legs').innerHTML = `<ul class="list">${r.legs.map((l, i) => `<li><span>${esc(t[i].name)} → ${esc(t[i + 1].name)}</span><span>${fmtKm(l.distance)} · ${fmtDur(l.duration)}</span></li>`).join('')}<li><b>Total by road</b><b>${fmtKm(r.distance)} · ${fmtDur(r.duration)} driving</b></li></ul>`;
    } catch { $('#legs').innerHTML = '<div class="notice err">Routing is unavailable right now.</div>'; }
  };
  $('#tStops').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const t = trip.get();
    if (b.dataset.rm) t.splice(+b.dataset.rm, 1);
    if (b.dataset.up) { const i = +b.dataset.up; [t[i - 1], t[i]] = [t[i], t[i - 1]]; }
    if (b.dataset.dn) { const i = +b.dataset.dn; [t[i + 1], t[i]] = [t[i], t[i + 1]]; }
    trip.set(t); draw();
  });
  $('#tAdd').addEventListener('placechange', e => { const p = readPlace(e.target); if (p) { trip.add(p); e.target.value = ''; draw(); } });
  $('#tClear').onclick = () => { if (confirm('Remove all stops from your trip?')) { trip.set([]); draw(); } };
  $('#tPlan').onclick = () => { const t = trip.get(); if (t.length < 2) return toast('Add at least two stops'); const p = new URLSearchParams({ from: placeStr(t[0]), to: placeStr(t[t.length - 1]) }); t.slice(1, -1).forEach(v => p.append('via', placeStr(v))); go('/plan?' + p); };
  $('#tInq').addEventListener('submit', ev => { ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)); submitInquiry({ ...f, type: 'itinerary', subject: 'Custom trip', context: trip.get().map(s => s.name).join(' → ') }, ev.target); });
  draw();
}

// ---------------- Inquiry ----------------
export function inquirePage(el) {
  const tourQ = ITINERARIES.find(x => x.id === new URLSearchParams(location.search).get('tour'));
  el.innerHTML = `<section class="page-top"><div class="wrap cols"><div><div class="eyebrow">Plan with us</div><h1>Tell us about the journey you imagine.</h1><p class="lead">${esc(COMPANY.name)} will reply with a tailored plan, confirmed availability and prices. No payment is taken on this site.</p><p>Prefer to talk? <a class="btn btn-gold sm" href="https://wa.me/${COMPANY.whatsapp}" target="_blank" rel="noopener">WhatsApp ${esc(COMPANY.phone)}</a> <a class="btn btn-line sm" href="mailto:${COMPANY.email}">${esc(COMPANY.email)}</a></p></div>
  <form class="panel" id="gInq"><div class="grid-form" style="grid-template-columns:1fr 1fr">
    <label class="f">Name<input name="name" required autocomplete="name"></label><label class="f">Email<input name="email" type="email" required autocomplete="email"></label>
    <label class="f">Country<input name="country" autocomplete="country-name"></label><label class="f">Phone / WhatsApp<input name="phone" autocomplete="tel"></label>
    <label class="f">Arrival date<input name="startDate" type="date"></label><label class="f">Days<input name="days" type="number" min="1" value="10"></label>
    <label class="f">Travellers<input name="travelers" type="number" min="1" value="2"></label><label class="f">Budget<select name="budget"><option>Budget</option><option selected>Mid-range</option><option>Premium</option><option>Luxury</option></select></label>
    <label class="f span2">Interests &amp; wishes<textarea name="message" rows="5" placeholder="Destinations, must-see places, activities (safari, surfing, rafting, hiking, village tours, Ayurveda…), travel style, hotel type, dietary or accessibility needs…">${tourQ ? esc('I am interested in: ' + tourQ.title + '\n') : ''}</textarea></label>
    <label class="f">Accommodation<select name="hotel"><option>Mixed</option><option>5 star</option><option>4 star</option><option>3 star</option><option>Boutique hotels</option><option>Guest houses</option><option>Home stays</option><option>Campsites</option><option>I will book myself</option></select></label><label class="f">Guide besides the driver?<select name="guide"><option>No, chauffeur-guide is fine</option><option>Yes, a separate guide</option></select></label></div>
    <button class="btn btn-plum" style="margin-top:1rem">Send inquiry</button></form></div></section>`;
  $('#gInq').addEventListener('submit', ev => { ev.preventDefault(); submitInquiry({ ...Object.fromEntries(new FormData(ev.target)), type: 'itinerary', subject: tourQ ? 'Tour: ' + tourQ.title : 'Tailor-made journey' }, ev.target); });
}

// ---------------- Gallery (Travel Book Sri Lanka tour photos) ----------------
export async function galleryPage(el) {
  el.innerHTML = `<section class="page-top"><div class="wrap"><div class="eyebrow">From our tours</div><h1>Gallery</h1><p class="lead">Real moments from Travel Book Sri Lanka journeys: tea estates, safaris, ancient rocks and a proposal at Nine Arch Bridge.</p><div class="filters" id="gFilt"></div></div></section>
  <section style="padding-top:0"><div class="wrap"><div class="gal-grid" id="gGrid"><p class="muted">Loading photos…</p></div></div></section>
  <div class="lightbox" id="lb" hidden><button class="lb-x" aria-label="Close">×</button><button class="lb-nav prev" aria-label="Previous photo">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-nav next" aria-label="Next photo">›</button></div>`;
  let data; try { data = await (await fetch('/media/gallery/gallery.json')).json(); } catch { $('#gGrid').innerHTML = '<p class="muted">The gallery could not be loaded.</p>'; return; }
  const ids = [...new Set(data.items.map(i => i.place).filter(Boolean))];
  const live = new Set((await Promise.all(ids.map(id => fetch('/api/atlas/places/' + id).then(r => r.ok ? id : null).catch(() => null)))).filter(Boolean));
  let group = new URLSearchParams(location.search).get('g') || '', shown = [], cur = 0;
  const count = g => data.items.filter(i => !g || i.group === g).length;
  const draw = () => {
    $('#gFilt').innerHTML = [['', 'All'], ...Object.entries(data.groups)].filter(([g]) => count(g)).map(([g, l]) => `<button class="chip" data-g="${g}" aria-pressed="${g === group}">${esc(l)} <small>${count(g)}</small></button>`).join('');
    shown = data.items.filter(i => !group || i.group === group);
    $('#gGrid').innerHTML = shown.map((i, k) => `<figure class="gal-item"><button data-k="${k}" aria-label="Open photo: ${esc(i.caption)}"><img src="${i.thumb}" width="${i.w}" height="${i.h}" loading="lazy" alt="${esc(i.caption)}"></button><figcaption>${esc(i.caption)}${i.place && live.has(i.place) ? ` · <a href="/places/${i.place}">See the place</a>` : ''}</figcaption></figure>`).join('');
  };
  const lb = $('#lb');
  const open = k => { cur = (k + shown.length) % shown.length; const i = shown[cur]; $('img', lb).src = i.src; $('img', lb).alt = i.caption; $('figcaption', lb).textContent = `${i.caption} — ${cur + 1} / ${shown.length}`; lb.hidden = false; document.body.style.overflow = 'hidden'; };
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; };
  $('#gFilt').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; group = b.dataset.g; history.replaceState({}, '', group ? '/gallery?g=' + group : '/gallery'); draw(); };
  $('#gGrid').onclick = e => { const b = e.target.closest('[data-k]'); if (b) open(+b.dataset.k); };
  $('.lb-x', lb).onclick = close; $('.prev', lb).onclick = () => open(cur - 1); $('.next', lb).onclick = () => open(cur + 1);
  lb.onclick = e => { if (e.target === lb) close(); };
  const key = e => { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') open(cur - 1); if (e.key === 'ArrowRight') open(cur + 1); };
  document.addEventListener('keydown', key); onLeave(() => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; });
  draw();
}

// ---------------- About the operator ----------------
export function aboutPage(el) {
  const C = COMPANY;
  el.innerHTML = `<section class="page-top"><div class="wrap cols"><div><div class="eyebrow">About us</div><h1>${esc(C.name)}</h1><p class="lead">${esc(C.intro)}</p>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap"><a class="btn btn-gold" href="https://wa.me/${C.whatsapp}" target="_blank" rel="noopener">WhatsApp ${esc(C.phone)}</a><a class="btn btn-plum" href="/inquire">Plan a tailor-made tour</a></div></div>
    <div class="panel"><h3>Get in touch</h3><ul class="list">
      <li><span>Hotline (24/7)</span><a href="tel:${C.phone.replace(/\s/g, '')}">${esc(C.phone)}</a></li>
      <li><span>Email</span><a href="mailto:${C.email}">${esc(C.email)}</a></li>
      <li><span>Office</span><span>${esc(C.address)}</span></li>
      <li><span>Based in</span><span>${esc(C.base)}</span></li>
      <li><span>Social</span><span><a href="${C.facebook}" target="_blank" rel="noopener">Facebook</a> · <a href="${C.instagram}" target="_blank" rel="noopener">Instagram</a></span></li></ul></div></div></section>
  <section style="padding-top:0"><div class="wrap">
    <div class="cols"><div class="panel"><h2>Who we are</h2><p>${esc(C.about)}</p><h3>Our vehicles</h3><p>${esc(C.fleet)}</p></div>
    <div class="panel"><h2>What we do</h2><ul class="list">${C.services.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ul></div></div>
    <h2 style="margin-top:2.5rem">Tour styles</h2>
    ${TOUR_STYLES.map(t => `<div class="panel" id="${t.key}" style="margin-top:1.25rem"><h3 style="margin-top:0">${esc(t.title)}</h3><p class="muted">${esc(t.line)}</p><ul class="list">${t.items.map(([n, d]) => `<li><span><b>${esc(n)}</b><br><small class="muted">${esc(d)}</small></span></li>`).join('')}</ul></div>`).join('')}
    <div class="panel" style="margin-top:1.25rem"><h3 style="margin-top:0">Sample tour packages</h3><ul class="list">${ITINERARIES.filter(i => i.by).map(i => `<li><a href="/itineraries#${i.id}">${esc(i.title)}</a><span class="small muted">${i.days.length} days</span></li>`).join('')}</ul></div>
  </div></section>`;
}

// ---------------- Media & data credits (live licensing register) ----------------
export async function creditsPage(el) {
  const items = new Map();
  const addI = (wiki, where) => { if (!items.has(wiki)) items.set(wiki, []); items.get(wiki).push(where); };
  HERO_SEQUENCE.forEach(h => addI(h.wiki, 'Homepage film: ' + h.caption));
  DESTINATIONS.forEach(d => addI(d.wiki, 'Destination: ' + d.name));
  ATTRACTIONS.forEach(a => addI(a.wiki, 'Attraction: ' + a.name));
  EXPERIENCES.forEach(x => addI(x.wiki, 'Experience: ' + x.title));
  el.innerHTML = `<section class="page-top"><div class="wrap"><div class="eyebrow">Transparency</div><h1>Media &amp; data credits</h1>
    <p class="lead">Every photograph is a real photograph of the named place — the lead image of its Wikipedia article, hosted on Wikimedia Commons under a free licence. Non-free and AI-generated images are never used. This register is built live from Wikimedia's licence metadata.</p>
    <div class="panel"><h3>Data sources</h3><ul class="list small"><li>Road routing: OSRM on © OpenStreetMap contributors (ODbL)</li><li>Railway lines, stations and train routes: © OpenStreetMap contributors (ODbL); line names and travel-time estimates by Travel Book Sri Lanka</li><li>Places, hotels, restaurants, fuel stations: © OpenStreetMap contributors via Overpass API</li><li>Geocoding: Nominatim</li><li>Weather: Open-Meteo (CC BY 4.0)</li><li>Map tiles: © OpenStreetMap contributors</li></ul></div>
    <div class="panel" style="overflow-x:auto"><h3>Photo register</h3><table class="tx"><thead><tr><th>Used for</th><th>Image</th><th>Author</th><th>Licence</th></tr></thead><tbody id="reg"></tbody></table></div></div></section>`;
  const tb = $('#reg');
  for (const [wiki, where] of items) {
    const tr = document.createElement('tr'); tr.innerHTML = `<td>${where.map(esc).join('<br>')}</td><td colspan="3" class="muted">Loading…</td>`; tb.append(tr);
    wikiImage(wiki, 400).then(async r => {
      if (!r) { tr.children[1].outerHTML = `<td colspan="3" class="muted">No free image available — branded placeholder shown</td>`; return; }
      const m = await commonsMeta(r.file);
      tr.innerHTML = `<td>${where.map(esc).join('<br>')}</td><td><img src="${esc(r.src)}" alt="" style="width:90px;height:60px;object-fit:cover;border-radius:6px"><a target="_blank" rel="noopener" href="${esc(r.commons)}" class="small">${esc(r.file)}</a></td><td class="small">${esc(m?.artist || '—')}</td><td class="small">${m?.licenseUrl ? `<a target="_blank" rel="noopener" href="${esc(m.licenseUrl)}">${esc(m.license)}</a>` : esc(m?.license || 'See file page')}</td>`;
    });
  }
}

// ---------------- Admin dashboard ----------------
export async function adminPage(el) {
  const tok = () => sessionStorage.getItem('kandorva.admin');
  const api = (path, opts = {}) => fetch('/api/admin' + path, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() } });
  if (!tok() || !(await api('/check')).ok) {
    el.innerHTML = `<section class="page-top"><div class="wrap" style="max-width:480px"><h1>Admin</h1><form class="panel" id="login"><label class="f">Admin token<input type="password" name="t" required autocomplete="current-password"></label><button class="btn btn-plum" style="margin-top:1rem">Sign in</button><p class="small muted">The token is printed in the server console at start-up, or set with the ADMIN_TOKEN environment variable.</p></form></div></section>`;
    $('#login').onsubmit = async e => { e.preventDefault(); sessionStorage.setItem('kandorva.admin', new FormData(e.target).get('t')); if ((await api('/check')).ok) adminPage(el); else { sessionStorage.removeItem('kandorva.admin'); toast('Invalid token'); } };
    return;
  }
  if (new URLSearchParams(location.search).get('tab') === 'atlas') return atlasAdmin(el, api);
  let list = await (await api('/inquiries')).json(), filter = '';
  const statuses = ['new', 'contacted', 'quoted', 'confirmed', 'closed'];
  const drawAll = () => {
    const count = s => list.filter(x => x.status === s).length;
    const shown = list.filter(x => !filter || x.status === filter);
    el.innerHTML = `<section class="page-top"><div class="wrap"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem"><div><div class="eyebrow">Travel Book Sri Lanka</div><h1 style="font-size:3rem">Admin dashboard</h1></div><span><a class="btn btn-gold sm" href="/admin?tab=atlas">Atlas records</a> <button class="btn btn-line sm" id="csv">Export CSV</button> <button class="btn btn-line sm" id="out">Sign out</button></span></div>
      <div class="admin-stats"><div class="stat"><b>${list.length}</b>Inquiries</div>${statuses.map(s => `<div class="stat"><b>${count(s)}</b>${s[0].toUpperCase() + s.slice(1)}</div>`).join('')}<div class="stat"><b>${list.reduce((a, x) => a + (x.travelers || 0), 0)}</b>Travellers</div></div>
      <div class="admin-stats"><div class="stat"><b>${DESTINATIONS.length}</b>Destinations</div><div class="stat"><b>${ATTRACTIONS.length}</b>Curated attractions</div><div class="stat"><b>${ITINERARIES.length}</b>Itineraries</div><div class="stat"><b>${Object.keys(STATIONS).length}</b>Rail stations</div></div>
      <div class="filters"><button class="chip" aria-pressed="${!filter}" data-s="">All</button>${statuses.map(s => `<button class="chip" aria-pressed="${filter === s}" data-s="${s}">${s}</button>`).join('')}</div>
      ${shown.map(x => `<article class="inq"><header><div><strong>${esc(x.name)}</strong> · <a href="mailto:${esc(x.email)}">${esc(x.email)}</a>${x.phone ? ' · ' + esc(x.phone) : ''}${x.country ? ' · ' + esc(x.country) : ''}<br><small class="muted">${new Date(x.createdAt).toLocaleString()} · ${esc(x.type)} · ${x.travelers} pax${x.startDate ? ' · from ' + esc(x.startDate) : ''}${x.days ? ' · ' + x.days + ' days' : ''}${x.budget ? ' · ' + esc(x.budget) : ''}</small></div><span class="st ${esc(x.status)}">${esc(x.status)}</span></header>
        ${x.subject ? `<p style="margin:.5rem 0 0"><b>${esc(x.subject)}</b></p>` : ''}${x.message ? `<p style="margin:.3rem 0">${esc(x.message)}</p>` : ''}${x.context ? `<p class="small muted" style="margin:.3rem 0">${esc(x.context)}</p>` : ''}
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-top:.6rem"><select data-st="${x.id}" style="width:auto">${statuses.map(s => `<option ${s === x.status ? 'selected' : ''}>${s}</option>`).join('')}</select><input data-note="${x.id}" placeholder="Internal note" value="${esc(x.note || '')}" style="flex:1;min-width:200px"><button class="btn btn-line sm" data-del="${x.id}">Delete</button></div></article>`).join('') || '<p class="muted">No inquiries yet.</p>'}
    </div></section>`;
    $$('[data-s]', el).forEach(b => b.onclick = () => { filter = b.dataset.s; drawAll(); });
    $$('[data-st]', el).forEach(s => s.onchange = () => patch(s.dataset.st, { status: s.value }));
    $$('[data-note]', el).forEach(s => s.onchange = () => patch(s.dataset.note, { note: s.value }));
    $$('[data-del]', el).forEach(b => b.onclick = async () => { if (!confirm('Delete this inquiry permanently?')) return; await api('/inquiries/' + b.dataset.del, { method: 'DELETE' }); list = list.filter(x => x.id !== b.dataset.del); drawAll(); });
    $('#out').onclick = () => { sessionStorage.removeItem('kandorva.admin'); adminPage(el); };
    $('#csv').onclick = () => {
      const cols = ['createdAt', 'status', 'type', 'name', 'email', 'phone', 'country', 'travelers', 'startDate', 'days', 'budget', 'subject', 'message', 'context', 'note'];
      const csv = [cols.join(','), ...list.map(x => cols.map(c => `"${String(x[c] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'kandorva-inquiries.csv' }); a.click();
    };
  };
  const patch = async (id, body) => { const r = await api('/inquiries/' + id, { method: 'PATCH', body: JSON.stringify(body) }); if (r.ok) { const u = await r.json(); list = list.map(x => x.id === id ? u : x); drawAll(); toast('Saved'); } };
  drawAll();
}

// ---------------- Admin: atlas verification queue ----------------
async function atlasAdmin(el, api) {
  let filter = 'draft';
  const draw = async () => {
    const r = await (await api('/atlas' + (filter ? '?status=' + filter : ''))).json(); const st = r.stats;
    const by = Object.fromEntries(st.byVerification.map(x => [x.verification, x.n]));
    el.innerHTML = `<section class="page-top"><div class="wrap"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;align-items:center"><div><div class="eyebrow">Admin</div><h1 style="font-size:3rem">Atlas records</h1></div><a class="btn btn-line sm" href="/admin">← Inquiries</a></div>
      <div class="admin-stats"><div class="stat"><b>${st.places}</b>Records</div><div class="stat"><b>${st.published}</b>Published</div><div class="stat"><b>${by.verified || 0}</b>Cross-verified</div><div class="stat"><b>${by.single_source || 0}</b>Single source</div><div class="stat"><b>${by.review || 0}</b>Sources disagree</div><div class="stat"><b>${by.unresolved || 0}</b>Unresolved</div><div class="stat"><b>${by.manual || 0}</b>Fixed by editor</div><div class="stat"><b>${st.media}</b>Licensed media</div></div>
      <div class="filters">${[['draft', 'Needs review (draft)'], ['published', 'Published'], ['', 'All']].map(([k, v]) => `<button class="chip" data-f="${k}" aria-pressed="${filter === k}">${v}</button>`).join('')}</div>
      <p class="small muted">To publish a draft: open its map search, confirm the exact location, paste coordinates, then Save &amp; publish. Coordinates you enter are kept on future re-imports.</p>
      <div style="overflow-x:auto"><table class="tx"><thead><tr><th>Place</th><th>Status</th><th>District</th><th>Latitude</th><th>Longitude</th><th></th></tr></thead><tbody>${r.places.map(p => `<tr data-id="${p.id}">
        <td><b>${esc(p.name)}</b><br><small class="muted">${esc(p.category)} · ${esc(p.destinations || '')} · ${p.media_count} media</small><br><small><a target="_blank" rel="noopener" href="${esc(p.map_search)}">Map search ↗</a> · <a target="_blank" rel="noopener" href="${esc(p.image_research)}">Image research ↗</a>${p.status === 'published' ? ` · <a href="/places/${p.id}">View</a>` : ''}</small></td>
        <td><span class="st ${p.status === 'published' ? 'confirmed' : 'new'}">${esc(p.status)}</span><br><small class="muted">${esc(p.verification)}${p.verification_note ? ' — ' + esc(p.verification_note) : ''}</small></td>
        <td><input name="district" value="${esc(p.district || '')}" style="min-width:130px"></td>
        <td><input name="lat" value="${p.lat ?? ''}" style="width:110px"></td><td><input name="lng" value="${p.lng ?? ''}" style="width:110px"></td>
        <td style="white-space:nowrap"><button class="btn btn-plum sm" data-save="published">Save &amp; publish</button> <button class="btn btn-line sm" data-save="draft">Unpublish</button></td></tr>`).join('')}</tbody></table></div></div></section>`;
    $$('[data-f]', el).forEach(b => b.onclick = () => { filter = b.dataset.f; draw(); });
    $$('[data-save]', el).forEach(b => b.onclick = async () => {
      const tr = b.closest('tr'), v = n => $(`[name=${n}]`, tr).value.trim();
      const lat = +v('lat'), lng = +v('lng');
      if (b.dataset.save === 'published' && !(lat > 5.85 && lat < 9.9 && lng > 79.5 && lng < 82)) return toast('Enter coordinates inside Sri Lanka first');
      const body = { status: b.dataset.save, district: v('district') }; if (v('lat') && v('lng')) Object.assign(body, { lat, lng });
      const res = await api('/atlas/' + tr.dataset.id, { method: 'PATCH', body: JSON.stringify(body) });
      toast(res.ok ? 'Saved' : 'Could not save'); if (res.ok) draw();
    });
  };
  draw();
}
