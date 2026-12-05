// Travel Book Sri Lanka curated content. Coordinates are WGS84. Images are resolved at runtime from the
// Wikipedia article named in `wiki` (lead image, hosted on Wikimedia Commons under free licences),
// so every photo is a real photograph of that place and its licence page is one click away.
// Nothing here contains prices, ratings or schedules: those come from live sources or are marked as estimates.

export const DESTINATIONS = [
  { slug: 'colombo', name: 'Colombo', region: 'Western Province', lat: 6.9271, lng: 79.8612, cats: ['city', 'food'], wiki: 'Colombo',
    tagline: 'A capital of sea breezes, colonial façades and street-food evenings.',
    overview: 'Sri Lanka\'s commercial capital mixes Dutch- and British-era architecture, Buddhist and Hindu temples, the Galle Face Green promenade and a fast-growing food and design scene. Most international journeys begin nearby at Bandaranaike International Airport.',
    stay: '1–2 days', seasons: 'December – March is driest on the west coast; the south-west monsoon brings rain May – September.',
    activities: ['Sunset on Galle Face Green', 'Gangaramaya Temple', 'Pettah markets', 'National Museum', 'Rooftop dining'],
    tips: ['Use metered tuk-tuks or ride-hailing apps.', 'Many shops close early on Poya (full-moon) days.'], station: 'colombo-fort', nearby: ['negombo', 'bentota', 'kandy'] },
  { slug: 'negombo', name: 'Negombo', region: 'Western Province', lat: 7.2083, lng: 79.8358, cats: ['beach', 'city'], wiki: 'Negombo',
    tagline: 'Fishing boats, lagoon light and the easiest first night on the island.',
    overview: 'A lagoon-side fishing town 20 minutes from the international airport, known for its canals, fish market and beach hotels — an easy first or last night.',
    stay: '1 night', seasons: 'Best December – April.', activities: ['Negombo fish market', 'Dutch canal boat trip', 'Lagoon seafood'],
    tips: ['Ideal for late arrivals and early departures.'], station: null, nearby: ['colombo'] },
  { slug: 'kandy', name: 'Kandy', region: 'Central Province', lat: 7.2906, lng: 80.6337, cats: ['culture', 'religious', 'city'], wiki: 'Kandy',
    tagline: 'The last royal capital, wrapped around a lake and a sacred relic.',
    overview: 'Kandy was the seat of the last Sinhalese kings and is home to the Temple of the Sacred Tooth Relic, a UNESCO World Heritage site. The hill city sits around a tranquil lake with the Royal Botanical Gardens at nearby Peradeniya.',
    stay: '2 days', seasons: 'Pleasant year-round; Esala Perahera festival usually takes place in July/August.',
    activities: ['Temple of the Tooth', 'Peradeniya Botanical Gardens', 'Kandyan dance performance', 'Kandy Lake walk', 'Tea museum'],
    tips: ['Cover shoulders and knees at temples; remove shoes and hats.', 'Book accommodation early during Perahera.'], station: 'kandy', nearby: ['nuwara-eliya', 'dambulla', 'sigiriya'] },
  { slug: 'sigiriya', name: 'Sigiriya', region: 'Cultural Triangle', lat: 7.9570, lng: 80.7603, cats: ['history', 'adventure'], wiki: 'Sigiriya',
    tagline: 'A 5th-century palace on a 200-metre rock, above an ocean of jungle.',
    overview: 'The rock fortress of King Kashyapa rises from the plains of the Cultural Triangle. Climb past the frescoes and the Lion Gate to the summit ruins, or watch the sunrise over it from neighbouring Pidurangala.',
    stay: '2 days', seasons: 'Driest May – September and January – April; climb early to avoid heat.',
    activities: ['Sigiriya Rock climb', 'Pidurangala sunrise', 'Village cycling', 'Minneriya elephant safari'],
    tips: ['Start the climb at opening time.', 'Bring water and sun protection.'], station: 'habarana', nearby: ['dambulla', 'polonnaruwa', 'anuradhapura'] },
  { slug: 'dambulla', name: 'Dambulla', region: 'Cultural Triangle', lat: 7.8567, lng: 80.6492, cats: ['religious', 'history'], wiki: 'Dambulla cave temple',
    tagline: 'Five painted caves holding two thousand years of devotion.',
    overview: 'The Dambulla cave temple complex is a UNESCO World Heritage site with more than 150 Buddha statues and ceiling murals spread across five caves.',
    stay: 'Half day', seasons: 'Year-round.', activities: ['Cave temple visit', 'Dambulla market'],
    tips: ['Modest dress required; shoes are left at the entrance.'], station: null, nearby: ['sigiriya', 'kandy'] },
  { slug: 'anuradhapura', name: 'Anuradhapura', region: 'North Central Province', lat: 8.3114, lng: 80.4037, cats: ['history', 'religious'], wiki: 'Anuradhapura',
    tagline: 'Great white stupas of a kingdom that lasted 1,400 years.',
    overview: 'One of the ancient capitals of Sri Lanka and a UNESCO site, with monumental dagobas such as Ruwanwelisaya and the Sri Maha Bodhi, a sacred fig tree with a recorded history of over two thousand years.',
    stay: '1–2 days', seasons: 'Driest May – September.', activities: ['Sacred city by bicycle', 'Ruwanwelisaya at dusk', 'Mihintale'],
    tips: ['Wear white for temple visits if you can.', 'Cycling is the best way around the ruins.'], station: 'anuradhapura', nearby: ['sigiriya', 'jaffna'] },
  { slug: 'polonnaruwa', name: 'Polonnaruwa', region: 'North Central Province', lat: 7.9403, lng: 81.0188, cats: ['history'], wiki: 'Polonnaruwa',
    tagline: 'A medieval royal city, carved in stone.',
    overview: 'The second ancient capital, a UNESCO site with remarkably preserved palaces, the Gal Vihara rock-cut Buddhas and the vast Parakrama Samudra reservoir.',
    stay: '1 day', seasons: 'Driest May – September.', activities: ['Gal Vihara', 'Ancient city by bicycle', 'Minneriya safari'],
    tips: ['Visit early morning; the site is exposed and hot by midday.'], station: 'polonnaruwa', nearby: ['sigiriya'] },
  { slug: 'nuwara-eliya', name: 'Nuwara Eliya', region: 'Hill Country', lat: 6.9497, lng: 80.7891, cats: ['mountain', 'tea'], wiki: 'Nuwara Eliya',
    tagline: '"Little England" in the clouds, surrounded by tea.',
    overview: 'At around 1,900 m, Nuwara Eliya is the heart of high-grown tea country, with colonial bungalows, Gregory Lake, tea factories and cool, misty mornings.',
    stay: '1–2 days', seasons: 'Best January – April; April is the local holiday season.', activities: ['Tea factory tour', 'Gregory Lake', 'Horton Plains & World\'s End', 'Hakgala Botanical Garden'],
    tips: ['Bring a warm layer — nights can be cold.', 'The nearest railway station is Nanu Oya.'], station: 'nanu-oya', nearby: ['ella', 'kandy', 'horton-plains'] },
  { slug: 'horton-plains', name: 'Horton Plains', region: 'Hill Country', lat: 6.8020, lng: 80.8070, cats: ['nature', 'adventure', 'mountain'], wiki: 'Horton Plains National Park',
    tagline: 'Cloud forest, grassland and the drop at World\'s End.',
    overview: 'A high plateau national park and UNESCO-listed area with a loop trail to World\'s End, a sheer escarpment, and Baker\'s Falls.',
    stay: 'Half day', seasons: 'Clearest views January – March; arrive early before mist rolls in.', activities: ['World\'s End loop hike', 'Baker\'s Falls'],
    tips: ['Plastic is restricted inside the park.', 'Start at dawn for the views.'], station: 'pattipola', nearby: ['nuwara-eliya', 'haputale'] },
  { slug: 'ella', name: 'Ella', region: 'Uva Province', lat: 6.8667, lng: 81.0466, cats: ['mountain', 'adventure', 'train'], wiki: 'Ella, Sri Lanka',
    tagline: 'A mountain village of viewpoints, waterfalls and the Nine Arch Bridge.',
    overview: 'Ella is the hill-country favourite: hike Little Adam\'s Peak and Ella Rock, watch the train cross the Nine Arch Bridge and arrive on one of the world\'s most celebrated rail journeys.',
    stay: '2–3 days', seasons: 'Best January – April and July – September.', activities: ['Nine Arch Bridge', 'Little Adam\'s Peak', 'Ella Rock', 'Ravana Falls', 'Kandy–Ella train'],
    tips: ['Walking on the railway tracks is dangerous; use marked paths.', 'Reserve train seats well in advance.'], station: 'ella', nearby: ['haputale', 'nuwara-eliya', 'udawalawe'] },
  { slug: 'haputale', name: 'Haputale', region: 'Uva Province', lat: 6.7682, lng: 80.9580, cats: ['mountain', 'tea'], wiki: 'Haputale',
    tagline: 'A ridge-top town with tea estates falling away on both sides.',
    overview: 'Quieter than Ella, Haputale perches on a ridge with views towards the south coast on clear days, and is the gateway to Lipton\'s Seat.',
    stay: '1 day', seasons: 'Best January – April.', activities: ['Lipton\'s Seat sunrise', 'Dambatenne tea factory', 'Adisham Bungalow'],
    tips: ['Lipton\'s Seat is clearest early in the morning.'], station: 'haputale', nearby: ['ella', 'horton-plains'] },
  { slug: 'galle', name: 'Galle', region: 'Southern Province', lat: 6.0329, lng: 80.2168, cats: ['history', 'beach', 'food'], wiki: 'Galle Fort',
    tagline: 'Ramparts, lighthouses and boutique lanes inside a 17th-century fort.',
    overview: 'Galle Fort, built by the Portuguese and extensively fortified by the Dutch, is a UNESCO World Heritage site and a living town of cafés, galleries and sunset walks along the ramparts.',
    stay: '1–2 days', seasons: 'Best December – April.', activities: ['Rampart sunset walk', 'Galle Lighthouse', 'Boutique shopping', 'Jungle Beach'],
    tips: ['Best explored on foot.'], station: 'galle', nearby: ['unawatuna', 'mirissa', 'hikkaduwa'] },
  { slug: 'unawatuna', name: 'Unawatuna', region: 'Southern Province', lat: 6.0100, lng: 80.2490, cats: ['beach'], wiki: 'Unawatuna',
    tagline: 'A sheltered crescent bay minutes from Galle.',
    overview: 'A protected bay with calm swimming water in season, beach restaurants and easy access to Jungle Beach and Galle Fort.',
    stay: '1–3 days', seasons: 'Best December – April.', activities: ['Swimming', 'Snorkelling', 'Japanese Peace Pagoda'],
    tips: ['Check sea conditions; red flags mean no swimming.'], station: null, nearby: ['galle', 'mirissa'] },
  { slug: 'hikkaduwa', name: 'Hikkaduwa', region: 'Southern Province', lat: 6.1395, lng: 80.1063, cats: ['beach', 'adventure'], wiki: 'Hikkaduwa',
    tagline: 'Coral reef, sea turtles and beginner surf.',
    overview: 'A lively beach town with a coral sanctuary, turtle sightings in the shallows and good beginner surf breaks.',
    stay: '1–2 days', seasons: 'Best November – April.', activities: ['Snorkelling', 'Surf lessons', 'Turtle hatchery visit'],
    tips: ['Don\'t touch or feed sea turtles.'], station: 'hikkaduwa', nearby: ['galle', 'bentota'] },
  { slug: 'bentota', name: 'Bentota', region: 'Southern Province', lat: 6.4210, lng: 80.0030, cats: ['beach', 'luxury'], wiki: 'Bentota',
    tagline: 'River meets sea: resorts, water sports and Bawa gardens.',
    overview: 'A wide golden beach where the Bentota River meets the ocean, known for resort hotels, river safaris and Geoffrey Bawa\'s Lunuganga garden.',
    stay: '2–3 days', seasons: 'Best November – April.', activities: ['Madu River safari', 'Lunuganga', 'Water sports', 'Brief Garden'],
    tips: ['Calm sea only in season.'], station: 'bentota', nearby: ['colombo', 'hikkaduwa'] },
  { slug: 'mirissa', name: 'Mirissa', region: 'Southern Province', lat: 5.9483, lng: 80.4716, cats: ['beach', 'wildlife'], wiki: 'Mirissa',
    tagline: 'Palm-fringed beach, Coconut Tree Hill and blue-whale season.',
    overview: 'A laid-back beach village on the south coast famous for whale-watching (typically November to April), surf and the much-photographed Coconut Tree Hill.',
    stay: '2–3 days', seasons: 'Best November – April.', activities: ['Whale watching', 'Coconut Tree Hill', 'Secret Beach', 'Surfing'],
    tips: ['Choose operators that follow responsible whale-watching guidelines.'], station: 'weligama', nearby: ['galle', 'unawatuna', 'yala'] },
  { slug: 'udawalawe', name: 'Udawalawe', region: 'Sabaragamuwa / Uva', lat: 6.4740, lng: 80.8987, cats: ['wildlife'], wiki: 'Udawalawe National Park',
    tagline: 'Herds of wild Asian elephants on open grassland.',
    overview: 'Udawalawe National Park is one of the most reliable places in Asia to see wild elephants, along with water buffalo, crocodiles and birds of prey. The Elephant Transit Home rehabilitates orphaned calves.',
    stay: '1 day', seasons: 'Year-round.', activities: ['Jeep safari', 'Elephant Transit Home feeding'],
    tips: ['Morning and late-afternoon safaris have the best light and activity.'], station: null, nearby: ['ella', 'yala', 'mirissa'] },
  { slug: 'yala', name: 'Yala', region: 'Southern / Uva', lat: 6.3725, lng: 81.5185, cats: ['wildlife', 'nature'], wiki: 'Yala National Park',
    tagline: 'Leopards, elephants and sloth bears between jungle and sea.',
    overview: 'Yala National Park is Sri Lanka\'s most visited park and known for one of the highest leopard densities in the world. Safaris start from Tissamaharama or Kirinda.',
    stay: '1–2 days', seasons: 'Block 1 usually closes for part of September – October each year; check before booking.', activities: ['Leopard safari', 'Birdwatching', 'Kataragama temple'],
    tips: ['Choose a responsible operator that does not crowd animals.'], station: null, nearby: ['udawalawe', 'ella', 'arugam-bay'] },
  { slug: 'arugam-bay', name: 'Arugam Bay', region: 'Eastern Province', lat: 6.8406, lng: 81.8368, cats: ['beach', 'adventure'], wiki: 'Arugam Bay',
    tagline: 'A world-class point break on the sunrise coast.',
    overview: 'One of Asia\'s best-known surf spots, with long right-hand point breaks, lagoons full of birdlife and a relaxed village feel.',
    stay: '3–5 days', seasons: 'Surf season roughly April – October.', activities: ['Surfing', 'Kumana National Park', 'Lagoon safari', 'Elephant Rock'],
    tips: ['East coast season is the opposite of the south-west.'], station: null, nearby: ['ella', 'yala'] },
  { slug: 'trincomalee', name: 'Trincomalee', region: 'Eastern Province', lat: 8.5874, lng: 81.2152, cats: ['beach', 'religious', 'wildlife'], wiki: 'Trincomalee',
    tagline: 'A deep natural harbour, cliff-top temple and white-sand bays.',
    overview: 'On the north-east coast, Trincomalee pairs Koneswaram Temple on Swami Rock with the beaches of Nilaveli and Uppuveli and snorkelling at Pigeon Island.',
    stay: '2–3 days', seasons: 'Best April – September.', activities: ['Koneswaram Temple', 'Pigeon Island snorkelling', 'Nilaveli beach'],
    tips: ['Opposite monsoon season to the south coast.'], station: 'trincomalee', nearby: ['sigiriya', 'polonnaruwa'] },
  { slug: 'jaffna', name: 'Jaffna', region: 'Northern Province', lat: 9.6615, lng: 80.0255, cats: ['culture', 'religious', 'food'], wiki: 'Jaffna',
    tagline: 'Tamil temples, island causeways and a cuisine of its own.',
    overview: 'The cultural capital of Sri Lanka\'s Tamil north, with Nallur Kandaswamy Kovil, the Dutch fort, palmyra-lined islands and a distinctive spicy cuisine.',
    stay: '2 days', seasons: 'Best January – September.', activities: ['Nallur Kovil', 'Jaffna Fort', 'Island hopping to Nainativu', 'Jaffna crab curry'],
    tips: ['Men remove shirts to enter some Hindu temples.'], station: 'jaffna', nearby: ['anuradhapura'] },
  { slug: 'habarana', name: 'Habarana', region: 'North Central Province', lat: 8.0342, lng: 80.7486, cats: ['wildlife', 'culture'], wiki: 'Habarana',
    tagline: 'The safari crossroads of the Cultural Triangle.',
    overview: 'A small junction town between Sigiriya, Polonnaruwa and the elephant parks of Minneriya and Kaudulla — a convenient base for jeep safaris, village tours by bullock cart and lake boat rides.',
    stay: '1–2 nights', seasons: 'Minneriya\'s elephant "Gathering" peaks July – October.', activities: ['Minneriya or Kaudulla jeep safari', 'Village tour by bullock cart', 'Lake boat ride', 'Ayurvedic spa'],
    tips: ['Ask your driver which park the elephants are using that week.'], station: 'habarana', nearby: ['sigiriya', 'polonnaruwa', 'dambulla'] },
  { slug: 'sinharaja', name: 'Sinharaja Rainforest', region: 'Sabaragamuwa / Southern Province', lat: 6.4069, lng: 80.4214, cats: ['nature', 'wildlife'], wiki: 'Sinharaja Forest Reserve',
    tagline: 'The island\'s last primary rainforest.',
    overview: 'A UNESCO World Heritage rainforest holding more than half of Sri Lanka\'s endemic mammals and butterflies. Trails are walked with a local guide from the Kudawa or Deniyaya entrances.',
    stay: '1–2 nights', seasons: 'Driest January – April and August – September.', activities: ['Guided rainforest trek', 'Endemic bird watching', 'Waterfall trails'],
    tips: ['Wear leech socks — the forest is wet year-round.'], nearby: ['udawalawe', 'galle'] },
  { slug: 'tangalle', name: 'Tangalle', region: 'Southern Province', lat: 6.0243, lng: 80.7941, cats: ['beach'], wiki: 'Tangalle',
    tagline: 'Wide sands, quiet coves and swaying palms.',
    overview: 'A laid-back stretch of the south coast with long beaches and rocky headlands. Inland are the Mulkirigala rock monastery and the Hummanaya blowhole.',
    stay: '1–3 nights', seasons: 'Best December – April.', activities: ['Beach time', 'Hummanaya blowhole', 'Mulkirigala rock temple'],
    tips: ['Some beaches have strong currents — swim where locals do.'], nearby: ['mirissa', 'yala'] },
  { slug: 'pasikudah', name: 'Pasikudah', region: 'Eastern Province', lat: 7.9285, lng: 81.5611, cats: ['beach'], wiki: 'Pasikudah',
    tagline: 'A calm, shallow bay on the east coast.',
    overview: 'Twin bays at Pasikudah and Kalkudah with a gently sloping seabed and calm water — some of the safest swimming in Sri Lanka, best in the east-coast season.',
    stay: '2 nights', seasons: 'Best April – September.', activities: ['Swimming in the shallow bay', 'Snorkelling', 'Diving'],
    tips: ['The east coast is at its best when the south-west is rainy.'], nearby: ['trincomalee', 'polonnaruwa'] }
];

