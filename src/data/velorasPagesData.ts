export interface VelorasFaqItem {
  question: string;
  answer: string;
}

export interface VelorasValueItem {
  title: string;
  subtitle: string;
}

export interface VelorasAgent {
  slug: string;
  name: string;
  designation: string;
  image: string;
  email: string;
  phone: string;
  experience: string;
  rating: string;
  bio: string;
}

export interface VelorasBlogArticle {
  slug: string;
  title: string;
  date: string;
  image: string;
  excerpt: string;
  sections: Array<{
    heading: string;
    body: string;
  }>;
}

export interface VelorasCareerOpening {
  slug: string;
  title: string;
  location: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
}

export const VELORAS_PAGE_ASSETS = {
  ceoAbout:
    '/assets/aistudio/humberto-chavez-H3HM3KrIQjA-unsplash_dfe2c5bc.jpg',
  ceoContact:
    '/assets/aistudio/humberto-chavez-JsGZQvd_jkQ-unsplash_b12cf628.jpg',
  valueIcon:
    '/assets/veloras/icons/6a4cb9e64d7c01e026300414_Icon-container-1-.svg',
  faqArrow:
    '/assets/veloras/icons/6a4caae5847c9a99244befd4_angle-small-right-2-3.svg',
  markerIcon: '/assets/veloras/icons/6a4dff3d07ae95a5580b65b3_marker-4-1.svg',
  careerArrowDark:
    '/assets/veloras/icons/6a4e009d4c4983d9c0ef7b5a_angle-small-down-7-1-10-.svg',
  careerArrowLight:
    '/assets/veloras/icons/6a4c8fddf4875443bdde2d4f_angle-small-down-7-1-9-.svg',
  envelopeIcon: '/assets/veloras/icons/envelope.svg',
  phoneIcon: '/assets/veloras/icons/phone-flip.svg',
  briefcaseIcon: '/assets/veloras/icons/briefcase.svg',
  starIcon: '/assets/veloras/icons/square-star.svg',
  clockIcon: '/assets/veloras/icons/clock-three.svg',
};

export const VELORAS_VALUES: VelorasValueItem[] = [
  {
    title: 'Amplify Together',
    subtitle:
      "Nestled in one of San Francisco's most prestigious neighborhoods, this exceptional waterfront villa combines timeless architecture with contemporary elegance.",
  },
  {
    title: 'Be Relentless',
    subtitle:
      'Found in an exclusive San Diego coastal neighborhood, this magnificent villa delivers stunning ocean views, refined interiors, and effortless indoor-outdoor living.',
  },
  {
    title: 'Disrupt For Good',
    subtitle:
      "Located in the heart of New York's finest district, this remarkable penthouse offers refined interiors, panoramic skyline views, and exceptional contemporary living.",
  },
  {
    title: 'Create For Tomorrow',
    subtitle:
      'Tucked away in an exclusive Beverly Hills enclave, this extraordinary villa showcases impeccable architecture, private outdoor spaces, and unmatched comfort.',
  },
];

export const VELORAS_FAQS: VelorasFaqItem[] = [
  {
    question: 'What types of properties do you specialize in?',
    answer:
      'We specialize in luxury residences, waterfront villas, penthouses, private estates, investment properties, and exclusive off-market opportunities.',
  },
  {
    question: 'Do you offer private property viewings?',
    answer:
      'Yes. We arrange exclusive private viewings at your convenience, providing personalized tours and expert guidance to help you explore each property with complete confidence.',
  },
  {
    question: 'Can you help sell my luxury property?',
    answer:
      'Absolutely. Our experienced team provides tailored marketing, strategic pricing, and access to qualified buyers to ensure a smooth and successful property sale.',
  },
  {
    question: 'Are all of your listings publicly available?',
    answer:
      'No. Many of our premium properties are offered as exclusive off-market listings and are only shared with qualified buyers through private consultations.',
  },
  {
    question: 'Do you assist international buyers and investors?',
    answer:
      'Yes. We work with clients worldwide, offering expert guidance on property selection, legal processes, financing options, and seamless international transactions.',
  },
  {
    question: 'How do I schedule a consultation?',
    answer:
      "Simply contact us through our website, phone, or email to book a personalized consultation. We'll discuss your goals and help you find the perfect property or investment opportunity.",
  },
];

