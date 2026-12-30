import React from 'react';
import { VELORAS_ICONS, VELORAS_IMAGES } from '../data/velorasData';
import { VelorasButton } from './VelorasButton';

interface HeroAndBrandProps {
  onNavigateContact: () => void;
}

export function HeroAndBrand({ onNavigateContact }: HeroAndBrandProps) {
  function handleInquiryClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    onNavigateContact();
  }

  return (
    <>
      <section id="home" className="hero-section section-padding home">
        <div className="w-layout-blockcontainer hero-container small w-container">
          <div className="hero-top-content-wrapper">
            <div className="hero-title-wrapper">
              <h1 className="hero-title style-02">
                Make a Move
                <br />
                for Your Future
              </h1>
              <p className="hero-subtitle home">
                We represent the world&apos;s most extraordinary homes — presented
                with absolute discretion.
              </p>
            </div>

            <VelorasButton
              label="Book a Private Inquiry"
              variant="style-03"
              href="#contact"
              onClick={handleInquiryClick}
            />
          </div>
        </div>
        <div className="hero-overlay" />
        <div className="hero-blur-shadow" />
      </section>

      <section className="brand-section">
        <div className="w-layout-blockcontainer hero-container small w-container">
          <div className="brand-content-wrapper">
            <div className="brand-left">
              <div className="brand-top">
                <div className="brand-author-images">
                  <img
                    src={VELORAS_IMAGES.brandAvatar1}
                    loading="lazy"
                    alt="Homeowner member"
                    className="brand-author-image"
                  />
                  <img
                    src={VELORAS_IMAGES.brandAvatar2}
                    loading="lazy"
                    alt="Homeowner member"
                    className="brand-author-image _2nd"
                  />
                  <img
                    src={VELORAS_IMAGES.brandAvatar3}
                    loading="lazy"
                    alt="Homeowner member"
                    className="brand-author-image"
                  />
                </div>
                <div className="brand-ratings">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <img
                      key={idx}
                      src={VELORAS_ICONS.star}
                      loading="lazy"
                      alt=""
                    />
                  ))}
                </div>
              </div>
              <div className="brand-title-wrapper">
                <p className="brand-title">Trusted by 12,000+ Home Owners</p>
                <p className="brand-subtitle">
                  Enjoy and join our real estate community
                </p>
              </div>
            </div>

            <div className="brand-image-wrapper">
              <img
                src={VELORAS_IMAGES.brandLogoSide}
                loading="lazy"
                alt="Partner brand"
                className="brand-image"
              />
              <img
                src={VELORAS_ICONS.brandLogoCenter}
                loading="lazy"
                alt="Partner brand"
                className="brand-image _02"
              />
              <img
                src={VELORAS_IMAGES.brandLogoSide}
                loading="lazy"
                alt="Partner brand"
                className="brand-image"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