// The operator behind this site (from travelbooksrilanka.com)
export const COMPANY = {
  name: 'Travel Book Sri Lanka', founder: 'Upul Rathwatte', years: 15,
  intro: 'Tailor-made round tours, airport transfers and day tours across Sri Lanka, run by a team of experienced guides, chauffeurs and tour drivers.',
  about: 'Travel Book Sri Lanka was founded by Upul Rathwatte, an experienced tour operator and tour consultant with 15 years in the tourism industry. He leads a team of local guides, chauffeurs and tour drivers, with multi-language support, so every journey runs smoothly. We specialise in personalised tours, adventure getaways, cultural excursions and tailor-made packages to suit your interests and budget.',
  services: ['Group, family and honeymoon tours', 'Round tours in Sri Lanka', 'Day tours from anywhere', 'Accommodation and activity reservations', 'Event and wedding planning for foreigners', 'Airport pickup and drop'],
  fleet: 'A range of vehicles for every group: budget and mid-range cars, luxury cars, vans and buses.',
  phone: '+94 77 744 4946', whatsapp: '94777444946', email: 'info@travelbooksrilanka.com',
  address: 'No 4 Havelock Place, Galle', base: 'Kandy',
  facebook: 'https://web.facebook.com/profile.php?id=61573229499323', instagram: 'https://www.instagram.com/travelbooksrilanka/', web: 'https://travelbooksrilanka.com/'
};

