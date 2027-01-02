import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutAndDevelopments } from './components/AboutAndDevelopments';
import {
  AboutPage,
  AgentDetailPage,
  AgentsPage,
  ContactPage,
} from './components/AboutContactAgentsPages';
import {
  BlogDetailPage,
  BlogsPage,
  CareerDetailPage,
  CareersPage,
  LicensePage,
} from './components/BlogsLicenseCareersPages';
import { CtaSection, FooterSection } from './components/CtaAndFooter';
import { ComparePropertiesModal } from './components/ComparePropertiesModal';
import { HeroAndBrand } from './components/HeroAndBrand';
import { PrivacyPolicyPage, TermsOfServicePage } from './components/LegalPages';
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
import { AdminDashboardPage } from './components/AdminDashboardPage';
import {
  ClientDashboardPage,
  type DashboardSectionKey,
} from './components/ClientDashboardPage';
import { LoginPage } from './components/LoginPage';
import { useFirebase } from './context/FirebaseContext';
import {
  BUY_PAGE_PROPERTIES,
  FEATURED_PROPERTIES,
  PREMIUM_PROPERTIES,
  RENT_PAGE_PROPERTIES,
  SELL_PAGE_PROPERTIES,
  type VelorasProperty,
} from './data/velorasData';
import { GLOBAL_LUXURY_CATALOG } from './data/globalLuxuryCatalog';
import {
  VELORAS_AGENTS,
  VELORAS_BLOGS,
  VELORAS_CAREERS,
} from './data/velorasPagesData';
import { useHomeGsapAnimations } from './hooks/useHomeGsapAnimations';

interface ListingsApiResponse {
  configured: boolean;
  primarySource?: 'rapidapi' | 'none';
  featured: VelorasProperty[];
  premium: VelorasProperty[];
  all?: VelorasProperty[];
}

type AppRouteKey =
  | VelorasRoute
  | '/properties'
  | '/agent-detail'
  | '/blog-detail'
  | '/career-detail'
  | '/404';

interface ParsedLocation {
  route: AppRouteKey;
  slug: string | null;
}

function parsePathname(pathname: string): ParsedLocation {
  const clean = pathname.replace(/\/+$/, '');
  const lower = clean.toLowerCase();
  if (lower === '' || lower === '/') {
    return { route: '/', slug: null };
  }
  if (lower === '/buy') return { route: '/buy', slug: null };
  if (lower === '/sell') return { route: '/sell', slug: null };
  if (lower === '/rent') return { route: '/rent', slug: null };
  if (lower === '/new-development') {
    return { route: '/new-development', slug: null };
  }
  if (lower === '/about') return { route: '/about', slug: null };
  if (lower === '/contact') return { route: '/contact', slug: null };
  if (lower === '/agents') return { route: '/agents', slug: null };
  if (lower === '/blogs') return { route: '/blogs', slug: null };
  if (lower === '/license') return { route: '/license', slug: null };
  if (lower === '/careers') return { route: '/careers', slug: null };
  if (lower === '/privacy') return { route: '/privacy', slug: null };
  if (lower === '/terms') return { route: '/terms', slug: null };
  if (lower === '/login') return { route: '/login', slug: null };
  if (lower === '/dashboard') return { route: '/dashboard', slug: null };
  if (lower === '/admin' || lower === '/admin/login') {
    return { route: '/admin', slug: null };
  }

  if (lower.startsWith('/properties/')) {
    const slug = decodeURIComponent(clean.slice('/properties/'.length));
    if (slug) return { route: '/properties', slug };
  }
  if (lower.startsWith('/agents/')) {
    const slug = decodeURIComponent(clean.slice('/agents/'.length));
    if (slug) return { route: '/agent-detail', slug };
  }
  if (lower.startsWith('/blogs/')) {
    const slug = decodeURIComponent(clean.slice('/blogs/'.length));
    if (slug) return { route: '/blog-detail', slug };
  }
  if (lower.startsWith('/career/')) {
    const slug = decodeURIComponent(clean.slice('/career/'.length));
    if (slug) return { route: '/career-detail', slug };
  }
  if (lower.startsWith('/careers/')) {
    const slug = decodeURIComponent(clean.slice('/careers/'.length));
    if (slug) return { route: '/career-detail', slug };
  }
  return { route: '/404', slug: null };
}

