import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutAndDevelopments } from './components/AboutAndDevelopments';
import { CtaSection, FooterSection } from './components/CtaAndFooter';
import { HeroAndBrand } from './components/HeroAndBrand';
import { ListingPageView } from './components/ListingPages';
import {
  LocationsSection,
  ResultSection,
} from './components/LocationsAndResults';
import { Navbar, type CartItem, type VelorasRoute } from './components/Navbar';
import { NewDevelopmentPageView } from './components/NewDevelopmentPage';
import { NotFoundPage } from './components/NotFoundPage';
import {
  FeaturedPropertiesSection,
  PremiumPropertiesSection,
} from './components/PropertiesSection';
import { PropertyDetailPage } from './components/PropertyDetailPage';
import {
  TestimonialSection,
  VirtualTourSection,
} from './components/VirtualTourAndTestimonials';
import {
  BUY_PAGE_PROPERTIES,
  FEATURED_PROPERTIES,
  PREMIUM_PROPERTIES,
  RENT_PAGE_PROPERTIES,
  SELL_PAGE_PROPERTIES,
  type VelorasProperty,
} from './data/velorasData';

interface ListingsApiResponse {
  configured: boolean;
  featured: VelorasProperty[];
  premium: VelorasProperty[];
}

interface ParsedLocation {
  route: VelorasRoute | '/properties' | '/404';
  propertySlug: string | null;
}

function parsePathname(pathname: string): ParsedLocation {
  const clean = pathname.replace(/\/+$/, '');
  const lower = clean.toLowerCase();
  if (lower === '' || lower === '/') {
    return { route: '/', propertySlug: null };
  }
  if (lower === '/buy') return { route: '/buy', propertySlug: null };
  if (lower === '/sell') return { route: '/sell', propertySlug: null };
  if (lower === '/rent') return { route: '/rent', propertySlug: null };
  if (lower === '/new-development') {
    return { route: '/new-development', propertySlug: null };
  }
  if (lower.startsWith('/properties/')) {
    const slug = decodeURIComponent(clean.slice('/properties/'.length));
    if (slug) {
      return { route: '/properties', propertySlug: slug };
    }
  }
  return { route: '/404', propertySlug: null };
}

const ROUTE_TITLES: Record<VelorasRoute, string> = {
  '/': 'Veloras - Luxury Real Estate',
  '/buy': 'Buy | Veloras - Luxury Real Estate',
  '/sell': 'Sell | Veloras - Luxury Real Estate',
  '/rent': 'Rent | Veloras - Luxury Real Estate',
  '/new-development': 'New Development | Veloras - Luxury Real Estate',
};

const ROUTE_DEFAULT_SERVICE: Record<VelorasRoute, string> = {
  '/': '',
  '/buy': 'Buy a Property',
  '/sell': 'Sell a Property',
  '/rent': 'Rent a Property',
  '/new-development': 'Buy a Property',
};