// Tour styles from the operator's site
export const TOUR_STYLES = [
  { key: 'wildlife', title: 'Wildlife & Nature Tours', line: 'Sri Lanka is one of the world\'s biodiversity hotspots, home to over 400 bird species and the "big four": elephants, leopards, sloth bears and blue whales.',
    items: [['Yala National Park', 'The highest concentration of leopards in the world, plus elephants, sambar deer, crocodiles and 215 bird species.'], ['Udawalawe National Park', 'One of the best places anywhere to see wild elephants, in herds of up to 100.'], ['Minneriya National Park', '"The Gathering": up to 300 elephants meet at the reservoir each dry season.'], ['Wilpattu National Park', 'Over 50 natural lakes (villu) in Sri Lanka\'s largest and quietest park.'], ['Bundala National Park', 'Coastal wetland with almost 200 bird species, including flamingos.'], ['Gal Oya National Park', 'The only boat safari in Sri Lanka; watch elephants swim between islands.'], ['Horton Plains (on foot)', 'Cloud forest and cliffs over 2,000 m up, with many endemic birds.'], ['Sinharaja Forest Reserve (on foot)', 'The last primary rainforest, home to over half the country\'s endemic mammals and butterflies.']] },
  { key: 'beach', title: 'Beach & Water Sports', line: 'Snorkelling, deep-sea fishing, scuba diving, windsurfing, kayaking, wakeboarding, seaplane rides, canoeing and water-skiing.',
    items: [['Unawatuna', 'A sheltered bay 5 km from Galle, good for swimming, with nightlife and stays for every budget.'], ['Bentota', 'Lagoon water sports all year and boat safaris on the Bentota River.'], ['Hikkaduwa', 'Coral gardens, surf and the yearly beach festival.'], ['Negombo', '10 km from the airport: a beach break before you fly home.'], ['Tangalle', 'Palms, quiet coves and the Hummanaya blowhole.'], ['Mirissa', 'A relaxed bay and whale watching from December to April.'], ['Arugam Bay', 'East-coast point break, a favourite with surfers.'], ['Uppuveli & Nilaveli', 'Unspoilt east-coast sands, with Pigeon Island reefs offshore.'], ['Pasikudah & Kalkudah', 'Calm, shallow bays ideal for swimming.']] },
  { key: 'culture', title: 'Cultural & Heritage Tours', line: '2,500 years of written history across the Cultural Triangle of Anuradhapura, Polonnaruwa and Kandy, and the villages between them.',
    items: [['UNESCO sites', 'Anuradhapura, Dambulla, Galle Fort, Kandy, Polonnaruwa and Sigiriya.'], ['Kandy', 'A traditional cultural dance show.'], ['Habarana', 'A village tour.'], ['Hill country', 'A tea-culture experience on a working estate.']] },
  { key: 'adventure', title: 'Adventure', line: 'From surf breaks to river rapids, Sri Lanka is one of the top adventure destinations in Asia.',
    items: [['Surfing', 'Consistent waves for beginners and experienced surfers.'], ['Hiking', 'Trails from Ella to the Knuckles and Adam\'s Peak.'], ['Hot air ballooning', 'Forests, ruins and lakes from the air.'], ['White-water rafting', 'Kitulgala on the Kelani River and other rivers.'], ['Scuba diving', 'Great Basses wrecks and the Pigeon Island reefs.'], ['Wildlife safaris', 'Jeep safaris in many national parks.'], ['Rock climbing', 'Routes for beginners and experienced climbers.'], ['Cycling', 'Highland and coastal rides.'], ['Kayaking', 'Lagoons, rivers and lakes.']] }
];

