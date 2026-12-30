import React from 'react';
import { VELORAS_IMAGES } from '../data/velorasData';
import { VelorasButton } from './VelorasButton';

interface NotFoundPageProps {
  onGoHome: () => void;
}

export function NotFoundPage({ onGoHome }: NotFoundPageProps) {
  return (
    <section className="_404-section section-padding">
      <div className="w-layout-blockcontainer hero-container w-container">
        <div className="_404-content">
          <img
            src={VELORAS_IMAGES.notFoundImage}
            loading="eager"
            alt="404 Page Not Found"
            className="_404-image"
          />
          <div className="_404-bottom">
            <div className="_404-title-wrapper">
              <h1 className="_404-title">Page Not Found</h1>
              <p className="_404-subtitle">
                The page or residence you are looking for is currently
                unavailable or has been moved.
              </p>
            </div>
            <div className="_404-button">
              <VelorasButton
                label="Back To Home Page"
                variant="style-02"
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onGoHome();
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
