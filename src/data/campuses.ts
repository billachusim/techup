export type CampusZone =
  | "South-East"
  | "South-South"
  | "South-West"
  | "North-Central"
  | "North-East"
  | "North-West";

export interface Campus {
  id: string;
  name: string;
  city: string;
  state: string;
  zone: CampusZone;
  address: string;
  lat: number;
  lng: number;
  isHeadquarters?: boolean;
  /** Google Business Profile place ID; drives the Maps link, review link and schema hasMap */
  googlePlaceId?: string;
  /** Campus-level social profiles used as schema.org sameAs */
  profiles?: string[];
  /** URL slug used at /locations/:slug */
  slug: string;
  /** This centre's physical-class WhatsApp group invite link (falls back to the community). */
  whatsappGroupUrl?: string;
  /** Short venue label used in copy and metadata */
  shortVenue: string;
  /** One-line card blurb */
  tagline: string;
  /** 2-3 sentence, city-specific opening paragraph */
  intro: string;
  /** Local sectors our graduates work in from this city */
  sectors: string[];
  /** Institutions we commonly receive SIWES / IT students from */
  nearbyInstitutions: string[];
}

const CAMPUS_LIST: Campus[] = [
  {
    id: "hq-nnewi", slug: "nnewi", shortVenue: "the Technology Incubation Centre, Nnewi", tagline: "Headquarters and South-East zonal base — full-time labs, mentors and exam venue.", intro: "Nnewi is where Tech Faculty began, and our headquarters sits inside the Technology Incubation Centre that also serves as the South-East zonal headquarters of the Technology Incubation Centre network. Nnewi's manufacturing and auto-parts economy gives our students something rare: local businesses that need automation, dashboards and online storefronts immediately. Every department runs here in person, alongside teen holiday bootcamps, SIWES placements and the community meetups that draw builders from across Anambra State.", sectors: ["manufacturing and auto-parts", "trading and distribution", "logistics", "healthcare"], nearbyInstitutions: ["Nnamdi Azikiwe University", "Chukwuemeka Odumegwu Ojukwu University", "Federal Polytechnic Oko", "Nnewi campus institutions"],
    name: "Nnewi Tech Faculty (Tech Hub)",
    city: "Nnewi",
    state: "Anambra",
    zone: "South-East",
    address:
      "Technology Incubation Center, Onitsha-Okigwe Expressway, by Area Command, Umudim, Nnewi, Anambra State",
    lat: 6.0089671,
    lng: 6.9086291,
    googlePlaceId: "ChIJ5ZxSzmi9QxAR23OzR7YbAkM",
    isHeadquarters: true,
    profiles: [
      "https://x.com/NnewiTech",
      "https://www.facebook.com/NnewiTech",
      "https://www.instagram.com/nnewitech/",
    ],
  },
  { id: "awka", slug: "awka", shortVenue: "our Amawbia Junction centre in Awka", tagline: "Anambra State capital campus serving students, civil servants and businesses.", intro: "Awka is Anambra's administrative and student capital, and Awka Tech Faculty at Sea Shelters Plaza, Amawbia Junction is built for exactly that mix: civil servants digitising their work, undergraduates building skills alongside their degrees, and businesses moving their sales online. The free foundation bootcamp, data analytics, web development and digital marketing are the busiest tracks here, with SIWES placements every session.", sectors: ["public sector and civil service", "education", "trading and commerce", "hospitality"], nearbyInstitutions: ["Nnamdi Azikiwe University", "Anambra State Polytechnic Mgbakwu", "Federal College of Education Technical Umunze", "Paul University Awka"], name: "Awka Tech Faculty", city: "Awka", state: "Anambra", zone: "South-East", address: "Sea Shelters Plaza, Amawbia Junction, Opposite MRS Filling Station, Amawbia, Awka, Anambra State", lat: 6.2077793, lng: 7.0424156, googlePlaceId: "ChIJEZ8m9e-DQxARH6eW0b07qBE" },
  { id: "onitsha", slug: "onitsha", shortVenue: "our Awada centre in Onitsha", tagline: "Standalone Awada centre serving Nigeria's largest commercial hub.", intro: "Our Onitsha centre is a standalone Tech Faculty facility at Anene Close, off Ezeiweka Road, Awada — not inside a Technology Incubation Centre. It exists because Onitsha's traders and distributors are digitising faster than anywhere else in the South-East: WhatsApp storefronts, inventory dashboards and AI customer agents are everyday requests here. Classes run for beginners through to full-stack engineers, with weekend cohorts built around market schedules.", sectors: ["wholesale trading", "distribution and haulage", "pharmaceuticals", "retail e-commerce"], nearbyInstitutions: ["Nnamdi Azikiwe University", "Federal Polytechnic Oko", "Anambra State Polytechnic", "Tansian University"], name: "Awada Tech Faculty", city: "Onitsha", state: "Anambra", zone: "South-East", address: "No 8 Anene Close, Off Ezeiweka Road, Awada-Obosi, Onitsha, Anambra State", lat: 6.1244349, lng: 6.800582, googlePlaceId: "ChIJjWFkZ6uTQxARuZW7yK83U-A" },
  { id: "owerri", slug: "owerri", shortVenue: "the Technology Incubation Centre, Owerri", tagline: "Imo State campus with a strong student and youth pipeline.", intro: "Owerri has one of the densest student populations in the South-East, and our campus inside the Technology Incubation Centre, Owerri is built around that: heavy SIWES intake, evening cohorts for undergraduates, and remote-work coaching for graduates targeting dollar-paying AI and engineering contracts. Design and digital marketing are especially strong here, driven by Owerri's hospitality and creative economy.", sectors: ["hospitality and events", "creative and media", "education", "retail"], nearbyInstitutions: ["Federal University of Technology Owerri", "Imo State University", "Alvan Ikoku Federal University of Education", "Federal Polytechnic Nekede"], name: "Owerri Tech Faculty", city: "Owerri", state: "Imo", zone: "South-East", address: "Technology Incubation Centre, Naze Industrial Cluster, Off Nekede Road, Owerri, Imo State", lat: 5.4208739, lng: 7.0760842 },
  { id: "aba", slug: "aba", shortVenue: "the Technology Incubation Centre, Aba", tagline: "Aba campus serving Nigeria's manufacturing and garment capital.", intro: "Aba makes things, and it sells them nationwide. Our campus inside the Technology Incubation Centre, Aba focuses on what that economy actually needs: e-commerce storefronts, product photography and design, WhatsApp AI agents for order handling, and dashboards for production and stock. Teen holiday bootcamps run every break, and SIWES students from Abia institutions are placed each session.", sectors: ["garment and shoe manufacturing", "light industry", "e-commerce", "logistics"], nearbyInstitutions: ["Abia State University", "Abia State Polytechnic", "Michael Okpara University of Agriculture", "Gregory University"], name: "Aba Tech Faculty", city: "Aba", state: "Abia", zone: "South-East", address: "Technology Incubation Centre, Industrial Road, Aba, Abia State", lat: 5.1215877, lng: 7.3732655 },
  { id: "enugu", slug: "enugu", shortVenue: "the Technology Incubation Centre, Enugu", tagline: "Enugu campus with strong public-sector and startup demand.", intro: "Enugu is the administrative heart of the South-East, and demand here splits between government digitisation and a growing startup scene. Our campus inside the Technology Incubation Centre, Enugu runs the full department list, with particular depth in data analytics and cybersecurity — the two skills Enugu's agencies, hospitals and fintech teams keep hiring for. Community meetups and hackathons run through the year.", sectors: ["public sector and MDAs", "healthcare", "fintech and startups", "education"], nearbyInstitutions: ["University of Nigeria Enugu Campus", "Enugu State University of Science and Technology", "Institute of Management and Technology Enugu", "Caritas University"], name: "Enugu Tech Faculty", city: "Enugu", state: "Enugu", zone: "South-East", address: "Technology Incubation Centre, IMT Industrial Development Centre, Enugu, Enugu State", lat: 6.4482701, lng: 7.5138947 },
  { id: "abakaliki", slug: "abakaliki", shortVenue: "the Technology Incubation Centre, Abakaliki", tagline: "Ebonyi State campus with an agritech and data focus.", intro: "Abakaliki's economy runs on agriculture and state administration, so our campus inside the Technology Incubation Centre, Abakaliki leans into agritech data, record digitisation and practical AI literacy for civil servants and traders. The free foundation bootcamp is the busiest programme here, and it feeds directly into our data analytics and web development tracks.", sectors: ["agriculture and agro-processing", "public sector", "trading", "education"], nearbyInstitutions: ["Ebonyi State University", "Alex Ekwueme Federal University Ndufu-Alike", "Akanu Ibiam Federal Polytechnic Unwana", "Ebonyi State College of Education"], name: "Abakaliki Tech Faculty", city: "Abakaliki", state: "Ebonyi", zone: "South-East", address: "Technology Incubation Centre (Abakaliki extension), Ebonyi State University Old Site, Abakaliki, Ebonyi State", lat: 6.3230608, lng: 8.1120116 },
  { id: "abuja", slug: "abuja", shortVenue: "the National Board for Technology Incubation headquarters in Maitama", tagline: "Federal Capital Territory presence at the NBTI national headquarters.", intro: "In the Federal Capital Territory we operate from the National Board for Technology Incubation headquarters at 10 Zambezi Crescent, WAEC Building Complex, Maitama. Abuja's demand is institutional: agencies, development partners and consulting firms hiring for data, cybersecurity, compliance and AI capability. Cohorts here skew toward working professionals, with evening and weekend schedules and heavy emphasis on certification.", sectors: ["federal agencies and MDAs", "development and NGO sector", "consulting", "fintech"], nearbyInstitutions: ["University of Abuja", "Nile University of Nigeria", "Baze University", "Federal Capital Territory College of Education Zuba"], name: "Abuja Tech Faculty (NBTI Headquarters, Maitama)", city: "Abuja", state: "Federal Capital Territory", zone: "North-Central", address: "10 Zambezi Crescent, WAEC Building Complex, Maitama, Federal Capital Territory", lat: 9.0782014, lng: 7.4910143 },
  { id: "lagos", slug: "lagos", shortVenue: "the Technology Incubation Centre, Lagos", tagline: "Lagos campus connected to Nigeria's largest tech job market.", intro: "Lagos is where most Nigerian tech hiring happens, and our Lagos presence inside the Technology Incubation Centre is tuned for that reality: portfolio-first teaching, interview preparation, and direct routing into the roles on our jobs board. Engineering, data and product design cohorts are the largest here, and many students combine study with contract work while they train.", sectors: ["fintech and banking", "technology and startups", "media and entertainment", "logistics"], nearbyInstitutions: ["University of Lagos", "Lagos State University", "Yaba College of Technology", "Federal College of Education Technical Akoka"], name: "Lagos Tech Faculty", city: "Lagos", state: "Lagos", zone: "South-West", address: "Technology Incubation Centre, No. 1 Oba Ogunji Road, Pen Cinema, Agege, Lagos State", lat: 6.5244, lng: 3.3792 },
  { id: "ibadan", slug: "ibadan", shortVenue: "the Technology Incubation Centre, Ibadan", tagline: "Oyo State campus with deep university and research links.", intro: "Ibadan has more students and research institutions than almost any Nigerian city, and our campus inside the Technology Incubation Centre, Ibadan is built around that pipeline: SIWES cohorts, undergraduate evening classes, and research-adjacent machine learning projects. Data analytics and AI are the strongest departments here, with design and marketing close behind.", sectors: ["education and research", "agriculture and agribusiness", "health", "public sector"], nearbyInstitutions: ["University of Ibadan", "Ladoke Akintola University of Technology", "The Polytechnic Ibadan", "Federal College of Education Special Oyo"], name: "Ibadan Tech Faculty", city: "Ibadan", state: "Oyo", zone: "South-West", address: "Technology Incubation Centre, Opposite Trade Fair Complex, Sango-UI Road, Expoyo, Sango, Ibadan, Oyo State", lat: 7.4263476, lng: 3.9010327 },
  { id: "ph", slug: "port-harcourt", shortVenue: "the Technology Incubation Centre, Port Harcourt", tagline: "Rivers State campus serving the energy and industrial corridor.", intro: "Port Harcourt's oil, gas and servicing companies are automating operations and reporting, which makes data analytics, cloud and cybersecurity our most requested programmes here. Our campus inside the Technology Incubation Centre, Port Harcourt runs professional evening cohorts alongside full-time student tracks, and we place SIWES students with a strong industrial focus.", sectors: ["oil, gas and energy services", "marine and logistics", "engineering", "banking"], nearbyInstitutions: ["University of Port Harcourt", "Rivers State University", "Captain Elechi Amadi Polytechnic", "Federal College of Education Technical Omoku"], name: "Port Harcourt Tech Faculty", city: "Port Harcourt", state: "Rivers", zone: "South-South", address: "Technology Incubation Centre, Feedmill Complex, ADP Road, Rumuodomaya, Obio-Akpor, Port Harcourt, Rivers State", lat: 4.7555368, lng: 7.0081828 },
  { id: "benin", slug: "benin-city", shortVenue: "the Technology Incubation Centre, Benin City", tagline: "Edo State campus with a strong remote-work and creative focus.", intro: "Benin City has one of Nigeria's most determined remote-work cultures, and our campus inside the Technology Incubation Centre, Benin City leans into it: dollar-earning AI evaluation work, freelance web development and design, and the English-writing discipline those platforms screen for. Teen holiday bootcamps and the free foundation programme fill quickly here every session.", sectors: ["remote and freelance work", "creative and crafts", "trading", "education"], nearbyInstitutions: ["University of Benin", "Ambrose Alli University", "Auchi Polytechnic", "Benson Idahosa University"], name: "Benin City Tech Faculty", city: "Benin City", state: "Edo", zone: "South-South", address: "Technology Incubation Centre, 188 Sapele Road, Benin City, Edo State", lat: 6.2987312, lng: 5.6322245 },
  { id: "kaduna", slug: "kaduna", shortVenue: "the Technology Incubation Centre, Kaduna", tagline: "Kaduna campus serving the North-West's industrial and academic base.", intro: "Kaduna combines manufacturing, military and academic institutions with a fast-growing youth tech scene. Our campus inside the Technology Incubation Centre, Kaduna runs the full department list in English with practical, lab-based delivery, and cybersecurity and data analytics draw the largest professional cohorts. SIWES intake from Kaduna's polytechnics and universities runs every session.", sectors: ["manufacturing and textiles", "public sector and security", "agriculture", "education"], nearbyInstitutions: ["Ahmadu Bello University Zaria", "Kaduna State University", "Kaduna Polytechnic", "Nuhu Bamalli Polytechnic"], name: "Kaduna Tech Faculty", city: "Kaduna", state: "Kaduna", zone: "North-West", address: "Technology Incubation Centre, Km 7 Kaduna-Zaria Expressway, Opposite B&S Filling Station, Rigachikun, Kaduna State", lat: 10.5222, lng: 7.4383 },
  { id: "kano", slug: "kano", shortVenue: "the Technology Incubation Centre, Kano", tagline: "Kano campus built around commerce, agriculture and youth training.", intro: "Kano is northern Nigeria's commercial centre, and the fastest wins here come from digitising trade: online storefronts, inventory dashboards and AI customer handling on WhatsApp. Our campus inside the Technology Incubation Centre, Kano runs large free foundation cohorts, teen holiday bootcamps, and progression into web development, data analytics and AI.", sectors: ["commerce and trading", "agro-processing", "textiles and light industry", "public sector"], nearbyInstitutions: ["Bayero University Kano", "Kano University of Science and Technology Wudil", "Kano State Polytechnic", "Federal College of Education Kano"], name: "Kano Tech Faculty", city: "Kano", state: "Kano", zone: "North-West", address: "Technology Incubation Centre, TIC Complex, Farm Centre, Kano, Kano State", lat: 11.9729226, lng: 8.5533278 },
  { id: "jos", slug: "jos", shortVenue: "the Technology Incubation Centre, Jos", tagline: "Plateau State campus with a strong software and creative community.", intro: "Jos has a long software and creative tradition, and our campus inside the Technology Incubation Centre, Jos builds on it: web and mobile engineering, product design, and AI tooling for the city's growing remote workforce. Cohorts are project-heavy, and community meetups here consistently draw developers from across the North-Central zone.", sectors: ["software and remote work", "creative and media", "mining and solid minerals", "education"], nearbyInstitutions: ["University of Jos", "Plateau State University Bokkos", "Plateau State Polytechnic Barkin Ladi", "Federal College of Education Pankshin"], name: "Jos Tech Faculty", city: "Jos", state: "Plateau", zone: "North-Central", address: "Technology Incubation Centre, Former NALDA Office, Agwa Debba, Bukuru Expressway, Bukuru, Jos, Plateau State", lat: 9.8965273, lng: 8.8583309 },
  { id: "bauchi", slug: "bauchi", shortVenue: "the Technology Incubation Centre, Bauchi", tagline: "North-East campus focused on digital literacy and first tech jobs.", intro: "In Bauchi our priority is access. Our campus inside the Technology Incubation Centre, Bauchi runs large free foundation and AI-literacy cohorts, then progresses students into web development, data analytics and design — the tracks that produce a first income fastest in the North-East. SIWES and teen holiday programmes run alongside, with supervised project work.", sectors: ["public sector", "agriculture", "education", "trading"], nearbyInstitutions: ["Abubakar Tafawa Balewa University", "Bauchi State University Gadau", "Federal Polytechnic Bauchi", "Aminu Saleh College of Education Azare"], name: "Bauchi Tech Faculty", city: "Bauchi", state: "Bauchi", zone: "North-East", address: "Technology Incubation Centre, Area Engineers Office, Bayin Garri, Bauchi, Bauchi State", lat: 10.3059926, lng: 9.8403301 },
  { id: "makurdi", slug: "makurdi", shortVenue: "the Technology Incubation Centre, Makurdi", tagline: "Benue State campus with an agritech and data emphasis.", intro: "Benue is Nigeria's food basket, and the data problems here are real: yield tracking, market pricing, storage and distribution. Our campus inside the Technology Incubation Centre, Makurdi teaches analytics and AI against exactly those problems, alongside web development for the state's traders and cooperatives, plus a busy SIWES intake from Benue institutions.", sectors: ["agriculture and agro-processing", "cooperatives and trading", "public sector", "education"], nearbyInstitutions: ["Joseph Sarwuan Tarka University Makurdi", "Benue State University", "Benue State Polytechnic Ugbokolo", "Federal College of Education Katsina-Ala"], name: "Makurdi Tech Faculty", city: "Makurdi", state: "Benue", zone: "North-Central", address: "Technology Incubation Centre, c/o Ministry of Science and Technology, Opposite Benue Hotel, Old GRA, Makurdi, Benue State", lat: 7.7321516, lng: 8.539144 },
  { id: "uyo", slug: "uyo", shortVenue: "the Technology Incubation Centre, Uyo", tagline: "Akwa Ibom campus with strong graduate and remote-work demand.", intro: "Uyo produces more graduates than its local job market absorbs, which is why remote work dominates demand at our campus inside the Technology Incubation Centre, Uyo. We focus on portfolio-driven web development, data analytics and AI evaluation work that pays in dollars, with English-writing and interview coaching built into every cohort.", sectors: ["remote and freelance work", "oil and gas services", "hospitality", "public sector"], nearbyInstitutions: ["University of Uyo", "Akwa Ibom State University", "Akwa Ibom State Polytechnic", "Ritman University"], name: "Uyo Tech Faculty", city: "Uyo", state: "Akwa Ibom", zone: "South-South", address: "Technology Incubation Centre, 95 Aka Nung Udoe Road, in front of Nung Oku Park, Uyo, Akwa Ibom State", lat: 4.9897366, lng: 7.9220311 },
  { id: "calabar", slug: "calabar", shortVenue: "the Technology Incubation Centre, Calabar", tagline: "Cross River campus with tourism, creative and remote-work focus.", intro: "Calabar's tourism and creative economy makes design, content production and digital marketing our busiest programmes, while the city's strong internet culture supports remote engineering work. Our campus inside the Technology Incubation Centre, Calabar runs full-time and evening cohorts, with teen holiday bootcamps every school break.", sectors: ["tourism and hospitality", "creative and media", "remote work", "public sector"], nearbyInstitutions: ["University of Calabar", "Cross River University of Technology", "Federal College of Education Obudu", "Cross River State College of Health Technology"], name: "Calabar Tech Faculty", city: "Calabar", state: "Cross River", zone: "South-South", address: "Technology Incubation Centre, Industrial Layout, No. 4 Off Harbour/EPZ Road, Calabar, Cross River State", lat: 4.9757165, lng: 8.3417006 },
  { id: "sokoto", slug: "sokoto", shortVenue: "the Technology Incubation Centre, Sokoto", tagline: "North-West campus prioritising access, literacy and first skills.", intro: "Sokoto's tech pipeline is early-stage, and that is exactly where we are useful. Our campus inside the Technology Incubation Centre, Sokoto concentrates on free foundation training, AI literacy and design — skills that convert quickly into income — before progressing students into web development and data analytics. Teen and SIWES programmes run each session.", sectors: ["public sector", "agriculture and livestock", "trading", "education"], nearbyInstitutions: ["Usmanu Danfodiyo University", "Sokoto State University", "Umaru Ali Shinkafi Polytechnic", "Shehu Shagari College of Education"], name: "Sokoto Tech Faculty", city: "Sokoto", state: "Sokoto", zone: "North-West", address: "Technology Incubation Centre, Garba Mohammed Road, Near NTA, Runjin Sambo Industrial Layout, Sokoto, Sokoto State", lat: 13.0684153, lng: 5.2181211 },
  { id: "ilorin", slug: "ilorin", shortVenue: "the Technology Incubation Centre, Ilorin", tagline: "Kwara State campus bridging the North-Central and South-West.", intro: "Ilorin sits between two regions and draws students from both. Our campus inside the Technology Incubation Centre, Ilorin runs strong web development and data analytics cohorts, with a heavy SIWES intake from Kwara's universities and polytechnics. Cybersecurity is growing quickly here as the state's institutions formalise data protection practice.", sectors: ["education", "public sector", "agro-processing", "trading"], nearbyInstitutions: ["University of Ilorin", "Kwara State University", "Kwara State Polytechnic", "Federal Polytechnic Offa"], name: "Ilorin Tech Faculty", city: "Ilorin", state: "Kwara", zone: "North-Central", address: "Technology Incubation Centre, GSS Roundabout, Old Jebba Road, Ilorin, Kwara State", lat: 8.5373356, lng: 4.5443923 },
  { id: "akure", slug: "akure", shortVenue: "the Technology Incubation Centre, Akure", tagline: "Ondo State campus with an engineering and robotics leaning.", intro: "Akure's engineering culture shows in what students ask for: robotics, embedded systems and hardware-adjacent projects alongside the software tracks. Our campus inside the Technology Incubation Centre, Akure runs Robotics & IoT with lab components, plus the full software, data and design departments, and takes SIWES students from Ondo institutions each session.", sectors: ["engineering and manufacturing", "agriculture", "education", "public sector"], nearbyInstitutions: ["Federal University of Technology Akure", "Adekunle Ajasin University", "Rufus Giwa Polytechnic", "Federal College of Agriculture Akure"], name: "Akure Tech Faculty", city: "Akure", state: "Ondo", zone: "South-West", address: "Technology Incubation Centre, Ondo State Industrial Park, Ilesha/Owo Expressway, Akure, Ondo State", lat: 7.2815805, lng: 5.1879159 },
];

