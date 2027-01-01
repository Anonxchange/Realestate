import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSignature,
  Film,
  Hammer,
  Heart,
  Info,
  Layers,
  Maximize2,
  MessageCircle,
  Ruler,
  Scale,
  Settings2,
  Share2,
  Shield,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  FEATURED_PROPERTIES,
  PROPERTY_STATUS_OPTIONS,
  VELORAS_ICONS,
  VELORAS_IMAGES,
  getPropertyStatusClass,
  isSoldPropertyStatus,
  type PropertyStatus,
  type VelorasProperty,
} from '../data/velorasData';
import {
  buildStyleMatchedGallery,
  getPhotoRoomLabel,
  inferArchitecturalTheme,
  isPenthouseTitle,
} from '../data/verifiedLuxuryPhotos';
import {
  useFirebase,
  type ListingVisibility,
} from '../context/FirebaseContext';
import { useCurrency } from '../context/CurrencyContext';
import { parsePropertyVideoUrl } from './ListingMediaManager';
import { MortgageCalculator } from './MortgageCalculator';
import { OfferLoiModal } from './OfferLoiModal';
import { PrivateShowingModal } from './PrivateShowingModal';
import { PropertyBrochureModal } from './PropertyBrochureModal';
import { PropertyMap } from './PropertyMap';
import { VelorasButton } from './VelorasButton';

interface PropertyDetailPageProps {
  property: VelorasProperty;
  relatedProperties: VelorasProperty[];
  isSaved: boolean;
  onBack: () => void;
  onToggleSave: (property: VelorasProperty) => void;
  onScheduleTour: (property: VelorasProperty) => void;
  onFinancingInquiry: (property: VelorasProperty) => void;
  onSelectProperty: (property: VelorasProperty) => void;
  onViewMoreProperties: () => void;
  onOpenAdminStudio?: () => void;
}

function inferResidenceType(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('penthouse')) return 'Luxury Penthouse';
  if (lower.includes('townhouse') || lower.includes('brownstone')) {
    return 'Heritage Townhouse';
  }
  if (lower.includes('manor') || lower.includes('rectory')) {
    return 'Country Manor Estate';
  }
  if (lower.includes('mansion')) return 'Private Mansion';
  if (lower.includes('villa')) return 'Architectural Villa';
  if (lower.includes('loft')) return 'Designer Loft';
  if (lower.includes('beach')) return 'Oceanfront Estate';
  if (lower.includes('cabin') || lower.includes('lodge') || lower.includes('chalet')) {
    return 'Alpine Mountain Lodge';
  }
  if (lower.includes('cottage')) return 'Private Cottage Estate';
  if (lower.includes('apartment') || lower.includes('condo')) {
    return 'Luxury Sky Residence';
  }
  return 'Single Family Residence';
}

function inferSpecialTags(property: VelorasProperty): string[] {
  const combined = `${property.title} ${property.description}`.toLowerCase();
  const tags: string[] = [];
  if (
    combined.includes('ocean') ||
    combined.includes('beach') ||
    combined.includes('waterfront') ||
    combined.includes('thames')
  ) {
    tags.push('Waterfront & Prime Views');
  } else if (
    combined.includes('mountain') ||
    combined.includes('aspen') ||
    combined.includes('ridge') ||
    combined.includes('teton')
  ) {
    tags.push('Panoramic Alpine Views');
  } else {
    tags.push('Panoramic City & Garden Views');
  }
  if (combined.includes('pool')) tags.push('Resort Pool Pavilion');
  if (
    combined.includes('terrace') ||
    combined.includes('deck') ||
    combined.includes('courtyard') ||
    combined.includes('garden')
  ) {
    tags.push('Private Landscaped Grounds');
  } else {
    tags.push('Private Outdoor Setup');
  }
  if (combined.includes('grade ii') || combined.includes('georgian') || combined.includes('listed')) {
    tags.push('Heritage Listed Architecture');
  } else {
    tags.push('Gated Motor Court & Driveway');
  }
  tags.push('Private Concierge & Security');
  return tags.slice(0, 5);
}

function getCurrencySymbol(price: string): '£' | '$' {
  return price.trim().startsWith('£') ? '£' : '$';
}

