export const PROPERTY_STATUS_OPTIONS = [
  'For Sale',
  'For Rent',
  'Active',
  'New Arrival',
  'Under Offer',
  'Pending',
  'Sold Out',
  'Sold',
] as const;

export type PropertyStatus = (typeof PROPERTY_STATUS_OPTIONS)[number];

export function isSoldPropertyStatus(category: string): boolean {
  return category === 'Sold Out' || category === 'Sold';
}

export function getPropertyStatusClass(category: string): string {
  if (category === 'Sold Out' || category === 'Sold') return 'status-sold-out';
  if (category === 'Under Offer' || category === 'Pending') return 'status-pending';
  if (category === 'For Rent') return 'status-rent';
  return '';
}

export interface PropertyVideo {
  id: string;
  url: string;
  title: string;
  kind?: 'upload' | 'external';
}

export interface PropertyFloorPlan {
  id: string;
  url: string;
  title: string;
}

export interface VelorasProperty {
  id: string;
  slug: string;
  title: string;
  price: string;
  numericPrice: number;
  category: PropertyStatus;
  beds: string;
  baths: string;
  sqft: string;
  image: string;
  gallery?: string[];
  videos?: PropertyVideo[];
  floorPlans?: PropertyFloorPlan[];
  location: string;
  description: string;
  mlsNumber?: string;
  lat?: number;
  lng?: number;
}

export interface VelorasDevelopment {
  id: string;
  name: string;
  subtitle: string;
  image: string;
}

export interface VelorasLocation {
  id: string;
  name: string;
  listings: string;
  image: string;
}

export interface VelorasResultMarker {
  id: string;
  className: string;
  name: string;
  icon: string;
}

export interface VelorasResultCard {
  id: string;
  title: string;
  value: string;
}

export interface VelorasTestimonial {
  id: string;
  title: string;
  content: string;
  author: string;
  designation: string;
  authorImage: string;
  brandLogo: string;
}

export const VELORAS_ICONS = {
  siteLogo: '/assets/veloras/icons/icon-013-93e3dadf13.svg',
  navButtonArrow: '/assets/veloras/icons/icon-014-052ed7bcfa.svg',
  menuTrigger: '/assets/veloras/icons/icon-015-f61fb83c4c.svg',
  cart: '/assets/veloras/icons/icon-016-666e1896b5.svg',
  heroArrow: '/assets/veloras/icons/icon-017-50e4a6d4e7.svg',
  star: '/assets/veloras/icons/icon-018-ed20a232f1.svg',
  brandLogoCenter: '/assets/veloras/icons/icon-019-5c766117a2.svg',
  bed: '/assets/veloras/icons/icon-020-ea27d8f1c4.svg',
  bath: '/assets/veloras/icons/icon-021-e1235ade95.svg',
  area: '/assets/veloras/icons/icon-022-69c245b42c.svg',
  buttonArrowBlue: '/assets/veloras/icons/icon-023-fdf870cdbd.svg',
  aboutPlay: '/assets/veloras/icons/icon-024-741bdee286.svg',
  locationArrow: '/assets/veloras/icons/icon-025-6515f21dcf.svg',
  locationArrowHover: '/assets/veloras/icons/icon-026-fa72b77a42.svg',
  resultCardIcon: '/assets/veloras/icons/icon-031-e624536ef3.svg',
  tourPause: '/assets/veloras/icons/icon-032-e6d55bd608.svg',
  tourPlay: '/assets/veloras/icons/icon-033-cbc71d7a22.svg',
  featuredOn1: '/assets/veloras/icons/icon-034-06cb195b11.svg',
  featuredOn2: '/assets/veloras/icons/icon-035-1228f19fc9.svg',
  featuredOn3: '/assets/veloras/icons/icon-036-a9cbf6b080.svg',
  footerLogo: '/assets/veloras/icons/icon-039-964b61cde2.svg',
  search: '/assets/veloras/icons/icon-search.svg',
  calendarClock: '/assets/veloras/icons/icon-calendar-clock.svg',
};

