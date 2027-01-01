import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import {
  VELORAS_ICONS,
  VELORAS_IMAGES,
  type VelorasProperty,
} from '../data/velorasData';

interface PropertyBrochureModalProps {
  property: VelorasProperty | null;
  photos: string[];
  onClose: () => void;
}

export function PropertyBrochureModal({
  property,
  photos,
  onClose,
}: PropertyBrochureModalProps) {
  useEffect(() => {
    if (!property) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, onClose]);

  if (!property) return null;

  const cover = photos[0] || property.image;
  const secondaryPhotos = photos.slice(1, 5);
  const floorPlans = property.floorPlans || [];
  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  function handlePrint() {
    document.body.classList.add('veloras-printing-brochure');
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('veloras-printing-brochure');
    }, 600);
  }

  return (
    <div
      className="veloras-receipt-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Property brochure for ${property.title}`}
      onClick={onClose}
    >
      <div
        className="veloras-receipt-modal-shell veloras-brochure-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="veloras-receipt-modal-toolbar">
          <div className="veloras-receipt-toolbar-meta">
            <strong>Aurelian Private Estates · Offering Dossier</strong>
            <span>Ready to print or save as PDF</span>
          </div>
          <div className="veloras-receipt-toolbar-actions">
            <button
              type="button"
              className="veloras-portal-primary-btn sm"
              onClick={handlePrint}
            >
              <Printer size={15} />
              <span>Print / Save PDF Brochure</span>
            </button>
            <button
              type="button"
              className="veloras-receipt-close-btn"
              onClick={onClose}
              aria-label="Close brochure preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div id="veloras-printable-brochure" className="veloras-brochure-sheet">
          <header className="veloras-brochure-header">
            <div className="veloras-brochure-brand">
              <img
                src={VELORAS_ICONS.siteLogo}
                alt="Aurelian Private Estates"
                className="veloras-brochure-logo"
              />
              <div>
                <p className="veloras-brochure-brand-sub">
                  PRIVATE BROKERAGE &amp; ARCHITECTURAL ESTATES
                </p>
                <p className="veloras-brochure-brand-meta">
                  New York · Los Angeles · London · Toronto · Côte d&apos;Azur
                </p>
              </div>
            </div>
            <div className="veloras-brochure-doc-meta">
              <span className="veloras-brochure-pill">{property.category}</span>
              <span>Prepared {generatedDate}</span>
              {property.mlsNumber && <span>MLS #{property.mlsNumber}</span>}
            </div>
          </header>

          <div className="veloras-brochure-hero">
            <img src={cover} alt={property.title} />
          </div>

          <div className="veloras-brochure-title-block">
            <div>
              <p className="veloras-brochure-location">{property.location}</p>
              <h2 className="veloras-brochure-title">{property.title}</h2>
            </div>
            <div className="veloras-brochure-price-box">
              <span>Offering Price</span>
              <strong>{property.price}</strong>
            </div>
          </div>

          <div className="veloras-brochure-specs">
            <div>
              <span>Bedrooms</span>
              <strong>{property.beds}</strong>
            </div>
            <div>
              <span>Bathrooms</span>
              <strong>{property.baths}</strong>
            </div>
            <div>
              <span>Interior Area</span>
              <strong>{property.sqft}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{property.category}</strong>
            </div>
          </div>

          <div className="veloras-brochure-section">
            <h3>Architectural Overview</h3>
            <p>{property.description}</p>
          </div>

          {secondaryPhotos.length > 0 && (
            <div className="veloras-brochure-section">
              <h3>Selected Interiors &amp; Grounds</h3>
              <div className="veloras-brochure-photo-grid">
                {secondaryPhotos.map((src, idx) => (
                  <div key={`${src}-${idx}`} className="veloras-brochure-photo">
                    <img
                      src={src}
                      alt={`${property.title} interior ${idx + 2}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {floorPlans.length > 0 && (
            <div className="veloras-brochure-section">
              <h3>Architectural Floor Plans</h3>
              <div className="veloras-brochure-floorplans">
                {floorPlans.map((fp) => (
                  <figure key={fp.id} className="veloras-brochure-floorplan">
                    <img src={fp.url} alt={fp.title} />
                    <figcaption>{fp.title}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}

          <footer className="veloras-brochure-footer">
            <div className="veloras-brochure-advisor">
              <img
                src={VELORAS_IMAGES.agentSofia}
                alt="Sofia Delgado"
                className="veloras-brochure-advisor-img"
              />
              <div>
                <p className="veloras-brochure-advisor-kicker">
                  EXCLUSIVE PRIVATE REPRESENTATION
                </p>
                <strong>Sofia Delgado · Regional Director</strong>
                <p>+1 645 219 1559 · sofia.delgado@aurelianestates.com</p>
              </div>
            </div>
            <p className="veloras-brochure-legal">
              Confidential Offering Memorandum prepared by Aurelian Private
              Estates. All measurements, prices, and property specifications are
              believed accurate but are not guaranteed and remain subject to
              prior sale, price change, or withdrawal without notice.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