const ROUTE_TITLES: Record<VelorasRoute, string> = {
  '/': 'Aurelian Private Estates — Luxury Real Estate',
  '/buy': 'Buy | Aurelian Private Estates',
  '/sell': 'Sell | Aurelian Private Estates',
  '/rent': 'Rent | Aurelian Private Estates',
  '/new-development': 'New Development | Aurelian Private Estates',
  '/about': 'About Us | Aurelian Private Estates',
  '/contact': 'Contact | Aurelian Private Estates',
  '/agents': 'Our Advisors | Aurelian Private Estates',
  '/blogs': 'Insight & Journal | Aurelian Private Estates',
  '/license': 'Brokerage Licenses | Aurelian Private Estates',
  '/careers': 'Careers | Aurelian Private Estates',
  '/privacy': 'Privacy Policy | Aurelian Private Estates',
  '/terms': 'Terms of Service & Compliance | Aurelian Private Estates',
  '/login': 'Sign in | Aurelian Private Estates',
  '/dashboard': 'Private Client Portal | Aurelian Private Estates',
  '/admin': 'Admin Listing Studio | Aurelian Private Estates',
};

const ROUTE_DEFAULT_SERVICE: Record<VelorasRoute, string> = {
  '/': '',
  '/buy': 'Buy a Property',
  '/sell': 'Sell a Property',
  '/rent': 'Rent a Property',
  '/new-development': 'Buy a Property',
  '/about': '',
  '/contact': '',
  '/agents': '',
  '/blogs': '',
  '/license': '',
  '/careers': '',
  '/privacy': '',
  '/terms': '',
  '/login': '',
  '/dashboard': '',
  '/admin': '',
};

