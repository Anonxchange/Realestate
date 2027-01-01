import type { VelorasProperty } from './velorasData';
import {
  buildStyleMatchedGallery,
  inferArchitecturalTheme,
  isPenthouseTitle,
  type ArchitecturalTheme,
  UK_EXTERIOR_CLASSIC,
  UK_EXTERIOR_MODERN,
  UK_PENTHOUSE_CLASSIC,
  UK_PENTHOUSE_MODERN,
  US_EXTERIOR_CLASSIC,
  US_EXTERIOR_COASTAL_ALPINE,
  US_EXTERIOR_MODERN,
  US_PENTHOUSE_CLASSIC,
  US_PENTHOUSE_COASTAL_ALPINE,
  US_PENTHOUSE_MODERN,
} from './verifiedLuxuryPhotos';

interface MarketSeed {
  code: string;
  city: string;
  region: string;
  country: 'US' | 'UK';
  currency: '$' | '£';
  lat: number;
  lng: number;
  baseSaleMin: number;
  baseSaleStep: number;
  baseRentMin: number;
  baseRentStep: number;
  streets: string[];
  styles: string[];
  highlights: string[];
  vista: string;
}

const US_MARKETS: MarketSeed[] = [
  {
    code: 'BH',
    city: 'Beverly Hills',
    region: 'California, USA',
    country: 'US',
    currency: '$',
    lat: 34.0837,
    lng: -118.4004,
    baseSaleMin: 8950000,
    baseSaleStep: 4250000,
    baseRentMin: 36000,
    baseRentStep: 9500,
    streets: [
      '714 N Alpine Dr',
      '1028 Laurel Way',
      '912 N Roxbury Dr',
      '1185 Loma Vista Dr',
      '618 N Rodeo Dr',
      '1340 Schuyler Rd',
      '825 N Rexford Dr',
      '944 Hillcrest Rd',
      '508 N Sierra Dr',
      '1204 Coldwater Canyon Dr',
      '732 N Crescent Dr',
      '1490 Carla Ridge',
    ],
    styles: [
      'Architectural Villa',
      'Modern Compound',
      'Trousdale Estate',
      'Glass Pavilion Residence',
      'Mediterranean Manor',
      'Promontory Villa',
      'Contemporary Estate',
      'Private Residence',
    ],
    highlights: [
      'zero-edge infinity pool, subterranean collector gallery, and private screening theater',
      'hand-honed travertine foyers, wine vault for 1,200 bottles, and full wellness spa',
      'motor court for twelve vehicles, cantilevered sunset terrace, and bespoke Bulthaup kitchen',
      'lush olive-tree gardens, detached guest house, and resort-caliber outdoor culinary pavilion',
    ],
    vista: 'sweeping jetliner vistas from downtown Los Angeles to the Pacific Ocean',
  },
  {
    code: 'BA',
    city: 'Bel Air',
    region: 'California, USA',
    country: 'US',
    currency: '$',
    lat: 34.1002,
    lng: -118.4595,
    baseSaleMin: 11500000,
    baseSaleStep: 5100000,
    baseRentMin: 42000,
    baseRentStep: 11000,
    streets: [
      '888 Bel Air Rd',
      '10450 Bellagio Rd',
      '635 Stone Canyon Rd',
      '1214 Stradella Rd',
      '955 Chalon Rd',
      '1420 Nimes Rd',
      '760 Siena Way',
      '1108 Somera Rd',
      '842 Sarbonne Rd',
      '1580 Orum Rd',
    ],
    styles: [
      'Bel Air Megamansion',
      'Hillside Sanctuary',
      'Architectural Compound',
      'Modernist Estate',
      'Gated Villa',
      'Limestone Manor',
      'Canyon Overlook Estate',
      'Private Retreat',
    ],
    highlights: [
      'private security gatehouse, championship tennis pavilion, and 75-foot lap pool',
      'double-height gallery atrium, French oak herringbone floors, and indoor wellness sanctuary',
      'commercial-grade catering kitchen, cigar lounge, and heated stone dining loggias',
      'private orchard grounds, sculptural glass staircase, and tranquil koi courtyard',
    ],
    vista: 'uninterrupted canyon, reservoir, and coastal skyline panoramas',
  },
  {
    code: 'MAL',
    city: 'Malibu',
    region: 'California, USA',
    country: 'US',
    currency: '$',
    lat: 34.0312,
    lng: -118.7798,
    baseSaleMin: 9800000,
    baseSaleStep: 4600000,
    baseRentMin: 38000,
    baseRentStep: 12000,
    streets: [
      '22418 Pacific Coast Hwy',
      '28840 Grayfox St',
      '31420 Broad Beach Rd',
      '24650 Malibu Rd',
      '6722 Zumirez Dr',
      '29144 Cliffside Dr',
      '21506 Pacific Coast Hwy',
      '30812 Sea Level Dr',
      '27930 Winding Way',
      '23612 Malibu Colony Rd',
    ],
    styles: [
      'Oceanfront Beach House',
      'Point Dume Bluff Estate',
      'Carbon Beach Residence',
      'Coastal Glass Villa',
      'Broad Beach Compound',
      'Architectural Surf Retreat',
      'Direct-Sand Residence',
      'Ocean Terrace Villa',
    ],
    highlights: [
      'direct private beach frontage, cedar-lined sunset deck, and glass fire-pit lounge',
      'retractable Vitrocsa glass walls, oceanfront primary suite, and saltwater plunge pool',
      'private cove access, organic landscaped bluffs, and chef-grade coastal kitchen',
      'detached studio bungalow, outdoor rainfall shower, and bespoke white-oak millwork',
    ],
    vista: 'front-row Pacific surf, Queen’s Necklace coastline, and golden sunset horizons',
  },
  {
    code: 'MON',
    city: 'Montecito',
    region: 'California, USA',
    country: 'US',
    currency: '$',
    lat: 34.4367,
    lng: -119.6321,
    baseSaleMin: 7400000,
    baseSaleStep: 3200000,
    baseRentMin: 26000,
    baseRentStep: 7500,
    streets: [
      '1480 San Leandro Ln',
      '845 Picacho Ln',
      '1920 Riven Rock Rd',
      '630 Park Ln',
      '1155 Bella Vista Dr',
      '712 Hot Springs Rd',
      '1640 East Valley Rd',
      '520 Lilac Dr',
      '980 Mariposa Ln',
      '1310 School House Rd',
    ],
    styles: [
      'Spanish Revival Villa',
      'Montecito Estate',
      'Coastal Farmhouse Compound',
      'Heritage Manor',
      'Riven Rock Sanctuary',
      'Mediterranean Villa',
      'Garden Pavilion Estate',
      'Hillside Hacienda',
    ],
    highlights: [
      'three acres of rose gardens, century-old oaks, and stone-paved entertaining terraces',
      'hand-troweled lime plaster interiors, antique terracotta tiles, and pool cabana',
      'private vineyard rows, equestrian paddock, and sunlit conservatory dining room',
      'detached guest cottage, sunken fire courtyard, and artisan copper detailing',
    ],
    vista: 'the Santa Ynez Mountains and shimmering Channel Islands coastline',
  },
  {
    code: 'SF',
    city: 'San Francisco',
    region: 'California, USA',
    country: 'US',
    currency: '$',
    lat: 37.7925,
    lng: -122.4382,
    baseSaleMin: 5600000,
    baseSaleStep: 2800000,
    baseRentMin: 22000,
    baseRentStep: 6500,
    streets: [
      '2840 Broadway St',
      '2618 Pacific Ave',
      '2140 Vallejo St',
      '3450 Washington St',
      '1080 Chestnut St',
      '2930 Jackson St',
      '1950 Gough St',
      '2770 Green St',
      '3210 Clay St',
      '2544 Divisadero St',
      '1890 Filbert St',
      '2288 Union St',
    ],
    styles: [
      'Pacific Heights Mansion',
      'Gold Coast Residence',
      'Architectural Townhouse',
      'Presidio Heights Villa',
      'Russian Hill Penthouse',
      'Beaux-Arts Manor',
      'Modernist Bay Residence',
      'Skyline Loft Penthouse',
    ],
    highlights: [
      'private elevator servicing all five levels, south-facing garden, and rooftop view deck',
      'restored Beaux-Arts facade, museum-grade lighting, and temperature-controlled wine room',
      'Boffi sculptural kitchen, library salon with limestone hearth, and four-car garage',
      'private penthouse terrace, architectural steel glazing, and spa-caliber primary bath',
    ],
    vista: 'Golden Gate Bridge, Alcatraz, and San Francisco Bay panoramas',
  },
  {
    code: 'SD',
    city: 'San Diego',
    region: 'California, USA',
    country: 'US',
    currency: '$',
    lat: 32.8328,
    lng: -117.2713,
    baseSaleMin: 5200000,
    baseSaleStep: 2400000,
    baseRentMin: 19500,
    baseRentStep: 5400,
    streets: [
      '1940 Spindrift Dr, La Jolla',
      '6120 Camino de la Costa, La Jolla',
      '15840 El Camino Real, Rancho Santa Fe',
      '2140 Ocean Front, Del Mar',
      '8240 Paseo del Ocaso, La Jolla',
      '1420 Ocean Blvd, Coronado',
      '7520 Country Club Dr, La Jolla',
      '16920 Via de Santa Fe, Rancho Santa Fe',
      '2610 Coast Blvd, Del Mar',
      '5930 Rutledge Rd, La Jolla',
      '910 Adella Ave, Coronado',
      '6840 Neptune Pl, La Jolla',
    ],
    styles: [
      'La Jolla Oceanfront Villa',
      'Rancho Santa Fe Hacienda',
      'Del Mar Bluff Residence',
      'Coronado Coastal Estate',
      'Contemporary Glass Retreat',
      'Pacific Cove Pavilion',
      'Mediterranean Compound',
      'Cliffside Architectural Manor',
    ],
    highlights: [
      'oceanfront infinity terrace overlooking Windansea surf with sunken glass fire lounge',
      'two gated equestrian acres in Rancho Santa Fe with private citrus groves and casita',
      'cantilevered concrete architecture, custom teak soffits, and private cove stairway',
      'resort zero-edge pool, subterranean wine tasting room, and private wellness gym',
    ],
    vista: 'La Jolla Cove, Torrey Pines coastline, and unobstructed Pacific sunsets',
  },
  {
    code: 'SM',
    city: 'Santa Monica',
    region: 'California, USA',
    country: 'US',
    currency: '$',
    lat: 34.0365,
    lng: -118.4976,
    baseSaleMin: 5900000,
    baseSaleStep: 2350000,
    baseRentMin: 24000,
    baseRentStep: 6200,
    streets: [
      '428 San Vicente Blvd',
      '512 Palisades Beach Rd',
      '718 Adelaide Dr',
      '314 19th St',
      '624 Marguerita Ave',
      '210 Alta Ave',
      '845 Georgina Ave',
      '462 21st Pl',
      '912 Ocean Ave',
      '340 La Mesa Dr',
    ],
    styles: [
      'North-of-Montana Contemporary',
      'Oceanfront Beach Residence',
      'Rustic Canyon Estate',
      'Architectural Coastal Villa',
      'Modernist Atrium Home',
      'Palisades Bluff Residence',
    ],
    highlights: [
      'pocket Fleetwood glass walls opening onto cedar-framed lap pool and fire pavilion',
      'private beach-path access, rooftop sunset lounge, and bespoke walnut cabinetry',
      'screening theater, subterranean wellness suite, and detached garden studio',
      'warm limestone gallery foyers, outdoor chef kitchen, and sculptural olive courtyard',
    ],
    vista: 'Santa Monica Bay, Malibu headland silhouettes, and coastal palm canopies',
  },
  {
    code: 'NYC',
    city: 'Manhattan',
    region: 'New York, USA',
    country: 'US',
    currency: '$',
    lat: 40.7685,
    lng: -73.9695,
    baseSaleMin: 7900000,
    baseSaleStep: 4500000,
    baseRentMin: 28000,
    baseRentStep: 11000,
    streets: [
      '740 Park Ave PH-A',
      '220 Central Park South 52A',
      '15 Central Park West 38B',
      '443 Greenwich St PH-C',
      '111 West 57th St 64th Fl',
      '24 East 73rd St Townhouse',
      '70 Vestry St 11S',
      '520 Park Ave Duplex 44',
      '18 Gramercy Park South PH',
      '142 Mercer St Full-Floor Loft',
      '834 Fifth Ave 11A',
      '432 Park Ave 78B',
      '19 East 70th St Limestone Mansion',
      '56 Leonard St 52W',
    ],
    styles: [
      'Central Park Sky Penthouse',
      'Limestone Beaux-Arts Townhouse',
      'Tribeca Full-Floor Loft',
      'Park Avenue Duplex Residence',
      'Billionaires’ Row Tower Suite',
      'Upper East Side Mansion',
      'Hudson Riverfront Penthouse',
      'Soho Cast-Iron Residence',
    ],
    highlights: [
      'private key-locked elevator landing, 14-foot coffered ceilings, and planted loggia',
      'white-glove 24-hour concierge, private resident dining club, and 75-foot saltwater pool',
      'double-height limestone gallery, wood-burning marble hearths, and private roof garden',
      'book-matched Calacatta marble kitchen, private wine cellar, and acoustic triple glazing',
    ],
    vista: 'unobstructed Central Park canopy, Midtown spires, and Hudson River horizons',
  },
  {
    code: 'HAM',
    city: 'East Hampton',
    region: 'New York, USA',
    country: 'US',
    currency: '$',
    lat: 40.9634,
    lng: -72.1848,
    baseSaleMin: 8400000,
    baseSaleStep: 3900000,
    baseRentMin: 45000,
    baseRentStep: 15000,
    streets: [
      '112 Further Ln',
      '48 Lily Pond Ln',
      '218 Meadow Ln, Southampton',
      '76 Gin Ln, Southampton',
      '94 Georgica Rd',
      '182 Daniels Lane, Sagaponack',
      '64 Ocean Rd, Bridgehampton',
      '39 West End Rd',
      '144 Quimby Ln, Bridgehampton',
      '52 Parsonage Ln, Sagaponack',
      '88 Apaquogue Rd',
      '27 Lee Ave',
    ],
    styles: [
      'Oceanfront Shingle Estate',
      'Georgica Pond Compound',
      'Meadow Lane Dune Villa',
      'Modern Barn Residence',
      'Sagaponack Farm-View Manor',
      'Private Tennis Compound',
      'Further Lane Sanctuary',
      'Coastal Pavilion Estate',
    ],
    highlights: [
      'sunken Har-Tru tennis court, 60-foot gunite pool, and timber-framed pool pavilion',
      'private boardwalk to white-sand Atlantic beach, cedar roof decks, and screening room',
      'four manicured acres framed by 20-foot privet hedges and bespoke guest carriage house',
      'reclaimed French oak beams, double-sided stone hearth, and chef outdoor kitchen',
    ],
    vista: 'Atlantic ocean dunes, Georgica Pond, and protected agricultural reserve meadows',
  },
  {
    code: 'BKNY',
    city: 'Brooklyn & Hudson Valley',
    region: 'New York, USA',
    country: 'US',
    currency: '$',
    lat: 40.6962,
    lng: -73.9936,
    baseSaleMin: 4800000,
    baseSaleStep: 2100000,
    baseRentMin: 18000,
    baseRentStep: 4800,
    streets: [
      '184 Columbia Heights, Brooklyn',
      '42 Willow St, Brooklyn Heights',
      '112 Pierrepont St, Brooklyn',
      '74 Remsen St, Brooklyn Heights',
      '29 Strong Pl, Cobble Hill',
      '148 Garrison Landing, Hudson Valley',
      '310 Guard Hill Rd, Bedford',
      '88 Hook Rd, Bedford',
      '245 River Rd, Rhinebeck',
      '162 Grace Church St, Rye',
    ],
    styles: [
      'Brooklyn Heights Carriage House',
      'Historic Brownstone Mansion',
      'Bedford Equestrian Estate',
      'Hudson River Stone Manor',
      'Promenade View Townhouse',
      'Architectural Country Compound',
    ],
    highlights: [
      '25-foot-wide restored Greek Revival brownstone with private rooftop harbor terrace',
      '12 gated Bedford acres with riding ring, stone guest cottage, and heated lap pool',
      'original parlor plasterwork, private passenger lift, and south-facing English garden',
      'double-height timber studio, geothermal wine cellar, and sweeping river bluffs',
    ],
    vista: 'Lower Manhattan skyline, New York Harbor, and rolling Hudson Highlands',
  },
  {
    code: 'CHI',
    city: 'Chicago',
    region: 'Illinois, USA',
    country: 'US',
    currency: '$',
    lat: 41.9058,
    lng: -87.6289,
    baseSaleMin: 4400000,
    baseSaleStep: 2100000,
    baseRentMin: 16500,
    baseRentStep: 4800,
    streets: [
      '1550 N State Pkwy PH',
      '1924 N Burling St',
      '401 N Wabash Ave 82A',
      '1418 N Astor St',
      '9 W Walton St 3400',
      '2140 N Howe St',
      '1300 N Lake Shore Dr 38B',
      '1832 N Cleveland Ave',
      '1500 N Lake Shore Dr 22A',
      '1956 N Orchard St',
      '400 E South Water St PH',
      '1440 N Dearborn Pkwy',
      '1722 N Mohawk St',
      '1200 N Astor St Townhouse',
    ],
    styles: [
      'Lincoln Park Limestone Mansion',
      'Gold Coast Sky Penthouse',
      'Astor Street Heritage Residence',
      'Lake Shore Drive Full-Floor Suite',
      'No. 9 Walton Residence',
      'Burling Street Compound',
      'Architectural Brick Manor',
      'Waterfront Duplex Penthouse',
    ],
    highlights: [
      'extra-wide double Lincoln Park lot, heated snow-melt terraces, and rooftop lounge',
      'full-floor private elevator foyer, library paneled in walnut, and temperature wine room',
      'private attached heated garage, indoor basketball court, and home spa with steam',
      'white-glove resident car service, wraparound lake terraces, and Bulthaup kitchen',
    ],
    vista: 'Lake Michigan shoreline, Lincoln Park conservatory, and iconic Chicago skyline',
  },
  {
    code: 'HOU',
    city: 'Houston',
    region: 'Texas, USA',
    country: 'US',
    currency: '$',
    lat: 29.7545,
    lng: -95.4248,
    baseSaleMin: 4200000,
    baseSaleStep: 2150000,
    baseRentMin: 15500,
    baseRentStep: 4200,
    streets: [
      '3220 Lazy Ln, River Oaks',
      '2410 River Oaks Blvd',
      '1840 Kirby Dr, River Oaks',
      '9140 Memorial Dr',
      '3614 Inwood Dr, River Oaks',
      '11220 Tynewood Dr, Piney Point',
      '420 Carnarvon Dr, Memorial',
      '2920 Del Monte Dr, River Oaks',
      '5512 Tanglewood Dr',
      '10410 Farnham Dr, Hunters Creek',
      '3408 Chevy Chase Dr, River Oaks',
      '11815 Stoney Creek Dr, Bunker Hill',
      '2140 Chilton Rd, River Oaks',
      '610 Piney Point Rd',
    ],
    styles: [
      'River Oaks Palladian Mansion',
      'Memorial Gated Wooded Estate',
      'Piney Point Architectural Villa',
      'French Normandy Residence',
      'Contemporary Glass Pavilion',
      'Tanglewood Private Compound',
      'Limestone Courtyard Manor',
      'Bayou-Front Country Estate',
    ],
    highlights: [
      'two private wooded acres in River Oaks with circular motor court and guest house',
      'resort limestone pool terrace, outdoor loggia with fireplace, and wine tasting room',
      'museum-caliber art walls, Venetian plaster salons, and commercial catering kitchen',
      'private putting green, subterranean collector garage for eight cars, and wellness spa',
    ],
    vista: 'River Oaks Country Club fairways, Buffalo Bayou canopies, and Galleria skyline',
  },
  {
    code: 'DAL',
    city: 'Dallas',
    region: 'Texas, USA',
    country: 'US',
    currency: '$',
    lat: 32.8335,
    lng: -96.7988,
    baseSaleMin: 4950000,
    baseSaleStep: 2550000,
    baseRentMin: 18500,
    baseRentStep: 5200,
    streets: [
      '4420 Beverly Dr, Highland Park',
      '9812 Strait Ln, Preston Hollow',
      '3810 Armstrong Pkwy',
      '10240 Meadowbrook Dr',
      '4716 Lakeside Dr',
      '5420 Deloache Ave',
      '3508 Crescent Ave',
      '9440 Rockbrook Dr',
      '4208 Bordeaux Ave, Highland Park',
      '10620 Strait Ln, Preston Hollow',
      '3920 Miramar Ave',
      '5118 Lobello Dr',
      '3130 Maple Ave PH-22',
      '4612 Preston Rd',
    ],
    styles: [
      'Highland Park Chateau',
      'Preston Hollow Estate',
      'French Limestone Manor',
      'Lakeside Architectural Villa',
      'Contemporary Glass Mansion',
      'Turtle Creek Penthouse',
      'Private Gated Compound',
      'Georgian Revival Estate',
    ],
    highlights: [
      'double-gated Preston Hollow acreage, private tennis court, and resort-scale pool pavilion',
      'custom antique limestone fireplaces, wine grotto, and subterranean eight-car showcase',
      'two-story oak library, commercial catering kitchen, and detached guest quarters',
      'golf simulator room, wellness spa with cold plunge, and manicured formal parterre gardens',
    ],
    vista: 'Lakeside Park waterways, mature pecan canopies, and Turtle Creek parklands',
  },
  {
    code: 'SAT',
    city: 'San Antonio',
    region: 'Texas, USA',
    country: 'US',
    currency: '$',
    lat: 29.4889,
    lng: -98.4686,
    baseSaleMin: 2950000,
    baseSaleStep: 1450000,
    baseRentMin: 12000,
    baseRentStep: 3200,
    streets: [
      '412 Patterson Ave, Alamo Heights',
      '28 Vineyard Dr, The Dominion',
      '618 Elizabeth Rd, Terrell Hills',
      '1140 Olmos Dr, Olmos Park',
      '94 Kings Way, The Dominion',
      '524 Blue Bonnet Blvd, Alamo Heights',
      '18 Renaissance, The Dominion',
      '310 Geneseo Rd, Alamo Heights',
      '712 Contour Dr, Olmos Park',
      '442 Ivy Ln, Terrell Hills',
      '1204 Country Ln, Alamo Heights',
      '62 Augusta Way, The Dominion',
    ],
    styles: [
      'Alamo Heights Limestone Estate',
      'The Dominion Gated Villa',
      'Terrell Hills Spanish Revival',
      'Olmos Park Heritage Manor',
      'Hill Country Contemporary',
      'Mediterranean Courtyard Estate',
    ],
    highlights: [
      'private gated Dominion golf-course estate with infinity resort pool and summer kitchen',
      'hand-carved Texas limestone facades, vaulted beamed ceilings, and private wine room',
      'mature live-oak grounds in Alamo Heights, detached guest casita, and covered verandas',
      'private screening theater, bespoke steel-framed glass loggias, and collector garage',
    ],
    vista: 'Texas Hill Country limestone ridges, Dominion fairways, and historic oak canopies',
  },
  {
    code: 'AUS',
    city: 'Austin',
    region: 'Texas, USA',
    country: 'US',
    currency: '$',
    lat: 30.2982,
    lng: -97.8124,
    baseSaleMin: 4600000,
    baseSaleStep: 2300000,
    baseRentMin: 18000,
    baseRentStep: 4800,
    streets: [
      '3910 Westlake Dr',
      '2214 Scenic Dr',
      '1708 Windsor Rd',
      '4420 Island Cove',
      '1206 Alta Vista Ave',
      '6105 Tortuga Trl',
      '2604 Pecos St',
      '3312 Rivercrest Dr',
      '4802 Mount Bonnell Rd',
      '1916 Rockmoor Ave',
    ],
    styles: [
      'Lake Austin Waterfront Estate',
      'Westlake Modern Villa',
      'Tarrytown Contemporary',
      'Hill Country Compound',
      'Limestone Pavilion Home',
      'Private Boathouse Residence',
    ],
    highlights: [
      'two-slip architectural boat dock with rooftop sunset deck on Lake Austin',
      'Texas Lueders limestone architecture, zero-edge canyon pool, and outdoor smoker kitchen',
      'detached recording studio, subterranean wine cellar, and glass courtyard atrium',
      'smart-home automation, collector garage with lifts, and resort wellness sauna',
    ],
    vista: 'Lake Austin waters, Pennybacker Bridge, and sweeping Balcones Hill Country views',
  },
  {
    code: 'AZ',
    city: 'Scottsdale & Paradise Valley',
    region: 'Arizona, USA',
    country: 'US',
    currency: '$',
    lat: 33.5312,
    lng: -111.9426,
    baseSaleMin: 5100000,
    baseSaleStep: 2450000,
    baseRentMin: 20000,
    baseRentStep: 5600,
    streets: [
      '6240 E Cheney Dr, Paradise Valley',
      '5812 N Mummy Mountain Rd',
      '10420 E Silverleaf Dr, Scottsdale',
      '7120 N Tatum Blvd, Paradise Valley',
      '21480 N 101st Pl, Silverleaf',
      '6614 E Lincoln Dr, Paradise Valley',
      '9815 E Winged Foot Dr, Scottsdale',
      '5422 N Camelback Canyon Dr',
      '10840 E Horseshoe Canyon Dr, Silverleaf',
      '6920 E Redfield Rd, Paradise Valley',
      '5110 N 40th St, Arcadia',
      '8410 E Palo Verde Dr, Paradise Valley',
      '20912 N 104th Way, Silverleaf',
      '6350 E Mockingbird Ln, Paradise Valley',
    ],
    styles: [
      'Paradise Valley Desert Modern',
      'Silverleaf Mediterranean Estate',
      'Camelback Mountain Villa',
      'Mummy Mountain Compound',
      'Architectural Cantilever Home',
      'Sonoran Sanctuary Estate',
      'Arcadia Modern Ranch',
      'Golf-Side Private Manor',
    ],
    highlights: [
      'cantilevered infinity pool framing Camelback Mountain, fire bowls, and sunken bar',
      'motorized glass walls, subterranean collector vault for ten cars, and pickleball court',
      'detached two-bedroom casita, rammed-earth architectural walls, and private spa wing',
      'putting green, outdoor culinary pavilion, and custom walnut millwork throughout',
    ],
    vista: 'Camelback Mountain, Praying Monk formations, and painted Sonoran Desert sunsets',
  },
  {
    code: 'PA',
    city: 'Philadelphia & Main Line',
    region: 'Pennsylvania, USA',
    country: 'US',
    currency: '$',
    lat: 40.0259,
    lng: -75.3175,
    baseSaleMin: 3650000,
    baseSaleStep: 1750000,
    baseRentMin: 14500,
    baseRentStep: 3800,
    streets: [
      '1910 Rittenhouse Sq PH, Philadelphia',
      '1420 Monk Rd, Gladwyne',
      '820 Old Gulph Rd, Bryn Mawr',
      '312 Mill Creek Rd, Gladwyne',
      '1706 Delancey Pl, Philadelphia',
      '640 Villanova Rd, Villanova',
      '915 Spring Mill Rd, Villanova',
      '224 W Chestnut Hill Ave, Philadelphia',
      '1180 Youngs Ford Rd, Gladwyne',
      '512 Colebrook Ln, Bryn Mawr',
      '1834 Spruce St Townhouse, Philadelphia',
      '742 Newtown Rd, Villanova',
      '250 S 18th St PH-A, Philadelphia',
      '1040 Mt Pleasant Rd, Bryn Mawr',
    ],
    styles: [
      'Main Line Fieldstone Manor',
      'Rittenhouse Square Penthouse',
      'Gladwyne Gated Country Estate',
      'Villanova Georgian Mansion',
      'Delancey Place Heritage Townhouse',
      'Bryn Mawr Stone Chateau',
      'Chestnut Hill Architectural Villa',
      'Private Equestrian Compound',
    ],
    highlights: [
      'five private wooded acres on Philadelphia’s Main Line with pool house and tennis court',
      'full-floor Rittenhouse Square penthouse with wraparound limestone terraces and valet',
      'hand-dressed Pennsylvania fieldstone architecture, slate roof, and wood-paneled library',
      'restored carriage house, subterranean wine cellar, and geothermal indoor lap pool',
    ],
    vista: 'Rittenhouse Square treetops, rolling Main Line meadows, and historic stone estates',
  },
  {
    code: 'MIA',
    city: 'Miami Beach',
    region: 'Florida, USA',
    country: 'US',
    currency: '$',
    lat: 25.8103,
    lng: -80.1304,
    baseSaleMin: 9200000,
    baseSaleStep: 4100000,
    baseRentMin: 34000,
    baseRentStep: 9500,
    streets: [
      '4520 North Bay Rd',
      '18 Star Island Dr',
      '5840 La Gorce Dr',
      '2440 Sunset Dr, Sunset Islands',
      '1420 West 24th St, Sunset Islands',
      '3100 Collins Ave PH-02',
      '8400 Hawthorne Ave, Biscayne Point',
      '6380 Pine Tree Dr',
      '22 Palm Ave, Palm Island',
      '5120 North Bay Rd',
      '4140 Chase Ave',
      '10200 Collins Ave PH-N',
    ],
    styles: [
      'Biscayne Bay Waterfront Villa',
      'Star Island Compound',
      'Tropical Modernist Estate',
      'Sunset Islands Residence',
      'Oceanfront Sky Penthouse',
      'La Gorce Architectural Manor',
      'Private Yacht-Dock Villa',
      'Glass Atrium Estate',
    ],
    highlights: [
      '120 feet of direct Biscayne Bay seawall with deep-water dock for a 100-foot yacht',
      'rooftop sky terrace, sunken fire-pit pavilion, and zero-edge mosaic infinity pool',
      'double-height coral-stone atrium, Mia Cucina gallery kitchen, and private spa wing',
      'impact-rated floor-to-ceiling glass, summer grilling pavilion, and gated palm courtyard',
    ],
    vista: 'shimmering Biscayne Bay, Miami skyline at dusk, and unobstructed turquoise Atlantic waters',
  },
  {
    code: 'PB',
    city: 'Palm Beach',
    region: 'Florida, USA',
    country: 'US',
    currency: '$',
    lat: 26.7056,
    lng: -80.0364,
    baseSaleMin: 12400000,
    baseSaleStep: 5600000,
    baseRentMin: 44000,
    baseRentStep: 12500,
    streets: [
      '1180 South Ocean Blvd',
      '245 El Bravo Way',
      '630 North Lake Way',
      '412 Jungle Rd',
      '915 South Ocean Blvd',
      '178 Barton Ave',
      '520 Island Rd',
      '334 Chilean Ave',
      '1420 North Ocean Blvd',
      '212 Tangier Ave',
    ],
    styles: [
      'Ocean-to-Lake Palm Beach Estate',
      'Bermuda Regency Manor',
      'Intracoastal Waterfront Villa',
      'Mediterranean Revival Compound',
      'Estate Section Sanctuary',
      'Private Dockside Residence',
    ],
    highlights: [
      'private deeded Atlantic beach tunnel, Intracoastal yacht dock, and formal loggia',
      'pecky-cypress beamed ceilings, limestone courtyard fountain, and detached guest pavilion',
      'temperature-controlled 2,000-bottle cellar, clubroom bar, and resort saltwater pool',
      'lush tropical hedging, collector four-car air-conditioned garage, and summer kitchen',
    ],
    vista: 'direct Atlantic oceanfront dunes and shimmering Intracoastal Waterway sunsets',
  },
  {
    code: 'CG',
    city: 'Coral Gables',
    region: 'Florida, USA',
    country: 'US',
    currency: '$',
    lat: 25.7024,
    lng: -80.2667,
    baseSaleMin: 6800000,
    baseSaleStep: 2900000,
    baseRentMin: 24000,
    baseRentStep: 6200,
    streets: [
      '9255 Arvida Ln, Gables Estates',
      '440 Leucadendra Dr, Gables Estates',
      '112 Casuarina Concourse',
      '7120 Los Pinos Blvd',
      '8800 Old Cutler Rd',
      '325 Isla Dorada Blvd',
      '6400 Caballero Blvd',
      '1580 Granada Blvd',
    ],
    styles: [
      'Gables Estates Waterfront Manor',
      'Mediterranean Canal Villa',
      'Contemporary Tropical Compound',
      'Old Cutler Estate',
      'Private Marina Residence',
      'Coral-Stone Architectural Villa',
    ],
    highlights: [
      'no-bridges-to-bay deep-water yacht basin with private 140-foot concrete seawall',
      'resort-caliber travertine courtyard, summer kitchen pavilion, and shaded colonnade',
      '24-hour guard-gated Gables Estates enclave with private guest house and wine gallery',
      'sculptural floating staircase, smart Lutron lighting, and lush royal palm grounds',
    ],
    vista: 'wide Gables Estates waterways opening directly onto Biscayne Bay',
  },
  {
    code: 'TPA',
    city: 'Tampa',
    region: 'Florida, USA',
    country: 'US',
    currency: '$',
    lat: 27.9175,
    lng: -82.4734,
    baseSaleMin: 3400000,
    baseSaleStep: 1550000,
    baseRentMin: 13500,
    baseRentStep: 3600,
    streets: [
      '2104 Bayshore Blvd',
      '4820 Culbreath Isles Rd',
      '524 Blanca Ave, Davis Islands',
      '912 S Golf View St, Palma Ceia',
      '3610 San Pedro St, Bayshore',
      '4914 Lyford Cay Rd, Culbreath Isles',
      '2804 W Bayshore Blvd PH',
      '614 Adalia Ave, Davis Islands',
      '4510 W San Jose St',
      '118 Baltic Cir, Davis Islands',
    ],
    styles: [
      'Bayshore Waterfront Mansion',
      'Davis Islands Deep-Water Villa',
      'Culbreath Isles Estate',
      'Coastal Contemporary Residence',
      'Palma Ceia Architectural Manor',
      'Tampa Bay Sky Penthouse',
    ],
    highlights: [
      'private deep-water boat lift and covered seawall dock with open Tampa Bay access',
      'resort saltwater lap pool, outdoor summer kitchen, and cantilevered waterfront deck',
      'double-height limestone foyer, climate-controlled wine wall, and elevator to all floors',
      'chef marble island kitchen, club lounge, and private gated palm motor court',
    ],
    vista: 'open Tampa Bay waters, Bayshore Boulevard promenade, and Gulf sunset skies',
  },
  {
    code: 'ASP',
    city: 'Aspen',
    region: 'Colorado, USA',
    country: 'US',
    currency: '$',
    lat: 39.1911,
    lng: -106.8175,
    baseSaleMin: 13500000,
    baseSaleStep: 5800000,
    baseRentMin: 48000,
    baseRentStep: 16000,
    streets: [
      '618 Willoughby Way, Red Mountain',
      '1040 Ute Ave',
      '214 Willoughby Way',
      '845 West Hallam St',
      '412 East Hyman Ave PH',
      '1280 Mountain View Dr',
      '330 South Galena St',
      '722 Red Mountain Rd',
      '540 West Smuggler St',
      '915 Roaring Fork Rd',
    ],
    styles: [
      'Red Mountain Glass Compound',
      'Ski-In Alpine Chalet',
      'West End Historic Estate',
      'Contemporary Mountain Lodge',
      'Aspen Core Sky Penthouse',
      'Timber & Stone Sanctuary',
    ],
    highlights: [
      'direct ski-in/ski-out trail access, heated boot room, and outdoor cedar hot tub',
      'heated stone driveways, floor-to-ceiling triple-pane glass, and dramatic stone hearth',
      'indoor oxygen-enriched primary suites, private wellness spa, and 1,500-bottle cellar',
      'reclaimed European oak millwork, rooftop apres-ski deck, and private snowcat garage',
    ],
    vista: 'Aspen Mountain (Ajax), Independence Pass, and Continental Divide alpine peaks',
  },
  {
    code: 'JH',
    city: 'Jackson Hole',
    region: 'Wyoming, USA',
    country: 'US',
    currency: '$',
    lat: 43.4799,
    lng: -110.7624,
    baseSaleMin: 8600000,
    baseSaleStep: 3400000,
    baseRentMin: 30000,
    baseRentStep: 8500,
    streets: [
      '3420 N Shooting Star Rd, Teton Village',
      '1840 S Fall Creek Rd, Wilson',
      '4910 W Moose-Wilson Rd',
      '2715 N Bar BC Ranch Rd',
      '6120 W Fish Creek Rd, Wilson',
      '1490 E Gros Ventre Butte Rd',
      '3880 N Lake Creek Dr',
      '2240 W Spring Gulch Rd',
    ],
    styles: [
      'Teton Mountain Ranch Estate',
      'Architectural Timber Lodge',
      'Snake River Sanctuary',
      'Shooting Star Ski Compound',
      'Modernist Butte Residence',
      'Private Wildlife Preserve Manor',
    ],
    highlights: [
      'ten private acres with spring-fed trout pond, equestrian barn, and detached guest cabin',
      'hand-hewn Douglas fir trusses, Montana moss-rock hearths, and ski-valet mudroom',
      'heated limestone outdoor living pavilion, cedar barrel sauna, and collector barn',
      'floor-to-ceiling steel windows framing uninterrupted Teton alpine majesty',
    ],
    vista: 'the Grand Teton summit, Snake River corridor, and protected valley meadows',
  },
  {
    code: 'BOS',
    city: 'Boston',
    region: 'Massachusetts, USA',
    country: 'US',
    currency: '$',
    lat: 42.3554,
    lng: -71.0715,
    baseSaleMin: 5300000,
    baseSaleStep: 2350000,
    baseRentMin: 19000,
    baseRentStep: 5200,
    streets: [
      '284 Commonwealth Ave, Back Bay',
      '42 Beacon St, Beacon Hill',
      '136 Marlborough St, Back Bay',
      '1 Dalton St PH-58',
      '18 Louisburg Sq, Beacon Hill',
      '312 Dartmouth St',
      '84 Chestnut St, Beacon Hill',
      '220 Boylston St PH-15',
      '190 Newbury St Penthouse',
      '62 Mt Vernon St, Beacon Hill',
    ],
    styles: [
      'Back Bay Brownstone Mansion',
      'Beacon Hill Heritage Townhouse',
      'Four Seasons Private Sky Suite',
      'Louisburg Square Residence',
      'Commonwealth Avenue Duplex',
      'Architectural Brick Townhouse',
    ],
    highlights: [
      'restored 19th-century parlor moldings, private hydraulic elevator, and south garden',
      'heated tandem garage parking, custom walnut library, and private roof deck',
      'five-star hotel concierge access, wellness pool, and floor-to-ceiling glass corners',
      'five marble wood-burning fireplaces, chef scullery, and climate-controlled wine vault',
    ],
    vista: 'Boston Public Garden, Charles River Basin, and historic Back Bay brownstones',
  },
  {
    code: 'SEA',
    city: 'Seattle',
    region: 'Washington, USA',
    country: 'US',
    currency: '$',
    lat: 47.6285,
    lng: -122.2485,
    baseSaleMin: 5200000,
    baseSaleStep: 2550000,
    baseRentMin: 18500,
    baseRentStep: 5400,
    streets: [
      '1420 Evergreen Point Rd, Medina',
      '3810 Hunts Point Rd, Hunts Point',
      '1240 42nd Ave E, Madison Park',
      '912 Highland Dr, Queen Anne',
      '2418 Evergreen Point Rd, Medina',
      '1844 E Highland Dr, Capitol Hill',
      '4210 E Mercer Way, Mercer Island',
      '718 36th Ave E, Denny Blaine',
      '2820 43rd Ave W, Magnolia',
      '1608 Lake Washington Blvd E',
    ],
    styles: [
      'Lake Washington Waterfront Estate',
      'Medina Architectural Villa',
      'Hunts Point Compound',
      'Pacific Northwest Glass Manor',
      'Madison Park Waterfront Home',
      'Mercer Island Private Dock Villa',
    ],
    highlights: [
      '110 feet of private Lake Washington shoreline with deep-water yacht moorage and cabana',
      'clear vertical-grain cedar architecture, steel trusses, and cantilevered lake deck',
      'indoor lap pool pavilion, cedar sauna, private cinema, and 1,000-bottle cellar',
      'lush Japanese botanical gardens, heated stone terraces, and panoramic sunset glass',
    ],
    vista: 'Lake Washington, Mount Rainier silhouettes, and the Olympic Mountain range',
  },
  {
    code: 'NOLA',
    city: 'New Orleans',
    region: 'Louisiana, USA',
    country: 'US',
    currency: '$',
    lat: 29.9278,
    lng: -90.0852,
    baseSaleMin: 2850000,
    baseSaleStep: 1350000,
    baseRentMin: 11500,
    baseRentStep: 2900,
    streets: [
      '1428 First St, Garden District',
      '2512 St Charles Ave',
      '1614 Prytania St, Garden District',
      '48 Audubon Pl',
      '1220 Philip St, Garden District',
      '1832 Coliseum St',
      '724 Esplanade Ave',
      '1510 Third St, Garden District',
    ],
    styles: [
      'Garden District Greek Revival Mansion',
      'St Charles Avenue Historic Estate',
      'Audubon Place Gated Residence',
      'Restored Courtyard Townhouse',
      'Double-Gallery Creole Villa',
      'Architectural Carriage Compound',
    ],
    highlights: [
      'wraparound cast-iron galleries, 14-foot parlor ceilings, and ancient magnolia courtyard',
      'heated brick-walled saltwater pool, guest carriage house, and private gated driveway',
      'original heart-pine floors, carved marble mantels, and custom chef scullery kitchen',
      'private Audubon Place gated avenue with lush tropical conservatory and wine room',
    ],
    vista: 'historic live-oak canopies along St. Charles Avenue and Garden District estates',
  },
  {
    code: 'MSP',
    city: 'Minneapolis',
    region: 'Minnesota, USA',
    country: 'US',
    currency: '$',
    lat: 44.9482,
    lng: -93.3108,
    baseSaleMin: 2750000,
    baseSaleStep: 1250000,
    baseRentMin: 11000,
    baseRentStep: 2800,
    streets: [
      '1920 East Lake of the Isles Pkwy',
      '2410 West Lake of the Isles Pkwy',
      '1840 Mount Curve Ave, Lowry Hill',
      '4620 East Lake Harriet Pkwy',
      '2150 Cedar Lake Pkwy',
      '1412 Summit Ave, St Paul',
      '3120 Ferndale Rd, Wayzata',
      '1780 Bohns Point Rd, Lake Minnetonka',
    ],
    styles: [
      'Lake of the Isles Mansion',
      'Lake Minnetonka Waterfront Estate',
      'Lowry Hill Architectural Manor',
      'Kenwood Heritage Residence',
      'Wayzata Modernist Villa',
      'Parkway Limestone Estate',
    ],
    highlights: [
      'private Lake Minnetonka shoreline with cedar boathouse and sunset stone terrace',
      'restored historic limestone mansion overlooking Lake of the Isles parkways',
      'heated four-car garage, indoor golf simulator, cedar sauna, and wine cellar',
      'sunlit conservatory dining salon, sculptural hearth, and landscaped lakeside lawns',
    ],
    vista: 'Lake of the Isles, Lake Minnetonka bays, and Minneapolis skyline panoramas',
  },
  {
    code: 'OKC',
    city: 'Oklahoma City',
    region: 'Oklahoma, USA',
    country: 'US',
    currency: '$',
    lat: 35.5342,
    lng: -97.5326,
    baseSaleMin: 2450000,
    baseSaleStep: 1150000,
    baseRentMin: 9500,
    baseRentStep: 2600,
    streets: [
      '1520 Camden Way, Nichols Hills',
      '6812 Avondale Dr, Nichols Hills',
      '1714 Coventry Ln, Nichols Hills',
      '7104 Nichols Rd, Nichols Hills',
      '1408 Glenbrook Ter',
      '6420 Grand Blvd, Nichols Hills',
      '2410 Gaillardia Pkwy',
      '1624 Dorchester Dr, Nichols Hills',
    ],
    styles: [
      'Nichols Hills Limestone Estate',
      'Gaillardia Country Club Manor',
      'French Normandy Villa',
      'Contemporary Glass Residence',
      'Private Gated Courtyard Estate',
      'Architectural Parkside Home',
    ],
    highlights: [
      'manicured Nichols Hills parkway acreage with resort pool pavilion and outdoor kitchen',
      'double-height marble gallery, temperature wine cellar, and private screening theater',
      'championship golf-course frontage in Gaillardia with guest wing and four-car garage',
      'bespoke oak library, wellness fitness studio, and limestone fireplace loggias',
    ],
    vista: 'Nichols Hills parklands, Oklahoma City Golf & Country Club greens, and wide skies',
  },
];