// Rail stations (approximate station coordinates) used to suggest train legs
export const STATIONS = {
  'colombo-fort': { name: 'Colombo Fort', lat: 6.9344, lng: 79.8500, lines: ['Main', 'Coastal', 'Northern'] },
  'kandy': { name: 'Kandy', lat: 7.2915, lng: 80.6327, lines: ['Main'] },
  'peradeniya': { name: 'Peradeniya Junction', lat: 7.2601, lng: 80.5961, lines: ['Main'] },
  'hatton': { name: 'Hatton', lat: 6.8917, lng: 80.5955, lines: ['Main'] },
  'nanu-oya': { name: 'Nanu Oya', lat: 6.9430, lng: 80.7408, lines: ['Main'] },
  'pattipola': { name: 'Pattipola', lat: 6.8556, lng: 80.8282, lines: ['Main'] },
  'haputale': { name: 'Haputale', lat: 6.7667, lng: 80.9583, lines: ['Main'] },
  'ella': { name: 'Ella', lat: 6.8758, lng: 81.0465, lines: ['Main'] },
  'badulla': { name: 'Badulla', lat: 6.9840, lng: 81.0563, lines: ['Main'] },
  'bentota': { name: 'Bentota', lat: 6.4250, lng: 79.9980, lines: ['Coastal'] },
  'hikkaduwa': { name: 'Hikkaduwa', lat: 6.1390, lng: 80.1030, lines: ['Coastal'] },
  'galle': { name: 'Galle', lat: 6.0333, lng: 80.2137, lines: ['Coastal'] },
  'weligama': { name: 'Weligama', lat: 5.9730, lng: 80.4290, lines: ['Coastal'] },
  'matara': { name: 'Matara', lat: 5.9485, lng: 80.5353, lines: ['Coastal'] },
  'habarana': { name: 'Habarana', lat: 8.0370, lng: 80.7480, lines: ['Batticaloa / Trincomalee'] },
  'polonnaruwa': { name: 'Polonnaruwa', lat: 7.9330, lng: 81.0010, lines: ['Batticaloa'] },
  'trincomalee': { name: 'Trincomalee', lat: 8.5800, lng: 81.2260, lines: ['Trincomalee'] },
  'anuradhapura': { name: 'Anuradhapura', lat: 8.3290, lng: 80.4100, lines: ['Northern'] },
  'jaffna': { name: 'Jaffna', lat: 9.6610, lng: 80.0170, lines: ['Northern'] }
};