export const VELORAS_IMAGES = {
  dropdownPreview: '/assets/veloras/images/img-009-fd74763ffc.webp',
  brandAvatar1: '/assets/veloras/images/img-010-b3d909b5bb.png',
  brandAvatar2: '/assets/veloras/images/img-011-caf8e3ae74.png',
  brandAvatar3: '/assets/veloras/images/img-012-5ae63e6cbc.png',
  brandLogoSide: '/assets/veloras/images/img-013-064966f12c.webp',
  aboutVideoThumb: '/assets/veloras/images/img-023-57988e4042.webp',
  resultMap: '/assets/veloras/images/img-043-cc48fb1763.webp',
  virtualTourPoster: '/assets/veloras/images/img-045-2074195a65.webp',
  virtualTourVideo: '/assets/veloras/media/living-room-comp.mp4',
  agentSofia: '/assets/aistudio/michael-guertin-6sYpkD6ifu0-unsplash_6b10c1e6.jpg',
  notFoundImage: '/assets/veloras/images/veloras-404-1.png',
  propertyGalleryDefaults: [
    '/assets/veloras/images/prop-gallery-1.webp',
    '/assets/veloras/images/prop-gallery-2.webp',
    '/assets/veloras/images/prop-gallery-3.webp',
    '/assets/veloras/images/prop-gallery-4.webp',
  ],
};

export const FEATURED_PROPERTIES: VelorasProperty[] = [
  {
    id: 'prop-1',
    slug: 'villa-in-mapie-drive-45-san-francisco',
    title: 'Villa in Mapie Drive 45, San Francisco',
    price: '$5,200,000',
    numericPrice: 5200000,
    category: 'For Sale',
    beds: '4 Beds',
    baths: '8 Full Baths',
    sqft: '7,2940 sq.ft',
    image: '/assets/veloras/images/img-014-c294fb7feb.webp',
    location: 'San Francisco, California',
    description:
      'Architectural villa set along Maple Drive featuring panoramic bay vistas, floor-to-ceiling glass living volumes, private manicured courtyard, and custom limestone finishes throughout.',
  },
  {
    id: 'prop-2',
    slug: 'penthouse-in-miami-oceanview-blvd-23',
    title: 'Penthouse in Miami, Oceanview Blvd 23',
    price: '$3,450,000',
    numericPrice: 3450000,
    category: 'New Arrival',
    beds: '3 Beds',
    baths: '4 Full Baths',
    sqft: '8,820 sq.ft',
    image: '/assets/veloras/images/img-015-7abda3de36.webp',
    location: 'Miami, Florida',
    description:
      'Full-floor oceanfront sky residence with wraparound sunset terraces, direct private elevator foyer, chef-grade marble kitchen, and unobstructed Atlantic coastline views.',
  },
  {
    id: 'prop-3',
    slug: 'cottage-in-seattle-pine-street-12-seattle',
    title: 'Cottage in Seattle, Pine Street 12, Seattle',
    price: '$3,750,000',
    numericPrice: 3750000,
    category: 'Active',
    beds: '5 Beds',
    baths: '4 Full Baths',
    sqft: '6,500 sq.ft',
    image: '/assets/veloras/images/img-016-1a83674a7c.webp',
    location: 'Seattle, Washington',
    description:
      'Refined Pacific Northwest sanctuary surrounded by mature evergreens, combining warm cedar beams, stone hearth entertaining rooms, and tranquil garden terraces.',
  },
  {
    id: 'prop-4',
    slug: 'modern-loft-in-boston-beacon-street-45-boston',
    title: 'Modern Loft in Boston, Beacon Street 45',
    price: '$4,150,000',
    numericPrice: 4150000,
    category: 'For Sale',
    beds: '4 Beds',
    baths: '3 Full Baths',
    sqft: '10,500 sq.ft',
    image: '/assets/veloras/images/img-017-d6d636b675.webp',
    location: 'Boston, Massachusetts',
    description:
      'Expansive Beacon Street architectural residence merging historic Back Bay masonry with sunlit double-height gallery interiors and private roof deck.',
  },
  {
    id: 'prop-5',
    slug: 'modern-apartment-in-san-francisco',
    title: 'Modern Apartment in San Francisco',
    price: '$4,125,000',
    numericPrice: 4125000,
    category: 'Active',
    beds: '5 Beds',
    baths: '5 Full Baths',
    sqft: '20,500 sq.ft',
    image: '/assets/veloras/images/img-018-ccd9a04d04.webp',
    location: 'San Francisco, California',
    description:
      'Elevated contemporary residence offering expansive entertaining salons, curated Italian millwork, wine cellar, and sweeping skyline perspectives.',
  },
  {
    id: 'prop-6',
    slug: 'charming-villa-in-miami-ocean-drive-78-miami',
    title: 'Charming Villa in Miami, Ocean Drive 78, Miami',
    price: '$2,980,000',
    numericPrice: 2980000,
    category: 'For Rent',
    beds: '2 Beds',
    baths: '2 Full Baths',
    sqft: '9,700 sq.ft',
    image: '/assets/veloras/images/img-019-6aae558722.webp',
    location: 'Miami, Florida',
    description:
      'Coastal luxury villa steps from Ocean Drive with resort-caliber pool pavilion, shaded loggias, and serene indoor-outdoor living.',
  },
  {
    id: 'prop-7',
    slug: 'charming-loft-in-new-york-city',
    title: 'Charming Loft in New York City',
    price: '$3,750,000',
    numericPrice: 3750000,
    category: 'For Sale',
    beds: '4 Beds',
    baths: '3 Full Baths',
    sqft: '12,300 sq.ft',
    image: '/assets/veloras/images/img-020-6e67afb5be.webp',
    location: 'New York City, New York',
    description:
      'Iconic Manhattan full-floor loft with cast-iron proportions, oversized arched windows, bespoke oak cabinetry, and private key-locked elevator access.',
  },
  {
    id: 'prop-8',
    slug: 'cozy-cottage-in-asheville',
    title: 'Cozy Cottage in Asheville',
    price: '$2,950,000',
    numericPrice: 2950000,
    category: 'New Arrival',
    beds: '2 Beds',
    baths: '2 Full Baths',
    sqft: '3,200 sq.ft',
    image: '/assets/veloras/images/img-021-64f1c641ec.webp',
    location: 'Asheville, North Carolina',
    description:
      'Private Blue Ridge architectural retreat crafted from natural stone and reclaimed timber, overlooking wooded mountain ridgelines.',
  },
  {
    id: 'prop-9',
    slug: 'luxury-villa-in-miami-beach',
    title: 'Luxury Villa in Miami Beach',
    price: '$5,500,000',
    numericPrice: 5500000,
    category: 'For Rent',
    beds: '5 Beds',
    baths: '7 Full Baths',
    sqft: '7,200 sq.ft',
    image: '/assets/veloras/images/img-022-e7eee0e715.webp',
    location: 'Miami Beach, Florida',
    description:
      'Waterfront estate in Miami Beach complete with private dockage, zero-edge lap pool, summer kitchen, and architectural travertine terrace.',
  },
];

