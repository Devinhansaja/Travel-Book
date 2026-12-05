// Travel Book Sri Lanka SPA: router, homepage and the shared location picker
import { DESTINATIONS, ATTRACTIONS, AIRPORTS, EXPERIENCES, ITINERARIES, HERO_SEQUENCE, STORIES, CATEGORY_META, POI_LAYERS, COMPANY } from './data.js';
import { $, $$, esc, hav, toast, hydrateImages, wimg, wikiImage, geocode, reverse, localPlaces, placeStr, parsePlace, trip, updateTripBadge, baseMap, dot, overpass, elPos, gmapsDir } from './lib.js';
import * as pages from './pages.js';
import { renderJourney } from './journey.js';
import { discoverPage, placePage } from './discover.js';
import { loadRail, railMapLayer } from './rail.js';

const main = $('#main');
let cleanup = [];
export const onLeave = fn => cleanup.push(fn);

// ---------------- Router ----------------
const routes = [
  [/^\/$/, renderHome],
  [/^\/plan$/, renderJourney],
  [/^\/discover$/, discoverPage],
  [/^\/discover\/([\w-]+)$/, discoverPage],
  [/^\/places\/([\w-]+)$/, placePage],
  [/^\/destinations$/, pages.destinationsList],
  [/^\/destinations\/([\w-]+)$/, pages.destinationPage],
  [/^\/attractions\/([\w-]+)$/, pages.attractionPage],
  [/^\/stay\/(node|way|relation)\/(\d+)$/, pages.stayPage],
  [/^\/itineraries$/, pages.itinerariesPage],
  [/^\/trip$/, pages.tripPage],
  [/^\/inquire$/, pages.inquirePage],
  [/^\/about$/, pages.aboutPage],
  [/^\/gallery$/, pages.galleryPage],
  [/^\/credits$/, pages.creditsPage],
  [/^\/admin$/, pages.adminPage]
];
export function go(url) { history.pushState({}, '', url); render(); }
async function render() {
  cleanup.forEach(f => { try { f(); } catch {} }); cleanup = [];
  const path = location.pathname.replace(/\/$/, '') || '/';
  const hit = routes.find(([re]) => re.test(path));
  $('#menu').classList.remove('open'); $('.menu-btn').setAttribute('aria-expanded', 'false');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (!hit) { main.innerHTML = `<section class="page-top wrap"><h1>Lost in the jungle?</h1><p class="lead">This page doesn't exist.</p><a class="btn btn-plum" href="/" data-link>Back to home</a></section>`; navSolid(true); return; }
  const m = path.match(hit[0]);
  navSolid(!(path === '/' || /^\/(destinations|attractions)\/[\w-]+$/.test(path)));
  const d = DESTINATIONS.find(x => x.slug === m[1]), a = ATTRACTIONS.find(x => x.slug === m[1]);
  const names = { '/plan': 'Journey Planner', '/destinations': 'Destinations', '/itineraries': 'Itineraries', '/trip': 'My Trip', '/inquire': 'Plan With Us', '/about': 'About Us', '/gallery': 'Gallery', '/credits': 'Media & Data Credits', '/admin': 'Admin' };
  document.title = path === '/' ? 'Travel Book Sri Lanka — One Island. Endless Journeys.' : `${path.startsWith('/destinations/') && d ? d.name + ', Sri Lanka — Travel Guide' : path.startsWith('/attractions/') && a ? a.name : names[path] || (path.startsWith('/discover') ? 'Discover Sri Lanka' : path.startsWith('/places/') ? 'Place' : 'Stay details')} | Travel Book Sri Lanka`;
  await hit[1](main, ...m.slice(1));
  hydrateImages(main); reveal();
  if (location.hash) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 80);
  main.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin || /\.\w+$/.test(u.pathname)) return;
  e.preventDefault();
  if (u.pathname === location.pathname && u.hash) { document.getElementById(u.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }); history.replaceState({}, '', u); return; }
  go(u.pathname + u.search + u.hash);
});
window.addEventListener('popstate', render);
$('.menu-btn').addEventListener('click', e => { const ul = $('#menu'); ul.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', ul.classList.contains('open')); });

let forcedSolid = false;
function navSolid(force) { forcedSolid = force; onScroll(); }
function onScroll() { $('#nav').classList.toggle('solid', forcedSolid || scrollY > 60); }
addEventListener('scroll', onScroll, { passive: true });

export function reveal(root = document) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.reveal:not(.in)', root).forEach(el => io.observe(el));
}

// ---------------- Location picker ----------------
export function locField(id, label, place, placeholder = 'Airport, city, hotel, attraction or address', { airports = false } = {}) {
  return `<label class="f" for="${id}">${esc(label)}
    <span class="loc-row"><input id="${id}" autocomplete="off" placeholder="${esc(placeholder)}" value="${esc(place?.name || '')}" data-place="${place ? esc(placeStr(place)) : ''}"${airports ? ' data-airports="1"' : ''} role="combobox" aria-expanded="false" aria-autocomplete="list">
    <button type="button" data-geo="${id}" title="Use my current location" aria-label="Use my current location">◎</button>
    <button type="button" data-pick="${id}" title="Pick on map" aria-label="Pick on map">⌖</button></span>
    <div class="suggest" hidden role="listbox"></div></label>`;
}
export function bindLocFields(root) {
  const local = localPlaces();
  $$('input[role=combobox]', root).forEach(inp => {
    const box = inp.closest('label').querySelector('.suggest'); let t, items = [], act = -1, airportList = false;
    const airports = inp.dataset.airports ? AIRPORTS.map(a => ({ name: a.name, lat: a.lat, lng: a.lng, kind: a.area })) : null;
    const showAirports = () => { airportList = true; draw(airports, [], false); airportList = false; };
    if (airports) inp.addEventListener('focus', () => { inp.select(); showAirports(); });
    const choose = p => { inp.value = p.name; inp.dataset.place = placeStr(p); box.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.dispatchEvent(new Event('placechange', { bubbles: true })); };
    const draw = (loc, remote, loading) => {
      items = [...loc, ...remote]; act = -1;
      const grp = (title, arr, off) => arr.length ? `<div class="grp">${title}</div>` + arr.map((p, i) => `<button type="button" role="option" data-i="${i + off}">${esc(p.name)}<small>${esc(p.kind === 'address' ? p.detail : p.kind)}</small></button>`).join('') : '';
      box.innerHTML = grp(airportList ? 'SRI LANKA AIRPORTS · OR TYPE ANY PLACE' : 'TRAVEL BOOK PLACES', loc, 0) + grp('ADDRESSES & HOTELS (OPENSTREETMAP)', remote, loc.length) + (loading ? '<div class="grp">Searching addresses…</div>' : '') || '<div class="grp">No matches</div>';
      box.hidden = !box.innerHTML; inp.setAttribute('aria-expanded', String(!box.hidden));
    };
    inp.addEventListener('input', () => {
      inp.dataset.place = ''; const q = inp.value.trim().toLowerCase(); clearTimeout(t);
      if (q.length < 2) { if (airports) showAirports(); else box.hidden = true; return; }
      const loc = local.filter(p => p.name.toLowerCase().includes(q)).slice(0, 6);
      draw(loc, [], q.length >= 3);
      if (q.length >= 3) t = setTimeout(async () => { try { const r = await geocode(inp.value.trim()); if (inp.value.trim().toLowerCase() === q) draw(loc, r, false); } catch { draw(loc, [], false); } }, 650);
    });
    inp.addEventListener('keydown', e => {
      const btns = $$('button', box); if (box.hidden || !btns.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length; btns.forEach((b, i) => b.classList.toggle('act', i === act)); }
      else if (e.key === 'Enter' && act >= 0) { e.preventDefault(); choose(items[+btns[act].dataset.i]); }
      else if (e.key === 'Escape') box.hidden = true;
    });
    box.addEventListener('mousedown', e => { const b = e.target.closest('button[data-i]'); if (b) { e.preventDefault(); choose(items[+b.dataset.i]); } });
    inp.addEventListener('blur', () => setTimeout(() => { box.hidden = true; }, 150));
  });
  $$('[data-geo]', root).forEach(b => b.addEventListener('click', () => {
    const inp = $('#' + b.dataset.geo, root);
    if (!navigator.geolocation) return toast('Location is not available in this browser');
    inp.value = 'Locating…';
    navigator.geolocation.getCurrentPosition(async pos => {
      const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      p.name = (await reverse(p.lat, p.lng)) || 'My location';
      inp.value = p.name; inp.dataset.place = placeStr(p); inp.dispatchEvent(new Event('placechange', { bubbles: true }));
    }, () => { inp.value = ''; toast('Location permission was declined'); }, { enableHighAccuracy: true, timeout: 10000 });
  }));
  $$('[data-pick]', root).forEach(b => b.addEventListener('click', async () => {
    const p = await pickOnMap(); if (!p) return; const inp = $('#' + b.dataset.pick, root);
    inp.value = p.name; inp.dataset.place = placeStr(p); inp.dispatchEvent(new Event('placechange', { bubbles: true }));
  }));
}
export function readPlace(inp) {
  const p = parsePlace(inp.dataset.place); if (p) return p;
  const q = inp.value.trim().toLowerCase(); if (!q) return null;
  return localPlaces().find(x => x.name.toLowerCase() === q) || localPlaces().find(x => x.name.toLowerCase().startsWith(q)) || null;
}
function pickOnMap() {
  return new Promise(resolve => {
    let dlg = $('#pickDlg');
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'pickDlg';
      dlg.style.cssText = 'border:0;border-radius:20px;padding:0;width:min(900px,94vw);box-shadow:0 30px 80px rgba(0,0,0,.4)';
      dlg.innerHTML = `<div style="padding:1rem 1.2rem;display:flex;justify-content:space-between;align-items:center;gap:1rem"><strong class="serif" style="font-size:1.4rem">Click the map to choose a location</strong><span><button class="btn btn-line sm" value="cancel">Cancel</button> <button class="btn btn-plum sm" data-ok disabled>Use this location</button></span></div><div id="pickMap" style="height:60vh"></div><p class="small muted" id="pickName" style="padding:.6rem 1.2rem;margin:0">No location selected</p>`;
      document.body.append(dlg);
    }
    dlg.showModal();
    const map = dlg._map || (dlg._map = baseMap($('#pickMap'), { scrollWheelZoom: true }));
    setTimeout(() => map.invalidateSize(), 50);
    let marker, chosen = null; const ok = $('[data-ok]', dlg);
    map.off('click'); ok.disabled = true;
    map.on('click', async e => {
      chosen = { lat: e.latlng.lat, lng: e.latlng.lng, name: 'Selected point' };
      marker ? marker.setLatLng(e.latlng) : (marker = L.marker(e.latlng).addTo(map)); dlg._marker = marker;
      $('#pickName').textContent = 'Looking up address…'; ok.disabled = false;
      const n = await reverse(chosen.lat, chosen.lng); if (n) chosen.name = n; $('#pickName').textContent = chosen.name;
    });
    const done = v => { dlg.close(); ok.onclick = null; resolve(v); };
    ok.onclick = () => done(chosen);
    $('[value=cancel]', dlg).onclick = () => done(null);
    dlg.oncancel = () => done(null);
  });
}

