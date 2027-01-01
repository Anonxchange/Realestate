import React, { useEffect, useMemo, useState } from 'react';
import { Scale } from 'lucide-react';
import {
  FEATURED_PROPERTIES,
  VELORAS_ICONS,
  getPropertyStatusClass,
  isSoldPropertyStatus,
  type VelorasProperty,
} from '../data/velorasData';
import { useCurrency } from '../context/CurrencyContext';
import { LocationsSection } from './LocationsAndResults';
import { SellerValuationSection } from './SellerValuationSection';

export type ListingPageVariant = 'buy' | 'sell' | 'rent';

interface ListingPageConfig {
  sectionClassName: string;
  titleWrapperClassName: string;
  title: string;
  subtitle: string;
  showLocations: boolean;
}

const PAGE_CONFIG: Record<ListingPageVariant, ListingPageConfig> = {
  buy: {
    sectionClassName: 'buy-section section-padding',
    titleWrapperClassName: 'hero-title-wrapper align-center buy',
    title: 'Your New Home Awaits',
    subtitle:
      'Explore our collection of exclusive houses, apartments, and townhomes.',
    showLocations: true,
  },
  sell: {
    sectionClassName: 'rent-section section-padding',
    titleWrapperClassName: 'hero-title-wrapper align-center',
    title: 'Sell With The Best',
    subtitle:
      'Check out some of our most exclusive houses, apartments, townhomes',
    showLocations: false,
  },
  rent: {
    sectionClassName: 'rent-section section-padding',
    titleWrapperClassName: 'hero-title-wrapper align-center rent',
    title: 'Our Exclusive Rental Homes',
    subtitle:
      'Discover premium houses, apartments, and townhomes in top locations.',
    showLocations: true,
  },
};

const ITEMS_PER_PAGE = 9;

type MarketFilter = 'all' | 'us' | 'uk';

function isUkProperty(prop: VelorasProperty): boolean {
  const loc = prop.location.toLowerCase();
  return (
    prop.price.trim().startsWith('£') ||
    loc.includes('united kingdom') ||
    loc.includes('london') ||
    loc.includes('surrey') ||
    loc.includes('cotswolds') ||
    loc.includes('edinburgh') ||
    loc.includes('oxfordshire') ||
    loc.includes('berkshire') ||
    loc.includes('somerset') ||
    loc.includes('dorset') ||
    loc.includes('bath') ||
    loc.includes('sandbanks')
  );
}

function detectMarketFromQuery(query: string): MarketFilter {
  const q = query.trim().toLowerCase();
  if (!q) return 'all';
  if (
    q.includes('united kingdom') ||
    q === 'uk' ||
    q === 'gbp' ||
    q === '£' ||
    q.includes('london') ||
    q.includes('mayfair') ||
    q.includes('knightsbridge') ||
    q.includes('belgravia') ||
    q.includes('kensington') ||
    q.includes('chelsea') ||
    q.includes('hampstead') ||
    q.includes('marylebone') ||
    q.includes('richmond') ||
    q.includes('wimbledon') ||
    q.includes('surrey') ||
    q.includes('cotswolds') ||
    q.includes('edinburgh') ||
    q.includes('berkshire') ||
    q.includes('ascot') ||
    q.includes('henley') ||
    q.includes('bath') ||
    q.includes('sandbanks')
  ) {
    return 'uk';
  }
  if (
    q.includes('united states') ||
    q === 'us' ||
    q === 'usa' ||
    q === 'usd' ||
    q === '$' ||
    q.includes('new york') ||
    q.includes('california') ||
    q.includes('chicago') ||
    q.includes('houston') ||
    q.includes('arizona') ||
    q.includes('pennsylvania') ||
    q.includes('san antonio') ||
    q.includes('san diego') ||
    q.includes('dallas') ||
    q.includes('miami') ||
    q.includes('austin') ||
    q.includes('seattle') ||
    q.includes('tampa') ||
    q.includes('aspen') ||
    q.includes('boston') ||
    q.includes('malibu') ||
    q.includes('beverly hills') ||
    q.includes('san francisco') ||
    q.includes('santa monica') ||
    q.includes('new orleans') ||
    q.includes('minneapolis') ||
    q.includes('oklahoma')
  ) {
    return 'us';
  }
  return 'all';
}

interface ListingPageViewProps {
  variant: ListingPageVariant;
  curatedProperties: VelorasProperty[];
  liveProperties: VelorasProperty[];
  onSearchLiveCity?: (city: string) => void;
  initialSearch?: string;
  onSelectProperty: (property: VelorasProperty) => void;
}