export const PREMIUM_PROPERTIES: VelorasProperty[] = [
  {
    id: 'prem-1',
    slug: 'luxury-villa-in-miami-ocean-drive-18-miami',
    title: 'Luxury Villa in Miami, Ocean Drive 18',
    price: '$5,120,000',
    numericPrice: 5120000,
    category: 'For Sale',
    beds: '5 Beds',
    baths: '6 Full Baths',
    sqft: '10,900 sq.ft',
    image: '/assets/veloras/images/img-037-2d8a06aef8.webp',
    location: 'Miami, Florida',
    description:
      'Signature coastal estate on Ocean Drive boasting double-height limestone foyers, lush palm-framed courtyard, and resort pool deck.',
  },
  {
    id: 'prem-2',
    slug: 'cozy-cabin-in-denver-aspen-road-27-denver',
    title: 'Cozy Cabin in Denver, Aspen Road 27',
    price: '$2,450,000',
    numericPrice: 2450000,
    category: 'For Rent',
    beds: '5 Beds',
    baths: '6 Full Baths',
    sqft: '10,900 sq.ft',
    image: '/assets/veloras/images/img-038-384bb960ad.webp',
    location: 'Denver, Colorado',
    description:
      'Mountain-modern residence blending expansive glass walls with native Colorado stone, heated ski room, and panoramic alpine views.',
  },
  {
    id: 'prem-3',
    slug: 'beach-house-in-malibu-sunset-blvd-33-malibu',
    title: 'Beach House in Malibu, Sunset Blvd 33',
    price: '$2,500,000',
    numericPrice: 2500000,
    category: 'Active',
    beds: '10 Beds',
    baths: '8 Full Baths',
    sqft: '20,900 sq.ft',
    image: '/assets/veloras/images/img-039-6cdf3c3719.webp',
    location: 'Malibu, California',
    description:
      'Direct-sand Malibu bluff compound with expansive ocean decks, private guest pavilion, and seamless coastal modern design.',
  },
  {
    id: 'prem-4',
    slug: 'penthouse-in-chicago-lake-shore-drive-89-chicago',
    title: 'Penthouse in Chicago, Lake Shore Drive 89',
    price: '$1,200,000',
    numericPrice: 1200000,
    category: 'For Sale',
    beds: '6 Beds',
    baths: '6 Full Baths',
    sqft: '11,900 sq.ft',
    image: '/assets/veloras/images/img-040-50f14f560b.webp',
    location: 'Chicago, Illinois',
    description:
      'Commanding Lake Shore Drive penthouse with wraparound Lake Michigan vistas, formal dining gallery, and private concierge service.',
  },
  {
    id: 'prem-5',
    slug: 'family-home-in-austin-oak-avenue-14-austin',
    title: 'Family Home in Austin, Oak Avenue 14',
    price: '$3,100,000',
    numericPrice: 3100000,
    category: 'For Rent',
    beds: '4 Beds',
    baths: '3 Full Baths',
    sqft: '12,900 sq.ft',
    image: '/assets/veloras/images/img-041-ea2145fb7a.webp',
    location: 'Austin, Texas',
    description:
      'Contemporary Hill Country residence on Oak Avenue featuring cantilevered shading eaves, outdoor culinary pavilion, and sunlit limestone interiors.',
  },
  {
    id: 'prem-6',
    slug: 'mountain-lodge-in-aspen-elk-trail-21-aspen',
    title: 'Mountain Lodge in Aspen, Elk Trail 21',
    price: '$5,550,000',
    numericPrice: 5550000,
    category: 'For Sale',
    beds: '5 Beds',
    baths: '5 Full Baths',
    sqft: '15,700 sq.ft',
    image: '/assets/veloras/images/img-042-029d7e4164.webp',
    location: 'Aspen, Colorado',
    description:
      'Ski-in architectural timber and glass lodge on Elk Trail with private wellness spa, wine room, and dramatic snow-capped views.',
  },
];