// Sri Lanka's airports with IATA codes; positions from OpenStreetMap (aeroway=aerodrome). International first.
export const AIRPORTS = [
  { slug: 'cmb', name: 'Bandaranaike International Airport (CMB)', area: 'Katunayake · Colombo', lat: 7.1794, lng: 79.8844 },
  { slug: 'hri', name: 'Mattala Rajapaksa International Airport (HRI)', area: 'Hambantota', lat: 6.2860, lng: 81.1242 },
  { slug: 'jaf', name: 'Jaffna International Airport (JAF)', area: 'Palaly · Jaffna', lat: 9.7925, lng: 80.0699 },
  { slug: 'rml', name: 'Colombo Ratmalana Airport (RML)', area: 'Ratmalana · Colombo', lat: 6.8220, lng: 79.8882 },
  { slug: 'btc', name: 'Batticaloa Airport (BTC)', area: 'Batticaloa', lat: 7.7061, lng: 81.6776 },
  { slug: 'trr', name: 'China Bay Airport (TRR)', area: 'Trincomalee', lat: 8.5396, lng: 81.1809 },
  { slug: 'giu', name: 'Sigiriya Airport (GIU)', area: 'Sigiriya', lat: 7.9573, lng: 80.7291 },
  { slug: 'kct', name: 'Koggala Airport (KCT)', area: 'Koggala · Galle', lat: 5.9961, lng: 80.3242 },
  { slug: 'acj', name: 'Anuradhapura Airport (ACJ)', area: 'Anuradhapura', lat: 8.3034, lng: 80.4305 },
  { slug: 'wrz', name: 'Weerawila Airport (WRZ)', area: 'Tissamaharama', lat: 6.2541, lng: 81.2347 },
  { slug: 'adp', name: 'Ampara Airport (ADP)', area: 'Ampara', lat: 7.3371, lng: 81.6230 }
];

export const ATTRACTIONS = [
  { slug: 'temple-of-the-tooth', name: 'Sri Dalada Maligawa (Temple of the Tooth)', dest: 'kandy', lat: 7.2936, lng: 80.6413, cat: 'religious', wiki: 'Temple of the Tooth', visit: '1.5–2 hours', best: 'Evening puja (ceremony) times', dress: 'Shoulders and knees covered; shoes and hats removed.', photo: 'No photos of the inner relic chamber; no posing with your back to Buddha images.', official: 'https://sridaladamaligawa.lk/',
    desc: 'The royal palace complex that houses the relic of the tooth of the Buddha, the most important Buddhist shrine in Sri Lanka.' },
  { slug: 'peradeniya-botanical-gardens', name: 'Royal Botanical Gardens, Peradeniya', dest: 'kandy', lat: 7.2691, lng: 80.5967, cat: 'nature', wiki: 'Royal Botanical Gardens, Peradeniya', visit: '2–3 hours', best: 'Morning', official: 'https://www.doa.gov.lk/',
    desc: 'Some 60 hectares of orchids, palm avenues, spice gardens and a giant Javan fig tree beside the Mahaweli River.' },
  { slug: 'sigiriya-rock', name: 'Sigiriya Rock Fortress', dest: 'sigiriya', lat: 7.9570, lng: 80.7603, cat: 'history', wiki: 'Sigiriya', visit: '3 hours', best: 'Opening time or late afternoon', photo: 'No photography of the frescoes.', official: 'https://www.ccf.gov.lk/',
    desc: 'A UNESCO World Heritage site: water gardens, mirror wall, frescoes and the Lion\'s Paw staircase to a palace on the summit.' },
  { slug: 'pidurangala-rock', name: 'Pidurangala Rock', dest: 'sigiriya', lat: 7.9670, lng: 80.7580, cat: 'adventure', wiki: 'Pidurangala Rock', visit: '2 hours', best: 'Sunrise', dress: 'A temple at the base requires covered shoulders and knees.',
    desc: 'A scramble up a neighbouring rock rewarded with the classic view of Sigiriya rising from the forest.' },
  { slug: 'dambulla-cave-temple', name: 'Dambulla Cave Temple', dest: 'dambulla', lat: 7.8567, lng: 80.6492, cat: 'religious', wiki: 'Dambulla cave temple', visit: '1.5 hours', best: 'Morning', dress: 'Shoulders and knees covered; shoes removed.',
    desc: 'Five caves filled with Buddha statues and painted ceilings, in continuous use as a temple for over two millennia.' },
  { slug: 'nine-arch-bridge', name: 'Nine Arch Bridge', dest: 'ella', lat: 6.8768, lng: 81.0608, cat: 'train', wiki: 'Nine Arch Bridge', visit: '1 hour', best: 'When a train is due — check the timetable',
    desc: 'A colonial-era viaduct built of stone, brick and cement without steel, curving through jungle and tea above Demodara.' },
  { slug: 'little-adams-peak', name: 'Little Adam\'s Peak', dest: 'ella', lat: 6.8655, lng: 81.0620, cat: 'adventure', wiki: 'Little Adam\'s Peak', visit: '1.5–2 hours', best: 'Sunrise or late afternoon',
    desc: 'An easy hike through tea estates to a ridge with sweeping views over Ella Gap.' },
  { slug: 'ravana-falls', name: 'Ravana Falls', dest: 'ella', lat: 6.8411, lng: 81.0540, cat: 'waterfall', wiki: 'Ravana Falls', visit: '30 minutes', best: 'After the rains',
    desc: 'A roadside waterfall on the Ella–Wellawaya road, linked in legend to the Ramayana.' },
  { slug: 'galle-fort', name: 'Galle Fort', dest: 'galle', lat: 6.0268, lng: 80.2170, cat: 'history', wiki: 'Galle Fort', visit: '3–4 hours', best: 'Late afternoon into sunset',
    desc: 'The best-preserved colonial fortress in Asia, a UNESCO site of ramparts, churches, mosques and merchant houses.' },
  { slug: 'gregory-lake', name: 'Gregory Lake', dest: 'nuwara-eliya', lat: 6.9578, lng: 80.7778, cat: 'nature', wiki: 'Gregory Lake', visit: '1–2 hours', best: 'Morning',
    desc: 'A colonial-era reservoir at the edge of Nuwara Eliya with boating and lakeside walks.' },
  { slug: 'worlds-end', name: 'World\'s End, Horton Plains', dest: 'horton-plains', lat: 6.7836, lng: 80.7895, cat: 'adventure', wiki: 'Horton Plains National Park', visit: '3–4 hours (loop)', best: 'Before 10 am, before the mist',
    desc: 'A sheer escarpment of around 870 metres at the edge of the Horton Plains plateau.' },
  { slug: 'ruwanwelisaya', name: 'Ruwanwelisaya', dest: 'anuradhapura', lat: 8.3500, lng: 80.3964, cat: 'religious', wiki: 'Ruwanwelisaya', visit: '1 hour', best: 'Dusk', dress: 'White clothing preferred; shoulders and knees covered.',
    desc: 'A vast white stupa built in the 2nd century BCE, encircled by a wall of sculpted elephants.' },
  { slug: 'gal-vihara', name: 'Gal Vihara', dest: 'polonnaruwa', lat: 7.9659, lng: 81.0066, cat: 'history', wiki: 'Gal Vihara', visit: '45 minutes', best: 'Morning', dress: 'Shoulders and knees covered.',
    desc: 'Four Buddha images carved from a single granite face in the 12th century, including a 14-metre reclining Buddha.' },
  { slug: 'yala-national-park', name: 'Yala National Park', dest: 'yala', lat: 6.3725, lng: 81.5185, cat: 'wildlife', wiki: 'Yala National Park', visit: 'Half or full day', best: 'Early morning / late afternoon', official: 'https://www.dwc.gov.lk/',
    desc: 'Scrub jungle, lagoons and rocky outcrops home to leopards, elephants, sloth bears and crocodiles.' },
  { slug: 'udawalawe-national-park', name: 'Udawalawe National Park', dest: 'udawalawe', lat: 6.4740, lng: 80.8987, cat: 'wildlife', wiki: 'Udawalawe National Park', visit: 'Half day', best: 'Early morning / late afternoon', official: 'https://www.dwc.gov.lk/',
    desc: 'Grassland around a large reservoir, famous for its resident herds of wild elephants.' },
  { slug: 'minneriya-national-park', name: 'Minneriya National Park', dest: 'sigiriya', lat: 8.0360, lng: 80.8460, cat: 'wildlife', wiki: 'Minneriya National Park', visit: 'Half day', best: 'Dry season (often July – September) for "The Gathering"', official: 'https://www.dwc.gov.lk/',
    desc: 'An ancient reservoir park where large numbers of elephants gather on the receding shores in the dry season.' },
  { slug: 'koneswaram-temple', name: 'Koneswaram Temple', dest: 'trincomalee', lat: 8.5805, lng: 81.2450, cat: 'religious', wiki: 'Koneswaram Temple', visit: '1 hour', best: 'Late afternoon', dress: 'Modest dress; shoes removed.',
    desc: 'A Hindu temple on Swami Rock, a clifftop overlooking the harbour and the Indian Ocean.' },
  { slug: 'nallur-kandaswamy-kovil', name: 'Nallur Kandaswamy Kovil', dest: 'jaffna', lat: 9.6747, lng: 80.0294, cat: 'religious', wiki: 'Nallur Kandaswamy Kovil', visit: '1 hour', best: 'Puja times', dress: 'Men remove shirts; everyone removes shoes.',
    desc: 'The most significant Hindu temple in Jaffna, with a golden gopuram and a renowned annual festival.' },
  { slug: 'adams-peak', name: 'Adam\'s Peak (Sri Pada)', dest: 'nuwara-eliya', lat: 6.8096, lng: 80.4994, cat: 'religious', wiki: 'Adam\'s Peak', visit: 'Overnight climb (5–7 hours return)', best: 'Pilgrimage season, usually December – May', dress: 'Respectful dress; bring warm clothes for the summit.',
    desc: 'A 2,243-metre sacred mountain climbed by night for sunrise and the triangular shadow it casts at dawn.' },
  { slug: 'coconut-tree-hill', name: 'Coconut Tree Hill', dest: 'mirissa', lat: 5.9437, lng: 80.4588, cat: 'beach', wiki: 'Mirissa', visit: '45 minutes', best: 'Sunset',
    desc: 'A small headland of palms leaning over the sea at the edge of Mirissa — the south coast\'s best-known view.' }
];