// ---------------- Homepage ----------------
function renderHome(el) {
  const today = new Date(Date.now() + 864e5 * 14).toISOString().slice(0, 10);
  el.innerHTML = `
  <section class="hero" aria-label="Sri Lanka in pictures">
    <div id="heroSlides">${HERO_SEQUENCE.map((s, i) => `<div class="hero-slide${i ? '' : ' on'}">${wimg(s.wiki, s.caption, 1920, i ? '' : 'data-eager="1"')}</div>`).join('')}</div>
    <div class="hero-copy wrap">
      <p class="eyebrow hero-in" style="color:var(--gold)">Travel Book Sri Lanka · Tailor-made round tours</p>
      <h1 class="hero-in d1">Some places you visit.<br><em>Sri Lanka is a place you feel.</em></h1>
      <p class="hero-in d2">Private tours with your own chauffeur-guide, planned around you by a local team with ${COMPANY.years} years on the island's roads.</p>
      <div class="hero-ctas hero-in d3"><a href="/gallery" class="btn btn-gold">Gallery</a><a href="https://wa.me/${COMPANY.whatsapp}" target="_blank" rel="noopener" class="btn btn-ghost">WhatsApp us</a></div>
      <ul class="hero-trust hero-in d4"><li><b>${COMPANY.years} yrs</b> local experience</li><li><b>24/7</b> hotline</li><li><b>Private</b> chauffeur-guides</li><li><b>Airport</b> pickup &amp; drop</li></ul>
    </div>
    <div class="hero-dots" aria-hidden="true">${HERO_SEQUENCE.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <div class="hero-meta"><span id="heroCap">${esc(HERO_SEQUENCE[0].caption)}</span><button id="heroMute" hidden aria-pressed="true">Unmute</button><button id="heroPause" aria-pressed="false">Pause</button></div>
  </section>


  <section class="planner wrap" id="planner" aria-labelledby="planTitle">
    <form class="planner-card" id="planForm" novalidate>
      <div class="planner-head"><div><div class="eyebrow">Plan your journey</div><h2 id="planTitle">Where will Sri Lanka take you?</h2></div>
        <span class="small muted">No account needed · Live road routing</span></div>
      <div class="grid-form">
        <div class="span2">${locField('pFrom', 'Starting location', AIRPORTS[0], 'Choose an airport or type any place', { airports: true })}</div>
        <div class="span2">${locField('pTo', 'Destination', null, 'Try Kandy, Ella, Sigiriya, a hotel…')}</div>
        <label class="f">Departure date<input type="date" name="date" value="${today}"></label>
        <label class="f">Departure time<input type="time" name="time" value="08:00"></label>
        <label class="f">Travellers<input type="number" name="pax" min="1" max="60" value="2"></label>
        <label class="f">Travel days<input type="number" name="days" min="1" max="60" value="7"></label>
        <label class="f">Preferred transport<select name="mode">
          <option value="car">Private car with driver</option><option value="luxury">Luxury car</option><option value="taxi">Taxi</option><option value="tuktuk">Tuk-tuk</option><option value="van">Passenger van</option><option value="minibus">Minibus</option><option value="bus">Public bus</option><option value="train">Train</option><option value="moto">Motorcycle</option><option value="bike">Bicycle</option><option value="walk">Walking</option></select></label>
        <label class="f">Budget (per person / day)<select name="budget"><option value="budget">Budget · under USD 60</option><option value="mid" selected>Mid-range · USD 60–180</option><option value="premium">Premium · USD 180–400</option><option value="luxury">Luxury · USD 400+</option></select></label>
        <label class="f span2">Route preference<select name="pref"><option value="fastest">Fastest</option><option value="shortest">Shortest</option><option value="scenic">Scenic (via curated waypoints)</option></select></label>
      </div>
      <div class="planner-foot"><span class="small muted">Add stops along the way on the next screen.</span><button class="btn btn-plum" type="submit">Explore My Journey →</button></div>
    </form>
  </section>

  <section class="why" aria-labelledby="whyTitle"><div class="wrap why-grid">
    <div class="why-intro reveal">
      <div class="eyebrow">Why travel with us</div>
      <h2 id="whyTitle">Your island, planned by people who live it.</h2>
      <p class="lead">${esc(COMPANY.name)} is led by tour consultant ${esc(COMPANY.founder)}. Tell us how you like to travel and we shape every day around you, from the airport to your last sunset.</p>
      <div class="why-stats"><div><b>${COMPANY.years}</b><span>years guiding</span></div><div><b>${DESTINATIONS.length}+</b><span>destinations</span></div><div><b>24/7</b><span>support on tour</span></div></div>
      <a class="btn btn-plum" href="/about">Meet the team</a>
    </div>
    <div class="why-cards">
      ${[
        ['M4 19h16M6 15l3-8 4 5 3-3 3 6', 'Tailor-made, never off the shelf', 'Your dates, your pace, your interests. Every route is built for you, then refined together.'],
        ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0', 'Local chauffeur-guides', 'Experienced drivers and guides with multi-language support who know the back roads and the stories.'],
        ['M3 13l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v4H3v-4Zm3 4v2m12-2v2M3 13h18', 'A vehicle for every group', 'Budget and mid-range cars, luxury cars, vans and buses, all well maintained.'],
        ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2', 'With you the whole way', 'Airport pickup and drop, hotel and activity bookings, and a 24/7 hotline while you travel.']
      ].map(([d, t, x], i) => `<article class="why-card reveal" style="transition-delay:${i * 80}ms"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><h3>${t}</h3><p>${x}</p></article>`).join('')}
    </div>
  </div></section>

  <section class="tours" id="tours" aria-labelledby="toursTitle"><div class="wrap">
    <div class="sec-head"><div><div class="eyebrow reveal">Our tour packages</div><h2 id="toursTitle" class="reveal">Sample tours to start from.</h2>
      <p class="lead reveal">Our most-loved routes, day by day. Change anything: add a beach, skip a city, slow it down.</p></div>
      <a class="btn btn-line" href="/itineraries">All itineraries →</a></div>
    ${pages.itineraryRail(it => it.by)}
  </div></section>

  <section class="moments" aria-labelledby="momTitle"><div class="wrap">
    <div class="sec-head"><div><div class="eyebrow reveal">Guest moments</div><h2 id="momTitle" class="reveal">Real trips. Real smiles.</h2>
      <p class="lead reveal">Tea plucking, safaris, Sigiriya at dawn and one very happy proposal at Nine Arch Bridge, all from our guests' tours.</p></div>
      <a class="btn btn-line" href="/gallery">Open the gallery →</a></div>
    <div class="mosaic" id="homeMosaic"></div>
  </div></section>


  <section id="map" aria-labelledby="mapTitle"><div class="wrap">
    <div class="eyebrow reveal">Interactive discovery map</div>
    <h2 id="mapTitle" class="reveal">An island you can hold in one view.</h2>
    <p class="lead reveal">Filter by what moves you. Live hotels, restaurants and waterfalls appear from OpenStreetMap as you zoom in.</p>
    <div class="filters" id="mapFilters" role="group" aria-label="Map categories">
      ${['beach', 'mountain', 'wildlife', 'history', 'religious', 'adventure'].map(k => `<button class="chip" aria-pressed="true" data-cat="${k}"><span style="width:9px;height:9px;border-radius:50%;background:${CATEGORY_META[k].color}"></span>${CATEGORY_META[k].label}</button>`).join('')}
      <button class="chip" aria-pressed="false" data-layer="waterfall">Waterfalls</button>
      <button class="chip" aria-pressed="false" data-layer="hotel">Hotels</button>
      <button class="chip" aria-pressed="false" data-layer="restaurant">Restaurants</button>
      <button class="chip" aria-pressed="false" data-static="station">Railways &amp; stations</button>
      <button class="chip" aria-pressed="false" data-static="airport">Airports</button>
    </div>
    <div class="map-layout">
      <div class="mapbox" id="homeMap" role="region" aria-label="Map of Sri Lanka"></div>
      <aside class="preview" id="mapPreview" aria-live="polite"></aside>
    </div>
    <p class="small muted" id="layerNote"></p>
    <p><a class="btn btn-plum" href="/discover">Open the full discovery map — every destination in Sri Lanka →</a></p>
  </div></section>

  <section class="dark" id="experiences" aria-labelledby="expTitle"><div class="wrap">
    <div class="eyebrow reveal">Discover by experience</div>
    <h2 id="expTitle" class="reveal">Choose a feeling. We'll show you where it lives.</h2>
    <div class="exp">${EXPERIENCES.map(x => `<a href="/destinations?exp=${x.key}" class="reveal">${wimg(x.wiki, x.title, 1200)}<div class="t"><h3>${esc(x.title)}</h3><p>${esc(x.line)}</p></div></a>`).join('')}</div>
  </div></section>

  <section id="itineraries" aria-labelledby="itTitle"><div class="wrap">
    <div class="eyebrow reveal">Your Sri Lanka, your way</div>
    <h2 id="itTitle" class="reveal">Start with a journey. Make it yours.</h2>
    <p class="lead reveal">Every itinerary is a starting point — open it, reorder the stops, add places, and the routes recalculate live.</p>
    ${pages.itineraryRail()}
  </div></section>

  <section class="story" aria-label="Destination stories">
    <div class="story-stage">${STORIES.map((s, i) => { const d = DESTINATIONS.find(x => x.slug === s.slug); return `<figure class="${i ? '' : 'on'}">${wimg(d.wiki, d.name, 1920)}</figure>`; }).join('')}</div>
    <div class="story-steps">${STORIES.map((s, i) => { const d = DESTINATIONS.find(x => x.slug === s.slug); return `<div class="story-step" data-i="${i}"><div class="wrap"><div class="card"><div class="eyebrow">${esc(s.kicker)}</div><h3>${esc(d.name)}</h3><p>${esc(s.line)}</p><a class="btn btn-ghost sm" href="/destinations/${d.slug}">Discover ${esc(d.name)}</a></div></div></div>`; }).join('')}</div>
  </section>

  <section class="cta-band" aria-labelledby="ctaTitle"><div class="wrap cta-in">
    <div><div class="eyebrow">Ready when you are</div><h2 id="ctaTitle">Tell us your dream trip. We'll plan the rest.</h2>
      <p>Reply within a day with a tailored route, hotels and a price. No payment is taken on this site.</p></div>
    <div class="cta-actions">
      <a class="btn btn-gold" href="/inquire">Plan my tailor-made tour</a>
      <a class="btn btn-ghost" href="https://wa.me/${COMPANY.whatsapp}" target="_blank" rel="noopener">WhatsApp ${esc(COMPANY.phone)}</a>
      <a class="cta-mail" href="mailto:${COMPANY.email}">${esc(COMPANY.email)}</a>
    </div>
  </div></section>`;

  bindLocFields(el);
  $('#planForm').addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(e.target);
    const from = readPlace($('#pFrom')), to = readPlace($('#pTo'));
    if (!from) return toast('Choose a starting location from the list'), $('#pFrom').focus();
    if (!to) return toast('Choose a destination from the list'), $('#pTo').focus();
    const q = new URLSearchParams({ from: placeStr(from), to: placeStr(to), date: f.get('date'), time: f.get('time'), pax: f.get('pax'), days: f.get('days'), mode: f.get('mode'), budget: f.get('budget'), pref: f.get('pref') });
    go('/plan?' + q);
  });
  hero(); homeMap(); stories(); mosaic();
}

