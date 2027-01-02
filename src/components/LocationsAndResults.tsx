import React from 'react';
import {
  LOCATIONS_LIST,
  RESULT_CARDS,
  RESULT_MARKERS,
  VELORAS_ICONS,
  VELORAS_IMAGES,
} from '../data/velorasData';

interface LocationsSectionProps {
  onSelectRegion: (regionName: string) => void;
}

export function LocationsSection({ onSelectRegion }: LocationsSectionProps) {
  return (
    <section id="locations" className="location-section section-padding">
      <div className="w-layout-blockcontainer container w-container">
        <div className="section-content-wrapper">
          <div className="section-title-wrapper">
            <p className="section-label style-02">Locations</p>
            <h2 className="section-title">Our Regions</h2>
            <p className="section-subtitle">
              Discover the home you’ve been waiting for.
            </p>
          </div>

          <div className="location-list">
            {LOCATIONS_LIST.map((loc) => (
              <a
                key={loc.id}
                href={`/buy?region=${encodeURIComponent(loc.name)}`}
                className="single-location w-inline-block"
                onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault();
                  onSelectRegion(loc.name);
                }}
              >
                <div className="location-left">
                  <img
                    src={loc.image}
                    loading="lazy"
                    alt={loc.name}
                    className="location-image"
                  />
                  <div className="location-title-wrapper">
                    <p className="location-title">{loc.name}</p>
                    <p className="location-number">{loc.listings}</p>
                  </div>
                </div>
                <div className="location-icon-box">
                  <img
                    src={VELORAS_ICONS.locationArrow}
                    loading="lazy"
                    alt=""
                    className="location-arrow-icon"
                  />
                  <img
                    src={VELORAS_ICONS.locationArrowHover}
                    loading="lazy"
                    alt=""
                    className="location-arrow-icon hover"
                  />
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ResultSection() {
  return (
    <section id="results" className="result-section section-padding">
      <div className="w-layout-blockcontainer container result w-container">
        <div className="section-content-wrapper">
          <div className="section-title-wrapper align-center">
            <p className="section-label style-02">Our Result</p>
            <h2 className="section-title">A Record Built On Results</h2>
            <p className="section-subtitle result">
              For over three decades, Aurelian Private Estates has guided the
              world&apos;s most discerning buyers and sellers through landmark
              acquisitions.
            </p>
          </div>

          <div className="result-botom">
            <div className="result-location-wrapper">
              <img
                src={VELORAS_IMAGES.resultMap}
                loading="lazy"
                alt="Global presence map"
                className="result-location-map"
              />
              {RESULT_MARKERS.map((marker) => (
                <div key={marker.id} className={marker.className}>
                  <img
                    src={marker.icon}
                    loading="lazy"
                    alt=""
                    className="result-location-icon"
                  />
                  <p className="result-location-name">{marker.name}</p>
                </div>
              ))}
            </div>

            <div className="result-cards">
              {RESULT_CARDS.map((card) => (
                <div key={card.id} className="single-result-card">
                  <p className="result-card-title">{card.title}</p>
                  <div className="result-card-bottom">
                    <p className="result-card-number">{card.value}</p>
                    <div className="result-card-icon-box">
                      <img
                        src={VELORAS_ICONS.resultCardIcon}
                        loading="lazy"
                        alt=""
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
