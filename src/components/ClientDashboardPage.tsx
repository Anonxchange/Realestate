import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  FileText,
  Heart,
  Home,
  Inbox,
  KeyRound,
  MapPin,
  Printer,
  Search,
  SearchCheck,
  Shield,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  formatReceiptMoney,
  useFirebase,
  type ReceiptRecord,
} from '../context/FirebaseContext';
import { VELORAS_ICONS, type VelorasProperty } from '../data/velorasData';
import { VELORAS_AGENTS } from '../data/velorasPagesData';
import { LoginPage } from './LoginPage';
import { ReceiptDocumentModal } from './ReceiptDocumentModal';

export type DashboardSectionKey =
  | 'your-home'
  | 'your-team'
  | 'recently-viewed'
  | 'tours'
  | 'receipts'
  | 'favorites'
  | 'updates'
  | 'account-settings';

interface ClaimedHome {
  address: string;
  estimatedValue: number;
  rentEstimate: number | null;
  source: string;
  claimedAt: string;
}

interface ClientDashboardPageProps {
  activeSection: DashboardSectionKey;
  onChangeSection: (section: DashboardSectionKey) => void;
  recentlyViewed: VelorasProperty[];
  onSelectProperty: (property: VelorasProperty) => void;
  onScheduleTour: (property: VelorasProperty) => void;
  onOpenAdmin: () => void;
  onBrowseProperties: () => void;
  onOpenAgent: (slug: string) => void;
  onBackHome: () => void;
  onOpenTerms: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  new: 'Requested',
  in_review: 'Advisor Reviewing',
  scheduled: 'Tour Confirmed',
  closed: 'Completed',
};

const SECTION_TITLES: Record<DashboardSectionKey, string> = {
  'your-home': 'Your home',
  'your-team': 'Your team',
  'recently-viewed': 'Recently viewed',
  tours: 'Tours',
  receipts: 'Receipts & Documents',
  favorites: 'Favorites',
  updates: 'Updates & Off-Market',
  'account-settings': 'Account settings',
};

function ClaimHomeIllustration() {
  return (
    <svg
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="veloras-zhome-illustration"
      aria-hidden="true"
    >
      {/* Left tree canopy */}
      <ellipse cx="78" cy="116" rx="56" ry="48" fill="#1D5BFF" />
      <path
        d="M78 164V94M78 122L56 104M78 112L100 96"
        stroke="#0F2A7A"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Background navy hill/tree */}
      <circle cx="164" cy="78" r="44" fill="#0E348C" />
      {/* Right foliage */}
      <path
        d="M276 164C276 122 296 86 312 86C328 86 322 126 322 164H276Z"
        fill="#1D5BFF"
      />
      <path
        d="M294 164C304 128 326 108 338 112C350 116 340 144 332 164H294Z"
        fill="#1D5BFF"
      />
      {/* Main architectural villa body */}
      <polygon points="134,82 184,38 234,82" fill="#FFFFFF" />
      <path
        d="M126 84L184 32L242 84"
        stroke="#1D5BFF"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="142" y="82" width="84" height="82" fill="#CFEAF8" />
      {/* Right wing */}
      <rect x="224" y="82" width="52" height="82" fill="#0E3B9C" />
      <rect x="224" y="50" width="22" height="34" fill="#0E3B9C" />
      <polygon points="184,38 256,38 282,82 224,82" fill="#175CFF" />
      {/* Center architectural frame */}
      <rect x="180" y="96" width="56" height="68" fill="#175CFF" />
      <rect x="188" y="104" width="40" height="24" fill="#FFFFFF" />
      <rect x="188" y="136" width="17" height="28" fill="#FFFFFF" />
      <rect x="211" y="136" width="17" height="28" fill="#FFFFFF" />
      {/* Left windows */}
      <rect x="148" y="104" width="11" height="17" fill="#FFFFFF" />
      <rect x="163" y="104" width="11" height="17" fill="#FFFFFF" />
      {/* Warm luxury door */}
      <rect x="155" y="132" width="18" height="32" rx="1" fill="#F2BE42" />
      {/* Right wing windows */}
      <rect x="242" y="104" width="10" height="16" fill="#1D5BFF" />
      <rect x="256" y="104" width="10" height="16" fill="#1D5BFF" />
      <rect x="242" y="128" width="10" height="16" fill="#1D5BFF" />
      <rect x="256" y="128" width="10" height="16" fill="#1D5BFF" />
    </svg>
  );
}