// Guest photo mosaic on the homepage (from /media/gallery/gallery.json)
async function mosaic() {
  const box = $('#homeMosaic'); if (!box) return;
  try {
    const g = await (await fetch('/media/gallery/gallery.json')).json();
    const pick = [35, 10, 46, 42, 30, 23, 38, 12].map(n => g.items.find(i => i.src.endsWith('/' + n + '.webp'))).filter(Boolean);
    box.innerHTML = pick.map((i, k) => `<a href="/gallery" class="m${k}" aria-label="${esc(i.caption)}"><img src="${k < 2 ? i.src : i.thumb}" alt="${esc(i.caption)}" loading="lazy"><span>${esc(i.caption)}</span></a>`).join('');
  } catch { box.remove(); }
}

function hero() {
  const slides = $$('.hero-slide'), dots = $$('.hero-dots i'); let i = 0, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pauseBtn = $('#heroPause'); pauseBtn.textContent = paused ? 'Play' : 'Pause'; pauseBtn.setAttribute('aria-pressed', paused);
  const step = () => { if (paused) return; slides[i].classList.remove('on'); dots[i].classList.remove('on'); i = (i + 1) % slides.length; slides[i].classList.add('on'); dots[i].classList.add('on'); $('#heroCap').textContent = HERO_SEQUENCE[i].caption; };
  const h = setInterval(step, 6500); onLeave(() => clearInterval(h));
  // Optional licensed background film: drop /media/hero.mp4 (+ hero-mobile.mp4) in place and it is used automatically.
  let video = null;
  fetch(innerWidth < 700 ? '/media/hero-mobile.mp4' : '/media/hero.mp4', { method: 'HEAD' }).then(r => {
    if (!r.ok || !(r.headers.get('content-type') || '').includes('video')) return;
    video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, autoplay: !paused, src: r.url });
    video.setAttribute('aria-hidden', 'true'); const wrapEl = document.createElement('div'); wrapEl.className = 'hero-slide on'; wrapEl.style.zIndex = 1; wrapEl.append(video);
    $('#heroSlides').append(wrapEl); $('#heroMute').hidden = false; video.addEventListener('error', () => wrapEl.remove());
  }).catch(() => {});
  pauseBtn.onclick = () => { paused = !paused; pauseBtn.textContent = paused ? 'Play' : 'Pause'; pauseBtn.setAttribute('aria-pressed', paused); if (video) paused ? video.pause() : video.play(); };
  $('#heroMute').onclick = e => { if (!video) return; video.muted = !video.muted; e.target.textContent = video.muted ? 'Unmute' : 'Mute'; e.target.setAttribute('aria-pressed', video.muted); };
}

