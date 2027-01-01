import React, { useState } from 'react';
import {
  FEATURED_PROPERTIES,
  PREMIUM_PROPERTIES,
  VELORAS_ICONS,
  getPropertyStatusClass,
  isSoldPropertyStatus,
  type VelorasProperty,
} from '../data/velorasData';
import { VelorasButton } from './VelorasButton';
import { useCurrency } from '../context/CurrencyContext';

interface FeaturedPropertiesSectionProps {
  properties?: VelorasProperty[];
  liveProperties?: VelorasProperty[];
  activeFilter: string | null;
  onClearFilter: () => void;
  onSelectProperty: (property: VelorasProperty) => void;
  onViewMore: () => void;
}

export function FeaturedPropertiesSection({
  properties = FEATURED_PROPERTIES,
  liveProperties = [],
  activeFilter,
  onClearFilter,
  onSelectProperty,
  onViewMore,
}: FeaturedPropertiesSectionProps) {
  const { formatPropertyPrice } = useCurrency();
  const filterMatches = activeFilter
    ? [...liveProperties, ...properties].filter(
        (prop) =>
          prop.category.toLowerCase() === activeFilter.toLowerCase() ||
          prop.location.toLowerCase().includes(activeFilter.toLowerCase()) ||
          prop.title.toLowerCase().includes(activeFilter.toLowerCase())
      )
    : [];

  const finalProperties = activeFilter
    ? filterMatches.length > 0
      ? filterMatches
      : liveProperties.length > 0
        ? liveProperties
        : properties
    : properties;

  return (
    <section id="properties" className="properties-section section-padding">
      <div className="w-layout-blockcontainer container w-container">
        <div className="section-content-wrapper">
          <div className="section-title-wrapper align-center">
            <p className="section-label">Feature Listing</p>
            <h2 className="section-title">Featured Properties</h2>
            <p className="section-subtitle">
              Check out some of our most exclusive houses, apartments, townhomes
            </p>
          </div>

          {activeFilter && (
            <div className="veloras-filter-banner">
              <span>
                Showing luxury listings for: <strong>{activeFilter}</strong>
              </span>
              <button
                type="button"
                className="veloras-filter-reset"
                onClick={onClearFilter}
              >
                Show Featured Homepage
              </button>
            </div>
          )}

          <div className="featured-properties-area">
            <div className="properties-wrapper w-dyn-list">
              <div role="list" className="property-list w-dyn-items">
                {finalProperties.map((property) => {
                  const statusClass = getPropertyStatusClass(property.category);
                  const isSold = isSoldPropertyStatus(property.category);
                  return (
                    <div key={property.id} role="listitem" className="w-dyn-item">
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
                              e.currentTarget.src = FEATURED_PROPERTIES[0].image;
                            }}
                          />
                          <p
                            className={`properties-category${statusClass ? ` ${statusClass}` : ''}`}
                          >
                            {property.category}
                          </p>
                        </div>
                        <div className="properties-content">
                          <div className="properties-price-wrapper">
                            <p className="properties-price">
                              {formatPropertyPrice(property)}
                            </p>
                            <p className="properties-name">{property.title}</p>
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
            </div>

            <VelorasButton
              label="View More"
              variant="style-02"
              href="/buy"
              onClick={(e) => {
                e.preventDefault();
                onViewMore();
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

interface PremiumPropertiesSectionProps {
  properties?: VelorasProperty[];
  liveProperties?: VelorasProperty[];
  onSelectProperty: (property: VelorasProperty) => void;
}

export function PremiumPropertiesSection({
  properties = PREMIUM_PROPERTIES,
  liveProperties = [],
  onSelectProperty,
}: PremiumPropertiesSectionProps) {
  const { formatPropertyPrice } = useCurrency();
  const [showMore, setShowMore] = useState(false);

  const displayedProperties =
    showMore && liveProperties.length > 0
      ? [...properties, ...liveProperties]
      : properties;

  return (
    <section
      id="premium-properties"
      className="premium-properties-section section-padding"
    >
      <div className="w-layout-blockcontainer container w-container">
        <div className="section-content-wrapper">
          <div className="section-title-wrapper align-center">
            <p className="section-label style-02">Premium Listing</p>
            <h2 className="section-title style-02">Recent Added Properties</h2>
            <p className="section-subtitle style-02 premium">
              Discover premium houses, apartments, and townhomes in top
              locations.
            </p>
          </div>

          <div className="featured-properties-area">
            <div className="properties-wrapper w-dyn-list">
              <div role="list" className="property-list w-dyn-items">
                {displayedProperties.map((property) => {
                  const statusClass = getPropertyStatusClass(property.category);
                  const isSold = isSoldPropertyStatus(property.category);
                  return (
                    <div key={property.id} role="listitem" className="w-dyn-item">
                      <a
                        href={`/properties/${property.slug}`}
                        className={`single-properties premium w-inline-block${isSold ? ' is-sold-card' : ''}`}
                        onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                          e.preventDefault();
                          onSelectProperty(property);
                        }}
                      >
                        <div className="properties-thumbnail-wrapper premium">
                          <img
                            src={property.image}
                            loading="lazy"
                            alt={property.title}
                            className="properties-image"
                            onError={(e) => {
                              e.currentTarget.src = PREMIUM_PROPERTIES[0].image;
                            }}
                          />
                          <p
                            className={`properties-category${statusClass ? ` ${statusClass}` : ''}`}
                          >
                            {property.category}
                          </p>
                        </div>
                        <div className="premium-properties-content">
                          <div className="properties-content premium">
                            <div className="properties-price-wrapper">
                              <p className="properties-price">
                                {formatPropertyPrice(property)}
                              </p>
                              <p className="properties-name">{property.title}</p>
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
                        </div>
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>

            <VelorasButton
              label={showMore ? 'Show Less' : 'View More'}
              variant="style-02"
              href="#premium-properties"
              onClick={(e) => {
                e.preventDefault();
                setShowMore((prev) => !prev);
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