export const EXPERIENCES = [
  { key: 'wildlife', title: 'Wild Sri Lanka', line: 'Leopards at dawn, elephant herds at dusk.', wiki: 'Sri Lankan elephant', dests: ['yala', 'udawalawe', 'sigiriya'] },
  { key: 'mountain', title: 'Mountain Escapes', line: 'Mist, tea and air that tastes cool.', wiki: 'Ella, Sri Lanka', dests: ['ella', 'nuwara-eliya', 'haputale'] },
  { key: 'beach', title: 'Tropical Beaches', line: 'Warm water, palm shade, endless horizon.', wiki: 'Mirissa', dests: ['mirissa', 'unawatuna', 'bentota', 'trincomalee'] },
  { key: 'history', title: 'Ancient Kingdoms', line: 'Two thousand years, still standing.', wiki: 'Polonnaruwa', dests: ['sigiriya', 'anuradhapura', 'polonnaruwa'] },
  { key: 'train', title: 'Scenic Train Journeys', line: 'Open doors, slow curves, tea to the horizon.', wiki: 'Nine Arch Bridge', dests: ['kandy', 'ella', 'nuwara-eliya'] },
  { key: 'luxury', title: 'Luxury Retreats', line: 'Bawa architecture, infinity pools, silence.', wiki: 'Bentota', dests: ['bentota', 'galle'] },
  { key: 'food', title: 'Food & Culture', line: 'Hoppers, kottu and a hundred curries.', wiki: 'Sri Lankan cuisine', dests: ['colombo', 'jaffna', 'galle'] },
  { key: 'adventure', title: 'Adventure & Hiking', line: 'Peaks, point breaks and rope-free rock.', wiki: 'Adam\'s Peak', dests: ['ella', 'arugam-bay', 'horton-plains'] },
  { key: 'wellness', title: 'Wellness & Ayurveda', line: 'An ancient science of slowing down.', wiki: 'Lunuganga', dests: ['bentota', 'kandy'] },
  { key: 'romance', title: 'Romantic Escapes', line: 'Ramparts at sunset, a lantern-lit dinner.', wiki: 'Galle Lighthouse', dests: ['galle', 'mirissa', 'ella'] }
];