export function App() {
  const [locationState, setLocationState] = useState<ParsedLocation>(() =>
    parsePathname(window.location.pathname)
  );
  const [previousRoute, setPreviousRoute] = useState<VelorasRoute>('/buy');
  const [buyInitialSearch, setBuyInitialSearch] = useState<string>('');
  const [liveFeatured, setLiveFeatured] = useState<VelorasProperty[]>([]);
  const [livePremium, setLivePremium] = useState<VelorasProperty[]>([]);
  const [listingsLoaded, setListingsLoaded] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [activePropertyCache, setActivePropertyCache] =
    useState<VelorasProperty | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [prefilledMessage, setPrefilledMessage] = useState<string>('');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setLocationState(parsePathname(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadLuxuryListings() {
      try {
        const res = await fetch('/api/listings');
        if (!res.ok) return;
        const data = (await res.json()) as ListingsApiResponse;
        if (cancelled || !data.configured) return;

        if (Array.isArray(data.featured) && data.featured.length > 0) {
          setLiveFeatured(data.featured);
        }

        if (Array.isArray(data.premium) && data.premium.length > 0) {
          setLivePremium(data.premium);
        }
      } catch {
        // Keep curated Veloras luxury residences seamlessly if API is unavailable
      } finally {
        if (!cancelled) {
          setListingsLoaded(true);
        }
      }
    }

    loadLuxuryListings();
    return () => {
      cancelled = true;
    };
  }, []);

  const allLiveLuxury = useMemo(
    () => [...liveFeatured, ...livePremium],
    [liveFeatured, livePremium]
  );

  const allKnownProperties = useMemo(() => {
    const seen = new Set<string>();
    const list: VelorasProperty[] = [];
    for (const item of [
      ...FEATURED_PROPERTIES,
      ...PREMIUM_PROPERTIES,
      ...allLiveLuxury,
    ]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        list.push(item);
      }
    }
    return list;
  }, [allLiveLuxury]);

  const activeProperty = useMemo<VelorasProperty | null>(() => {
    if (locationState.route !== '/properties') return null;
    if (
      activePropertyCache &&
      activePropertyCache.slug === locationState.propertySlug
    ) {
      return activePropertyCache;
    }
    const found = allKnownProperties.find(
      (p) => p.slug === locationState.propertySlug
    );
    return found || null;
  }, [
    activePropertyCache,
    allKnownProperties,
    locationState.propertySlug,
    locationState.route,
  ]);

  const isNotFound =
    locationState.route === '/404' ||
    (locationState.route === '/properties' &&
      listingsLoaded &&
      !activeProperty);

  useEffect(() => {
    if (isNotFound) {
      document.title = 'Page Not Found | Veloras';
    } else if (locationState.route === '/properties' && activeProperty) {
      document.title = `${activeProperty.title} | Veloras`;
    } else if (
      locationState.route !== '/properties' &&
      locationState.route !== '/404'
    ) {
      document.title = ROUTE_TITLES[locationState.route];
    }
  }, [activeProperty, isNotFound, locationState.route]);

  const handleNavigateRoute = useCallback(
    (route: VelorasRoute, initialSearch = '') => {
      setActiveFilter(null);
      setBuyInitialSearch(route === '/buy' ? initialSearch : '');
      if (window.location.pathname !== route) {
        window.history.pushState({}, '', route);
      }
      setLocationState({ route, propertySlug: null });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleOpenProperty = useCallback(
    (property: VelorasProperty) => {
      if (
        locationState.route !== '/properties' &&
        locationState.route !== '/404'
      ) {
        setPreviousRoute(locationState.route);
      }
      setActivePropertyCache(property);
      const targetPath = `/properties/${encodeURIComponent(property.slug)}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      setLocationState({ route: '/properties', propertySlug: property.slug });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [locationState.route]
  );

  const handleNavigateSection = useCallback(
    (sectionId: string, categoryFilter?: string | null) => {
      if (categoryFilter !== undefined) {
        setActiveFilter(categoryFilter);
      }

      if (sectionId === 'contact' && cartItems.length > 0 && !prefilledMessage) {
        const titles = cartItems.map((i) => i.property.title).join(', ');
        setPrefilledMessage(
          `I would like to arrange a private consultation regarding: ${titles}.`
        );
      }

      if (
        (sectionId === 'contact' || sectionId === 'footer') &&
        !isNotFound
      ) {
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }

      if (locationState.route !== '/') {
        window.history.pushState({}, '', '/');
        setLocationState({ route: '/', propertySlug: null });
        window.setTimeout(() => {
          const target = document.getElementById(sectionId);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 60);
        return;
      }

      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [cartItems, isNotFound, locationState.route, prefilledMessage]
  );

  const handleSelectRegion = useCallback((regionName: string) => {
    setActiveFilter(regionName);
    const el = document.getElementById('properties');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleToggleCart = useCallback((property: VelorasProperty) => {
    setCartItems((prev) => {
      const exists = prev.some((item) => item.property.id === property.id);
      if (exists) {
        return prev.filter((item) => item.property.id !== property.id);
      }
      return [...prev, { property, quantity: 1 }];
    });
  }, []);

  const handleRemoveCartItem = useCallback((propertyId: string) => {
    setCartItems((prev) =>
      prev.filter((item) => item.property.id !== propertyId)
    );
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleScheduleTour = useCallback((property: VelorasProperty) => {
    const mlsSuffix = property.mlsNumber ? ` [MLS #${property.mlsNumber}]` : '';
    setPrefilledMessage(
      `I would like to schedule a private tour for ${property.title} (${property.price})${mlsSuffix}. Please share available viewing times.`
    );
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleFinancingInquiry = useCallback((property: VelorasProperty) => {
    const mlsSuffix = property.mlsNumber ? ` [MLS #${property.mlsNumber}]` : '';
    setPrefilledMessage(
      `I would like private advisor guidance and financing/pre-qualification options for ${property.title} (${property.price})${mlsSuffix}.`
    );
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const liveSaleLuxury = useMemo(() => {
    const sales = allLiveLuxury.filter((p) => p.category !== 'For Rent');
    return sales.length > 0 ? sales : allLiveLuxury;
  }, [allLiveLuxury]);

  const liveRentLuxury = useMemo(() => {
    const rentals = allLiveLuxury.filter((p) => p.category === 'For Rent');
    const rest = allLiveLuxury.filter((p) => p.category !== 'For Rent');
    return [...rentals, ...rest];
  }, [allLiveLuxury]);

  const relatedProperties = useMemo(() => {
    if (!activeProperty) return FEATURED_PROPERTIES.slice(0, 3);
    return FEATURED_PROPERTIES.filter((p) => p.id !== activeProperty.id).slice(
      0,
      3
    );
  }, [activeProperty]);

  const navActiveRoute: VelorasRoute =
    locationState.route === '/properties' || locationState.route === '/404'
      ? '/'
      : locationState.route;

  const ctaDefaultService =
    locationState.route === '/properties'
      ? activeProperty?.category === 'For Rent'
        ? 'Rent a Property'
        : 'Buy a Property'
      : locationState.route === '/404'
        ? ''
        : ROUTE_DEFAULT_SERVICE[locationState.route];

  return (
    <div className="page-wrapper">
      {mapsQuotaExceeded && (
        <div className="veloras-gmp-quota-bar">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        currentRoute={navActiveRoute}
        cartItems={cartItems}
        onRemoveCartItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onNavigateRoute={handleNavigateRoute}
        onNavigateSection={handleNavigateSection}
        onOpenProperty={handleOpenProperty}
        firstProperty={PREMIUM_PROPERTIES[2] || FEATURED_PROPERTIES[0]}
      />

      {isNotFound && (
        <NotFoundPage onGoHome={() => handleNavigateRoute('/')} />
      )}

      {!isNotFound && locationState.route === '/' && (
        <>
          <HeroAndBrand
            onNavigateContact={() => handleNavigateSection('contact')}
          />

          <FeaturedPropertiesSection
            properties={FEATURED_PROPERTIES}
            liveProperties={allLiveLuxury}
            activeFilter={activeFilter}
            onClearFilter={() => setActiveFilter(null)}
            onSelectProperty={handleOpenProperty}
            onViewMore={() => handleNavigateRoute('/buy')}
          />

          <AboutAndDevelopments
            onSelectRegion={handleSelectRegion}
            onViewAllDevelopments={() =>
              handleNavigateRoute('/new-development')
            }
          />

          <LocationsSection onSelectRegion={handleSelectRegion} />

          <PremiumPropertiesSection
            properties={PREMIUM_PROPERTIES}
            liveProperties={
              livePremium.length > 0 ? livePremium : liveFeatured
            }
            onSelectProperty={handleOpenProperty}
          />

          <ResultSection />

          <VirtualTourSection />

          <TestimonialSection />
        </>
      )}

      {!isNotFound && locationState.route === '/buy' && (
        <ListingPageView
          variant="buy"
          curatedProperties={BUY_PAGE_PROPERTIES}
          liveProperties={liveSaleLuxury}
          initialSearch={buyInitialSearch}
          onSelectProperty={handleOpenProperty}
        />
      )}

      {!isNotFound && locationState.route === '/sell' && (
        <ListingPageView
          variant="sell"
          curatedProperties={SELL_PAGE_PROPERTIES}
          liveProperties={allLiveLuxury}
          onSelectProperty={handleOpenProperty}
        />
      )}

      {!isNotFound && locationState.route === '/rent' && (
        <ListingPageView
          variant="rent"
          curatedProperties={RENT_PAGE_PROPERTIES}
          liveProperties={liveRentLuxury}
          onSelectProperty={handleOpenProperty}
        />
      )}

      {!isNotFound && locationState.route === '/new-development' && (
        <NewDevelopmentPageView
          onSelectDevelopment={(cityName) =>
            handleNavigateRoute('/buy', cityName)
          }
        />
      )}

      {!isNotFound && locationState.route === '/properties' && activeProperty && (
        <PropertyDetailPage
          property={activeProperty}
          relatedProperties={relatedProperties}
          isSaved={cartItems.some(
            (item) => item.property.id === activeProperty.id
          )}
          onBack={() => handleNavigateRoute(previousRoute)}
          onToggleSave={handleToggleCart}
          onScheduleTour={handleScheduleTour}
          onFinancingInquiry={handleFinancingInquiry}
          onSelectProperty={handleOpenProperty}
          onViewMoreProperties={() => handleNavigateRoute('/buy')}
        />
      )}

      {!isNotFound && (
        <CtaSection
          prefilledMessage={prefilledMessage}
          defaultService={ctaDefaultService}
        />
      )}

      <FooterSection
        onNavigateRoute={handleNavigateRoute}
        onNavigateSection={handleNavigateSection}
      />
    </div>
  );
}

export default App;