export function ListingPageView({
  variant,
  curatedProperties,
  liveProperties,
  onSearchLiveCity,
  initialSearch = '',
  onSelectProperty,
}: ListingPageViewProps) {
  const { formatPropertyPrice, toggleCompareProperty, isInCompare } =
    useCurrency();
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [marketFilter, setMarketFilter] = useState<MarketFilter>(() =>
    detectMarketFromQuery(initialSearch)
  );
  const [currentPage, setCurrentPage] = useState(1);

  const config = PAGE_CONFIG[variant];

  useEffect(() => {
    setSearchQuery(initialSearch);
    setMarketFilter(detectMarketFromQuery(initialSearch));
    setCurrentPage(1);
    if (initialSearch.trim() && onSearchLiveCity) {
      onSearchLiveCity(initialSearch.trim());
    }
  }, [variant, initialSearch, onSearchLiveCity]);

  const combinedProperties = useMemo(() => {
    const sourceList = [...liveProperties, ...curatedProperties];
    const seen = new Set<string>();
    const list: VelorasProperty[] = [];
    for (const item of sourceList) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        list.push(item);
      }
    }
    return list;
  }, [curatedProperties, liveProperties]);

  const filteredProperties = useMemo(() => {
    const byMarket =
      marketFilter === 'all'
        ? combinedProperties
        : marketFilter === 'uk'
          ? combinedProperties.filter(isUkProperty)
          : combinedProperties.filter((p) => !isUkProperty(p));

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byMarket;
    return byMarket.filter((prop) => {
      const uk = isUkProperty(prop);
      if (q === 'uk' || q === 'gbp' || q === '£') return uk;
      if (q === 'us' || q === 'usa' || q === 'usd' || q === '$') return !uk;
      return (
        prop.title.toLowerCase().includes(q) ||
        prop.category.toLowerCase().includes(q) ||
        prop.price.toLowerCase().includes(q) ||
        prop.location.toLowerCase().includes(q) ||
        prop.beds.toLowerCase().includes(q)
      );
    });
  }, [combinedProperties, marketFilter, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProperties.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredProperties.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProperties, safePage]);

  function handlePageChange(
    e: React.MouseEvent<HTMLAnchorElement>,
    nextPage: number
  ) {
    e.preventDefault();
    setCurrentPage(nextPage);
    const el = document.getElementById('listing-top');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleSelectRegion(regionName: string) {
    setSearchQuery(regionName);
    setMarketFilter(detectMarketFromQuery(regionName));
    setCurrentPage(1);
    const nextUrl = `/${variant}?region=${encodeURIComponent(regionName)}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
    if (onSearchLiveCity) {
      onSearchLiveCity(regionName);
    }
    const el = document.getElementById('listing-top');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleClearSearch() {
    setSearchQuery('');
    setCurrentPage(1);
    if (window.location.search) {
      window.history.replaceState({}, '', `/${variant}`);
    }
  }

  return (
    <>
      <section id="listing-top" className={config.sectionClassName}>
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="section-content-wrapper">
            <div className={config.titleWrapperClassName}>
              <h1 className="hero-title">{config.title}</h1>
              <p className="hero-subtitle">{config.subtitle}</p>
            </div>

            <div className="buy-properties-area">
              <div className="category-search-wrapper">
                <div className="search-form-block w-form">
                  <form
                    method="get"
                    name="wf-form-Search-Form"
                    id="wf-form-Search-Form"
                    className="search-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (searchQuery.trim() && onSearchLiveCity) {
                        onSearchLiveCity(searchQuery.trim());
                      }
                    }}
                  >
                    <input
                      className="search-form-field w-input"
                      maxLength={256}
                      name="Search-Field"
                      aria-label="Search Field"
                      placeholder="Search properties, locations..."
                      type="text"
                      id="Search-Field"
                      value={searchQuery}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSearchQuery(val);
                        const detected = detectMarketFromQuery(val);
                        if (detected !== 'all') {
                          setMarketFilter(detected);
                        }
                        setCurrentPage(1);
                      }}
                    />
                    <div className="search-icon-box">
                      <img
                        src={VELORAS_ICONS.search}
                        loading="lazy"
                        alt=""
                      />
                    </div>
                  </form>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="Filter by region and currency"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: 24,
                  marginTop: -8,
                  marginBottom: 8,
                  borderBottom: '1px solid rgba(17, 17, 17, 0.08)',
                  paddingBottom: 10,
                }}
              >
                {(
                  [
                    { key: 'all', label: 'All Global' },
                    { key: 'us', label: 'United States · $' },
                    { key: 'uk', label: 'United Kingdom · £' },
                  ] as const
                ).map((tab) => {
                  const active = marketFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setMarketFilter(tab.key);
                        const currentQueryMarket =
                          detectMarketFromQuery(searchQuery);
                        if (
                          currentQueryMarket !== 'all' &&
                          (tab.key === 'all' || currentQueryMarket !== tab.key)
                        ) {
                          setSearchQuery('');
                          if (window.location.search) {
                            window.history.replaceState({}, '', `/${variant}`);
                          }
                        }
                        setCurrentPage(1);
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        borderBottom: active
                          ? '2px solid #0b0b0c'
                          : '2px solid transparent',
                        padding: '6px 4px',
                        fontSize: 15,
                        fontWeight: active ? 600 : 400,
                        color: active ? '#0b0b0c' : '#64666b',
                        cursor: 'pointer',
                        transition: 'color 0.2s ease, border-color 0.2s ease',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {searchQuery.trim() && (
                <div className="veloras-filter-banner" style={{ marginBottom: 0 }}>
                  <span>
                    Showing luxury residences in{' '}
                    <strong>{searchQuery.trim()}</strong>
                  </span>
                  <button
                    type="button"
                    className="veloras-filter-reset"
                    onClick={handleClearSearch}
                  >
                    Clear Region
                  </button>
                </div>
              )}

              <div className="properties-wrapper w-dyn-list">
                {pageItems.length > 0 ? (
                  <div role="list" className="property-list w-dyn-items">
                    {pageItems.map((property) => {
                      const statusClass = getPropertyStatusClass(property.category);
                      const isSold = isSoldPropertyStatus(property.category);
                      const comparing = isInCompare(property.id);
                      return (
                        <div
                          key={property.id}
                          role="listitem"
                          className="w-dyn-item"
                        >
                          <a
                            href={`/properties/${property.slug}`}
                            className={`single-properties w-inline-block${isSold ? ' is-sold-card' : ''}`}
                            onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                              e.preventDefault();
                              onSelectProperty(property);
                            }}
                          >
                            <div className="properties-thumbnail-wrapper">
                              <img
                                src={property.image}
                                loading="lazy"
                                alt={property.title}
                                className="properties-image"
                                onError={(e) => {
                                  e.currentTarget.src =
                                    FEATURED_PROPERTIES[0].image;
                                }}
                              />
                              <p
                                className={`properties-category${statusClass ? ` ${statusClass}` : ''}`}
                              >
                                {property.category}
                              </p>
                              <button
                                type="button"
                                className={`veloras-card-compare-btn${comparing ? ' is-active' : ''}`}
                                aria-label={
                                  comparing
                                    ? `Remove ${property.title} from comparison`
                                    : `Add ${property.title} to side-by-side comparison`
                                }
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  toggleCompareProperty(property);
                                }}
                              >
                                <Scale size={12} />
                                <span>{comparing ? 'Comparing' : 'Compare'}</span>
                              </button>
                            </div>
                          <div className="properties-content">
                            <div className="properties-price-wrapper">
                              <p className="properties-price">
                                {formatPropertyPrice(property)}
                              </p>
                              <p className="properties-name">
                                {property.title}
                              </p>
                            </div>
                            <div className="properties-infos">
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.bed}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {property.beds}
                                </p>
                              </div>
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.bath}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {property.baths}
                                </p>
                              </div>
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.area}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {property.sqft}
                                </p>
                              </div>
                            </div>
                            </div>
                          </a>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="w-dyn-empty veloras-empty-state">
                    No matching properties found. Try clearing your search or
                    browsing another region.
                  </div>
                )}

                {totalPages > 1 && (
                  <div
                    role="navigation"
                    aria-label="List"
                    className="w-pagination-wrapper pagination"
                  >
                    {safePage > 1 && (
                      <a
                        href={`?page=${safePage - 1}`}
                        aria-label="Previous Page"
                        className="w-pagination-previous pagination-button"
                        onClick={(e) => handlePageChange(e, safePage - 1)}
                      >
                        <svg
                          className="w-pagination-previous-icon"
                          height="12px"
                          width="12px"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 12 12"
                        >
                          <path
                            fill="none"
                            stroke="currentColor"
                            fillRule="evenodd"
                            d="M8 2L4 6l4 4"
                          />
                        </svg>
                        <div className="w-inline-block">Previous</div>
                      </a>
                    )}

                    <div
                      aria-label={`Page ${safePage} of ${totalPages}`}
                      role="heading"
                      className="w-page-count page-count"
                    >
                      {safePage} / {totalPages}
                    </div>

                    {safePage < totalPages && (
                      <a
                        href={`?page=${safePage + 1}`}
                        aria-label="Next Page"
                        className="w-pagination-next pagination-button"
                        onClick={(e) => handlePageChange(e, safePage + 1)}
                      >
                        <div className="w-inline-block">Next</div>
                        <svg
                          className="w-pagination-next-icon"
                          height="12px"
                          width="12px"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 12 12"
                        >
                          <path
                            fill="none"
                            stroke="currentColor"
                            fillRule="evenodd"
                            d="M4 2l4 4-4 4"
                          />
                        </svg>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {variant === 'sell' && <SellerValuationSection />}

      {config.showLocations && (
        <LocationsSection onSelectRegion={handleSelectRegion} />
      )}
    </>
  );
}