function computeMonthlyEstimate(property: VelorasProperty): string {
  if (property.category === 'For Rent' || property.price.includes('/mo')) {
    return property.price.includes('/mo')
      ? property.price
      : `${property.price}/mo`;
  }
  const symbol = getCurrencySymbol(property.price);
  // 20% down, 30-year fixed at 6.25% + ~1.1% annual property tax/insurance estimate
  const principal = property.numericPrice * 0.8;
  const r = 0.0625 / 12;
  const n = 360;
  const pi = (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);
  const taxIns = (property.numericPrice * 0.011) / 12;
  const total = Math.round(pi + taxIns);
  return `${symbol}${total.toLocaleString()}/mo`;
}

function computePricePerSqft(property: VelorasProperty): string {
  if (property.category === 'For Rent' || property.price.includes('/mo')) {
    return 'Private Lease';
  }
  const sqftNum = Number(property.sqft.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(sqftNum) || sqftNum <= 0 || property.numericPrice <= 0) {
    return 'Upon Request';
  }
  const symbol = getCurrencySymbol(property.price);
  const ppsf = Math.round(property.numericPrice / sqftNum);
  return `${symbol}${ppsf.toLocaleString()}/sqft`;
}

export function PropertyDetailPage({
  property,
  relatedProperties,
  isSaved,
  onBack,
  onToggleSave,
  onScheduleTour,
  onFinancingInquiry,
  onSelectProperty,
  onViewMoreProperties,
  onOpenAdminStudio,
}: PropertyDetailPageProps) {
  const {
    isAdmin,
    allAdminListings,
    hiddenCatalogIds,
    upsertAnyProperty,
  } = useFirebase();
  const {
    formatPropertyPrice,
    getConvertedNumericPrice,
    toggleCompareProperty,
    isInCompare,
  } = useCurrency();
  const comparing = isInCompare(property.id);
  const convertedMeta = getConvertedNumericPrice(property);
  const displayPrice = formatPropertyPrice(property);
  const [heroIndex, setHeroIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [brochureOpen, setBrochureOpen] = useState(false);
  const [showingModalOpen, setShowingModalOpen] = useState(false);
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminNotice, setAdminNotice] = useState('');
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);

  const adminRecord = useMemo(
    () => allAdminListings.find((l) => l.id === property.id) || null,
    [allAdminListings, property.id]
  );
  const currentVisibility: ListingVisibility = adminRecord
    ? adminRecord.visibility
    : hiddenCatalogIds.has(property.id)
      ? 'draft'
      : 'public';
  const statusClass = getPropertyStatusClass(property.category);
  const isSold = isSoldPropertyStatus(property.category);

  async function handleAdminQuickStatus(nextCategory: PropertyStatus) {
    setAdminBusy(true);
    setAdminNotice('');
    try {
      await upsertAnyProperty(property, { category: nextCategory });
      setAdminNotice(`Status updated to "${nextCategory}".`);
    } catch {
      setAdminNotice('Unable to update status right now.');
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleAdminQuickVisibility(nextVisibility: ListingVisibility) {
    setAdminBusy(true);
    setAdminNotice('');
    try {
      await upsertAnyProperty(property, { visibility: nextVisibility });
      setAdminNotice(
        nextVisibility === 'public'
          ? 'Property is now Public.'
          : nextVisibility === 'off_market'
            ? 'Moved to Off-Market Vault.'
            : 'Property hidden from public listings.'
      );
    } catch {
      setAdminNotice('Unable to update visibility right now.');
    } finally {
      setAdminBusy(false);
    }
  }

  const allPhotos = useMemo(() => {
    const isBuiltIn =
      property.id.startsWith('vlr-') ||
      property.id.startsWith('prop-') ||
      property.id.startsWith('prem-');

    const hasAdminCustomGallery = Boolean(
      adminRecord && adminRecord.gallery && adminRecord.gallery.length > 0
    );

    const raw =
      property.gallery && property.gallery.length > 0
        ? [property.image, ...property.gallery]
        : [property.image];

    const unique: string[] = [];
    for (const src of raw) {
      if (src && !unique.includes(src)) {
        unique.push(src);
      }
    }

    // Ensure built-in unedited residences present a full 10-photo room tour,
    // while respecting admin-curated custom photo sets when edited.
    if (
      !hasAdminCustomGallery &&
      unique.length < 10 &&
      (isBuiltIn || !property.gallery || property.gallery.length <= 1)
    ) {
      let seedHash = 0;
      for (let i = 0; i < property.id.length; i++) {
        seedHash = (seedHash * 31 + property.id.charCodeAt(i)) % 997;
      }
      const theme = inferArchitecturalTheme(
        property.title,
        property.location,
        property.description
      );
      const curatedTour = buildStyleMatchedGallery(
        property.image,
        theme,
        isPenthouseTitle(property.title),
        seedHash
      );
      for (const candidate of curatedTour) {
        if (unique.length >= 10) break;
        if (candidate && !unique.includes(candidate)) {
          unique.push(candidate);
        }
      }
    }

    return unique;
  }, [
    adminRecord,
    property.description,
    property.gallery,
    property.id,
    property.image,
    property.location,
    property.title,
  ]);

  const photoLabels = useMemo(
    () =>
      allPhotos.map((src, idx) =>
        getPhotoRoomLabel(src, idx, property.title)
      ),
    [allPhotos, property.title]
  );

  const sidePhotoIndices = useMemo(() => {
    const indices: number[] = [];
    for (let offset = 1; offset <= 4 && offset < allPhotos.length; offset++) {
      indices.push((heroIndex + offset) % allPhotos.length);
    }
    return indices;
  }, [allPhotos.length, heroIndex]);

  function scrollToHeroSlide(nextIdx: number) {
    if (allPhotos.length === 0) return;
    const targetIdx =
      ((nextIdx % allPhotos.length) + allPhotos.length) % allPhotos.length;
    setHeroIndex(targetIdx);
    const track = carouselRef.current;
    if (track && track.clientWidth > 0) {
      track.scrollTo({
        left: targetIdx * track.clientWidth,
        behavior: 'smooth',
      });
    }
  }

  function handleCarouselScroll() {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const track = carouselRef.current;
      if (!track || track.clientWidth === 0) return;
      const rawIdx = Math.round(track.scrollLeft / track.clientWidth);
      const clamped = Math.max(0, Math.min(allPhotos.length - 1, rawIdx));
      setHeroIndex((prev) => (prev === clamped ? prev : clamped));
    });
  }

  useEffect(() => {
    setHeroIndex(0);
    setLightboxIndex(null);
    setCopiedLink(false);
    if (carouselRef.current) {
      carouselRef.current.scrollLeft = 0;
    }
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
    };
  }, [property.id]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % allPhotos.length
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + allPhotos.length) % allPhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, allPhotos.length]);

  async function handleShare() {
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    }
  }

  const bedsCount = property.beds.replace(/[^0-9]/g, '') || '4';
  const bathsCount = property.baths.replace(/[^0-9]/g, '') || '4';
  const residenceType = inferResidenceType(property.title);
  const specialTags = useMemo(() => inferSpecialTags(property), [property]);
  const monthlyEstimate = computeMonthlyEstimate(property);
  const pricePerSqft = computePricePerSqft(property);

  const highlightTiles = [
    {
      icon: Building2,
      label: residenceType,
    },
    {
      icon: Hammer,
      label: 'Architectural Luxury Build',
    },
    {
      icon: Maximize2,
      label: `${property.sqft} Living Area`,
    },
    {
      icon: TrendingUp,
      label: `${property.price} Aurelian Est.`,
    },
    {
      icon: Ruler,
      label: pricePerSqft,
    },
    {
      icon: ShieldCheck,
      label: 'Private Concierge & Security',
    },
  ];

  return (
    <>
      <section className="property-details-section section-padding">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="property-details-content-wrapper">
            <div className="property-top">
              <div className="veloras-detail-topbar">
                <button
                  type="button"
                  className="veloras-detail-back"
                  onClick={onBack}
                >
                  <ChevronLeft size={18} />
                  <span>Back to Listings</span>
                </button>

                <div className="veloras-detail-topbar-actions">
                  <button
                    type="button"
                    className={`veloras-detail-action-btn${
                      isSaved ? ' is-saved' : ''
                    }`}
                    onClick={() => onToggleSave(property)}
                  >
                    <Heart
                      size={15}
                      fill={isSaved ? 'currentColor' : 'none'}
                    />
                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    className={`veloras-detail-action-btn${
                      comparing ? ' is-comparing' : ''
                    }`}
                    onClick={() => toggleCompareProperty(property)}
                  >
                    <Scale size={15} />
                    <span>{comparing ? 'Comparing' : 'Compare'}</span>
                  </button>
                  {!isSold && (
                    <button
                      type="button"
                      className="veloras-detail-action-btn is-offer-accent"
                      onClick={() => setOfferModalOpen(true)}
                    >
                      <FileSignature size={15} />
                      <span>Submit Offer / LOI</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="veloras-detail-action-btn"
                    onClick={() => setBrochureOpen(true)}
                  >
                    <FileDown size={15} />
                    <span>PDF Brochure</span>
                  </button>
                  <button
                    type="button"
                    className="veloras-detail-action-btn"
                    onClick={handleShare}
                  >
                    <Share2 size={15} />
                    <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
                  </button>
                </div>
              </div>

              {isAdmin && (
                <div className="veloras-admin-quickbar">
                  <div className="veloras-admin-quickbar-label">
                    <Shield size={15} />
                    <span>Admin Controls</span>
                    {adminNotice && (
                      <span className="veloras-admin-quickbar-notice">
                        {adminNotice}
                      </span>
                    )}
                  </div>
                  <div className="veloras-admin-quickbar-actions">
                    <select
                      aria-label="Property status"
                      className="veloras-admin-mini-select"
                      disabled={adminBusy}
                      value={property.category}
                      onChange={(e) =>
                        void handleAdminQuickStatus(
                          e.target.value as PropertyStatus
                        )
                      }
                    >
                      {PROPERTY_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={adminBusy}
                      className={`veloras-admin-sold-toggle${isSold ? ' is-sold' : ''}`}
                      onClick={() =>
                        void handleAdminQuickStatus(
                          isSold ? 'For Sale' : 'Sold Out'
                        )
                      }
                    >
                      {isSold ? 'Re-open For Sale' : 'Mark Sold Out'}
                    </button>

                    <select
                      aria-label="Property visibility"
                      className="veloras-admin-mini-select"
                      disabled={adminBusy}
                      value={currentVisibility}
                      onChange={(e) =>
                        void handleAdminQuickVisibility(
                          e.target.value as ListingVisibility
                        )
                      }
                    >
                      <option value="public">Public</option>
                      <option value="off_market">Off-Market</option>
                      <option value="draft">Hidden / Draft</option>
                    </select>

                    {onOpenAdminStudio && (
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={onOpenAdminStudio}
                      >
                        <Settings2 size={14} />
                        <span>Admin Studio</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="single-property-thumbnail-wrapper veloras-zillow-mosaic">
                <div className="veloras-hero-photo-slot">
                  <div
                    ref={carouselRef}
                    className="veloras-hero-carousel-track"
                    onScroll={handleCarouselScroll}
                    aria-label={`Photos for ${property.title}`}
                  >
                    {allPhotos.map((photoSrc, idx) => (
                      <div
                        key={`${photoSrc}-hero-${idx}`}
                        className="veloras-hero-slide"
                      >
                        <button
                          type="button"
                          className="veloras-hero-photo-trigger"
                          aria-label={`View photo ${idx + 1} of ${allPhotos.length} for ${property.title}`}
                          onClick={() => setLightboxIndex(idx)}
                        >
                          <img
                            src={photoSrc}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            alt={`${property.title} photo ${idx + 1}`}
                            className="single-property-thumbnail"
                            onError={(e) => {
                              e.currentTarget.src =
                                FEATURED_PROPERTIES[0].image;
                            }}
                          />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Mobile Floating Controls matching Zillow luxury UX */}
                  <div className="veloras-mobile-hero-overlay">
                    <button
                      type="button"
                      className="veloras-hero-float-circle"
                      aria-label="Back to listings"
                      onClick={onBack}
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <div className="veloras-hero-float-pill">
                      <button
                        type="button"
                        className={`veloras-hero-float-icon${
                          isSaved ? ' is-saved' : ''
                        }`}
                        aria-label={isSaved ? 'Remove from saved' : 'Save home'}
                        onClick={() => onToggleSave(property)}
                      >
                        <Heart
                          size={18}
                          fill={isSaved ? 'currentColor' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        className="veloras-hero-float-icon"
                        aria-label="Share residence"
                        onClick={handleShare}
                      >
                        <Share2 size={18} />
                      </button>
                    </div>
                  </div>

                  {allPhotos.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="veloras-hero-arrow prev"
                        aria-label="Previous photo"
                        onClick={() => scrollToHeroSlide(heroIndex - 1)}
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        type="button"
                        className="veloras-hero-arrow next"
                        aria-label="Next photo"
                        onClick={() => scrollToHeroSlide(heroIndex + 1)}
                      >
                        <ChevronRight size={20} />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    className="veloras-photo-counter-pill"
                    onClick={() => setLightboxIndex(heroIndex)}
                  >
                    {heroIndex + 1} / {allPhotos.length} ·{' '}
                    {photoLabels[heroIndex] || 'Residence View'}
                  </button>
                </div>

                <div className="property-galleries w-dyn-list">
                  <div role="list" className="property-gallery-list w-dyn-items">
                    {sidePhotoIndices.map((photoIdx, tileIdx) => {
                      const photoSrc = allPhotos[photoIdx];
                      const roomLabel =
                        photoLabels[photoIdx] || `View ${photoIdx + 1}`;
                      const isLastTile =
                        tileIdx === sidePhotoIndices.length - 1;
                      return (
                        <div
                          key={`${photoSrc}-${tileIdx}`}
                          role="listitem"
                          className="property-gallery-item w-dyn-item w-dyn-repeater-item"
                        >
                          <button
                            type="button"
                            className="property-gallery-lightbox veloras-gallery-tile-btn"
                            aria-label={`Open ${roomLabel} (photo ${photoIdx + 1} of ${allPhotos.length})`}
                            onClick={() => setLightboxIndex(photoIdx)}
                          >
                            <img
                              src={photoSrc}
                              loading="lazy"
                              alt={`${property.title} — ${roomLabel}`}
                              className="property-gallery-image"
                              onError={(e) => {
                                e.currentTarget.src =
                                  VELORAS_IMAGES.propertyGalleryDefaults[
                                    tileIdx %
                                      VELORAS_IMAGES.propertyGalleryDefaults
                                        .length
                                  ];
                              }}
                            />
                            {!isLastTile && (
                              <span className="veloras-tile-room-caption">
                                {roomLabel}
                              </span>
                            )}
                            {isLastTile && (
                              <span className="veloras-see-all-photos-pill">
                                See all {allPhotos.length} photos
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="property-details-cta">
                <div className="properties-content veloras-zillow-header-info">
                  <div
                    className={`veloras-status-dot-pill${statusClass ? ` ${statusClass}` : ''}`}
                  >
                    <span className="veloras-status-dot" aria-hidden="true" />
                    <span>{property.category}</span>
                  </div>

                  {isSold && (
                    <div className="veloras-sold-banner" role="status">
                      <strong>{property.category.toUpperCase()}</strong> — This
                      residence is no longer available. Contact our private
                      advisors for comparable off-market estates.
                    </div>
                  )}

                  <div className="properties-price-wrapper">
                    <p className="properties-price style-02 veloras-detail-price-lg">
                      {displayPrice}
                      {convertedMeta.isConverted && (
                        <span className="veloras-detail-native-price-note">
                          (Listed {property.price})
                        </span>
                      )}
                    </p>
                    <h1 className="properties-name style-02">
                      {property.title}
                    </h1>
                    <p className="veloras-detail-address-line">
                      {property.location}
                      {property.mlsNumber
                        ? ` · MLS #${property.mlsNumber}`
                        : ''}
                    </p>
                  </div>

                  <div className="properties-infos">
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

                  <div className="veloras-estimate-bar">
                    <div className="veloras-estimate-left">
                      <span className="veloras-estimate-label">Est.</span>
                      <strong className="veloras-estimate-amount">
                        {monthlyEstimate}
                      </strong>
                      <Info
                        size={15}
                        className="veloras-estimate-info-icon"
                        aria-hidden="true"
                      />
                    </div>
                    <button
                      type="button"
                      className="veloras-estimate-cta"
                      onClick={() => onFinancingInquiry(property)}
                    >
                      Get pre-qualified
                    </button>
                  </div>
                </div>

                <a
                  href="#contact"
                  className="button w-variant-031e50b0-174e-214b-66e9-e61e6b69688c w-inline-block veloras-desktop-tour-cta"
                  onClick={(e) => {
                    e.preventDefault();
                    if (isSold) {
                      onScheduleTour(property);
                    } else {
                      setShowingModalOpen(true);
                    }
                  }}
                >
                  <div className="button-content w-variant-031e50b0-174e-214b-66e9-e61e6b69688c">
                    <p className="button-text w-variant-031e50b0-174e-214b-66e9-e61e6b69688c">
                      {isSold ? 'Inquire About Similar Estates' : 'Schedule Private Showing'}
                    </p>
                    <div className="button-icon-box">
                      <img
                        loading="lazy"
                        src={VELORAS_ICONS.calendarClock}
                        alt=""
                        className="button-normal-icon"
                      />
                      <img
                        loading="lazy"
                        src={VELORAS_ICONS.calendarClock}
                        alt=""
                        className="button-hover-icon"
                      />
                    </div>
                  </div>
                </a>
              </div>
            </div>

            <div className="property-bottom">
              <div className="single-properties-content w-richtext">
                {/* Zillow-style 6-tile luxury property highlights grid */}
                <div className="veloras-facts-grid">
                  {highlightTiles.map((tile) => {
                    const IconComp = tile.icon;
                    return (
                      <div key={tile.label} className="veloras-fact-tile">
                        <IconComp
                          size={20}
                          className="veloras-fact-tile-icon"
                          aria-hidden="true"
                        />
                        <span className="veloras-fact-tile-text">
                          {tile.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Zillow-style "What's special" luxury highlight section */}
                <div className="veloras-special-section">
                  <h2>What&apos;s special</h2>
                  <div className="veloras-special-tags">
                    {specialTags.map((tag) => (
                      <span key={tag} className="veloras-special-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <h2>Property Description</h2>
                <p>{property.description}</p>

                {property.videos && property.videos.length > 0 && (
                  <div className="veloras-detail-videos-section">
                    <h2 className="veloras-detail-videos-heading">
                      <Film size={20} aria-hidden="true" />
                      <span>Property Videos &amp; Virtual Tours</span>
                    </h2>
                    <div className="veloras-detail-videos-grid">
                      {property.videos.map((vid) => {
                        const parsed = parsePropertyVideoUrl(vid.url);
                        return (
                          <div key={vid.id} className="veloras-detail-video-card">
                            <div className="veloras-detail-video-frame">
                              {parsed.type === 'direct' ? (
                                <video
                                  src={parsed.embedUrl}
                                  controls
                                  preload="metadata"
                                  playsInline
                                />
                              ) : parsed.type === 'youtube' ||
                                parsed.type === 'vimeo' ? (
                                <iframe
                                  src={parsed.embedUrl}
                                  title={vid.title}
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              ) : (
                                <a
                                  href={parsed.embedUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="veloras-detail-video-ext"
                                >
                                  <Film size={22} />
                                  <span>Watch External Property Video</span>
                                </a>
                              )}
                            </div>
                            <p className="veloras-detail-video-caption">
                              {vid.title}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {property.floorPlans && property.floorPlans.length > 0 && (
                  <div className="veloras-detail-videos-section">
                    <h2 className="veloras-detail-videos-heading">
                      <Layers size={20} aria-hidden="true" />
                      <span>Architectural Floor Plans</span>
                    </h2>
                    <div className="veloras-detail-floorplans-grid">
                      {property.floorPlans.map((fp) => (
                        <figure
                          key={fp.id}
                          className="veloras-detail-floorplan-card"
                        >
                          <img src={fp.url} alt={fp.title} loading="lazy" />
                          <figcaption>{fp.title}</figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                )}

                <PropertyMap property={property} />

                <MortgageCalculator
                  property={property}
                  onRequestPreQualification={onFinancingInquiry}
                />

                <h2>Property Features</h2>
                <ul role="list">
                  <li>Panoramic architectural views and sunlit living volumes</li>
                  <li>Contemporary craftsmanship with curated natural finishes</li>
                  <li>Double-height grand entrance and formal entertaining rooms</li>
                  <li>Floor-to-ceiling glass walls with indoor-outdoor flow</li>
                  <li>Private landscaped terrace and resort-style outdoor lounge</li>
                  <li>24/7 integrated smart security and climate control</li>
                </ul>

                <h2>Interior</h2>
                <ul role="list">
                  <li>
                    Total Bedrooms: <strong>{bedsCount}</strong>
                  </li>
                  <li>
                    Full Bathrooms: <strong>{bathsCount}</strong>
                  </li>
                  <li>
                    Living Area: <strong>{property.sqft}</strong>
                  </li>
                </ul>

                <h2>Exterior</h2>
                <ul role="list">
                  <li>
                    Garage Spaces: <strong>3.0</strong>
                  </li>
                  <li>
                    Water Source: <strong>Public</strong>
                  </li>
                  <li>
                    Location: <strong>{property.location}</strong>
                  </li>
                </ul>

                <h2>Property Details</h2>
                <ul role="list">
                  <li>
                    Listing Status: <strong>{property.category}</strong>
                  </li>
                  <li>
                    Offering Price: <strong>{property.price}</strong>
                  </li>
                  <li>
                    Residence Type: <strong>{residenceType}</strong>
                  </li>
                  <li>
                    Bedrooms: <strong>{bedsCount}</strong>
                  </li>
                  <li>
                    Bathrooms: <strong>{bathsCount}</strong>
                  </li>
                  <li>
                    Living Area: <strong>{property.sqft}</strong>
                  </li>
                  {property.mlsNumber && (
                    <li>
                      MLS Number: <strong>{property.mlsNumber}</strong>
                    </li>
                  )}
                  <li>
                    Parking: <strong>Private Multi-Car Garage</strong>
                  </li>
                  <li>
                    Smart Home: <strong>Fully Integrated</strong>
                  </li>
                </ul>
              </div>

              <div className="agent-contact-card">
                <p className="agent-contact-card-title">Are you interested?</p>
                <div className="agent-contact-card-bottom">
                  <p className="agent-contact-card-subtitle">Contact Agents</p>
                  <div className="agent-contact-main-card">
                    <img
                      src={VELORAS_IMAGES.agentSofia}
                      loading="lazy"
                      alt="Sofia Delgado"
                      className="agent-contact-card-image"
                    />
                    <div className="agent-contact-card-infos">
                      <div className="agent-contact-card-info-top">
                        <p className="agent-contact-card-name">Sofia Delgado</p>
                        <p className="agent-contact-card-designation">
                          Regional Director · Côte d&apos;Azur
                        </p>
                      </div>
                      <div className="agent-card-contact-links">
                        <a
                          aria-label="Phone Number"
                          href="tel:+16452191559"
                          className="agent-contact-card-link"
                        >
                          +1 645 219 1559
                        </a>
                        <a
                          aria-label="Email Sofia Delgado"
                          href="mailto:sofia.delgado@aurelianestates.com"
                          className="agent-contact-card-link"
                        >
                          sofia.delgado@aurelianestates.com
                        </a>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="veloras-agent-tour-btn"
                    onClick={() =>
                      isSold
                        ? onScheduleTour(property)
                        : setShowingModalOpen(true)
                    }
                  >
                    {isSold
                      ? 'Inquire Similar Estates'
                      : 'Book Showing or Video Tour'}
                  </button>
                  {!isSold && (
                    <button
                      type="button"
                      className="veloras-agent-offer-btn"
                      onClick={() => setOfferModalOpen(true)}
                    >
                      <FileSignature size={15} />
                      <span>Submit Confidential Offer / LOI</span>
                    </button>
                  )}
                  <a
                    href={`https://wa.me/16452191559?text=${encodeURIComponent(
                      `Hello Aurelian Private Estates, I am inquiring privately about ${property.title} (${property.price}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="veloras-concierge-direct-btn is-whatsapp"
                    style={{ width: '100%', marginTop: 10, justifyContent: 'center' }}
                  >
                    <MessageCircle size={15} />
                    <span>Direct Concierge (WhatsApp)</span>
                  </a>
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    style={{ width: '100%', marginTop: 10 }}
                    onClick={() => setBrochureOpen(true)}
                  >
                    <FileDown size={14} />
                    <span>Download Branded PDF Brochure</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="properties-section-02 section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="section-content-wrapper">
            <div className="section-header property-details">
              <div className="section-title-wrapper property-details">
                <p className="section-label style-02">Premium Listing</p>
                <h2 className="section-title">More Properties</h2>
                <p className="section-subtitle">
                  Check out some of our most exclusive houses, apartments,
                  townhomes
                </p>
              </div>
              <div className="section-header-right">
                <VelorasButton
                  label="View More"
                  variant="style-02"
                  href="/buy"
                  onClick={(e) => {
                    e.preventDefault();
                    onViewMoreProperties();
                  }}
                />
              </div>
            </div>

            <div className="featured-properties-area">
              <div className="properties-wrapper w-dyn-list">
                <div role="list" className="property-list w-dyn-items">
                  {relatedProperties.slice(0, 3).map((item) => {
                    const itemStatusClass = getPropertyStatusClass(item.category);
                    const itemSold = isSoldPropertyStatus(item.category);
                    return (
                      <div key={item.id} role="listitem" className="w-dyn-item">
                        <a
                          href={`/properties/${item.slug}`}
                          className={`single-properties w-inline-block${itemSold ? ' is-sold-card' : ''}`}
                          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                            e.preventDefault();
                            onSelectProperty(item);
                          }}
                        >
                          <div className="properties-thumbnail-wrapper">
                            <img
                              src={item.image}
                              loading="lazy"
                              alt={item.title}
                              className="properties-image"
                              onError={(e) => {
                                e.currentTarget.src =
                                  FEATURED_PROPERTIES[0].image;
                              }}
                            />
                            <p
                              className={`properties-category${itemStatusClass ? ` ${itemStatusClass}` : ''}`}
                            >
                              {item.category}
                            </p>
                          </div>
                          <div className="properties-content">
                            <div className="properties-price-wrapper">
                              <p className="properties-price">{item.price}</p>
                              <p className="properties-name">{item.title}</p>
                            </div>
                            <div className="properties-infos">
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.bed}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {item.beds}
                                </p>
                              </div>
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.bath}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {item.baths}
                                </p>
                              </div>
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.area}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {item.sqft}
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
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Mobile Bottom CTA Bar (Zillow Luxury Style) */}
      <div className="veloras-mobile-sticky-bar">
        <button
          type="button"
          className="veloras-mobile-bar-contact"
          onClick={() =>
            isSold ? onFinancingInquiry(property) : setOfferModalOpen(true)
          }
        >
          {isSold ? 'Contact' : 'Submit Offer'}
        </button>
        <button
          type="button"
          className="veloras-mobile-bar-tour"
          onClick={() =>
            isSold ? onScheduleTour(property) : setShowingModalOpen(true)
          }
        >
          <span className="veloras-mobile-bar-tour-title">
            {isSold ? 'Inquire similar' : 'Book a showing'}
          </span>
          <span className="veloras-mobile-bar-tour-sub">
            {isSold
              ? 'This estate is Sold Out'
              : 'In-person or live video tour'}
          </span>
        </button>
      </div>

      {lightboxIndex !== null && (
        <div
          className="veloras-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo gallery for ${property.title}`}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="veloras-lightbox-shell"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="veloras-lightbox-header">
              <div className="veloras-lightbox-meta">
                <span className="veloras-lightbox-counter">
                  {lightboxIndex + 1} / {allPhotos.length} ·{' '}
                  <strong>{photoLabels[lightboxIndex]}</strong>
                </span>
                <span className="veloras-lightbox-title">{property.title}</span>
              </div>
              <button
                type="button"
                className="veloras-lightbox-close"
                aria-label="Close gallery"
                onClick={() => setLightboxIndex(null)}
              >
                ×
              </button>
            </div>

            <div className="veloras-lightbox-stage">
              <button
                type="button"
                className="veloras-lightbox-nav prev"
                aria-label="Previous photo"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + allPhotos.length) % allPhotos.length
                  )
                }
              >
                ‹
              </button>
              <img
                src={allPhotos[lightboxIndex]}
                alt={`${property.title} — ${photoLabels[lightboxIndex]}`}
                className="veloras-lightbox-main-img"
              />
              <button
                type="button"
                className="veloras-lightbox-nav next"
                aria-label="Next photo"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % allPhotos.length)
                }
              >
                ›
              </button>
            </div>

            <div className="veloras-lightbox-thumbs">
              {allPhotos.map((src, idx) => (
                <button
                  key={`${src}-thumb-${idx}`}
                  type="button"
                  title={photoLabels[idx]}
                  className={`veloras-lightbox-thumb-btn${
                    idx === lightboxIndex ? ' is-active' : ''
                  }`}
                  onClick={() => setLightboxIndex(idx)}
                >
                  <img src={src} alt={photoLabels[idx]} />
                  <span className="veloras-lightbox-thumb-label">
                    {photoLabels[idx]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <PropertyBrochureModal
        property={brochureOpen ? property : null}
        photos={allPhotos}
        onClose={() => setBrochureOpen(false)}
      />

      <PrivateShowingModal
        property={showingModalOpen ? property : null}
        onClose={() => setShowingModalOpen(false)}
      />

      <OfferLoiModal
        open={offerModalOpen}
        property={property}
        onClose={() => setOfferModalOpen(false)}
      />
    </>
  );
}