export const VELORAS_AGENTS: VelorasAgent[] = [
  {
    slug: 'lucas-bennett',
    name: 'Lucas Bennett',
    designation: 'Senior Consultant · London',
    image: '/assets/aistudio/ratul-puri-xQLiFkWCSvM-unsplash_9795ff07.jpg',
    email: 'lucas.bennett@aurelianestates.com',
    phone: '+1 645 219 1559',
    experience: '6 Years',
    rating: '5.0',
    bio: 'Lucas advises private clients, family offices, and international buyers across prime London townhouses, Mayfair residences, and architectural trophy estates. Known for discreet off-market access and data-backed negotiations, he guides every acquisition from first briefing to seamless closing.',
  },
  {
    slug: 'sofia-delgado',
    name: 'Sofia Delgado',
    designation: "Regional Director · Côte d'Azur",
    image: '/assets/aistudio/michael-guertin-6sYpkD6ifu0-unsplash_6b10c1e6.jpg',
    email: 'sofia.delgado@aurelianestates.com',
    phone: '+1 645 219 1559',
    experience: '5 Years',
    rating: '4.5',
    bio: "Leading Aurelian's European Riviera advisory, Sofia curates coastal villas, sea-view estates, and contemporary retreats from Monaco to Saint-Tropez and Malibu. Her multilingual background and private collector network deliver extraordinary outcomes for buyers and sellers alike.",
  },
  {
    slug: 'james-whitman',
    name: 'James Whitman',
    designation: 'Regional Director · Mexico',
    image: '/assets/aistudio/clay-elliot-HfMCgqOLTyM-unsplash_a32ad842.jpg',
    email: 'james.whitman@aurelianestates.com',
    phone: '+1 645 219 1559',
    experience: '6 Years',
    rating: '4.8',
    bio: 'James specializes in resort residences, branded beachfront developments, and architectural vacation estates across Los Cabos, Punta Mita, and Mexico City. He pairs deep cross-border legal fluency with bespoke portfolio strategy.',
  },
  {
    slug: 'linden-park',
    name: 'Linden Park',
    designation: 'Lead Consultant · USA',
    image:
      '/assets/aistudio/vincenzo-de-simone-BjnXKceifJA-unsplash_7a2d4858.jpg',
    email: 'linden.park@aurelianestates.com',
    phone: '+1 645 219 1559',
    experience: '4 Years',
    rating: '4.5',
    bio: 'Linden represents premier penthouses, new-development towers, and modern architectural compounds across New York, Miami, and Beverly Hills. His editorial marketing approach elevates landmark residences before an international audience.',
  },
  {
    slug: 'victoria-hughes',
    name: 'Victoria Hughes',
    designation: 'Community Manager · Canada',
    image:
      '/assets/aistudio/christina-wocintechchat-com-m-SJvDxw0azqw-unsplash_421b7186.jpg',
    email: 'victoria.hughes@aurelianestates.com',
    phone: '+1 645 219 1559',
    experience: '5 Years',
    rating: '5.0',
    bio: 'Victoria oversees private client relations and luxury residential communities across Vancouver, Toronto, and Whistler. She ensures every homeowner and incoming buyer receives concierge-level stewardship before and after closing.',
  },
  {
    slug: 'zoe-bennett',
    name: 'Zoe Bennett',
    designation: 'Market Analyst · UK',
    image: '/assets/aistudio/clay-elliot-mpDV4xaFP8c-unsplash_957fb5be.jpg',
    email: 'zoe.bennett@aurelianestates.com',
    phone: '+1 645 219 1559',
    experience: '6 Years',
    rating: '4.5',
    bio: 'Zoe leads luxury real estate valuation research, prime yield modeling, and neighborhood capital-appreciation forecasting across Europe and North America, equipping Aurelian’s clients with institutional-grade clarity.',
  },
];

