import React, { useState } from 'react';
import {
  NEW_DEVELOPMENTS,
  VELORAS_ICONS,
  VELORAS_IMAGES,
} from '../data/velorasData';
import { VelorasButton } from './VelorasButton';

interface AboutAndDevelopmentsProps {
  onSelectRegion: (cityName: string) => void;
  onViewAllDevelopments: () => void;
}

export function AboutAndDevelopments({
  onSelectRegion,
  onViewAllDevelopments,
}: AboutAndDevelopmentsProps) {
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  return (
    <>
      <section id="about" className="about-section section-padding">
        <div className="w-layout-blockcontainer container small w-container">
          <div className="section-content-wrapper">
            <div className="section-header">
              <div className="section-title-wrapper">
                <p className="section-label style-02">About Us</p>
                <h2 className="section-title about">Serving Since 2005</h2>
              </div>
              <div className="about-header-right">
                <p className="about-subheading">
                  We&nbsp;move&nbsp;our&nbsp;agents, clients, partners, and staff
                  forward with novel media, technology, and education resources.
                  We see opportunity and promise where others do&nbsp;not&nbsp;and
                  we wake up each morning with a simple imperative: Be limitless.
                </p>
                <VelorasButton
                  label="Learn More"
                  variant="style-02"
                  href="#results"
                  onClick={(e) => {
                    e.preventDefault();
                    const el = document.getElementById('results');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              </div>
            </div>

            <div className="about-video-wrapper">
              <img
                src={VELORAS_IMAGES.aboutVideoThumb}
                loading="lazy"
                alt="Aurelian Private Estates luxury architectural showcase"
                className="about-video-thumbnail"
              />
              <a
                href="#about-video"
                className="about-video-lightbox w-inline-block w-lightbox"
                aria-label="Play showcase video"
                aria-haspopup="dialog"
                onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                  e.preventDefault();
                  setVideoModalOpen(true);
                }}
              >
                <img src={VELORAS_ICONS.aboutPlay} loading="lazy" alt="" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {videoModalOpen && (
        <div
          className="veloras-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Aurelian Private Estates Architectural Film"
          onClick={() => setVideoModalOpen(false)}
        >
          <div
            className="veloras-modal-card"
            style={{ backgroundColor: '#161b4c', overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="veloras-modal-close"
              aria-label="Close video"
              onClick={() => setVideoModalOpen(false)}
            >
              ×
            </button>
            <video
              src={VELORAS_IMAGES.virtualTourVideo}
              poster={VELORAS_IMAGES.aboutVideoThumb}
              controls
              autoPlay
              playsInline
              style={{
                width: '100%',
                display: 'block',
                maxHeight: '76vh',
                objectFit: 'cover',
              }}
            />
          </div>
        </div>
      )}

      <section id="developments" className="development-section section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="section-content-wrapper">
            <div className="section-header bottom">
              <div className="section-title-wrapper">
                <p className="section-label">New Development</p>
                <h2 className="section-title">New Developments</h2>
                <p className="section-subtitle development">
                  Check out some of our most exclusive houses, apartments,
                  townhomes
                </p>
              </div>
              <div className="section-header-right">
                <VelorasButton
                  label="View More"
                  variant="style-02"
                  href="/new-development"
                  onClick={(e) => {
                    e.preventDefault();
                    onViewAllDevelopments();
                  }}
                />
              </div>
            </div>

            <div className="w-dyn-list">
              <div role="list" className="development-list w-dyn-items">
                {NEW_DEVELOPMENTS.map((dev) => (
                  <div key={dev.id} role="listitem" className="w-dyn-item">
                    <a
                      href={`#development-${dev.id}`}
                      className="single-development-card w-inline-block"
                      onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                        e.preventDefault();
                        onSelectRegion(dev.name);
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