const UK_MARKETS: MarketSeed[] = [
  {
    code: 'MAY',
    city: 'Mayfair, London',
    region: 'London W1K, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.5095,
    lng: -0.1494,
    baseSaleMin: 11500000,
    baseSaleStep: 5250000,
    baseRentMin: 32000,
    baseRentStep: 9500,
    streets: [
      '18 Grosvenor Square, W1K',
      '42 Upper Brook Street, W1K',
      '27 Mount Street, W1K',
      '11 Park Lane Penthouse, W1K',
      '9 Charles Street, W1J',
      '35 South Audley Street, W1K',
      '64 Brook Street, W1K',
      '14 Hill Street, W1J',
      '22 Green Street, W1K',
      '31 North Audley Street, W1K',
      '8 Balfour Place, W1K',
      '49 Park Street, W1K',
    ],
    styles: [
      'Grade II Listed Mayfair Townhouse',
      'Grosvenor Square Lateral Penthouse',
      'Mount Street Heritage Residence',
      'Hyde Park View Duplex',
      'Georgian Private Mansion',
      'Mayfair Mews & Main House',
    ],
    highlights: [
      'private subterranean 20-metre swimming pool, Harrods-style concierge, and internal passenger lift',
      'restored Grade II Georgian Portland stone facade, 4-metre drawing-room ceilings, and private garden',
      'direct Hyde Park views, bespoke Boffi culinary salon, and temperature-controlled wine cellar',
      'staff wing, private cinema room, secure underground valet parking, and marble spa hammam',
    ],
    vista: 'Grosvenor Square gardens, Hyde Park treetops, and historic Mayfair architecture',
  },
  {
    code: 'KNI',
    city: 'Knightsbridge, London',
    region: 'London SW1X, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.5015,
    lng: -0.1607,
    baseSaleMin: 10800000,
    baseSaleStep: 4900000,
    baseRentMin: 29500,
    baseRentStep: 8800,
    streets: [
      'One Hyde Park Suite 702, SW1X',
      '14 Rutland Gate, SW7',
      '22 Wilton Crescent, SW1X',
      '8 Hans Place, SW1X',
      '31 Trevor Square, SW7',
      '19 Ennismore Gardens, SW7',
      '120 Knightsbridge Penthouse, SW1X',
      '26 Montpelier Square, SW7',
      '5 Lennox Gardens, SW1X',
      '44 Egerton Crescent, SW3',
    ],
    styles: [
      'Knightsbridge Park-Facing Penthouse',
      'White-Stucco Belgravia Crescent Home',
      'Rutland Gate Private Mansion',
      'Hans Place Lateral Apartment',
      'Garden Square Heritage Townhouse',
      'Ennismore Gardens Duplex',
    ],
    highlights: [
      '24-hour five-star hotel room service, private wellness spa, and armoured underground valet',
      'exclusive key access to manicured private London garden square and grand reception rooms',
      'bespoke hand-finished oak parquetry, limestone winter garden, and rooftop entertaining terrace',
      'private lift opening directly into marble gallery foyer, wine vault, and guest suite',
    ],
    vista: 'Hyde Park, Harrods historic dome, and serene Knightsbridge garden squares',
  },
  {
    code: 'BEL',
    city: 'Belgravia, London',
    region: 'London SW1W, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.4979,
    lng: -0.1536,
    baseSaleMin: 9900000,
    baseSaleStep: 4400000,
    baseRentMin: 26500,
    baseRentStep: 7600,
    streets: [
      '46 Eaton Square, SW1W',
      '15 Belgrave Square, SW1X',
      '28 Chester Square, SW1W',
      '9 Wilton Street, SW1X',
      '12 Eaton Mews North, SW1X',
      '39 Lowndes Square, SW1X',
      '61 Eaton Place, SW1X',
      '19 Elizabeth Street, SW1W',
      '24 Lyall Street, SW1X',
      '7 Chester Street, SW1X',
    ],
    styles: [
      'Eaton Square Grade II* Residence',
      'Belgravia White-Stucco Townhouse',
      'Chester Square Private House',
      'Architectural Mews Estate',
      'Belgrave Square Diplomatic Residence',
      'Lowndes Square Lateral Suite',
    ],
    highlights: [
      'white-stucco Thomas Cubitt facade, formal double drawing room, and west-facing terrace',
      'private Eaton Square tennis court privileges, 24-hour uniformed porterage, and passenger lift',
      'adjoining private mews house with two-car garage, gym, and landscaped courtyard garden',
      'restored period plasterwork, marble hearths, and bespoke English joinery throughout',
    ],
    vista: 'the private gated gardens of Eaton Square and Belgravia’s iconic stucco terraces',
  },
  {
    code: 'KEN',
    city: 'Kensington & Holland Park, London',
    region: 'London W8, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.5019,
    lng: -0.1972,
    baseSaleMin: 8800000,
    baseSaleStep: 4100000,
    baseRentMin: 24000,
    baseRentStep: 7000,
    streets: [
      '16 Kensington Palace Gardens, W8',
      '24 Holland Park, W11',
      '9 The Boltons, SW10',
      '31 Phillimore Gardens, W8',
      '14 Ilchester Place, W14',
      '22 Victoria Road, W8',
      '18 Lansdowne Crescent, W11',
      '7 Aubrey Walk, W8',
      '40 Campden Hill Square, W8',
      '11 Holland Villas Road, W14',
    ],
    styles: [
      'Kensington Detached Villa',
      'Holland Park Period Mansion',
      'The Boltons Garden Residence',
      'Phillimore Estate Residence',
      'Victorian Double-Fronted House',
      'Kensington Park Penthouse',
    ],
    highlights: [
      'rare wide-fronted detached Victorian villa with 100-foot private mature west-facing garden',
      '24-hour diplomatic avenue security, gated carriage driveway, and indoor swimming pool',
      'high-ceilinged double reception hall, conservatory breakfast room, and private study',
      'direct access to communal Holland Park gardens, cinema suite, and wine vault',
    ],
    vista: 'Kensington Palace parklands, Holland Park woodlands, and private botanical gardens',
  },
  {
    code: 'CHE',
    city: 'Chelsea, London',
    region: 'London SW3, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.4875,
    lng: -0.1687,
    baseSaleMin: 7600000,
    baseSaleStep: 3200000,
    baseRentMin: 21000,
    baseRentStep: 6200,
    streets: [
      '34 Cheyne Walk, SW3',
      '17 Carlyle Square, SW3',
      '29 Cadogan Square, SW1X',
      '12 Tite Street, SW3',
      '48 Old Church Street, SW3',
      '6 Chelsea Embankment, SW3',
      '21 Markham Square, SW3',
      '9 Glebe Place, SW3',
      '15 Royal Avenue, SW3',
      '52 Oakley Street, SW3',
    ],
    styles: [
      'Cheyne Walk Riverside Mansion',
      'Cadogan Square Lateral Residence',
      'Queen Anne Heritage Townhouse',
      'Chelsea Artists’ Atelier House',
      'Old Church Street Villa',
      'Thames Embankment Penthouse',
    ],
    highlights: [
      'uninterrupted River Thames views across to Battersea Park with private landscaped garden',
      'red-brick Dutch-gable architecture, vaulted studio entertaining room, and private lift',
      'exclusive Cadogan Square tennis court key, formal dining gallery, and cellar',
      'sunlit orangery kitchen, walled courtyard terrace, and bespoke English oak flooring',
    ],
    vista: 'Albert Bridge, the River Thames embankment, and historic Chelsea garden squares',
  },
  {
    code: 'HAMUK',
    city: 'Hampstead, London',
    region: 'London NW3, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.5567,
    lng: -0.1781,
    baseSaleMin: 8200000,
    baseSaleStep: 3800000,
    baseRentMin: 22000,
    baseRentStep: 6500,
    streets: [
      '21 The Bishops Avenue, N2',
      '36 Avenue Road, St John’s Wood NW8',
      '14 Frognal Way, NW3',
      '88 Hamilton Terrace, NW8',
      '19 Spaniards Road, NW3',
      '27 Redington Road, NW3',
      '11 Well Walk, NW3',
      '42 Grove End Road, NW8',
      '8 Church Row, NW3',
      '55 Fitzjohn’s Avenue, NW3',
    ],
    styles: [
      'Bishops Avenue Gated Mansion',
      'St John’s Wood Detached Villa',
      'Hampstead Heath Heritage House',
      'Arts & Crafts Manor House',
      'Contemporary Glass Residence',
      'Hamilton Terrace Estate',
    ],
    highlights: [
      'half-acre private gated grounds adjoining Hampstead Heath with carriage sweep driveway',
      'full subterranean spa wing featuring 18-metre mosaic pool, hammam, gym, and cinema',
      'bespoke Smallbone of Devizes kitchen, oak-paneled study, and staff lodge',
      'elevated rooftop garden pavilion, air-conditioned suites, and private underground parking',
    ],
    vista: 'rolling Hampstead Heath meadows and panoramic central London skyline views',
  },
  {
    code: 'MAR',
    city: 'Marylebone & Regent’s Park, London',
    region: 'London NW1, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.5236,
    lng: -0.1544,
    baseSaleMin: 7900000,
    baseSaleStep: 3400000,
    baseRentMin: 21500,
    baseRentStep: 5900,
    streets: [
      '14 Cornwall Terrace, Regent’s Park NW1',
      '28 Cumberland Terrace, NW1',
      '9 Devonshire Place, W1G',
      '32 Harley Street, W1G',
      '17 Hanover Terrace, NW1',
      '44 Chiltern Street, W1U',
      '12 Chester Terrace, NW1',
      '21 Wimpole Street, W1G',
      '6 Park Crescent, W1B',
      '38 Manchester Street, W1U',
    ],
    styles: [
      'John Nash Grade I Listed Residence',
      'Regent’s Park Crown Estate Mansion',
      'Marylebone Georgian Townhouse',
      'Chiltern Street Lateral Penthouse',
      'Park Crescent Heritage Duplex',
      'Devonshire Place Architectural Home',
    ],
    highlights: [
      'iconic John Nash white-stucco Regency terrace overlooking Regent’s Park rose gardens',
      'private gated carriage sweep, internal lift to five floors, and south-facing walled garden',
      '24-hour Regent’s Park security patrol, marble dining salon, and cinema basement',
      'walkable to Marylebone High Street boutiques with bespoke limestone kitchen and cellar',
    ],
    vista: 'Regent’s Park boating lake, classical Nash colonnades, and central London skies',
  },
  {
    code: 'RIC',
    city: 'Richmond & Wimbledon, London',
    region: 'London TW10, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.4547,
    lng: -0.2997,
    baseSaleMin: 5800000,
    baseSaleStep: 2600000,
    baseRentMin: 16500,
    baseRentStep: 4600,
    streets: [
      '18 Richmond Hill, TW10',
      '9 The Green, Richmond TW9',
      '24 Parkside, Wimbledon SW19',
      '12 Petersham Road, TW10',
      '31 Calonne Road, Wimbledon SW19',
      '7 Cambrian Road, Richmond TW10',
      '15 Somerset Road, Wimbledon SW19',
      '42 Cardigan Road, Richmond TW10',
      '6 Lancaster Road, Wimbledon SW19',
      '29 Kew Green, TW9',
    ],
    styles: [
      'Richmond Hill Georgian Mansion',
      'Wimbledon Village Gated Estate',
      'Thames-View Period Residence',
      'Richmond Green Listed Townhouse',
      'Parkside Contemporary Villa',
      'Kew Gardens Heritage Manor',
    ],
    highlights: [
      'protected panoramic view of the famous River Thames bend from Richmond Hill terrace',
      'gated half-acre Wimbledon Village grounds with indoor pool, gym, and tennis lawn',
      'steps from 2,500 acres of royal Richmond Park deer meadows and riverside footpaths',
      'restored Georgian orangery, subterranean wine cellar, and private carriage drive',
    ],
    vista: 'the protected River Thames bend, royal Richmond Park, and Wimbledon Common',
  },
  {
    code: 'SUR',
    city: 'Virginia Water, Surrey',
    region: 'Surrey GU25, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.4021,
    lng: -0.5764,
    baseSaleMin: 6500000,
    baseSaleStep: 2800000,
    baseRentMin: 18500,
    baseRentStep: 5200,
    streets: [
      '14 West Drive, Wentworth Estate',
      '28 East Drive, Wentworth Estate',
      '9 Camp End Road, St George’s Hill',
      '42 Portnall Drive, Wentworth',
      '17 Old Avenue, St George’s Hill',
      '6 Abbots Drive, Virginia Water',
      '33 South Drive, Wentworth Estate',
      '19 Gorse Hill Road, Virginia Water',
      '11 Woodlands Road East, Wentworth',
      '25 Cavendish Road, St George’s Hill',
      '48 Wentworth Drive, Virginia Water',
      '16 Warreners Lane, St George’s Hill',
    ],
    styles: [
      'Wentworth Estate Palladian Mansion',
      'St George’s Hill Gated Estate',
      'Classical Country Mansion',
      'Surrey Crown-Estate Villa',
      'Contemporary Golf-Side Residence',
      'Woodland Manor Estate',
    ],
    highlights: [
      'two-and-a-half acres bordering Wentworth championship golf course with gated security',
      'indoor and outdoor heated pools, floodlit tennis court, and detached guest pavilion',
      'Portland stone facade, sweeping cantilevered marble staircase, and private cinema',
      'five-car collector garage, clubroom bar, and formal parterre English gardens',
    ],
    vista: 'Wentworth championship fairways and tranquil mature Surrey pine woodlands',
  },
  {
    code: 'COB',
    city: 'Cobham & Esher, Surrey',
    region: 'Surrey KT11, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.3315,
    lng: -0.4098,
    baseSaleMin: 4800000,
    baseSaleStep: 2150000,
    baseRentMin: 15000,
    baseRentStep: 4200,
    streets: [
      '12 Fairmile Lane, Cobham KT11',
      '26 Eaton Park Road, Cobham KT11',
      '8 Clare Hill, Esher KT10',
      '19 Crown Close, Oxshott KT22',
      '34 Blackhills, Esher KT10',
      '7 Queens Drive, Oxshott KT22',
      '15 Leigh Hill Road, Cobham KT11',
      '22 Milbourne Lane, Esher KT10',
      '10 Broomfield Ride, Oxshott KT22',
      '41 Fairmile Park Road, Cobham KT11',
    ],
    styles: [
      'Fairmile Gated Mansion',
      'Crown Estate Oxshott Residence',
      'Esher Parkland Villa',
      'Contemporary Surrey Estate',
      'Classical Limestone Country House',
      'Private Woodland Sanctuary',
    ],
    highlights: [
      'prestigious Crown Estate private road with gated carriage driveway and mature lawns',
      'full leisure wing featuring indoor mosaic pool, sauna, steam room, and cinema',
      'triple-car collector garage with staff flat above and landscaped south garden',
      'hand-crafted English cabinetry, orangery dining room, and private garden pavilion',
    ],
    vista: 'Surrey Hills woodland canopies, Clare Hill greens, and private manicured estates',
  },
  {
    code: 'COT',
    city: 'The Cotswolds',
    region: 'Oxfordshire & Gloucestershire, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.8082,
    lng: -1.6371,
    baseSaleMin: 4200000,
    baseSaleStep: 1950000,
    baseRentMin: 14000,
    baseRentStep: 3800,
    streets: [
      'The Old Rectory, Burford OX18',
      'Swinbrook Manor, Oxfordshire OX18',
      'Broad Campden House, Chipping Campden GL55',
      'Daylesford Grange, Moreton-in-Marsh GL56',
      'Upper Slaughter Hall, Stow-on-the-Wold GL54',
      'Bibury Mill Estate, Cirencester GL7',
      'Kingham Hill House, Chipping Norton OX7',
      'Bledington Manor, Oxfordshire OX7',
      'Painswick Lodge, Stroud GL6',
      'Naunton Priory, Cheltenham GL54',
      'Coln St Aldwyns Court, GL7',
      'Evenlode House, Moreton-in-Marsh GL56',
    ],
    styles: [
      'Honey-Stone Cotswold Manor',
      'Grade II* Listed Country Estate',
      'Equestrian Rectory Residence',
      'Restored Cotswold Farmhouse',
      'Riverside Mill Estate',
      'Private Rural Sporting Estate',
    ],
    highlights: [
      '18 acres of rolling pasture, private walled orchard, equestrian stables, and helicopter pad',
      'honey-colored Cotswold limestone, inglenook stone fireplaces, and timbered vaulted barn',
      'heated outdoor pool house, wildflower meadows, and bespoke Plain English country kitchen',
      'two detached guest cottages, orchard tennis court, and natural trout stream frontage',
    ],
    vista: 'unspoiled Area of Outstanding Natural Beauty rolling Cotswold hills and valleys',
  },
  {
    code: 'BRK',
    city: 'Henley-on-Thames & Ascot',
    region: 'Berkshire & Oxfordshire, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.5364,
    lng: -0.9026,
    baseSaleMin: 5100000,
    baseSaleStep: 2250000,
    baseRentMin: 16000,
    baseRentStep: 4200,
    streets: [
      'Thames Lawn House, Henley-on-Thames RG9',
      '12 Coronation Road, Sunningdale SL5',
      'Remenham Hill Manor, Henley RG9',
      '8 Titlarks Hill, Sunningdale SL5',
      '19 Rise Road, Ascot SL5',
      'Wargrave River House, Berkshire RG10',
      '24 Ridgemount Road, Sunningdale SL5',
      'Marlow Reach Estate, Buckinghamshire SL7',
      '14 Cheapside Road, Ascot SL5',
      'Shiplake Mill Manor, Henley RG9',
    ],
    styles: [
      'Thames Riverside Estate',
      'Sunningdale Country Mansion',
      'Ascot Private Gated Residence',
      'Georgian Riverfront Manor',
      'Architectural Thames Villa',
      'Berkshire Parkland Estate',
    ],
    highlights: [
      'private River Thames mooring and wet boathouse along the Royal Regatta stretch',
      'gated parkland grounds minutes from Ascot Racecourse and Sunningdale Golf Club',
      'orangery entertaining suite, indoor leisure spa, and private cellar tasting room',
      'manicured croquet lawn, coach house accommodation, and electric-gated driveway',
    ],
    vista: 'tranquil River Thames reaches, Chiltern Hills, and royal Berkshire parkland',
  },
  {
    code: 'EDI',
    city: 'Edinburgh New Town',
    region: 'Edinburgh EH3, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 55.9553,
    lng: -3.2089,
    baseSaleMin: 2850000,
    baseSaleStep: 1250000,
    baseRentMin: 11500,
    baseRentStep: 2800,
    streets: [
      '22 Moray Place, EH3',
      '14 Heriot Row, EH3',
      '9 Royal Circus, EH3',
      '31 Drummond Place, EH3',
      '18 Ainslie Place, EH3',
      '7 Regent Terrace, EH7',
      '12 Ann Street, Stockbridge EH4',
      '26 Great King Street, EH3',
      '5 Carlton Terrace, EH7',
      '19 Danube Street, EH4',
    ],
    styles: [
      'Category A Listed Georgian Townhouse',
      'Moray Place Heritage Residence',
      'Heriot Row Drawing-Room Mansion',
      'New Town Grand Townhouse',
      'Calton Hill Panoramic Residence',
      'Architectural Georgian Residence',
    ],
    highlights: [
      'UNESCO World Heritage New Town address with key access to Moray Pleasure Grounds',
      'cupola-lit cantilevered stone staircase, original intricate cornicing, and marble hearths',
      'south-facing walled sandstone garden, private mews garage, and self-contained garden flat',
      'bespoke Scottish oak library, wine vaults, and elevated Firth of Forth views',
    ],
    vista: 'Queen Street Gardens, Edinburgh Castle silhouette, and the Firth of Forth',
  },
  {
    code: 'BTH',
    city: 'Bath & Sandbanks',
    region: 'Somerset & Dorset, United Kingdom',
    country: 'UK',
    currency: '£',
    lat: 51.3871,
    lng: -2.3688,
    baseSaleMin: 4400000,
    baseSaleStep: 1950000,
    baseRentMin: 14500,
    baseRentStep: 3900,
    streets: [
      '14 Royal Crescent, Bath BA1',
      '28 Lansdown Crescent, Bath BA1',
      '9 The Circus, Bath BA1',
      '18 Panorama Road, Sandbanks BH13',
      '42 Banks Road, Sandbanks BH13',
      '6 Cavendish Crescent, Bath BA1',
      '21 Brudenell Avenue, Poole BH13',
      '11 Sion Hill Place, Bath BA1',
    ],
    styles: [
      'Royal Crescent Grade I Townhouse',
      'Sandbanks Waterfront Glass Villa',
      'Bath Stone Georgian Residence',
      'Poole Harbour Private Jetty Home',
      'Lansdown Crescent Heritage House',
      'Coastal Contemporary Sanctuary',
    ],
    highlights: [
      'iconic Bath honey-stone Palladian facade with walled garden and coach house',
      'private Poole Harbour yacht jetty, panoramic glass balconies, and coastal lap pool',
      'restored drawing-room shutters, Bath stone cantilevered stairs, and wine vaults',
      'direct sandy beach frontage on the Sandbanks Peninsula with rooftop sunset lounge',
    ],
    vista: 'Royal Victoria Park lawns, Georgian Bath hills, and golden Sandbanks harbour waters',
  },
];

