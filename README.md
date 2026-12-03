# Travel Book Sri Lanka — Sri Lanka Interactive Travel Platform

One Island. Endless Journeys.

## Run
```
npm start            # http://localhost:5173  (Node 18+, no dependencies)
```
Set `ADMIN_TOKEN` to fix the admin password (otherwise a random token is printed at start-up),
`PORT` and `SITE_URL` (used in canonical tags and sitemap).

## Destination Atlas database (442 records)
```
node scripts/enrich.mjs   # resolve coordinates, districts, visitor info, licensed media (~20 min first run, cached after)
node scripts/import.mjs   # load into data/kandorva.db (SQLite via node:sqlite)
```
- Source: `data/seed.json` (KANDORVA_destination_seed.json) — names, categories, descriptions; **no coordinates**.
- Each record is located independently in OpenStreetMap (Nominatim) and Wikipedia, constrained to its destination group.
  Both agree within 3 km → `verified`; one source → `single_source`; disagree → `review`; none → `unresolved`.
  Only `verified` / `single_source` are published; the rest wait in **/admin?tab=atlas** for an editor to pin and publish.
- District/province come from OpenStreetMap's administrative address data. Opening hours, fees, website, wheelchair
  access come from OpenStreetMap tags when mapped — otherwise the UI says "Not verified".
- Media: Wikimedia Commons only (article images + files geotagged at the place), free licences only, with author,
  licence, source page and alt text stored per file.
- `/discover/:destination` — clustered map, 5–100 km radius, category filters, live hotels/restaurants/activities,
  OSRM road travel times, animated detail panel (bottom sheet on mobile). `/places/:id` — indexable detail page.

## What's live vs. curated
| Feature | Source |
|---|---|
| Road routes, distances, durations, alternatives, multi-stop | OSRM (OpenStreetMap) — never straight-line |
| Walking / cycling routes | routing.openstreetmap.de |
| Hotels, restaurants, fuel, rest areas, towns, waterfalls, hospitals | OpenStreetMap via `/api/places` proxy (mirror fallback, 24 h cache in `data/cache`) |
| Address search / reverse geocoding | Nominatim |
| Weather | Open-Meteo |
| Photos | Lead image of each place's Wikipedia article, Commons-hosted free licences only; live register at `/credits` |
| Destinations, attractions, itineraries, scenic waypoints, station list | Curated in `public/js/data.js` |

Transport costs and non-car durations are clearly tagged **Estimate**. Train/bus timetables, hotel prices,
ratings and entrance fees are NOT shown because no verified feed is connected — users are sent to official sources.

## Pages
`/` home · `/plan` journey planner · `/destinations`, `/destinations/:slug` · `/attractions/:slug` ·
`/stay/:type/:id` · `/itineraries` · `/trip` · `/inquire` · `/credits` · `/admin` · `/sitemap.xml`

## Before production
- Hero film: drop licensed `public/media/hero.mp4` (+ `hero-mobile.mp4`) and it's used automatically; photos are the fallback.
- Use a keyed map tile provider (`window.KANDORVA_TILES`) and self-hosted/keyed OSRM + Overpass for real traffic volumes.
- Mirror the Commons photos locally (converted to WebP/AVIF) keeping the `/credits` attributions.
- Connect licensed hotel data (prices/ratings/availability) and an official rail/bus timetable if one becomes available.
- Replace the JSON file store with a database and add email notifications for inquiries.
