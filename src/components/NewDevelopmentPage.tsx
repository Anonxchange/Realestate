import React from 'react';
import {
  ALL_NEW_DEVELOPMENTS,
  type VelorasDevelopment,
} from '../data/velorasData';

interface NewDevelopmentPageViewProps {
  onSelectDevelopment: (cityName: string) => void;
}

export function NewDevelopmentPageView({
  onSelectDevelopment,
}: NewDevelopmentPageViewProps) {
  const featuredDevelopments: VelorasDevelopment[] = ALL_NEW_DEVELOPMENTS.slice(
    0,
    2
  );
  const moreDevelopments: VelorasDevelopment[] = ALL_NEW_DEVELOPMENTS.slice(2);

  return (
    <>
      <section className="hero-section section-padding">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="hero-title-wrapper align-center">
            <h1 className="hero-title">New Developments</h1>
            <p className="hero-subtitle">
              Check out some of our most exclusive houses, apartments, townhomes
            </p>
          </div>
        </div>
      </section>

      <section className="development-section padding-bottom">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="development-area">
            <div className="w-dyn-list">
              <div
                role="list"
                className="development-list features w-dyn-items"
              >
                {featuredDevelopments.map((dev) => (
                  <div
                    key={dev.id}
                    role="listitem"
                    className="development-collection w-dyn-item"
                  >
                    <a
                      href={`/new-development/${dev.id.replace(/^dev-/, '')}`}
                      className="single-development-card w-inline-block"
                      onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                        e.preventDefault();
                        onSelectDevelopment(dev.name);
                      }}
                    >
                      <img
                        src={dev.image}
                        loading="lazy"
                        alt={dev.name}
                        className="development-thumbnail"
                      />
                      <div className="development-thumbnail-overlay" />
                      <div className="development-title-wrapper">
                        <p className="development-name">{dev.name}</p>
                        <p className="development-subtitle">{dev.subtitle}</p>
                      </div>
                    </a>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-dyn-list">
              <div
                role="list"
                className="development-list style-02 w-dyn-items"
              >
                {moreDevelopments.map((dev) => (
                  <div
                    key={dev.id}
                    role="listitem"
                    className="development-collection w-dyn-item"
                  >
                    <a
                      href={`/new-development/${dev.id.replace(/^dev-/, '')}`}
                      className="single-development-card w-inline-block"
                      onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                        e.preventDefault();
                        onSelectDevelopment(dev.name);
                      }}
                    >
                      <img
                        src={dev.image}
                        loading="lazy"
                        alt={dev.name}
                        className="development-thumbnail"
                      />
                      <div className="development-thumbnail-overlay" />
                      <div className="development-title-wrapper">
                        <p className="development-name">{dev.name}</p>
                        <p className="development-subtitle">{dev.subtitle}</p>
                      </div>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