function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 120);
}

interface ThemedPhotoBuckets {
  exterior: Record<ArchitecturalTheme, string[]>;
  penthouse: Record<ArchitecturalTheme, string[]>;
}

const MODERN_FALLBACK_STYLES_US = [
  'Contemporary Glass Villa',
  'Architectural Modernist Estate',
  'Glass Pavilion Residence',
  'Modernist Sanctuary',
];

const CLASSIC_FALLBACK_STYLES_US = [
  'Classic Limestone Estate',
  'Heritage Architectural Manor',
  'Georgian Revival Residence',
  'Traditional Private Estate',
];

const COASTAL_ALPINE_FALLBACK_STYLES_US = [
  'Architectural Coastal & Mountain Retreat',
  'Timber & Stone Sanctuary',
  'Scenic Bluff & Valley Estate',
  'Private Resort Compound',
];

const MODERN_FALLBACK_STYLES_UK = [
  'Contemporary Architectural Villa',
  'Modernist Glass Residence',
  'Contemporary Garden Pavilion',
  'Architectural Modern Townhouse',
];

const CLASSIC_FALLBACK_STYLES_UK = [
  'Period Heritage Residence',
  'Classic Georgian Townhouse',
  'Private Country Manor',
  'Listed Architectural Residence',
];

function drawFromBuckets(
  buckets: Record<ArchitecturalTheme, string[]>,
  cursors: Record<ArchitecturalTheme, number>,
  preferredOrder: ArchitecturalTheme[]
): { photo: string; theme: ArchitecturalTheme } | null {
  for (const theme of preferredOrder) {
    const arr = buckets[theme];
    const idx = cursors[theme];
    if (idx < arr.length) {
      cursors[theme] = idx + 1;
      return { photo: arr[idx], theme };
    }
  }
  return null;
}

