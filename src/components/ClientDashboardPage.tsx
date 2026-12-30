import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  CalendarClock,
  Crown,
  KeyRound,
  LogOut,
  MapPin,
  Shield,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { VELORAS_ICONS, type VelorasProperty } from '../data/velorasData';

interface ClientDashboardPageProps {
  onSelectProperty: (property: VelorasProperty) => void;
  onScheduleTour: (property: VelorasProperty) => void;
  onOpenAdmin: () => void;
  onBrowseProperties: () => void;
}

type ClientTab = 'saved' | 'off_market' | 'inquiries' | 'profile';

const STATUS_LABELS: Record<string, string> = {
  new: 'New Request',
  in_review: 'Advisor Reviewing',
  scheduled: 'Tour Scheduled',
  closed: 'Completed',
};

export function ClientDashboardPage({
  onSelectProperty,
  onScheduleTour,
  onOpenAdmin,
  onBrowseProperties,
}: ClientDashboardPageProps) {
  const {
    authReady,
    user,
    isAdmin,
    profile,
    savedProperties,
    offMarketListings,
    myInquiries,
    signIn,
    signOut,
    saveProfile,
    toggleSavedProperty,
    updateMyInquiryMessage,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<ClientTab>('saved');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  // Profile form state
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredRegions, setPreferredRegions] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  // Follow-up note editing for an open inquiry
  const [editingInquiryId, setEditingInquiryId] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setPreferredRegions(profile.preferredRegions || '');
      setBudgetRange(profile.budgetRange || '');
    }
  }, [profile]);

  async function handleGoogleSignIn() {
    setSigningIn(true);
    setAuthError('');
    try {
      await signIn();
    } catch {
      setAuthError('Sign-in was cancelled or blocked. Please try again.');
    } finally {
      setSigningIn(false);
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
      <section className="veloras-portal-section section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="veloras-portal-gate-card">
            <p className="section-label">Velora&apos;s Private Client</p>
            <h1 className="section-title">Loading your private portfolio...</h1>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="veloras-portal-section section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="veloras-portal-gate-card">
            <p className="section-label">Private Client Portal</p>
            <h1 className="hero-title veloras-portal-title">
              Your Private Real Estate Sanctuary
            </h1>
            <p className="section-subtitle veloras-portal-subtitle">
              Sign in with Google to synchronize saved estates across devices,
              unlock discreet off-market listings, and track private showing
              requests directly with Velora&apos;s advisors.
            </p>

            <div className="veloras-portal-perks">
              <div className="veloras-portal-perk">
                <Bookmark size={18} />
                <span>Cloud-synced luxury shortlist</span>
              </div>
              <div className="veloras-portal-perk">
                <KeyRound size={18} />
                <span>Private off-market collection</span>
              </div>
              <div className="veloras-portal-perk">
                <CalendarClock size={18} />
                <span>Live tour &amp; advisor status updates</span>
              </div>
            </div>

            {authError && (
              <p className="veloras-portal-error" role="alert">
                {authError}
              </p>
            )}

            <button
              type="button"
              className="veloras-google-signin-btn"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
            >
              <span>
                {signingIn ? 'Signing in...' : 'Continue with Google'}
              </span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const totalSavedValue = savedProperties.reduce(
    (sum, p) => sum + (p.numericPrice || 0),
    0
  );

  return (
    <section className="veloras-portal-section section-padding">
      <div className="w-layout-blockcontainer container w-container">
        <div className="veloras-portal-header">
          <div className="veloras-portal-identity">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile?.displayName || 'Client'}
                className="veloras-portal-avatar"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="veloras-portal-avatar veloras-portal-avatar-fallback">
                {(profile?.displayName || user.email || 'V')[0].toUpperCase()}
              </div>
            )}
            <div>
              <p className="section-label">Private Client Portal</p>
              <h1 className="veloras-portal-heading">
                Welcome back, {profile?.displayName || user.displayName || 'Client'}
              </h1>
              <p className="veloras-portal-email">{user.email}</p>
            </div>
          </div>

          <div className="veloras-portal-header-actions">
            {isAdmin && (
              <button
                type="button"
                className="veloras-portal-primary-btn"
                onClick={onOpenAdmin}
              >
                <Shield size={16} />
                <span>Admin Listing Studio</span>
              </button>
            )}
            <button
              type="button"
              className="veloras-portal-outline-btn"
              onClick={() => void signOut()}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="veloras-kpi-grid">
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Saved Estates</span>
            <strong className="veloras-kpi-value">
              {savedProperties.length}
            </strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Off-Market Access</span>
            <strong className="veloras-kpi-value">
              {offMarketListings.length}
            </strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Active Inquiries</span>
            <strong className="veloras-kpi-value">
              {myInquiries.filter((i) => i.status !== 'closed').length}
            </strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Saved Portfolio Value</span>
            <strong className="veloras-kpi-value">
              ${totalSavedValue.toLocaleString()}
            </strong>
          </div>
        </div>

        <div className="veloras-portal-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'saved'}
            className={`veloras-portal-tab${
              activeTab === 'saved' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('saved')}
          >
            <Bookmark size={16} />
            <span>Saved Estates ({savedProperties.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'off_market'}
            className={`veloras-portal-tab${
              activeTab === 'off_market' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('off_market')}
          >
            <Crown size={16} />
            <span>Off-Market ({offMarketListings.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'inquiries'}
            className={`veloras-portal-tab${
              activeTab === 'inquiries' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('inquiries')}
          >
            <CalendarClock size={16} />
            <span>Tours &amp; Inquiries ({myInquiries.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'profile'}
            className={`veloras-portal-tab${
              activeTab === 'profile' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('profile')}
          >
            <SlidersHorizontal size={16} />
            <span>Preferences</span>
          </button>
        </div>

        {activeTab === 'saved' && (
          <div className="veloras-portal-panel">
            {savedProperties.length === 0 ? (
              <div className="veloras-portal-empty">
                <h3>No saved residences yet</h3>
                <p>
                  Bookmark any estate on Velora&apos;s to keep it synced here
                  across all your devices.
                </p>
                <button
                  type="button"
                  className="veloras-portal-primary-btn"
                  onClick={onBrowseProperties}
                >
                  Explore Luxury Residences
                </button>
              </div>
            ) : (
              <div className="property-list">
                {savedProperties.map((prop) => (
                  <div key={prop.id} className="veloras-saved-card-wrap">
                    <a
                      href={`/properties/${prop.slug}`}
                      className="single-properties w-inline-block"
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectProperty(prop);
                      }}
                    >
                      <div className="properties-thumbnail-wrapper">
                        <img
                          src={prop.image}
                          alt={prop.title}
                          loading="lazy"
                          className="properties-image"
                        />
                        <p className="properties-category">{prop.category}</p>
                      </div>
                      <div className="properties-content">
                        <div className="properties-price-wrapper">
                          <p className="properties-price">{prop.price}</p>
                          <p className="properties-name">{prop.title}</p>
                        </div>
                        <div className="properties-infos">
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.bed} alt="" />
                            <p className="properties-info-text">{prop.beds}</p>
                          </div>
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.bath} alt="" />
                            <p className="properties-info-text">{prop.baths}</p>
                          </div>
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.area} alt="" />
                            <p className="properties-info-text">{prop.sqft}</p>
                          </div>
                        </div>
                      </div>
                    </a>
                    <div className="veloras-saved-card-actions">
                      <button
                        type="button"
                        className="veloras-portal-primary-btn sm"
                        onClick={() => onScheduleTour(prop)}
                      >
                        Request Private Tour
                      </button>
                      <button
                        type="button"
                        className="veloras-portal-danger-btn sm"
                        onClick={() => void toggleSavedProperty(prop)}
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

        {activeTab === 'off_market' && (
          <div className="veloras-portal-panel">
            {offMarketListings.length === 0 ? (
              <div className="veloras-portal-empty">
                <h3>Private Off-Market Vault</h3>
                <p>
                  Discreet pocket listings published exclusively for registered
                  Velora&apos;s clients appear here as soon as our advisors
                  release them.
                </p>
              </div>
            ) : (
              <div className="property-list">
                {offMarketListings.map((prop) => (
                  <a
                    key={prop.id}
                    href={`/properties/${prop.slug}`}
                    className="single-properties w-inline-block"
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectProperty(prop);
                    }}
                  >
                    <div className="properties-thumbnail-wrapper">
                      <img
                        src={prop.image}
                        alt={prop.title}
                        loading="lazy"
                        className="properties-image"
                      />
                      <p className="properties-category">Private Off-Market</p>
                    </div>
                    <div className="properties-content">
                      <div className="properties-price-wrapper">
                        <p className="properties-price">{prop.price}</p>
                        <p className="properties-name">{prop.title}</p>
                      </div>
                      <p className="veloras-portal-location-line">
                        <MapPin size={14} />
                        <span>{prop.location}</span>
                      </p>
                      <div className="properties-infos">
                        <div className="properties-info">
                          <img src={VELORAS_ICONS.bed} alt="" />
                          <p className="properties-info-text">{prop.beds}</p>
                        </div>
                        <div className="properties-info">
                          <img src={VELORAS_ICONS.bath} alt="" />
                          <p className="properties-info-text">{prop.baths}</p>
                        </div>
                        <div className="properties-info">
                          <img src={VELORAS_ICONS.area} alt="" />
                          <p className="properties-info-text">{prop.sqft}</p>
                        </div>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'inquiries' && (
          <div className="veloras-portal-panel">
            {myInquiries.length === 0 ? (
              <div className="veloras-portal-empty">
                <h3>No tour requests or inquiries yet</h3>
                <p>
                  Submit a private inquiry or schedule a tour on any listing to
                  track live advisor responses here.
                </p>
              </div>
            ) : (
              <div className="veloras-inquiry-list">
                {myInquiries.map((inq) => (
                  <div key={inq.id} className="veloras-inquiry-card">
                    <div className="veloras-inquiry-top">
                      <div>
                        <span
                          className={`veloras-status-badge status-${inq.status}`}
                        >
                          {STATUS_LABELS[inq.status] || inq.status}
                        </span>
                        <h3 className="veloras-inquiry-title">
                          {inq.propertyTitle || inq.service || 'Private Inquiry'}
                        </h3>
                        <p className="veloras-inquiry-meta">
                          {[inq.service, inq.budget, inq.location]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>

                    {editingInquiryId === inq.id ? (
                      <div className="veloras-inquiry-edit-box">
                        <textarea
                          className="form-field message w-input"
                          value={editingMessage}
                          onChange={(e) => setEditingMessage(e.target.value)}
                          maxLength={2000}
                        />
                        <div className="veloras-inquiry-edit-actions">
                          <button
                            type="button"
                            className="veloras-portal-primary-btn sm"
                            onClick={() => void handleSaveFollowUp(inq.id)}
                          >
                            Save Update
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
                      <p className="veloras-inquiry-message">{inq.message}</p>
                    )}

                    {inq.advisorNote && (
                      <div className="veloras-advisor-note-box">
                        <strong>Advisor Response:</strong>
                        <p>{inq.advisorNote}</p>
                      </div>
                    )}

                    {inq.status !== 'closed' && editingInquiryId !== inq.id && (
                      <button
                        type="button"
                        className="veloras-portal-link-btn"
                        onClick={() => {
                          setEditingInquiryId(inq.id);
                          setEditingMessage(inq.message);
                        }}
                      >
                        Update Request Note
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="veloras-portal-panel">
            <form
              className="veloras-portal-form-card"
              onSubmit={handleProfileSubmit}
            >
              <h3 className="veloras-form-heading">
                Private Acquisition Preferences
              </h3>
              <div className="veloras-admin-form-grid">
                <div className="single-field-wrapper">
                  <label htmlFor="client-name">Full Name</label>
                  <input
                    id="client-name"
                    type="text"
                    className="form-field w-input"
                    maxLength={120}
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <div className="single-field-wrapper">
                  <label htmlFor="client-phone">Direct Phone</label>
                  <input
                    id="client-phone"
                    type="tel"
                    className="form-field w-input"
                    maxLength={40}
                    placeholder="+1 (310) 555-0192"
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
                    maxLength={200}
                    placeholder="Malibu, New York, Miami, Aspen"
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
                    <option value="">Select target range</option>
                    <option value="$1M – $3M">$1M – $3M</option>
                    <option value="$3M – $5M">$3M – $5M</option>
                    <option value="$5M – $10M">$5M – $10M</option>
                    <option value="$10M+">$10M+</option>
                  </select>
                </div>
              </div>

              <div className="veloras-form-footer-row">
                <button
                  type="submit"
                  className="veloras-portal-primary-btn"
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving...' : 'Save Preferences'}
                </button>
                {profileSavedNotice && (
                  <span className="veloras-saved-notice">
                    Preferences updated.
                  </span>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