export function App() {
  const {
    authReady,
    user,
    savedProperties,
    publicListings,
    offMarketListings,
    allAdminListings,
    hiddenCatalogIds,
    liveMandatesOnly,
    toggleSavedProperty,
  } = useFirebase();

  const [locationState, setLocationState] = useState<ParsedLocation>(() =>
    parsePathname(window.location.pathname)
  );
  const [previousRoute, setPreviousRoute] = useState<VelorasRoute>('/buy');
  const [buyInitialSearch, setBuyInitialSearch] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('region') || '';
    } catch {
      return '';
    }
  });
  const [liveFeatured, setLiveFeatured] = useState<VelorasProperty[]>([]);
  const [livePremium, setLivePremium] = useState<VelorasProperty[]>([]);
  const [liveAllApi, setLiveAllApi] = useState<VelorasProperty[]>([]);
  const [listingsLoaded, setListingsLoaded] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [activePropertyCache, setActivePropertyCache] =
    useState<VelorasProperty | null>(null);
  const [guestCartItems, setGuestCartItems] = useState<CartItem[]>([]);
  const [prefilledMessage, setPrefilledMessage] = useState<string>('');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [dashboardSection, setDashboardSection] =
    useState<DashboardSectionKey>('your-home');
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('veloras_recently_viewed');
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 18)
        : [];
    } catch {
      return [];
    }
  });

  const isSignedInClient = Boolean(user?.emailVerified);

  const cartItems = useMemo<CartItem[]>(() => {
    if (isSignedInClient) {
      return savedProperties.map((property) => ({ property, quantity: 1 }));
    }
    return guestCartItems;
  }, [isSignedInClient, savedProperties, guestCartItems]);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setLocationState(parsePathname(window.location.pathname));
      try {
        const params = new URLSearchParams(window.location.search);
        setBuyInitialSearch(params.get('region') || '');
      } catch {
        setBuyInitialSearch('');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (authReady && user && locationState.route === '/login') {
      window.history.replaceState({}, '', '/dashboard');
      setLocationState({ route: '/dashboard', slug: null });
    }
  }, [authReady, user, locationState.route]);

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

        if (Array.isArray(data.all) && data.all.length > 0) {
          setLiveAllApi(data.all);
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

  const handleSearchLiveCity = useCallback(async (cityQuery: string) => {
    const cleaned = cityQuery.trim();
    if (!cleaned) return;
    try {
      const res = await fetch(
        `/api/listings?city=${encodeURIComponent(cleaned)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as ListingsApiResponse;
      if (!data.configured) return;
      const incoming = Array.isArray(data.all)
        ? data.all
        : [...(data.featured || []), ...(data.premium || [])];
      if (incoming.length > 0) {
        setLiveAllApi((prev) => {
          const seen = new Set<string>();
          const merged: VelorasProperty[] = [];
          for (const item of [...incoming, ...prev]) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
          return merged;
        });
      }
    } catch {
      // Keep current catalog if city query fails
    }
  }, []);

  const publicOverrideById = useMemo(() => {
    const map = new Map<string, VelorasProperty>();
    for (const item of publicListings) {
      map.set(item.id, item);
    }
    return map;
  }, [publicListings]);

  const applyPublicOverrides = useCallback(
    (items: VelorasProperty[]): VelorasProperty[] => {
      const result: VelorasProperty[] = [];
      for (const item of items) {
        const publicOverride = publicOverrideById.get(item.id);
        if (publicOverride) {
          result.push(publicOverride);
          continue;
        }
        if (hiddenCatalogIds.has(item.id)) {
          continue;
        }
        result.push(item);
      }
      return result;
    },
    [publicOverrideById, hiddenCatalogIds]
  );

  const effectiveFeaturedProperties = useMemo(
    () =>
      liveMandatesOnly
        ? publicListings.slice(0, 6)
        : applyPublicOverrides(FEATURED_PROPERTIES),
    [applyPublicOverrides, liveMandatesOnly, publicListings]
  );

  const effectivePremiumProperties = useMemo(
    () =>
      liveMandatesOnly
        ? publicListings.slice(0, 6)
        : applyPublicOverrides(PREMIUM_PROPERTIES),
    [applyPublicOverrides, liveMandatesOnly, publicListings]
  );

  const effectiveBuyCurated = useMemo(
    () =>
      liveMandatesOnly
        ? publicListings.filter((item) => item.category !== 'For Rent')
        : applyPublicOverrides(BUY_PAGE_PROPERTIES),
    [applyPublicOverrides, liveMandatesOnly, publicListings]
  );

  const effectiveSellCurated = useMemo(
    () =>
      liveMandatesOnly
        ? publicListings
        : applyPublicOverrides(SELL_PAGE_PROPERTIES),
    [applyPublicOverrides, liveMandatesOnly, publicListings]
  );

  const effectiveRentCurated = useMemo(
    () =>
      liveMandatesOnly
        ? publicListings.filter((item) => item.category === 'For Rent')
        : applyPublicOverrides(RENT_PAGE_PROPERTIES),
    [applyPublicOverrides, liveMandatesOnly, publicListings]
  );

  const allLiveLuxury = useMemo(() => {
    if (liveMandatesOnly) {
      return [...publicListings];
    }
    const seen = new Set<string>();
    const merged: VelorasProperty[] = [];
    for (const item of [
      ...publicListings,
      ...liveAllApi,
      ...liveFeatured,
      ...livePremium,
      ...GLOBAL_LUXURY_CATALOG,
    ]) {
      if (seen.has(item.id)) continue;
      const publicOverride = publicOverrideById.get(item.id);
      if (publicOverride) {
        seen.add(item.id);
        merged.push(publicOverride);
        continue;
      }
      if (hiddenCatalogIds.has(item.id)) {
        seen.add(item.id);
        continue;
      }
      seen.add(item.id);
      merged.push(item);
    }
    return merged;
  }, [
    liveMandatesOnly,
    publicListings,
    liveAllApi,
    liveFeatured,
    livePremium,
    publicOverrideById,
    hiddenCatalogIds,
  ]);

  const allKnownProperties = useMemo(() => {
    const seen = new Set<string>();
    const list: VelorasProperty[] = [];
    for (const item of [
      ...allAdminListings,
      ...publicListings,
      ...offMarketListings,
      ...effectiveFeaturedProperties,
      ...effectivePremiumProperties,
      ...allLiveLuxury,
      ...FEATURED_PROPERTIES,
      ...PREMIUM_PROPERTIES,
      ...GLOBAL_LUXURY_CATALOG,
    ]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        list.push(item);
      }
    }
    return list;
  }, [
    allAdminListings,
    publicListings,
    offMarketListings,
    effectiveFeaturedProperties,
    effectivePremiumProperties,
    allLiveLuxury,
  ]);

  const activeProperty = useMemo<VelorasProperty | null>(() => {
    if (locationState.route !== '/properties') return null;
    // Prefer freshest live/admin-overridden record over cached snapshot
    const found = allKnownProperties.find((p) => p.slug === locationState.slug);
    if (found) return found;
    if (
      activePropertyCache &&
      activePropertyCache.slug === locationState.slug
    ) {
      return activePropertyCache;
    }
    return null;
  }, [
    activePropertyCache,
    allKnownProperties,
    locationState.slug,
    locationState.route,
  ]);

  const activeAgent = useMemo(() => {
    if (locationState.route !== '/agent-detail' || !locationState.slug) {
      return null;
    }
    return VELORAS_AGENTS.find((a) => a.slug === locationState.slug) || null;
  }, [locationState.route, locationState.slug]);

  const activeBlog = useMemo(() => {
    if (locationState.route !== '/blog-detail' || !locationState.slug) {
      return null;
    }
    return VELORAS_BLOGS.find((b) => b.slug === locationState.slug) || null;
  }, [locationState.route, locationState.slug]);

  const activeCareer = useMemo(() => {
    if (locationState.route !== '/career-detail' || !locationState.slug) {
      return null;
    }
    return VELORAS_CAREERS.find((c) => c.slug === locationState.slug) || null;
  }, [locationState.route, locationState.slug]);

  const isNotFound =
    locationState.route === '/404' ||
    (locationState.route === '/properties' &&
      listingsLoaded &&
      !activeProperty) ||
    (locationState.route === '/agent-detail' && !activeAgent) ||
    (locationState.route === '/blog-detail' && !activeBlog) ||
    (locationState.route === '/career-detail' && !activeCareer);

  useEffect(() => {
    if (isNotFound) {
      document.title = 'Page Not Found | Aurelian Private Estates';
    } else if (locationState.route === '/properties' && activeProperty) {
      document.title = `${activeProperty.title} | Aurelian Private Estates`;
    } else if (locationState.route === '/agent-detail' && activeAgent) {
      document.title = `${activeAgent.name} | Aurelian Advisors`;
    } else if (locationState.route === '/blog-detail' && activeBlog) {
      document.title = `${activeBlog.title} | Aurelian Insight`;
    } else if (locationState.route === '/career-detail' && activeCareer) {
      document.title = `${activeCareer.title} | Aurelian Careers`;
    } else if (locationState.route in ROUTE_TITLES) {
      document.title = ROUTE_TITLES[locationState.route as VelorasRoute];
    }
  }, [
    activeAgent,
    activeBlog,
    activeCareer,
    activeProperty,
    isNotFound,
    locationState.route,
  ]);

  const handleNavigateRoute = useCallback(
    (route: VelorasRoute, initialSearch = '') => {
      setActiveFilter(null);
      const regionParam =
        (route === '/buy' || route === '/rent' || route === '/sell') &&
        initialSearch.trim()
          ? initialSearch.trim()
          : '';
      setBuyInitialSearch(regionParam);
      const nextUrl = regionParam
        ? `${route}?region=${encodeURIComponent(regionParam)}`
        : route;
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
      setLocationState({ route, slug: null });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleOpenProperty = useCallback(
    (property: VelorasProperty) => {
      if (locationState.route in ROUTE_TITLES) {
        setPreviousRoute(locationState.route as VelorasRoute);
      }
      setActivePropertyCache(property);
      setRecentlyViewedIds((prev) => {
        const next = [
          property.id,
          ...prev.filter((id) => id !== property.id),
        ].slice(0, 18);
        try {
          window.localStorage.setItem(
            'veloras_recently_viewed',
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      const targetPath = `/properties/${encodeURIComponent(property.slug)}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      setLocationState({ route: '/properties', slug: property.slug });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [locationState.route]
  );

  const handleOpenDashboardSection = useCallback(
    (section: DashboardSectionKey) => {
      setDashboardSection(section);
      if (window.location.pathname !== '/dashboard') {
        window.history.pushState({}, '', '/dashboard');
      }
      setLocationState({ route: '/dashboard', slug: null });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleOpenAgent = useCallback((slug: string) => {
    const targetPath = `/agents/${encodeURIComponent(slug)}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setLocationState({ route: '/agent-detail', slug });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenBlog = useCallback((slug: string) => {
    const targetPath = `/blogs/${encodeURIComponent(slug)}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setLocationState({ route: '/blog-detail', slug });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenCareer = useCallback((slug: string) => {
    const targetPath = `/career/${encodeURIComponent(slug)}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setLocationState({ route: '/career-detail', slug });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleApplyCareer = useCallback((roleTitle: string) => {
    setPrefilledMessage(
      `I would like to apply for the ${roleTitle} position at Aurelian Private Estates. Please share the next steps to submit my portfolio and credentials.`
    );
    if (window.location.pathname !== '/contact') {
      window.history.pushState({}, '', '/contact');
    }
    setLocationState({ route: '/contact', slug: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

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
        setLocationState({ route: '/', slug: null });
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

  const handleSelectRegion = useCallback(
    (regionName: string) => {
      handleNavigateRoute('/buy', regionName);
    },
    [handleNavigateRoute]
  );

  const handleToggleCart = useCallback(
    (property: VelorasProperty) => {
      if (isSignedInClient) {
        void toggleSavedProperty(property);
        return;
      }
      setGuestCartItems((prev) => {
        const exists = prev.some((item) => item.property.id === property.id);
        if (exists) {
          return prev.filter((item) => item.property.id !== property.id);
        }
        return [...prev, { property, quantity: 1 }];
      });
    },
    [isSignedInClient, toggleSavedProperty]
  );

  const handleRemoveCartItem = useCallback(
    (propertyId: string) => {
      if (isSignedInClient) {
        const target = savedProperties.find((p) => p.id === propertyId);
        if (target) {
          void toggleSavedProperty(target);
        }
        return;
      }
      setGuestCartItems((prev) =>
        prev.filter((item) => item.property.id !== propertyId)
      );
    },
    [isSignedInClient, savedProperties, toggleSavedProperty]
  );

  const handleClearCart = useCallback(() => {
    if (isSignedInClient) {
      for (const prop of savedProperties) {
        void toggleSavedProperty(prop);
      }
      return;
    }
    setGuestCartItems([]);
  }, [isSignedInClient, savedProperties, toggleSavedProperty]);

  const handleScheduleTour = useCallback(
    (property: VelorasProperty) => {
      const mlsSuffix = property.mlsNumber ? ` [MLS #${property.mlsNumber}]` : '';
      setPrefilledMessage(
        `I would like to schedule a private tour for ${property.title} (${property.price})${mlsSuffix}. Please share available viewing times.`
      );
      const contactEl = document.getElementById('contact');
      if (contactEl) {
        contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      handleNavigateRoute('/contact');
    },
    [handleNavigateRoute]
  );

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

  const recentlyViewedProperties = useMemo(() => {
    const byId = new Map(allKnownProperties.map((p) => [p.id, p]));
    return recentlyViewedIds
      .map((id) => byId.get(id))
      .filter((p): p is VelorasProperty => Boolean(p));
  }, [allKnownProperties, recentlyViewedIds]);

  const relatedProperties = useMemo(() => {
    const pool =
      effectiveFeaturedProperties.length > 0
        ? effectiveFeaturedProperties
        : allLiveLuxury;
    if (!activeProperty) return pool.slice(0, 3);
    return pool.filter((p) => p.id !== activeProperty.id).slice(0, 3);
  }, [activeProperty, effectiveFeaturedProperties, allLiveLuxury]);

  const navActiveRoute: VelorasRoute =
    locationState.route === '/agent-detail'
      ? '/agents'
      : locationState.route === '/blog-detail'
        ? '/blogs'
        : locationState.route === '/career-detail'
          ? '/careers'
          : locationState.route in ROUTE_TITLES
            ? (locationState.route as VelorasRoute)
            : '/';

  const ctaDefaultService =
    locationState.route === '/properties'
      ? activeProperty?.category === 'For Rent'
        ? 'Rent a Property'
        : 'Buy a Property'
      : locationState.route in ROUTE_DEFAULT_SERVICE
        ? ROUTE_DEFAULT_SERVICE[locationState.route as VelorasRoute]
        : '';

  const isFullScreenLogin =
    !isNotFound &&
    authReady &&
    !user &&
    (locationState.route === '/login' ||
      locationState.route === '/dashboard' ||
      locationState.route === '/admin');

  const pageWrapperRef = useRef<HTMLDivElement | null>(null);
  useHomeGsapAnimations(
    pageWrapperRef,
    !isNotFound && locationState.route === '/'
  );

  return (
    <div ref={pageWrapperRef} className="page-wrapper">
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

      {!isFullScreenLogin && (
        <Navbar
          currentRoute={navActiveRoute}
          searchableProperties={allLiveLuxury}
          cartItems={cartItems}
          onRemoveCartItem={handleRemoveCartItem}
          onClearCart={handleClearCart}
          onNavigateRoute={handleNavigateRoute}
          onNavigateSection={handleNavigateSection}
          onOpenDashboardSection={handleOpenDashboardSection}
          onOpenProperty={handleOpenProperty}
          firstProperty={
            allLiveLuxury[0] || PREMIUM_PROPERTIES[2] || FEATURED_PROPERTIES[0]
          }
        />
      )}

      {isNotFound && (
        <NotFoundPage onGoHome={() => handleNavigateRoute('/')} />
      )}

      {!isNotFound && locationState.route === '/' && (
        <>
          <HeroAndBrand
            onNavigateContact={() => handleNavigateSection('contact')}
          />

          <FeaturedPropertiesSection
            properties={effectiveFeaturedProperties}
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
            properties={effectivePremiumProperties}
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
          curatedProperties={effectiveBuyCurated}
          liveProperties={liveSaleLuxury}
          onSearchLiveCity={handleSearchLiveCity}
          initialSearch={buyInitialSearch}
          onSelectProperty={handleOpenProperty}
        />
      )}

      {!isNotFound && locationState.route === '/sell' && (
        <ListingPageView
          variant="sell"
          curatedProperties={effectiveSellCurated}
          liveProperties={allLiveLuxury}
          onSearchLiveCity={handleSearchLiveCity}
          onSelectProperty={handleOpenProperty}
        />
      )}

      {!isNotFound && locationState.route === '/rent' && (
        <ListingPageView
          variant="rent"
          curatedProperties={effectiveRentCurated}
          liveProperties={liveRentLuxury}
          onSearchLiveCity={handleSearchLiveCity}
          initialSearch={buyInitialSearch}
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

      {!isNotFound && locationState.route === '/about' && <AboutPage />}

      {!isNotFound && locationState.route === '/contact' && (
        <ContactPage prefilledMessage={prefilledMessage} />
      )}

      {!isNotFound && locationState.route === '/agents' && (
        <AgentsPage onSelectAgent={handleOpenAgent} />
      )}

      {!isNotFound && locationState.route === '/agent-detail' && activeAgent && (
        <AgentDetailPage
          agent={activeAgent}
          onBackToAgents={() => handleNavigateRoute('/agents')}
        />
      )}

      {!isNotFound && locationState.route === '/blogs' && (
        <BlogsPage onSelectBlog={handleOpenBlog} />
      )}

      {!isNotFound && locationState.route === '/blog-detail' && activeBlog && (
        <BlogDetailPage
          article={activeBlog}
          onBackToBlogs={() => handleNavigateRoute('/blogs')}
        />
      )}

      {!isNotFound && locationState.route === '/license' && <LicensePage />}

      {!isNotFound && locationState.route === '/privacy' && (
        <PrivacyPolicyPage onNavigateRoute={handleNavigateRoute} />
      )}

      {!isNotFound && locationState.route === '/terms' && (
        <TermsOfServicePage onNavigateRoute={handleNavigateRoute} />
      )}

      {!isNotFound && locationState.route === '/careers' && (
        <CareersPage onSelectCareer={handleOpenCareer} />
      )}

      {!isNotFound &&
        locationState.route === '/career-detail' &&
        activeCareer && (
          <CareerDetailPage
            career={activeCareer}
            onApply={handleApplyCareer}
            onBackToCareers={() => handleNavigateRoute('/careers')}
          />
        )}

      {!isNotFound && locationState.route === '/login' && (
        <LoginPage
          mode="client"
          onBackHome={() => handleNavigateRoute('/')}
          onOpenTerms={() => handleNavigateRoute('/terms')}
        />
      )}

      {!isNotFound && locationState.route === '/dashboard' && (
        <ClientDashboardPage
          activeSection={dashboardSection}
          onChangeSection={setDashboardSection}
          recentlyViewed={recentlyViewedProperties}
          onSelectProperty={handleOpenProperty}
          onScheduleTour={handleScheduleTour}
          onOpenAdmin={() => handleNavigateRoute('/admin')}
          onBrowseProperties={() => handleNavigateRoute('/buy')}
          onOpenAgent={handleOpenAgent}
          onBackHome={() => handleNavigateRoute('/')}
          onOpenTerms={() => handleNavigateRoute('/terms')}
        />
      )}

      {!isNotFound && locationState.route === '/admin' && (
        <AdminDashboardPage
          onSelectProperty={handleOpenProperty}
          onOpenClientPortal={() => handleNavigateRoute('/dashboard')}
          onBackHome={() => handleNavigateRoute('/')}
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
          onOpenAdminStudio={() => handleNavigateRoute('/admin')}
        />
      )}

      {!isNotFound &&
        !isFullScreenLogin &&
        locationState.route !== '/login' &&
        locationState.route !== '/dashboard' &&
        locationState.route !== '/admin' && (
          <CtaSection
            prefilledMessage={prefilledMessage}
            defaultService={ctaDefaultService}
          />
        )}

      {!isFullScreenLogin && (
        <FooterSection
          onNavigateRoute={handleNavigateRoute}
          onNavigateSection={handleNavigateSection}
        />
      )}

      <ComparePropertiesModal onSelectProperty={handleOpenProperty} />
    </div>
  );
}

export default App;