function alignStyleWithTheme(
  rawStyle: string,
  preferredTheme: ArchitecturalTheme,
  actualTheme: ArchitecturalTheme,
  isPenthouseCover: boolean,
  country: 'US' | 'UK',
  seq: number
): string {
  const alreadyPenthouse = isPenthouseTitle(rawStyle);
  if (isPenthouseCover) {
    if (alreadyPenthouse && preferredTheme === actualTheme) {
      return rawStyle;
    }
    if (country === 'UK') {
      return actualTheme === 'modern'
        ? 'Contemporary Lateral Penthouse'
        : 'Heritage Lateral Residence';
    }
    if (actualTheme === 'classic') return 'Classic Full-Floor Penthouse Suite';
    if (actualTheme === 'coastalAlpine') return 'Scenic Sky Penthouse Suite';
    return 'Contemporary Sky Penthouse';
  }

  // Exterior residence
  if (!alreadyPenthouse && preferredTheme === actualTheme) {
    return rawStyle;
  }
  if (country === 'UK') {
    const list =
      actualTheme === 'modern'
        ? MODERN_FALLBACK_STYLES_UK
        : CLASSIC_FALLBACK_STYLES_UK;
    return list[seq % list.length];
  }
  const list =
    actualTheme === 'modern'
      ? MODERN_FALLBACK_STYLES_US
      : actualTheme === 'classic'
        ? CLASSIC_FALLBACK_STYLES_US
        : COASTAL_ALPINE_FALLBACK_STYLES_US;
  return list[seq % list.length];
}