export const VELORAS_BLOGS: VelorasBlogArticle[] = [
  {
    slug: 'why-luxury-real-estate-remains-a-strong-investment',
    title: 'Why Luxury Real Estate Remains a Strong Investment',
    date: 'July 7, 2026',
    image:
      '/assets/veloras/images/6a4c92ca4d2b210c254322b9_Agent-Image-9-.png',
    excerpt:
      'Learn why premium properties continue to attract investors seeking stability, capital appreciation, and portfolio diversification.',
    sections: [
      {
        heading: 'Strong Long-Term Appreciation',
        body: 'Luxury properties are typically located in highly desirable neighborhoods where land is scarce and demand remains consistently high. Over time, these properties appreciate in value, making them a reliable long-term investment far less vulnerable to oversupply.',
      },
      {
        heading: 'High Demand from Affluent Buyers',
        body: 'The global luxury housing market continues to attract entrepreneurs, executives, international investors, and family offices. Residences with exceptional design, privacy, and signature amenities command sustained interest across every market cycle.',
      },
      {
        heading: 'Portfolio Diversification & Yield',
        body: 'Prime real estate offers a tangible, inflation-resilient asset that balances equities and fixed income while generating executive lease or seasonal resort income in top coastal and urban enclaves.',
      },
    ],
  },
  {
    slug: 'features-that-increase-the-value-of-luxury-properties',
    title: 'Features That Increase the Value of Luxury Properties',
    date: 'July 7, 2026',
    image: '/assets/veloras/images/6a4c9cb2753361e1b7926a58_Blog-Image.png',
    excerpt:
      'Discover which features—such as waterfront views, premium finishes, smart automation, and private significantly enhance property.',
    sections: [
      {
        heading: 'Architectural Views & Indoor-Outdoor Flow',
        body: 'Unobstructed ocean, skyline, or alpine panoramas paired with floor-to-ceiling glass walls and resort-grade terraces consistently produce the highest valuation premiums in prime markets.',
      },
      {
        heading: 'Wellness Suites & Smart Home Integration',
        body: 'Discerning buyers increasingly prioritize seamless home automation, acoustic engineering, private spas, temperature-controlled wine galleries, and dedicated fitness pavilions.',
      },
      {
        heading: 'Timeless Natural Materials',
        body: 'Book-matched marble, architectural white oak, custom bronze hardware, and bespoke Italian millwork age gracefully and preserve long-term collector appeal.',
      },
    ],
  },
  {
    slug: 'the-art-of-choosing-how-to-choose-the-perfect-luxury-home',
    title: 'The Art of Choosing, how to Choose the Perfect Luxury Home',
    date: 'July 7, 2026',
    image: '/assets/veloras/images/6a4c9ccfb4ba1cdd825be1b8_Blog-Image-1-.png',
    excerpt:
      "A luxury home is more than a place to live—it's a reflection of your lifestyle, aspirations, and personal taste.",
    sections: [
      {
        heading: 'Aligning Architecture with Lifestyle',
        body: 'Begin by clarifying how you entertain, travel, and unwind. Whether you envision lock-and-leave penthouse convenience or gated coastal acreage, architectural alignment makes daily living effortless.',
      },
      {
        heading: 'Evaluating Micro-Location & Privacy',
        body: 'Within any prestigious postal code, sun orientation, street privacy, security infrastructure, and proximity to private aviation, dining, and cultural institutions shape both enjoyment and resale liquidity.',
      },
      {
        heading: 'Seeing Beyond the Staging',
        body: 'Focus on ceiling volume, natural daylight, structural integrity, and lot geometry—the irreplaceable fundamentals that define enduring luxury residences.',
      },
    ],
  },
  {
    slug: 'the-benefits-of-working-with-a-luxury-real-estate-advisor',
    title: 'The Benefits of Working with a Luxury Real Estate Advisor',
    date: 'July 7, 2026',
    image:
      '/assets/veloras/images/6a4c9ed3e210184b94ee777e_Agent-Image-10-.png',
    excerpt:
      'Find out how experienced real estate professionals provide exclusive market access, expert negotiation, and personalized guidance.',
    sections: [
      {
        heading: 'Access to Off-Market Inventory',
        body: 'A significant share of landmark estates trade discreetly without ever reaching public portals. A seasoned luxury advisor opens doors to private pocket listings curated specifically for your brief.',
      },
      {
        heading: 'Precision Valuation & Negotiation',
        body: 'High-value properties are one-of-a-kind assets where automated formulas fall short. Advisors synthesize recent private comps, renovation costs, and seller motivation to protect your capital.',
      },
      {
        heading: 'End-to-End Concierge Execution',
        body: 'From coordinating architects, inspectors, and cross-border legal counsel to closing logistics, your advisor manages every detail with complete confidentiality.',
      },
    ],
  },
  {
    slug: 'a-complete-guide-to-buying-your-dream-villa',
    title: 'A Complete Guide to Buying Your Dream Villa',
    date: 'July 7, 2026',
    image:
      '/assets/veloras/images/6a4ca0bd4d7c01e0261ec9f1_Blog-Image-2-1-.png',
    excerpt:
      'From setting a budget to closing the deal, this guide walks you through every step of purchasing a luxury villa with confidence.',
    sections: [
      {
        heading: 'Defining Your Acquisition Brief',
        body: 'Establish target regions, preferred architectural styles, guest accommodation needs, and total ownership budget—including estate management, insurance, and seasonal maintenance.',
      },
      {
        heading: 'Private Tours & Structural Due Diligence',
        body: 'Experience prospective villas at multiple times of day to evaluate natural light, wind patterns, and acoustic serenity, followed by comprehensive coastal or hillside engineering inspections.',
      },
      {
        heading: 'Seamless Closing & Stewardship',
        body: 'Partner with specialized real estate counsel and private banking advisors to structure ownership efficiently and transition smoothly into villa management.',
      },
    ],
  },
  {
    slug: 'how-professional-marketing-elevates-property-sales',
    title: 'How Professional Marketing Elevates Property Sales',
    date: 'July 7, 2026',
    image:
      '/assets/veloras/images/6a4ca0e3ca9ba841ff99004b_Agent-Image-12-1-.png',
    excerpt:
      'Luxury properties continue to attract investors seeking stability, exclusivity, and long-term appreciation.',
    sections: [
      {
        heading: 'Strong Long-Term Appreciation',
        body: 'Luxury properties are typically located in highly desirable neighborhoods where land is scarce and demand remains consistently high. Over time, these properties often appreciate in value, making them a reliable long-term investment.',
      },
      {
        heading: 'Editorial Storytelling & Cinema',
        body: 'Twilight architectural photography, cinema-grade walkthrough films, and tailored print dossiers present a residence as a collectible work of art—attracting qualified international buyers and strengthening pricing power.',
      },
      {
        heading: 'Targeted Global Distribution',
        body: 'Combining private advisor syndication with digital luxury media reaches vetted buyers across New York, London, Geneva, Miami, and Los Angeles—shortening days on market while protecting discretion.',
      },
    ],
  },
];