/** Centre WhatsApp groups for physical students (Bill/GM, 1 Dec 2026). A physical student joins
 * the community, then their centre group, then their department group. Centres not listed fall
 * back to the main community. */
const CENTRE_WHATSAPP_GROUPS: Record<string, string> = {
  nnewi: "https://chat.whatsapp.com/BcjPQ3j7TyI6Zb2jdSWvNV",
  onitsha: "https://chat.whatsapp.com/G2MukrO2BhQLfAp7B0To26",
  awka: "https://chat.whatsapp.com/IEv3edEWgsd5aLLSrx7WN1",
  owerri: "https://chat.whatsapp.com/EusfFT7J9Nh9i7qL84slNh",
  enugu: "https://chat.whatsapp.com/L6DDxqRbb4E02Y4rFQntvc",
  abuja: "https://chat.whatsapp.com/ER778iEOv7B3Hs1i9Fiqot",
  lagos: "https://chat.whatsapp.com/IOyOmdX4V3xBYmnxgO2Vqf",
  ibadan: "https://chat.whatsapp.com/HIsl7aEJdD62C381a9QcBG",
  kano: "https://chat.whatsapp.com/KoHXcoaD0RT1R1raMooEzI",
  uyo: "https://chat.whatsapp.com/GHBMOl5xzm82k757J9tv7v",
  "port-harcourt": "https://chat.whatsapp.com/BCGyXExdTMpL0QdkgJMvMq",
};

export const campuses: Campus[] = CAMPUS_LIST.map((c) => ({
  ...c,
  whatsappGroupUrl: c.whatsappGroupUrl ?? CENTRE_WHATSAPP_GROUPS[c.slug],
}));

export const zones: CampusZone[] = [
  "South-East",
  "South-South",
  "South-West",
  "North-Central",
  "North-East",
  "North-West",
];

export function getCampusBySlug(slug: string): Campus | undefined {
  return campuses.find((c) => c.slug === slug);
}

/** Phone number shown on every campus Google Business Profile */
export const CAMPUS_PHONE = "+234-806-859-7140";

export function directionsUrl(c: Campus) {
  const destination = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${c.address}, Nigeria`,
  )}`;
  return c.googlePlaceId ? `${destination}&destination_place_id=${c.googlePlaceId}` : destination;
}

export function googleMapsUrl(c: Campus) {
  return c.googlePlaceId ? `https://www.google.com/maps/place/?q=place_id:${c.googlePlaceId}` : undefined;
}

export function googleReviewUrl(c: Campus) {
  return c.googlePlaceId
    ? `https://search.google.com/local/writereview?placeid=${c.googlePlaceId}`
    : undefined;
}