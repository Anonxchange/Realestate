import React, { useEffect, useMemo, useState } from 'react';
import {
  FEATURED_PROPERTIES,
  VELORAS_ICONS,
  type VelorasProperty,
} from '../data/velorasData';
import { LocationsSection } from './LocationsAndResults';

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

const ITEMS_PER_PAGE = 6;

interface ListingPageViewProps {
  variant: ListingPageVariant;
  curatedProperties: VelorasProperty[];
  liveProperties: VelorasProperty[];
  initialSearch?: string;
  onSelectProperty: (property: VelorasProperty) => void;
}

export function ListingPageView({
  variant,
  curatedProperties,
  liveProperties,
  initialSearch = '',
  onSelectProperty,
}: ListingPageViewProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [currentPage, setCurrentPage] = useState(1);

  const config = PAGE_CONFIG[variant];

  useEffect(() => {
    setSearchQuery(initialSearch);
    setCurrentPage(1);
  }, [variant, initialSearch]);

  const combinedProperties = useMemo(() => {
    const seen = new Set<string>();
    const list: VelorasProperty[] = [];
    for (const item of [...curatedProperties, ...liveProperties]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        list.push(item);
      }
    }
    return list;
  }, [curatedProperties, liveProperties]);

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return combinedProperties;
    return combinedProperties.filter(
      (prop) =>
        prop.title.toLowerCase().includes(q) ||
        prop.category.toLowerCase().includes(q) ||
        prop.price.toLowerCase().includes(q) ||
        prop.location.toLowerCase().includes(q) ||
        prop.beds.toLowerCase().includes(q)
    );
  }, [combinedProperties, searchQuery]);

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
    setCurrentPage(1);
    const el = document.getElementById('listing-top');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
                    onSubmit={(e) => e.preventDefault()}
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
                        setSearchQuery(e.target.value);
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

              {searchQuery.trim() && (
                <div className="veloras-filter-banner" style={{ marginBottom: 0 }}>
                  <span>
                    Showing {filteredProperties.length}{' '}
                    {filteredProperties.length === 1 ? 'listing' : 'listings'}{' '}
                    for <strong>{searchQuery.trim()}</strong>
                  </span>
                  <button
                    type="button"
                    className="veloras-filter-reset"
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                  >
                    Clear Search
                  </button>
                </div>
              )}

              <div className="properties-wrapper w-dyn-list">
                {pageItems.length > 0 ? (
                  <div role="list" className="property-list w-dyn-items">
                    {pageItems.map((property) => (
                      <div
                        key={property.id}
                        role="listitem"
                        className="w-dyn-item"
                      >
                        <a
                          href={`/properties/${property.slug}`}
                          className="single-properties w-inline-block"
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
                            <p className="properties-category">
                              {property.category}
                            </p>
                          </div>
                          <div className="properties-content">
                            <div className="properties-price-wrapper">
                              <p className="properties-price">
                                {property.price}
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
                    ))}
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

      {config.showLocations && (
        <LocationsSection onSelectRegion={handleSelectRegion} />
      )}
    </>
  );
}