export const VELORAS_CAREERS: VelorasCareerOpening[] = [
  {
    slug: 'licensed-real-estate-agent',
    title: 'Licensed Real Estate Agent',
    location: 'New York, NY (ON-SITE)',
    summary:
      "As a Licensed Real Estate Agent, you will guide buyers, sellers, and investors through every stage of the property transaction process. You'll build lasting client relationships, provide market insights, and deliver exceptional service while working alongside a supportive team.",
    responsibilities: [
      'Conduct private property tours and bespoke client consultations.',
      'Prepare, structure, and negotiate high-value purchase agreements.',
      'Build and maintain long-term relationships with buyers, sellers, and developers.',
      'Stay informed on luxury market trends, comparable sales, and neighborhood dynamics.',
      'Collaborate with Aurelian’s editorial marketing and operations teams.',
      'Ensure full compliance with all regional real estate regulations.',
    ],
    requirements: [
      'Active Real Estate License in New York.',
      '2+ years of residential or luxury real estate brokerage experience.',
      'Strong negotiation, presentation, and communication skills.',
      'Client-first concierge mindset with strong attention to detail.',
      'Proficiency with modern CRM platforms and digital presentation tools.',
    ],
    benefits: [
      'Industry-leading commission structure and performance incentives.',
      'In-house cinema, branding, and global syndication marketing studio.',
      'Direct mentorship from Aurelian’s senior regional directors.',
    ],
  },
  {
    slug: 'certified-property-appraiser',
    title: 'Certified Property Appraiser',
    location: 'Los Angeles, CA (REMOTE)',
    summary:
      'Deliver precision valuations and market intelligence across coastal California estates, architectural homes, and new developments for private clients and institutional partners.',
    responsibilities: [
      'Conduct comprehensive property inspections and architectural feature audits.',
      'Analyze private comparable sales, land values, and micro-market trajectories.',
      'Produce detailed valuation dossiers for buyers, sellers, and private lenders.',
      'Advise brokerage leadership on listing price strategy and off-market positioning.',
    ],
    requirements: [
      'Certified Residential or General Appraiser credential in California.',
      '3+ years appraising high-value residential or luxury estates.',
      'Deep fluency in valuation modeling, zoning codes, and construction quality.',
      'Exceptional written clarity and analytical rigor.',
    ],
    benefits: [
      'Flexible remote schedule with travel stipend for on-site inspections.',
      'Comprehensive health coverage and continuing education sponsorship.',
      'Collaborative access to proprietary luxury MLS data.',
    ],
  },
  {
    slug: 'real-estate-investment-analyst',
    title: 'Real Estate Investment Analyst',
    location: 'Chicago, IL (HYBRID)',
    summary:
      'Partner with our advisory and new-development teams to model luxury acquisitions, development underwriting, and multi-market portfolio performance.',
    responsibilities: [
      'Build dynamic financial models (DCF, IRR, yield sensitivity) for luxury assets.',
      'Publish quarterly market briefings covering prime residential trends.',
      'Support client acquisition briefs with demographic and absorption research.',
      'Prepare executive investment memos and board-ready visual decks.',
    ],
    requirements: [
      "Bachelor's degree in Finance, Real Estate, Economics, or related field.",
      '2+ years in real estate private equity, investment banking, or brokerage analytics.',
      'Advanced Excel modeling and data visualization skills.',
      'Passion for luxury architecture and global property markets.',
    ],
    benefits: [
      'Hybrid flexibility in our downtown Chicago office.',
      'Competitive base salary plus annual performance bonus.',
      'Clear advancement path into advisory and capital markets.',
    ],
  },
  {
    slug: 'commercial-leasing-consultant',
    title: 'Commercial Leasing Consultant',
    location: 'Houston, TX (ON-SITE)',
    summary:
      'Represent flagship retail spaces, boutique hospitality venues, and mixed-use luxury developments across Houston’s premier commercial corridors.',
    responsibilities: [
      'Source and qualify luxury retail, dining, and executive office tenants.',
      'Lead site tours, lease negotiations, and landlord strategy briefings.',
      'Develop bespoke tenant-mix recommendations for new luxury developments.',
      'Maintain active relationships with regional developers and ownership groups.',
    ],
    requirements: [
      'Active Texas Real Estate License with commercial leasing track record.',
      '3+ years negotiating commercial or mixed-use lease agreements.',
      'Strong local Houston market network and persuasive communication style.',
      'Self-driven mindset with disciplined pipeline management.',
    ],
    benefits: [
      'Uncapped commission potential and flagship portfolio access.',
      'Dedicated marketing, PR, and research support.',
      'Full benefits package and executive networking events.',
    ],
  },
];