function estimateFallbackValuation(address: string): number {
  let hash = 0;
  for (let i = 0; i < address.length; i += 1) {
    hash = (hash * 31 + address.charCodeAt(i)) % 10000;
  }
  return 1850000 + Math.round(hash / 100) * 45000;
}

export function ClientDashboardPage({
  activeSection,
  onChangeSection,
  recentlyViewed,
  onSelectProperty,
  onScheduleTour,
  onOpenAdmin,
  onBrowseProperties,
  onOpenAgent,
  onBackHome,
  onOpenTerms,
}: ClientDashboardPageProps) {
  const {
    authReady,
    user,
    isAdmin,
    profile,
    savedProperties,
    offMarketListings,
    myInquiries,
    myReceipts,
    saveProfile,
    toggleSavedProperty,
    updateMyInquiryMessage,
  } = useFirebase();

  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptRecord | null>(
    null
  );

  // Your Home claim & estimate state
  const storageKey = user?.uid
    ? `veloras_claimed_home_${user.uid}`
    : 'veloras_claimed_home_guest';
  const [claimedHome, setClaimedHome] = useState<ClaimedHome | null>(null);
  const [homeAddressInput, setHomeAddressInput] = useState('');
  const [claimingHome, setClaimingHome] = useState(false);

  // Account settings state
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredRegions, setPreferredRegions] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  // Inquiry note edit state
  const [editingInquiryId, setEditingInquiryId] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        setClaimedHome(JSON.parse(saved) as ClaimedHome);
      } else {
        setClaimedHome(null);
      }
    } catch {
      setClaimedHome(null);
    }
  }, [storageKey]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setPreferredRegions(profile.preferredRegions || '');
      setBudgetRange(profile.budgetRange || '');
    }
  }, [profile]);

  async function handleClaimHome(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = homeAddressInput.trim();
    if (!cleaned) return;
    setClaimingHome(true);
    try {
      const estimatedValue = estimateFallbackValuation(cleaned);
      const rentEstimate: number | null = Math.round(estimatedValue * 0.0042);
      const source = 'Velora’s Market Estimate';

      const record: ClaimedHome = {
        address: cleaned,
        estimatedValue,
        rentEstimate,
        source,
        claimedAt: new Date().toLocaleDateString(),
      };
      setClaimedHome(record);
      setHomeAddressInput('');
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(record));
      } catch {
        // Ignore storage quota issues
      }
    } finally {
      setClaimingHome(false);
    }
  }

  function handleRemoveClaimedHome() {
    setClaimedHome(null);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage error
    }
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedNotice(false);
    try {
      await saveProfile({
        displayName,
        phone,
        preferredRegions,
        budgetRange,
      });
      setProfileSavedNotice(true);
      window.setTimeout(() => setProfileSavedNotice(false), 3000);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSaveFollowUp(inquiryId: string) {
    if (!editingMessage.trim()) return;
    await updateMyInquiryMessage(inquiryId, editingMessage);
    setEditingInquiryId(null);
    setEditingMessage('');
  }

  if (!authReady) {
    return (
      <section className="veloras-zdash-section">
        <div className="w-layout-blockcontainer container w-container">
          <h1 className="veloras-zdash-page-title">Loading your account...</h1>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <LoginPage
        mode="client"
        onBackHome={onBackHome}
        onOpenTerms={onOpenTerms}
      />
    );
  }

  return (
    <section className="veloras-zdash-section">
      <div className="veloras-zdash-subnav">
        <div className="w-layout-blockcontainer container w-container">
          <div className="veloras-zdash-subnav-row">
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'your-home' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('your-home')}
            >
              Your home
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'favorites' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('favorites')}
            >
              Favorites ({savedProperties.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'recently-viewed' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('recently-viewed')}
            >
              Recently viewed ({recentlyViewed.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'tours' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('tours')}
            >
              Tours ({myInquiries.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'receipts' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('receipts')}
            >
              Receipts ({myReceipts.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'your-team' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('your-team')}
            >
              Your team
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'updates' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('updates')}
            >
              Updates ({offMarketListings.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'account-settings' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('account-settings')}
            >
              Account settings
            </button>
            {isAdmin && (
              <button
                type="button"
                className="veloras-zdash-admin-pill"
                onClick={onOpenAdmin}
              >
                <Shield size={14} aria-hidden="true" />
                <span>Admin Studio</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="w-layout-blockcontainer container w-container">
        <div className="veloras-zdash-body">
          <div className="veloras-zdash-title-row">
            <h1 className="veloras-zdash-page-title">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>

          {activeSection === 'your-home' && (
            <div className="veloras-zhome-stage">
              {!claimedHome ? (
                <div className="veloras-zhome-hero">
                  <ClaimHomeIllustration />
                  <h2 className="veloras-zhome-headline">
                    Put your home here
                  </h2>
                  <p className="veloras-zhome-copy">
                    Keep up-to-date on your home&apos;s estimated value so you
                    can track your investment, plan your next purchase, view
                    similar homes, and more.
                  </p>

                  <form
                    className="veloras-zhome-claim-form"
                    onSubmit={handleClaimHome}
                  >
                    <input
                      type="text"
                      className="veloras-zhome-address-input"
                      placeholder="Enter your street address, city, and state"
                      value={homeAddressInput}
                      onChange={(e) => setHomeAddressInput(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="veloras-zhome-claim-btn"
                      disabled={claimingHome}
                    >
                      {claimingHome ? 'Estimating...' : 'Add your home'}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="veloras-zhome-claimed-card">
                  <div className="veloras-zhome-claimed-top">
                    <div>
                      <p className="veloras-zhome-kicker">
                        {claimedHome.source} · Updated {claimedHome.claimedAt}
                      </p>
                      <h2 className="veloras-zhome-claimed-address">
                        {claimedHome.address}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={handleRemoveClaimedHome}
                    >
                      Change address
                    </button>
                  </div>

                  <div className="veloras-zhome-metrics">
                    <div className="veloras-zhome-metric">
                      <span>Estimated value</span>
                      <strong>
                        ${claimedHome.estimatedValue.toLocaleString()}
                      </strong>
                    </div>
                    {claimedHome.rentEstimate && (
                      <div className="veloras-zhome-metric">
                        <span>Estimated monthly rent</span>
                        <strong>
                          ${claimedHome.rentEstimate.toLocaleString()}/mo
                        </strong>
                      </div>
                    )}
                    <div className="veloras-zhome-metric">
                      <span>Saved estates</span>
                      <strong>{savedProperties.length}</strong>
                    </div>
                  </div>

                  <div className="veloras-zhome-actions">
                    <button
                      type="button"
                      className="veloras-portal-primary-btn sm"
                      onClick={onBrowseProperties}
                    >
                      Explore similar luxury homes
                    </button>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => onChangeSection('your-team')}
                    >
                      Consult a Velora&apos;s advisor
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSection === 'favorites' && (
            <div className="veloras-portal-panel">
              {savedProperties.length === 0 ? (
                <div className="veloras-portal-empty">
                  <Heart size={30} />
                  <h3>No saved homes yet</h3>
                  <p>
                    Tap the heart icon on any residence to save it here and
                    compare your favorites across devices.
                  </p>
                  <button
                    type="button"
                    className="veloras-portal-primary-btn"
                    onClick={onBrowseProperties}
                  >
                    Search luxury homes
                  </button>
                </div>
              ) : (
                <div className="property-list">
                  {savedProperties.map((property) => (
                    <div key={property.id} className="veloras-saved-card-wrap">
                      <a
                        href={`/properties/${encodeURIComponent(property.slug)}`}
                        className="single-properties w-inline-block"
                        onClick={(e) => {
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
                          />
                        </div>
                        <div className="properties-content">
                          <div className="properties-price-wrapper">
                            <p className="properties-price">{property.price}</p>
                            <p className="properties-category">
                              {property.category}
                            </p>
                          </div>
                          <p className="properties-name">{property.title}</p>
                          {property.location && (
                            <p className="veloras-portal-location-line">
                              <MapPin size={13} />
                              <span>{property.location}</span>
                            </p>
                          )}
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

                      <div className="veloras-saved-card-actions">
                        <button
                          type="button"
                          className="veloras-portal-primary-btn sm"
                          onClick={() => onScheduleTour(property)}
                        >
                          Request a tour
                        </button>
                        <button
                          type="button"
                          className="veloras-portal-danger-btn sm"
                          onClick={() => void toggleSavedProperty(property)}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'recently-viewed' && (
            <div className="veloras-portal-panel">
              {recentlyViewed.length === 0 ? (
                <div className="veloras-portal-empty">
                  <Home size={30} />
                  <h3>No recently viewed homes</h3>
                  <p>
                    Residences you open while browsing Velora&apos;s will appear
                    here automatically for quick comparison.
                  </p>
                  <button
                    type="button"
                    className="veloras-portal-primary-btn"
                    onClick={onBrowseProperties}
                  >
                    Browse listings
                  </button>
                </div>
              ) : (
                <div className="property-list">
                  {recentlyViewed.map((property) => (
                    <a
                      key={property.id}
                      href={`/properties/${encodeURIComponent(property.slug)}`}
                      className="single-properties w-inline-block"
                      onClick={(e) => {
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
                        />
                      </div>
                      <div className="properties-content">
                        <div className="properties-price-wrapper">
                          <p className="properties-price">{property.price}</p>
                          <p className="properties-category">
                            {property.category}
                          </p>
                        </div>
                        <p className="properties-name">{property.title}</p>
                        <div className="properties-infos">
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.bed} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.beds}
                            </p>
                          </div>
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.bath} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.baths}
                            </p>
                          </div>
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.area} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.sqft}
                            </p>
                          </div>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'tours' && (
            <div className="veloras-portal-panel">
              {myInquiries.length === 0 ? (
                <div className="veloras-portal-empty">
                  <CalendarClock size={30} />
                  <h3>No tours scheduled yet</h3>
                  <p>
                    Request a private showing from any residence page to track
                    confirmation times and advisor notes right here.
                  </p>
                  <button
                    type="button"
                    className="veloras-portal-primary-btn"
                    onClick={onBrowseProperties}
                  >
                    Find a home to tour
                  </button>
                </div>
              ) : (
                <div className="veloras-inquiry-list">
                  {myInquiries.map((inq) => {
                    const isEditing = editingInquiryId === inq.id;
                    return (
                      <article key={inq.id} className="veloras-inquiry-card">
                        <div className="veloras-inquiry-top">
                          <div>
                            <h3 className="veloras-inquiry-title">
                              {inq.propertyTitle || inq.service}
                            </h3>
                            <p className="veloras-inquiry-meta">
                              {inq.service}
                              {inq.location ? ` · ${inq.location}` : ''}
                              {inq.budget ? ` · ${inq.budget}` : ''}
                            </p>
                          </div>
                          <span
                            className={`veloras-status-badge status-${inq.status}`}
                          >
                            {STATUS_LABELS[inq.status] || inq.status}
                          </span>
                        </div>

                        <p className="veloras-inquiry-message">{inq.message}</p>

                        {inq.advisorNote && (
                          <div className="veloras-advisor-note-box">
                            <strong>Velora&apos;s Advisor Note</strong>
                            <p>{inq.advisorNote}</p>
                          </div>
                        )}

                        {isEditing ? (
                          <div className="veloras-inquiry-edit-box">
                            <textarea
                              className="form-field message w-input"
                              rows={3}
                              value={editingMessage}
                              onChange={(e) =>
                                setEditingMessage(e.target.value)
                              }
                            />
                            <div className="veloras-inquiry-edit-actions">
                              <button
                                type="button"
                                className="veloras-portal-primary-btn sm"
                                onClick={() => void handleSaveFollowUp(inq.id)}
                              >
                                Save update
                              </button>
                              <button
                                type="button"
                                className="veloras-portal-outline-btn sm"
                                onClick={() => setEditingInquiryId(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="veloras-portal-link-btn"
                            onClick={() => {
                              setEditingInquiryId(inq.id);
                              setEditingMessage(inq.message);
                            }}
                          >
                            Update preferred times or note
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeSection === 'receipts' && (
            <div className="veloras-portal-panel">
              {myReceipts.length === 0 ? (
                <div className="veloras-portal-empty">
                  <FileText size={30} />
                  <h3>No official receipts issued yet</h3>
                  <p>
                    Holding deposit receipts, earnest money confirmations,
                    reservation acknowledgments, lease receipts, and closing
                    statements issued by your Velora&apos;s advisor will appear
                    here for instant PDF download.
                  </p>
                  <button
                    type="button"
                    className="veloras-portal-primary-btn"
                    onClick={onBrowseProperties}
                  >
                    Browse luxury residences
                  </button>
                </div>
              ) : (
                <div className="veloras-receipt-list">
                  {myReceipts.map((rcpt) => (
                    <article key={rcpt.id} className="veloras-receipt-card">
                      <div className="veloras-receipt-card-main">
                        <div className="veloras-admin-row-badges">
                          <span className="veloras-source-badge">
                            {rcpt.receiptNumber}
                          </span>
                          <span className="veloras-receipt-mini-status">
                            {rcpt.status}
                          </span>
                          <span className="veloras-receipt-type-tag">
                            {rcpt.documentType}
                          </span>
                        </div>
                        <h3 className="veloras-admin-row-title">
                          {rcpt.propertyTitle} —{' '}
                          <span className="veloras-tabular">
                            {formatReceiptMoney(rcpt.amount, rcpt.currency)}
                          </span>
                        </h3>
                        <p className="veloras-admin-row-meta">
                          {rcpt.propertyAddress} · {rcpt.paymentMethod} ·{' '}
                          {rcpt.transactionDate}
                        </p>
                      </div>
                      <div className="veloras-admin-row-actions">
                        <button
                          type="button"
                          className="veloras-portal-primary-btn sm"
                          onClick={() => setSelectedReceipt(rcpt)}
                        >
                          <Printer size={14} />
                          <span>View &amp; Download PDF</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'your-team' && (
            <div className="veloras-portal-panel">
              <p className="veloras-zteam-intro">
                Connect directly with Velora&apos;s senior real estate advisors
                for private showings, off-market sourcing, and valuation
                guidance.
              </p>
              <div className="veloras-zteam-grid">
                {VELORAS_AGENTS.slice(0, 6).map((agent) => (
                  <article key={agent.slug} className="veloras-zteam-card">
                    <img
                      src={agent.image}
                      alt={agent.name}
                      className="veloras-zteam-photo"
                    />
                    <div className="veloras-zteam-info">
                      <h3 className="veloras-zteam-name">{agent.name}</h3>
                      <p className="veloras-zteam-role">{agent.designation}</p>
                      <p className="veloras-zteam-contact">{agent.phone}</p>
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => onOpenAgent(agent.slug)}
                      >
                        View advisor profile
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'updates' && (
            <div className="veloras-portal-panel">
              {offMarketListings.length === 0 ? (
                <div className="veloras-portal-empty">
                  <KeyRound size={30} />
                  <h3>Private off-market feed</h3>
                  <p>
                    Discreet pocket listings and private drops published by
                    Velora&apos;s advisors appear exclusively here for signed-in
                    members.
                  </p>
                </div>
              ) : (
                <div className="property-list">
                  {offMarketListings.map((property) => (
                    <a
                      key={property.id}
                      href={`/properties/${encodeURIComponent(property.slug)}`}
                      className="single-properties w-inline-block"
                      onClick={(e) => {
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
                        />
                      </div>
                      <div className="properties-content">
                        <div className="properties-price-wrapper">
                          <p className="properties-price">{property.price}</p>
                          <p className="properties-category">Off-Market</p>
                        </div>
                        <p className="properties-name">{property.title}</p>
                        <div className="properties-infos">
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.bed} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.beds}
                            </p>
                          </div>
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.bath} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.baths}
                            </p>
                          </div>
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.area} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.sqft}
                            </p>
                          </div>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'account-settings' && (
            <div className="veloras-portal-panel">
              <form
                className="veloras-portal-form-card"
                onSubmit={handleProfileSubmit}
              >
                <div className="veloras-zsettings-header">
                  <SlidersHorizontal size={20} />
                  <h2 className="veloras-form-heading" style={{ margin: 0 }}>
                    Client &amp; Renter Profile
                  </h2>
                </div>
                <p className="veloras-zsettings-email">
                  Signed in as <strong>{user.email}</strong>
                </p>

                <div className="veloras-admin-form-grid">
                  <div className="single-field-wrapper">
                    <label htmlFor="client-name">Full Name</label>
                    <input
                      id="client-name"
                      type="text"
                      className="form-field w-input"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="client-phone">Direct Phone</label>
                    <input
                      id="client-phone"
                      type="tel"
                      className="form-field w-input"
                      placeholder="+1 645 219 1559"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="client-regions">Preferred Markets</label>
                    <input
                      id="client-regions"
                      type="text"
                      className="form-field w-input"
                      placeholder="Malibu, Beverly Hills, Manhattan"
                      value={preferredRegions}
                      onChange={(e) => setPreferredRegions(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="client-budget">Target Budget</label>
                    <select
                      id="client-budget"
                      className="form-field w-select"
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                    >
                      <option value="">Select target budget</option>
                      <option value="$1M – $3M">$1M – $3M</option>
                      <option value="$3M – $7M">$3M – $7M</option>
                      <option value="$7M – $15M">$7M – $15M</option>
                      <option value="$15M+">$15M+</option>
                    </select>
                  </div>
                </div>

                <div className="veloras-form-footer-row">
                  <button
                    type="submit"
                    className="veloras-portal-primary-btn"
                    disabled={savingProfile}
                  >
                    {savingProfile ? 'Saving...' : 'Save account settings'}
                  </button>
                  {profileSavedNotice && (
                    <span className="veloras-saved-notice">
                      Account settings updated.
                    </span>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Zillow-style 5-tab mobile bottom navigation bar */}
      <nav
        className="veloras-zbottom-nav"
        aria-label="Client dashboard navigation"
      >
        <button
          type="button"
          className="veloras-zbottom-item"
          onClick={onBrowseProperties}
        >
          <Search size={20} />
          <span>Search</span>
        </button>
        <button
          type="button"
          className={`veloras-zbottom-item${
            activeSection === 'updates' ? ' is-active' : ''
          }`}
          onClick={() => onChangeSection('updates')}
        >
          <SearchCheck size={20} />
          <span>Updates</span>
        </button>
        <button
          type="button"
          className={`veloras-zbottom-item${
            activeSection === 'favorites' ? ' is-active' : ''
          }`}
          onClick={() => onChangeSection('favorites')}
        >
          <Heart size={20} />
          <span>Favorites</span>
        </button>
        <button
          type="button"
          className={`veloras-zbottom-item${
            activeSection === 'your-home' ? ' is-active' : ''
          }`}
          onClick={() => onChangeSection('your-home')}
        >
          <Home size={20} />
          <span>Plan</span>
        </button>
        <button
          type="button"
          className={`veloras-zbottom-item${
            activeSection === 'tours' ? ' is-active' : ''
          }`}
          onClick={() => onChangeSection('tours')}
        >
          <Inbox size={20} />
          <span>Inbox</span>
        </button>
      </nav>
      <ReceiptDocumentModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </section>
  );
}