const ALL_CURATED_MAP = new Map<string, VelorasProperty>(
  [...FEATURED_PROPERTIES, ...PREMIUM_PROPERTIES].map((p) => [p.id, p])
);

function pickCurated(ids: string[]): VelorasProperty[] {
  return ids
    .map((id) => ALL_CURATED_MAP.get(id))
    .filter((p): p is VelorasProperty => Boolean(p));
}

export const BUY_PAGE_PROPERTIES: VelorasProperty[] = pickCurated([
  'prop-1',
  'prop-4',
  'prop-6',
  'prop-7',
  'prem-2',
  'prem-4',
]);

export const SELL_PAGE_PROPERTIES: VelorasProperty[] = pickCurated([
  'prop-1',
  'prop-3',
  'prop-5',
  'prop-7',
  'prop-9',
  'prem-1',
]);

export const RENT_PAGE_PROPERTIES: VelorasProperty[] = pickCurated([
  'prem-3',
  'prop-6',
  'prop-3',
  'prem-2',
  'prop-8',
  'prem-5',
]);

export const NEW_DEVELOPMENTS: VelorasDevelopment[] = [
  {
    id: 'dev-tampa',
    name: 'Tampa',
    subtitle: 'Find waterfront living, lively districts & value',
    image: '/assets/veloras/images/img-024-acf97c9329.webp',
  },
  {
    id: 'dev-austin',
    name: 'Austin',
    subtitle: 'Experience live music, vibrant culture & tech innovation',
    image: '/assets/veloras/images/img-025-4691c550d4.webp',
  },
  {
    id: 'dev-seattle',
    name: 'Seattle',
    subtitle: 'Explore coffee culture, stunning landscapes & tech giants',
    image: '/assets/veloras/images/img-026-bca427b46f.webp',
  },
  {
    id: 'dev-new-orleans',
    name: 'New Orleans',
    subtitle: 'Dive into jazz music, rich history & flavorful cuisine',
    image: '/assets/veloras/images/img-027-6a1ca42a50.webp',
  },
];

