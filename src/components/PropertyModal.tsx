import React, { useEffect, useState } from 'react';
import {
  FEATURED_PROPERTIES,
  VELORAS_ICONS,
  type VelorasProperty,
} from '../data/velorasData';
import { VelorasButton } from './VelorasButton';

interface PropertyModalProps {
  property: VelorasProperty | null;
  isInCart: boolean;
  onClose: () => void;
  onToggleCart: (property: VelorasProperty) => void;
  onInquire: (property: VelorasProperty) => void;
}

export function PropertyModal({
  property,
  isInCart,
  onClose,
  onToggleCart,
  onInquire,
}: PropertyModalProps) {
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
  }, [property?.id]);

  useEffect(() => {
    if (!property) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, onClose]);

  if (!property) return null;

  const photos =
    property.gallery && property.gallery.length > 0
      ? property.gallery
      : [property.image];
  const currentPhoto = photos[photoIndex % photos.length] || property.image;

  return (
    <div
      className="veloras-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={property.title}
      onClick={onClose}
    >
      <div
        className="veloras-modal-card"
        onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        <button
          type="button"
          className="veloras-modal-close"
          aria-label="Close property details"
          onClick={onClose}
        >
          ×
        </button>

        <div className="properties-thumbnail-wrapper" style={{ height: '380px' }}>
          <img
            src={currentPhoto}
            alt={property.title}
            className="properties-image"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => {
              e.currentTarget.src = FEATURED_PROPERTIES[0].image;
            }}
          />
          <p className="properties-category">{property.category}</p>
          {photos.length > 1 && (
            <div
              style={{
                position: 'absolute',
                bottom: '16px',
                right: '16px',
                zIndex: 4,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() =>
                  setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)
                }
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'rgba(255,255,255,0.92)',
                  color: '#161b4c',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ‹
              </button>
              <span
                style={{
                  backgroundColor: 'rgba(22,27,76,0.78)',
                  color: '#ffffff',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                {photoIndex + 1} / {photos.length}
              </span>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'rgba(255,255,255,0.92)',
                  color: '#161b4c',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ›
              </button>
            </div>
          )}
        </div>

        <div style={{ padding: '28px 32px 32px' }}>
          <div className="properties-price-wrapper">
            <p className="properties-price" style={{ fontSize: '30px' }}>
              {property.price}
            </p>
            <h3
              className="properties-name"
              style={{ fontSize: '22px', marginTop: '6px' }}
            >
              {property.title}
            </h3>
            <p
              style={{
                fontSize: '14px',
                color: '#626a6e',
                marginTop: '4px',
                marginBottom: '16px',
              }}
            >
              {property.location}
            </p>
          </div>

          <div
            className="properties-infos"
            style={{
              padding: '16px 0',
              borderTop: '1px solid #e6e6e0',
              borderBottom: '1px solid #e6e6e0',
              marginBottom: '20px',
            }}
          >
            <div className="properties-info">
              <img src={VELORAS_ICONS.bed} loading="lazy" alt="" />
              <p className="properties-info-text">{property.beds}</p>
            </div>
            <div className="properties-info">
              <img src={VELORAS_ICONS.bath} loading="lazy" alt="" />
              <p className="properties-info-text">{property.baths}</p>
            </div>
            <div className="properties-info">
              <img src={VELORAS_ICONS.area} loading="lazy" alt="" />
              <p className="properties-info-text">{property.sqft}</p>
            </div>
          </div>

          <p
            style={{
              fontSize: '15px',
              lineHeight: 1.65,
              color: '#626a6e',
              marginBottom: '26px',
            }}
          >
            {property.description}
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              alignItems: 'center',
            }}
          >
            <VelorasButton
              label="Book a Private Inquiry"
              variant="nav-button"
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                onInquire(property);
              }}
            />

            <button
              type="button"
              onClick={() => onToggleCart(property)}
              style={{
                padding: '14px 24px',
                borderRadius: '100px',
                border: '1px solid #161b4c',
                backgroundColor: isInCart ? '#161b4c' : 'transparent',
                color: isInCart ? '#ffffff' : '#161b4c',
                fontFamily: 'var(--font-family--body-font)',
                fontSize: '15px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              {isInCart ? 'Saved in Cart' : 'Save to Cart'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