function stories() {
  const figs = $$('.story-stage figure');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) figs.forEach((f, k) => f.classList.toggle('on', k === +e.target.dataset.i)); }), { threshold: .55 });
  $$('.story-step').forEach(s => io.observe(s)); onLeave(() => io.disconnect());
}

function homeMap() {
  const map = baseMap('homeMap'); onLeave(() => map.remove());
  const on = new Set(['beach', 'mountain', 'wildlife', 'history', 'religious', 'adventure']);
  const curated = [
    ...DESTINATIONS.map(d => ({ ...d, kind: 'dest', cat: d.cats[0], allCats: d.cats })),
    ...ATTRACTIONS.map(a => ({ ...a, kind: 'attr', allCats: [a.cat] }))
  ];
  const group = L.layerGroup().addTo(map), statics = { station: L.layerGroup(), airport: L.layerGroup() }, live = {};
  // Every railway line and station, loaded the first time the layer is switched on
  let railLoaded = false;
  const showRail = () => { if (railLoaded) return; railLoaded = true; loadRail().then(d => railMapLayer(d, statics.station)).catch(() => { railLoaded = false; toast('Railway map could not be loaded right now'); }); };
  AIRPORTS.forEach(a => L.marker([a.lat, a.lng], { icon: dot('#101820', true) }).bindTooltip(a.name).addTo(statics.airport));
  const draw = () => {
    group.clearLayers();
    curated.filter(p => p.allCats.some(c => on.has(c)) || (on.has('history') && p.allCats.includes('culture')))
      .forEach(p => L.marker([p.lat, p.lng], { icon: dot((CATEGORY_META[p.allCats.find(c => on.has(c))] || CATEGORY_META[p.cat] || { color: '#163B6D' }).color, p.kind === 'dest') }).bindTooltip(p.name).on('click', () => preview(p)).addTo(group));
  };
  draw();
  const prev = $('#mapPreview');
  const preview = p => {
    const dest = p.kind === 'dest' ? p : DESTINATIONS.find(d => d.slug === p.dest);
    const url = p.kind === 'dest' ? `/destinations/${p.slug}` : `/attractions/${p.slug}`;
    prev.innerHTML = `<div class="ph">${wimg(p.wiki, p.name, 900)}</div><div class="body">
      <span class="tag">${esc(p.kind === 'dest' ? (dest.region) : (CATEGORY_META[p.cat]?.label || p.cat))}</span>
      <h3>${esc(p.name)}</h3><p class="muted">${esc(p.kind === 'dest' ? p.tagline : p.desc)}</p>
      <div class="actions">
        <a class="btn btn-plum sm" href="${url}">Explore destination</a>
        <a class="btn btn-line sm" href="/destinations/${dest.slug}#stay">View hotels</a>
        <a class="btn btn-line sm" href="/destinations/${dest.slug}#attractions">Nearby attractions</a>
        <button class="btn btn-line sm" data-add>+ Add to itinerary</button>
        <a class="btn btn-gold sm" href="/plan?to=${encodeURIComponent(placeStr(p))}">Travel here</a>
      </div></div>`;
    $('[data-add]', prev).onclick = () => trip.add(p); hydrateImages(prev);
    map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 9), { duration: .8 });
  };
  preview(curated.find(p => p.slug === 'sigiriya'));

  const note = $('#layerNote'); let reqId = 0;
  const loadLive = async () => {
    const active = Object.keys(live).filter(k => live[k].on);
    if (!active.length) { note.textContent = ''; return; }
    if (map.getZoom() < 11) { note.textContent = 'Zoom in to a town (level 11+) to load live hotels, restaurants and waterfalls from OpenStreetMap.'; active.forEach(k => live[k].layer.clearLayers()); return; }
    const b = map.getBounds(), bb = `${b.getSouth()},${b.getWest()},${b.getNorth()},${b.getEast()}`, my = ++reqId;
    note.textContent = 'Loading live places…';
    try {
      for (const k of active) {
        const els = await overpass(`[out:json][timeout:25];(${POI_LAYERS[k].q}(${bb}););out center 150;`);
        if (my !== reqId) return; live[k].layer.clearLayers();
        els.filter(e => e.tags?.name).forEach(e => { const p = elPos(e); L.marker([p.lat, p.lng], { icon: dot(POI_LAYERS[k].color) }).bindPopup(`<strong>${esc(e.tags.name)}</strong><br><small>${esc(e.tags.tourism || e.tags.amenity || e.tags.waterway || '')}</small><br>${k === 'hotel' ? `<a href="/stay/${e.type}/${e.id}">View details</a> · ` : ''}<a href="${gmapsDir(p, p)}" target="_blank" rel="noopener">Map</a>`).addTo(live[k].layer); });
      }
      note.textContent = 'Live places © OpenStreetMap contributors. Coverage varies by area.';
    } catch { note.textContent = 'Live places could not be loaded right now (OpenStreetMap Overpass is busy). Try again shortly.'; }
  };
  let mt; map.on('moveend', () => { clearTimeout(mt); mt = setTimeout(loadLive, 500); });

  $('#mapFilters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const pressed = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', pressed);
    if (b.dataset.cat) { pressed ? on.add(b.dataset.cat) : on.delete(b.dataset.cat); draw(); }
    if (b.dataset.static) { if (b.dataset.static === 'station' && pressed) showRail(); pressed ? statics[b.dataset.static].addTo(map) : statics[b.dataset.static].remove(); }
    if (b.dataset.layer) { const k = b.dataset.layer; live[k] ??= { layer: L.layerGroup().addTo(map) }; live[k].on = pressed; if (!pressed) live[k].layer.clearLayers(); loadLive(); }
  });
}

updateTripBadge();
$('#yr').textContent = new Date().getFullYear();
render();