export const ALL_NEW_DEVELOPMENTS: VelorasDevelopment[] = [
  ...NEW_DEVELOPMENTS,
  {
    id: 'dev-san-francisco',
    name: 'San Francisco',
    subtitle: 'Explore New Orleans through jazz, history & cuisine',
    image: '/assets/veloras/images/dev-san-francisco.png',
  },
  {
    id: 'dev-santa-monica',
    name: 'Santa Monica',
    subtitle:
      'Discover vibrant nightlife, iconic landmarks & world-class dining.',
    image: '/assets/veloras/images/dev-santa-monica.png',
  },
  {
    id: 'dev-minneapolis',
    name: 'Minneapolis',
    subtitle:
      'Discover iconic skylines, diverse cultures & endless entertainment.',
    image: '/assets/veloras/images/dev-minneapolis.png',
  },
  {
    id: 'dev-oklahoma-city',
    name: 'Oklahoma City',
    subtitle:
      'Explore picturesque waterfronts, boutique shopping & fine dining.',
    image: '/assets/veloras/images/dev-oklahoma-city.png',
  },
];

export const LOCATIONS_LIST: VelorasLocation[] = [
  {
    id: 'loc-ny',
    name: 'New York',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-028-36343ed4f7.webp',
  },
  {
    id: 'loc-ca',
    name: 'California',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-029-4d119b9cd6.webp',
  },
  {
    id: 'loc-chi',
    name: 'Chicago',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-030-f51fe0f7f8.webp',
  },
  {
    id: 'loc-hou',
    name: 'Houston',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-031-779c56984b.webp',
  },
  {
    id: 'loc-az',
    name: 'Arizona',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-032-36cabf20ce.webp',
  },
  {
    id: 'loc-pa',
    name: 'Pennsylvania',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-033-3116df474c.webp',
  },
  {
    id: 'loc-sa',
    name: 'San Antonio',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-034-a2eb0528bf.webp',
  },
  {
    id: 'loc-sd',
    name: 'San Diego',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-035-d8099afd92.webp',
  },
  {
    id: 'loc-dal',
    name: 'Dallas',
    listings: 'United States · $',
    image: '/assets/veloras/images/img-036-0e0f98f4d7.webp',
  },
  {
    id: 'loc-lon',
    name: 'London',
    listings: 'United Kingdom · £',
    image: '/assets/veloras/images/estates/uk-estate-02.webp',
  },
  {
    id: 'loc-sur',
    name: 'Surrey',
    listings: 'United Kingdom · £',
    image: '/assets/veloras/images/estates/uk-estate-17.webp',
  },
  {
    id: 'loc-cot',
    name: 'The Cotswolds',
    listings: 'United Kingdom · £',
    image: '/assets/veloras/images/estates/uk-estate-16.webp',
  },
];

export const RESULT_MARKERS: VelorasResultMarker[] = [
  {
    id: 'marker-01',
    className: 'result-map-marker _01',
    name: 'New York City',
    icon: '/assets/veloras/icons/icon-027-8a12b622a9.svg',
  },
  {
    id: 'marker-02',
    className: 'result-map-marker _02',
    name: 'Georgia',
    icon: '/assets/veloras/icons/icon-027-8a12b622a9.svg',
  },
  {
    id: 'marker-03',
    className: 'result-map-marker _03',
    name: 'London',
    icon: '/assets/veloras/icons/icon-028-77bc3a23e4.svg',
  },
  {
    id: 'marker-04',
    className: 'result-map-marker _04',
    name: 'Canada',
    icon: '/assets/veloras/icons/icon-029-809cb73972.svg',
  },
  {
    id: 'marker-05',
    className: 'result-map-marker _05',
    name: 'Mexico',
    icon: '/assets/veloras/images/img-044-b2546c25e9.png',
  },
  {
    id: 'marker-06',
    className: 'result-map-marker _06',
    name: 'Ukraine',
    icon: '/assets/veloras/icons/icon-030-bba2c4a828.svg',
  },
];