function generateUniqueMarketProperties(
  markets: MarketSeed[],
  photoBuckets: ThemedPhotoBuckets,
  globalOffsetStart: number
): VelorasProperty[] {
  const items: VelorasProperty[] = [];
  const totalExterior =
    photoBuckets.exterior.modern.length +
    photoBuckets.exterior.classic.length +
    photoBuckets.exterior.coastalAlpine.length;
  const totalPenthouse =
    photoBuckets.penthouse.modern.length +
    photoBuckets.penthouse.classic.length +
    photoBuckets.penthouse.coastalAlpine.length;
  const targetCount = totalExterior + totalPenthouse;

  const extCursors: Record<ArchitecturalTheme, number> = {
    modern: 0,
    classic: 0,
    coastalAlpine: 0,
  };
  const pentCursors: Record<ArchitecturalTheme, number> = {
    modern: 0,
    classic: 0,
    coastalAlpine: 0,
  };
  let seq = globalOffsetStart;

  const maxRounds = Math.max(...markets.map((m) => m.streets.length));
  const usedPrices = new Set<string>();

  for (let round = 0; round < maxRounds && items.length < targetCount; round++) {
    for (
      let mIdx = 0;
      mIdx < markets.length && items.length < targetCount;
      mIdx++
    ) {
      const market = markets[mIdx];
      if (round >= market.streets.length) continue;

      seq++;
      const street = market.streets[round];
      const rawStyle = market.styles[round % market.styles.length];
      const highlight =
        market.highlights[(round + mIdx) % market.highlights.length];

      const preferredTheme = inferArchitecturalTheme(
        rawStyle,
        `${market.city}, ${market.region}`,
        highlight
      );
      const themeFallbackOrder: ArchitecturalTheme[] =
        preferredTheme === 'classic'
          ? ['classic', 'coastalAlpine', 'modern']
          : preferredTheme === 'coastalAlpine'
            ? ['coastalAlpine', 'modern', 'classic']
            : ['modern', 'coastalAlpine', 'classic'];

      const wantsPenthouse = isPenthouseTitle(rawStyle);
      let drawn: { photo: string; theme: ArchitecturalTheme } | null = null;
      let isPenthouseCover = wantsPenthouse;

      if (wantsPenthouse) {
        drawn = drawFromBuckets(
          photoBuckets.penthouse,
          pentCursors,
          themeFallbackOrder
        );
        if (!drawn) {
          drawn = drawFromBuckets(
            photoBuckets.exterior,
            extCursors,
            themeFallbackOrder
          );
          isPenthouseCover = false;
        }
      } else {
        drawn = drawFromBuckets(
          photoBuckets.exterior,
          extCursors,
          themeFallbackOrder
        );
        if (!drawn) {
          drawn = drawFromBuckets(
            photoBuckets.penthouse,
            pentCursors,
            themeFallbackOrder
          );
          isPenthouseCover = true;
        }
      }

      if (!drawn) break;

      const coverPhoto = drawn.photo;
      const actualTheme = drawn.theme;
      const style = alignStyleWithTheme(
        rawStyle,
        preferredTheme,
        actualTheme,
        isPenthouseCover,
        market.country,
        seq
      );

      // Keep historic UK manor/crescent street names exclusively on classic heritage exteriors
      let resolvedStreet = street;
      if (
        market.country === 'UK' &&
        !isPenthouseCover &&
        actualTheme === 'modern' &&
        /manor|rectory|priory|grange|hall|royal crescent|lansdown crescent|royal circus/i.test(
          street
        )
      ) {
        const modernUkStreetsByCode: Record<string, string[]> = {
          BTH: [
            '18 Panorama Road, Sandbanks BH13',
            '42 Banks Road, Sandbanks BH13',
            '21 Brudenell Avenue, Sandbanks BH13',
          ],
          COT: [
            'Daylesford Glass Pavilion, GL56',
            'Evenlode Valley Pavilion, GL56',
          ],
          BRK: [
            'Remenham Reach Pavilion, Henley RG9',
            'Wargrave Riverfront Villa, RG10',
          ],
          EDI: [
            'Trinity Waterfront Pavilion, EH5',
            'Cramond Shore Residence, EH4',
          ],
        };
        const options = modernUkStreetsByCode[market.code];
        resolvedStreet = options
          ? options[seq % options.length]
          : `The Glass Pavilion, ${market.city}`;
      }

      // ~25% luxury rentals distributed evenly across markets
      const isRent = (round + mIdx) % 4 === 3;
      const category: VelorasProperty['category'] = isRent
        ? 'For Rent'
        : round === 0 && mIdx % 3 === 0
          ? 'New Arrival'
          : round === 0 && mIdx % 3 === 1
            ? 'Active'
            : 'For Sale';

      // Produce distinct, realistic brokerage prices with no repeated numbers on the same page
      let numericPrice = isRent
        ? Math.round(
            (market.baseRentMin +
              round * (market.baseRentStep * 0.72) +
              (mIdx % 7) * 750) /
              250
          ) * 250
        : Math.round(
            (market.baseSaleMin +
              round * (market.baseSaleStep * 0.68) +
              ((mIdx * 3 + round * 5) % 11) * 125000) /
              25000
          ) * 25000;

      let priceKey = `${market.currency}-${isRent ? 'r' : 's'}-${numericPrice}`;
      while (usedPrices.has(priceKey)) {
        numericPrice += isRent ? 500 : 75000;
        priceKey = `${market.currency}-${isRent ? 'r' : 's'}-${numericPrice}`;
      }
      usedPrices.add(priceKey);

      const price = isRent
        ? `${market.currency}${numericPrice.toLocaleString()}/mo`
        : `${market.currency}${numericPrice.toLocaleString()}`;

      const bedsNum = isRent
        ? 3 + ((round + mIdx) % 4)
        : 4 + ((round * 2 + mIdx) % 5);
      const bathsNum = bedsNum + ((round + mIdx) % 2 === 0 ? 1 : 2);
      const sqftNum =
        (market.country === 'UK' ? 3850 : 4650) +
        ((round * 1240 + mIdx * 390) % 8200);

      // Small deterministic GPS jitter around the real neighborhood center
      const latOffset = (((round * 17 + mIdx * 7) % 19) - 9) * 0.0018;
      const lngOffset = (((round * 23 + mIdx * 11) % 19) - 9) * 0.0021;

      const gallery = buildStyleMatchedGallery(
        coverPhoto,
        actualTheme,
        isPenthouseCover,
        seq
      );
      const id = `vlr-${market.country.toLowerCase()}-${market.code.toLowerCase()}-${seq}`;
      const title = `${style} — ${resolvedStreet}, ${market.city}`;
      const slug = slugifyText(`${title}-${seq}`);
      const mlsNumber = `VLR-${market.country}-${1000 + seq}`;
      const location = `${market.city}, ${market.region}`;

      const description = `Positioned along ${resolvedStreet} in ${market.city}, this distinguished ${style.toLowerCase()} spans ${sqftNum.toLocaleString()} sq.ft with ${bedsNum} bedroom suites and ${bathsNum} full baths. Highlights include ${highlight}, complemented by ${market.vista}. Offered ${
        isRent ? 'for private luxury lease' : 'for private acquisition'
      } in ${market.currency === '£' ? 'GBP (£)' : 'USD ($)'} exclusively through Aurelian Private Estates.`;

      items.push({
        id,
        slug,
        title,
        price,
        numericPrice,
        category,
        beds: `${bedsNum} Beds`,
        baths: `${bathsNum} Full Baths`,
        sqft: `${sqftNum.toLocaleString()} sq.ft`,
        image: coverPhoto,
        gallery,
        location,
        description,
        mlsNumber,
        lat: Number((market.lat + latOffset).toFixed(5)),
        lng: Number((market.lng + lngOffset).toFixed(5)),
      });
    }
  }

  return items;
}