// Itineraries: each day is an overnight destination slug. Routes between them are computed live.
// Travel Book Sri Lanka packages carry a day-by-day `plan` (their published tours)
export const ITINERARIES = [
  { id: 'tb-3-day-sigiriya-kandy', by: 'Travel Book Sri Lanka', title: '3-Day Sigiriya, Kandy & Negombo', mood: 'Rock fortress, sacred tooth and the sea', days: ['sigiriya', 'kandy', 'negombo'],
    plan: ['Drive from Negombo to Sigiriya (3–4 h). Climb Sigiriya Rock Fortress for the frescoes and the summit view. In the evening, take a village walk and have a traditional Sri Lankan dinner.',
      'Drive to Kandy (2–3 h), stopping at Dambulla Cave Temple. Visit the Temple of the Sacred Tooth Relic and the Peradeniya Royal Botanical Gardens, then see the Kandy cultural show in the evening.',
      'Walk around Kandy Lake and climb to the Bahiravokanda Buddha statue. Drive to Negombo (3–4 h) for the beach, the sunset or a lagoon boat ride, then a seafood dinner.'] },
  { id: 'tb-5-day-cultural-nature', by: 'Travel Book Sri Lanka', title: '5-Day Cultural & Nature Tour', mood: 'Sigiriya, safaris, ancient cities and Kandy', days: ['sigiriya', 'habarana', 'polonnaruwa', 'kandy', 'negombo'],
    plan: ['Arrive at the airport and transfer to Sigiriya. Climb Sigiriya Rock Fortress and visit the museum, then an evening village walk. With a morning arrival you can stop at Pinnawala on the way.',
      'Visit Dambulla Cave Temple, then go on a Minneriya jeep safari to see the elephants. Options: a bullock-cart village tour, a lake boat ride or an Ayurvedic spa in Habarana.',
      'Visit the ancient city of Polonnaruwa: the Royal Palace, the Gal Vihara Buddhas and the Parakrama Samudraya reservoir.',
      'Drive to Kandy via a Matale spice garden and Hindu temple. Visit the Temple of the Tooth Relic and see the Kandyan dance in the evening.',
      'Drive to Negombo for the fish market, the Dutch fort and the beach, with an optional lagoon boat tour. Then transfer to the airport.'] },
  { id: 'tb-5-day-rainforest-coast', by: 'Travel Book Sri Lanka', title: '5-Day Rainforest, Safari & Coast', mood: 'Sinharaja, Udawalawe, Unawatuna and Colombo', days: ['sinharaja', 'sinharaja', 'udawalawe', 'unawatuna', 'colombo'],
    plan: ['Arrive in Colombo and transfer to Sinharaja (3–4 h). Check in at an eco-lodge, then take a short guided introductory walk in the rainforest.',
      'A full-day guided trek in Sinharaja, with endemic species, waterfalls and wildlife spotting.',
      'Transfer to Udawalawe (3–4 h) for an evening safari in Udawalawe National Park, famous for its elephants.',
      'Visit the Udawalawe Elephant Transit Home, then transfer to Unawatuna (2–3 h) for the beach and a beachfront dinner.',
      'Enjoy Unawatuna beach or the Japanese Peace Pagoda, then transfer to Colombo for Galle Face Green, Independence Square and Pettah Market before your flight.'] },
  { id: 'tb-8-day-hills-wildlife', by: 'Travel Book Sri Lanka', title: '8-Day Hills, Wildlife & South Coast', mood: 'Sigiriya, Kandy, Ella, Yala, Tangalle', days: ['sigiriya', 'sigiriya', 'kandy', 'kandy', 'ella', 'ella', 'yala', 'tangalle'],
    plan: ['Arrive in Colombo and drive to Sigiriya (4–5 h). Explore the town and have dinner.',
      'Climb Sigiriya Lion Rock, then go up Pidurangala Rock in the afternoon for the classic view.',
      'Drive to Kandy (2.5–3 h). Visit the Temple of the Sacred Tooth Relic, walk around the lake and see the cultural dance.',
      'Visit the Royal Botanical Gardens in Peradeniya, the city market and the National Museum.',
      'Take the scenic Kandy to Ella train (6–7 h). See Nine Arches Bridge at sunset.',
      'Hike Little Adam\'s Peak, then visit Ravana Falls and Ravana Cave.',
      'Drive to Yala (3–4 h) for an evening safari to look for leopards, elephants and birds.',
      'An optional morning safari, then the beaches of Tangalle and the drive back to Colombo.'] },
  { id: 'tb-10-day-island', by: 'Travel Book Sri Lanka', title: '10-Day East Coast & Hill Country', mood: 'Sigiriya, Polonnaruwa, Pasikudah, Kandy, Ella', days: ['negombo', 'sigiriya', 'polonnaruwa', 'pasikudah', 'pasikudah', 'kandy', 'ella', 'ella', 'colombo', 'colombo'],
    plan: ['Arrive and transfer to Negombo (20 min). Visit the beach and the fish market, then a seafood dinner.',
      'Drive to Sigiriya (about 4 h) and climb Sigiriya Rock Fortress.',
      'A day trip to Polonnaruwa: the Royal Palace, Gal Vihara and other ruins.',
      'Drive to Pasikudah (about 3 h) and check in at a beach resort.',
      'A full beach day of swimming, snorkelling or diving.',
      'Drive to Kandy (about 5 h). Visit the Temple of the Tooth and see the cultural show.',
      'Take the scenic Kandy to Ella train (about 6 h).',
      'Hike Little Adam\'s Peak, then visit Nine Arches Bridge and Ravana Falls.',
      'Drive to Colombo (about 6 h) for Galle Face Green, the National Museum and Gangaramaya Temple.',
      'Last-minute shopping, then transfer to the airport.'] },
  { id: '3-day-escape', title: '3-Day Sri Lanka Escape', mood: 'A taste of heritage and coast', days: ['colombo', 'galle', 'galle'] },
  { id: '5-day-cultural', title: '5-Day Cultural Adventure', mood: 'Kings, caves and sacred cities', days: ['kandy', 'sigiriya', 'sigiriya', 'anuradhapura', 'kandy'] },
  { id: '7-day-essential', title: '7-Day Essential Sri Lanka', mood: 'Rock, relic, tea and train', days: ['negombo', 'sigiriya', 'kandy', 'nuwara-eliya', 'ella', 'ella', 'mirissa'] },
  { id: '10-day-discovery', title: '10-Day Island Discovery', mood: 'The classic circuit, unhurried', days: ['negombo', 'sigiriya', 'sigiriya', 'kandy', 'nuwara-eliya', 'ella', 'ella', 'yala', 'mirissa', 'galle'] },
  { id: '14-day-complete', title: '14-Day Complete Sri Lanka', mood: 'North to south, mountain to sea', days: ['negombo', 'anuradhapura', 'sigiriya', 'sigiriya', 'trincomalee', 'kandy', 'kandy', 'nuwara-eliya', 'ella', 'ella', 'yala', 'mirissa', 'galle', 'bentota'] },
  { id: 'luxury-honeymoon', title: 'Luxury Honeymoon', mood: 'Slow mornings, private views', days: ['bentota', 'galle', 'galle', 'ella', 'ella', 'kandy', 'sigiriya'] },
  { id: 'wildlife-adventure', title: 'Wildlife Adventure', mood: 'Leopards, elephants and whales', days: ['sigiriya', 'sigiriya', 'udawalawe', 'yala', 'yala', 'mirissa', 'mirissa'] },
  { id: 'budget-backpacking', title: 'Budget Backpacking', mood: 'Trains, buses and guesthouses', days: ['colombo', 'kandy', 'ella', 'ella', 'arugam-bay', 'arugam-bay', 'arugam-bay', 'mirissa'] }
];