export const RESULT_CARDS: VelorasResultCard[] = [
  { id: 'res-1', title: 'Properties Sold', value: '$4.2B' },
  { id: 'res-2', title: 'Market Expertise', value: '34 yrs' },
  { id: 'res-3', title: 'Countries Served', value: '22' },
  { id: 'res-4', title: 'Client Satisfaction', value: '98%' },
];

export const TESTIMONIALS_LIST: VelorasTestimonial[] = [
  {
    id: 'test-1',
    title:
      '“Three properties shown, one offer made, we accepted first time, truly extraordinary."',
    content:
      '“Aurelian Private Estates handled our acquisition with a level of care and precision I didn\'t know was possible in this market. The process was entirely seamless — from the first call to closing. We never once felt like a number. Three properties shown, one offer made, accepted first time, truly extraordinary."',
    author: 'Isabelle Fontaine',
    designation: 'Managing Director, Private Family Office',
    authorImage: '/assets/veloras/images/img-046-b03615f16e.webp',
    brandLogo: '/assets/veloras/icons/icon-037-63b96eae78.svg',
  },
  {
    id: 'test-2',
    title:
      'Three properties viewed, one offer made, accepted on the first attempt, truly extraordinary.',
    content:
      'Aurelian guided us through every step with remarkable professionalism and attention to detail. The entire experience felt effortless — from our first consultation to the final signature. We always felt genuinely valued. Four homes viewed, one offer submitted.',
    author: 'Lucas Turner',
    designation: 'Principal, Sovereign Capital Partners',
    authorImage: '/assets/veloras/images/img-047-df7f911153.webp',
    brandLogo: '/assets/veloras/icons/icon-038-f7ca499610.svg',
  },
  {
    id: 'test-3',
    title:
      'Three properties shown, one offer submitted, accepted immediately, truly extraordinary.',
    content:
      '"Working with Aurelian exceeded every expectation we had. Their expertise, communication, and dedication made every stage feel incredibly smooth — from the initial meeting to closing day. We felt supported throughout. Three homes toured."',
    author: 'Zoe Coleman',
    designation: 'Chief Investment Officer, Northbridge Holdings',
    authorImage: '/assets/veloras/images/img-048-0606d54371.webp',
    brandLogo: '/assets/veloras/images/img-049-7a10b3c156.webp',
  },
];

export const FOOTER_SOCIALS = [
  {
    id: 'soc-x',
    label: 'X',
    href: 'https://x.com/',
    icon: '/assets/veloras/icons/icon-040-6b03332790.svg',
    hoverIcon: '/assets/veloras/icons/icon-041-9bb50f4910.svg',
    extraClass: '',
  },
  {
    id: 'soc-fb',
    label: 'Facebook',
    href: 'https://www.facebook.com/',
    icon: '/assets/veloras/icons/icon-042-14ea68ee14.svg',
    hoverIcon: '/assets/veloras/icons/icon-043-f1734c6fac.svg',
    extraClass: '',
  },
  {
    id: 'soc-ig',
    label: 'Instagram',
    href: 'https://www.instagram.com/',
    icon: '/assets/veloras/icons/icon-044-18ec81cde4.svg',
    hoverIcon: '/assets/veloras/icons/icon-045-0f7ded35a8.svg',
    extraClass: 'x',
  },
  {
    id: 'soc-li',
    label: 'LinkedIn',
    href: 'https://linkedin.com/',
    icon: '/assets/veloras/icons/icon-046-2a28203887.svg',
    hoverIcon: '/assets/veloras/icons/icon-047-58b4b66a84.svg',
    extraClass: 'linkedin',
  },
  {
    id: 'soc-yt',
    label: 'YouTube',
    href: 'https://www.youtube.com/',
    icon: '/assets/veloras/icons/icon-048-e448c72775.svg',
    hoverIcon: '/assets/veloras/icons/icon-049-70700481f4.svg',
    extraClass: 'linkedin',
  },
];