const US_THEMED_BUCKETS: ThemedPhotoBuckets = {
  exterior: {
    modern: US_EXTERIOR_MODERN,
    classic: US_EXTERIOR_CLASSIC,
    coastalAlpine: US_EXTERIOR_COASTAL_ALPINE,
  },
  penthouse: {
    modern: US_PENTHOUSE_MODERN,
    classic: US_PENTHOUSE_CLASSIC,
    coastalAlpine: US_PENTHOUSE_COASTAL_ALPINE,
  },
};

const UK_THEMED_BUCKETS: ThemedPhotoBuckets = {
  exterior: {
    classic: UK_EXTERIOR_CLASSIC,
    modern: UK_EXTERIOR_MODERN,
    coastalAlpine: [],
  },
  penthouse: {
    classic: UK_PENTHOUSE_CLASSIC,
    modern: UK_PENTHOUSE_MODERN,
    coastalAlpine: [],
  },
};

export const US_LUXURY_PORTFOLIO: VelorasProperty[] =
  generateUniqueMarketProperties(US_MARKETS, US_THEMED_BUCKETS, 0);

export const UK_LUXURY_PORTFOLIO: VelorasProperty[] =
  generateUniqueMarketProperties(
    UK_MARKETS,
    UK_THEMED_BUCKETS,
    US_LUXURY_PORTFOLIO.length
  );

// Interleave US ($) and UK (£) residences 2:1 so every page showcases diverse global cities & unique architecture
export const GLOBAL_LUXURY_CATALOG: VelorasProperty[] = (() => {
  const interleaved: VelorasProperty[] = [];
  let usIdx = 0;
  let ukIdx = 0;
  while (
    usIdx < US_LUXURY_PORTFOLIO.length ||
    ukIdx < UK_LUXURY_PORTFOLIO.length
  ) {
    if (usIdx < US_LUXURY_PORTFOLIO.length) {
      interleaved.push(US_LUXURY_PORTFOLIO[usIdx++]);
    }
    if (usIdx < US_LUXURY_PORTFOLIO.length) {
      interleaved.push(US_LUXURY_PORTFOLIO[usIdx++]);
    }
    if (ukIdx < UK_LUXURY_PORTFOLIO.length) {
      interleaved.push(UK_LUXURY_PORTFOLIO[ukIdx++]);
    }
  }
  return interleaved;
})();