// Images for the opening sequence (Wikipedia lead images; see /credits)
export const HERO_SEQUENCE = [
  { wiki: 'Horton Plains National Park', caption: 'Sunrise over the hill country' },
  { wiki: 'Nine Arch Bridge', caption: 'Nine Arch Bridge, Demodara' },
  { wiki: 'Tea production in Sri Lanka', caption: 'Tea country' },
  { wiki: 'Sri Lankan elephant', caption: 'Wild tuskers of Sri Lanka' },
  { wiki: 'Mirissa', caption: 'Mirissa, south coast' },
  { wiki: 'Sigiriya', caption: 'Sigiriya Rock Fortress' }
];

export const STORIES = [
  { slug: 'ella', kicker: 'Chapter I — The hills', line: 'The train slows. Mist parts. Somewhere below, a tea picker waves.' },
  { slug: 'sigiriya', kicker: 'Chapter II — The rock', line: 'A king built his palace in the sky. Fifteen centuries later, you climb to meet it.' },
  { slug: 'kandy', kicker: 'Chapter III — The relic', line: 'Drums at dusk, jasmine on the water, a city keeping its oldest promise.' },
  { slug: 'nuwara-eliya', kicker: 'Chapter IV — The tea', line: 'Every slope a shade of green. Every cup, a story of this altitude.' },
  { slug: 'galle', kicker: 'Chapter V — The fort', line: 'Walk the ramparts as the sun goes down into the Indian Ocean.' },
  { slug: 'mirissa', kicker: 'Chapter VI — The sea', line: 'Out beyond the reef, the largest animal on Earth surfaces to breathe.' }
];

// Map categories → Overpass tags for live points of interest
export const POI_LAYERS = {
  hotel: { label: 'Hotels', q: 'nwr["tourism"~"^(hotel|guest_house|hostel|motel|apartment|chalet|camp_site)$"]', color: '#163B6D' },
  restaurant: { label: 'Restaurants', q: 'nwr["amenity"~"^(restaurant|cafe)$"]', color: '#c2410c' },
  waterfall: { label: 'Waterfalls', q: 'nwr["waterway"="waterfall"]', color: '#0e7490' },
  station: { label: 'Railway stations', q: 'node["railway"="station"]', color: '#334155' },
  fuel: { label: 'Fuel', q: 'nwr["amenity"="fuel"]', color: '#a16207' }
};

export const CATEGORY_META = {
  beach: { label: 'Beaches', color: '#0891b2' }, mountain: { label: 'Mountains', color: '#173E35' }, wildlife: { label: 'Wildlife', color: '#65a30d' },
  history: { label: 'Historical sites', color: '#b45309' }, religious: { label: 'Religious sites', color: '#7c3aed' }, adventure: { label: 'Adventure', color: '#dc2626' },
  culture: { label: 'Culture', color: '#be185d' }, city: { label: 'Cities', color: '#101820' }, tea: { label: 'Tea country', color: '#15803d' },
  train: { label: 'Scenic rail', color: '#475569' }, food: { label: 'Food', color: '#ea580c' }, nature: { label: 'Nature', color: '#16a34a' },
  luxury: { label: 'Luxury', color: '#163B6D' }, waterfall: { label: 'Waterfalls', color: '#0e7490' }
};

// Indicative cost model. These are ESTIMATES (LKR per km plus base) for orientation only and are
// labelled as such in the UI; travellers must confirm prices with the operator.
export const TRANSPORT = [
  { key: 'car', label: 'Private car with driver', profile: 'driving', speedFactor: 1, capacity: '1–3', comfort: 4, luggage: 'Good', perKm: 110, base: 0, who: 'Couples & small families wanting flexibility' },
  { key: 'luxury', label: 'Luxury car', profile: 'driving', speedFactor: 1, capacity: '1–3', comfort: 5, luggage: 'Good', perKm: 220, base: 0, who: 'Honeymooners & premium travellers' },
  { key: 'taxi', label: 'Taxi / ride-hailing', profile: 'driving', speedFactor: 1, capacity: '1–3', comfort: 3, luggage: 'Moderate', perKm: 120, base: 0, who: 'City hops and airport transfers' },
  { key: 'tuktuk', label: 'Tuk-tuk', profile: 'driving', speedFactor: 1.45, capacity: '1–2', comfort: 2, luggage: 'Limited', perKm: 120, base: 0, maxKm: 60, who: 'Short local trips and adventurers' },
  { key: 'van', label: 'Passenger van', profile: 'driving', speedFactor: 1.1, capacity: '4–8', comfort: 4, luggage: 'Excellent', perKm: 150, base: 0, who: 'Families & groups' },
  { key: 'minibus', label: 'Minibus (coaster)', profile: 'driving', speedFactor: 1.2, capacity: '9–25', comfort: 3, luggage: 'Excellent', perKm: 230, base: 0, who: 'Large groups & tours' },
  { key: 'bus', label: 'Public bus', profile: 'driving', speedFactor: 1.5, capacity: 'Shared', comfort: 2, luggage: 'Limited', perKm: 3, base: 40, perPerson: true, who: 'Budget travellers' },
  { key: 'moto', label: 'Motorcycle / scooter rental', profile: 'driving', speedFactor: 1.15, capacity: '1–2', comfort: 2, luggage: 'Minimal', perKm: 0, base: 0, who: 'Experienced riders with a valid licence' },
  { key: 'bike', label: 'Bicycle', profile: 'bike', speedFactor: 1, capacity: '1', comfort: 2, luggage: 'Minimal', perKm: 0, base: 0, maxKm: 120, who: 'Active travellers, short distances' },
  { key: 'walk', label: 'Walking', profile: 'foot', speedFactor: 1, capacity: '—', comfort: 2, luggage: 'Minimal', perKm: 0, base: 0, maxKm: 25, who: 'Town centres and short hops' }
];

// Curated scenic waypoints (only used for the "Scenic route" option; the route is still road-routed live)
export const SCENIC_WAYPOINTS = [
  { name: 'Hill-country tea road via Nuwara Eliya', lat: 6.9497, lng: 80.7891 },
  { name: 'Ella Gap & Ravana Falls road', lat: 6.8411, lng: 81.0540 },
  { name: 'Southern coastal road via Mirissa', lat: 5.9483, lng: 80.4716 },
  { name: 'Haputale ridge', lat: 6.7682, lng: 80.9580 },
  { name: 'Kandy lake & Peradeniya', lat: 7.2906, lng: 80.6337 },
  { name: 'Coastal road via Hikkaduwa', lat: 6.1395, lng: 80.1063 }
];

export const EMERGENCY = [
  ['Police emergency', '119'], ['Ambulance (Suwa Seriya)', '1990'], ['Fire & rescue', '110'], ['Tourist hotline (SLTDA)', '1912']
];
