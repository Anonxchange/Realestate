import React, { useState } from 'react';
import {
  Building2,
  Eye,
  Inbox,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Star,
  Trash2,
} from 'lucide-react';
import {
  useFirebase,
  type AdminListingInput,
  type AdminListingRecord,
  type InquiryStatus,
  type ListingVisibility,
} from '../context/FirebaseContext';
import { VELORAS_IMAGES, type VelorasProperty } from '../data/velorasData';
import { GLOBAL_LUXURY_CATALOG } from '../data/globalLuxuryCatalog';
import { LoginPage } from './LoginPage';

interface AdminDashboardPageProps {
  onSelectProperty: (property: VelorasProperty) => void;
  onOpenClientPortal: () => void;
  onBackHome: () => void;
}

type AdminTab = 'listings' | 'inquiries' | 'email';

const PHOTO_PRESETS = [
  {
    label: 'Malibu Oceanfront Villa',
    url: '/assets/veloras/images/img-014-6493545349.webp',
  },
  {
    label: 'Beverly Hills Estate',
    url: '/assets/veloras/images/img-015-99402e0109.webp',
  },
  {
    label: 'Manhattan Penthouse',
    url: '/assets/veloras/images/img-016-237d8be391.webp',
  },
  {
    label: 'Miami Waterfront Residence',
    url: '/assets/veloras/images/img-017-d77d484d39.webp',
  },
  {
    label: 'Aspen Alpine Lodge',
    url: '/assets/veloras/images/img-018-a9d414cf33.webp',
  },
  {
    label: 'Architectural Pool Pavilion',
    url: '/assets/veloras/images/img-019-943123dd32.webp',
  },
];

const EMPTY_FORM: AdminListingInput = {
  title: '',
  price: '$4,850,000',
  numericPrice: 4850000,
  category: 'For Sale',
  visibility: 'public',
  featured: true,
  beds: '5 Beds',
  baths: '6 Full Baths',
  sqft: '6,200 sq.ft',
  image: PHOTO_PRESETS[0].url,
  gallery: [
    PHOTO_PRESETS[0].url,
    PHOTO_PRESETS[1].url,
    PHOTO_PRESETS[2].url,
    PHOTO_PRESETS[3].url,
    PHOTO_PRESETS[5].url,
  ],
  location: 'Beverly Hills, CA',
  description: '',
  mlsNumber: '',
};

export function AdminDashboardPage({
  onSelectProperty,
  onOpenClientPortal,
  onBackHome,
}: AdminDashboardPageProps) {
  const {
    authReady,
    user,
    isAdmin,
    adminCheckDone,
    allAdminListings,
    allAdminInquiries,
    signOut,
    createListing,
    importListingsBatch,
    updateListing,
    deleteListing,
    updateInquiryAdmin,
    deleteInquiryAdmin,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<AdminTab>('listings');
  const [formOpen, setFormOpen] = useState(false);
  const [editingListing, setEditingListing] =
    useState<AdminListingRecord | null>(null);
  const [form, setForm] = useState<AdminListingInput>(EMPTY_FORM);
  const [galleryText, setGalleryText] = useState(EMPTY_FORM.gallery.join('\n'));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formCurrency, setFormCurrency] = useState<'$' | '£'>('$');
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  // Per-inquiry draft state for advisor responses
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<
    Record<string, InquiryStatus>
  >({});
  const [savingInquiryId, setSavingInquiryId] = useState<string | null>(null);

  // Admin-only outbound email composer state
  const [emailTo, setEmailTo] = useState('');
  const [emailRecipientName, setEmailRecipientName] = useState('');
  const [emailPropertyTitle, setEmailPropertyTitle] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  function openNewListingForm() {
    setEditingListing(null);
    setForm(EMPTY_FORM);
    setFormCurrency('$');
    setGalleryText(EMPTY_FORM.gallery.join('\n'));
    setFeedback('');
    setFormOpen(true);
  }

  function openEditListingForm(item: AdminListingRecord) {
    setEditingListing(item);
    const nextForm: AdminListingInput = {
      title: item.title,
      price: item.price,
      numericPrice: item.numericPrice,
      category: item.category,
      visibility: item.visibility,
      featured: item.featured,
      beds: item.beds,
      baths: item.baths,
      sqft: item.sqft,
      image: item.image,
      gallery: item.gallery || [item.image],
      location: item.location,
      description: item.description,
      mlsNumber: item.mlsNumber || '',
    };
    setForm(nextForm);
    setFormCurrency(item.price.trim().startsWith('£') ? '£' : '$');
    setGalleryText((item.gallery || [item.image]).join('\n'));
    setFeedback('');
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function formatAdminPrice(
    amount: number,
    category: VelorasProperty['category'],
    currency: '$' | '£'
  ): string {
    return category === 'For Rent'
      ? `${currency}${amount.toLocaleString()}/mo`
      : `${currency}${amount.toLocaleString()}`;
  }

  function handleNumericPriceChange(rawValue: string) {
    const cleaned = Number(rawValue.replace(/[^0-9]/g, '')) || 0;
    const formatted = formatAdminPrice(cleaned, form.category, formCurrency);
    setForm((prev) => ({
      ...prev,
      numericPrice: cleaned,
      price: formatted,
    }));
  }

  function handleCurrencyChange(nextCurrency: '$' | '£') {
    setFormCurrency(nextCurrency);
    setForm((prev) => ({
      ...prev,
      price: formatAdminPrice(prev.numericPrice, prev.category, nextCurrency),
    }));
  }

  function handleCategoryChange(nextCat: VelorasProperty['category']) {
    const formatted = formatAdminPrice(form.numericPrice, nextCat, formCurrency);
    setForm((prev) => ({
      ...prev,
      category: nextCat,
      price: formatted,
    }));
  }

  async function handleSubmitListing(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.location.trim() || !form.description.trim()) {
      setFeedback('Please fill in the title, location, and description.');
      return;
    }
    setSaving(true);
    setFeedback('');
    const galleryLines = galleryText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const payload: AdminListingInput = {
      ...form,
      gallery:
        galleryLines.length > 0
          ? galleryLines
          : [form.image || VELORAS_IMAGES.propertyGalleryDefaults[0]],
    };

    try {
      if (editingListing) {
        await updateListing(editingListing.id, payload, editingListing);
        setFeedback('Listing updated and published live.');
      } else {
        await createListing(payload);
        setFeedback('New luxury estate published live.');
      }
      setFormOpen(false);
      setEditingListing(null);
    } catch {
      setFeedback('Unable to save listing. Check required fields and permissions.');
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickVisibility(
    item: AdminListingRecord,
    visibility: ListingVisibility
  ) {
    await updateListing(
      item.id,
      {
        title: item.title,
        price: item.price,
        numericPrice: item.numericPrice,
        category: item.category,
        visibility,
        featured: item.featured,
        beds: item.beds,
        baths: item.baths,
        sqft: item.sqft,
        image: item.image,
        gallery: item.gallery || [item.image],
        location: item.location,
        description: item.description,
        mlsNumber: item.mlsNumber,
      },
      item
    );
  }

  async function handleSaveGlobalPortfolio() {
    setSyncingCatalog(true);
    setFeedback('');
    try {
      const { imported, skipped } = await importListingsBatch(
        GLOBAL_LUXURY_CATALOG
      );
      setFeedback(
        `Saved ${imported} luxury US ($) & UK (£) properties permanently to Firebase Firestore (${skipped} already in database).`
      );
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? err.message
          : 'Failed to save portfolio into Firestore.'
      );
    } finally {
      setSyncingCatalog(false);
    }
  }

  async function handleSaveInquiryReview(
    inquiryId: string,
    existing: (typeof allAdminInquiries)[number]
  ) {
    setSavingInquiryId(inquiryId);
    try {
      const nextStatus = statusDrafts[inquiryId] ?? existing.status;
      const nextNote = noteDrafts[inquiryId] ?? existing.advisorNote;
      await updateInquiryAdmin(inquiryId, nextStatus, nextNote, existing);
    } finally {
      setSavingInquiryId(null);
    }
  }

  function openEmailForInquiry(inq: (typeof allAdminInquiries)[number]) {
    setEmailTo(inq.email);
    setEmailRecipientName(inq.fullName);
    setEmailPropertyTitle(inq.propertyTitle || '');
    setEmailSubject(
      inq.propertyTitle
        ? `Private Showing Update: ${inq.propertyTitle}`
        : `Velora's Advisory Response: ${inq.service || 'Your Inquiry'}`
    );
    setEmailBody(
      `Thank you for reaching out to Velora's regarding ${
        inq.propertyTitle || inq.service || 'your real estate search'
      }.\n\nWe would be delighted to arrange a private viewing at your earliest convenience. Please reply with two preferred times and our senior advisor will confirm immediately.`
    );
    setEmailStatus(null);
    setActiveTab('email');
  }

  async function handleSendAdminEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setSendingEmail(true);
    setEmailStatus(null);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/admin/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          to: emailTo.trim(),
          recipientName: emailRecipientName.trim(),
          propertyTitle: emailPropertyTitle.trim(),
          subject: emailSubject.trim(),
          message: emailBody.trim(),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        sent?: boolean;
        to?: string;
        error?: string;
      };
      if (!response.ok || !data.sent) {
        setEmailStatus({
          type: 'error',
          text: data.error || 'Unable to send email. Please check settings.',
        });
        return;
      }
      setEmailStatus({
        type: 'success',
        text: `Email delivered to ${data.to || emailTo.trim()}.`,
      });
      setEmailSubject('');
      setEmailBody('');
    } catch {
      setEmailStatus({
        type: 'error',
        text: 'Network error while attempting to send email.',
      });
    } finally {
      setSendingEmail(false);
    }
  }

  if (!authReady || !adminCheckDone) {
    return (
      <section className="veloras-portal-section section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="veloras-portal-gate-card">
            <p className="section-label">Velora&apos;s Admin Studio</p>
            <h1 className="section-title">Verifying brokerage credentials...</h1>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <LoginPage
        mode="admin"
        onBackHome={onBackHome}
      />
    );
  }

  if (!isAdmin) {
    return (
      <section className="veloras-portal-section section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="veloras-portal-gate-card">
            <p className="section-label">Restricted Access</p>
            <h1 className="section-title">Brokerage Admin Account Required</h1>
            <p className="section-subtitle veloras-portal-subtitle">
              Your account ({user.email}) is registered as a Private Client. You
              can manage saved estates, off-market listings, and tour requests
              inside your Client Portal.
            </p>
            <div className="veloras-portal-header-actions" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className="veloras-portal-primary-btn"
                onClick={onOpenClientPortal}
              >
                Open Private Client Portal
              </button>
              <button
                type="button"
                className="veloras-portal-outline-btn"
                onClick={() => void signOut()}
              >
                Switch Account
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const publicCount = allAdminListings.filter(
    (l) => l.visibility === 'public'
  ).length;
  const offMarketCount = allAdminListings.filter(
    (l) => l.visibility === 'off_market'
  ).length;
  const openInquiryCount = allAdminInquiries.filter(
    (i) => i.status !== 'closed'
  ).length;

  return (
    <section className="veloras-portal-section section-padding">
      <div className="w-layout-blockcontainer container w-container">
        <div className="veloras-portal-header">
          <div>
            <p className="section-label">
              <Shield size={14} style={{ display: 'inline', marginRight: 6 }} />
              Brokerage Admin Studio
            </p>
            <h1 className="veloras-portal-heading">
              Portfolio &amp; Listing Management
            </h1>
            <p className="veloras-portal-email">
              Signed in as Admin · {user.email}
            </p>
          </div>

          <div className="veloras-portal-header-actions">
            <button
              type="button"
              className="veloras-portal-primary-btn"
              onClick={openNewListingForm}
            >
              <Plus size={16} />
              <span>List New Property</span>
            </button>
            <button
              type="button"
              className="veloras-portal-outline-btn"
              onClick={onOpenClientPortal}
            >
              Client View
            </button>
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
            <span className="veloras-kpi-label">Total Admin Listings</span>
            <strong className="veloras-kpi-value">
              {allAdminListings.length}
            </strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Public Showcase</span>
            <strong className="veloras-kpi-value">{publicCount}</strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Off-Market Vault</span>
            <strong className="veloras-kpi-value">{offMarketCount}</strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Open Client Inquiries</span>
            <strong className="veloras-kpi-value">{openInquiryCount}</strong>
          </div>
        </div>

        {feedback && <div className="veloras-admin-banner">{feedback}</div>}

        {formOpen && (
          <form
            className="veloras-portal-form-card veloras-admin-editor"
            onSubmit={handleSubmitListing}
          >
            <div className="veloras-admin-editor-header">
              <h2 className="veloras-form-heading">
                {editingListing
                  ? `Edit Listing — ${editingListing.title}`
                  : 'Publish New Luxury Property'}
              </h2>
              <button
                type="button"
                className="veloras-portal-outline-btn sm"
                onClick={() => {
                  setFormOpen(false);
                  setEditingListing(null);
                }}
              >
                Cancel
              </button>
            </div>

            <div className="veloras-admin-form-grid">
              <div className="single-field-wrapper">
                <label htmlFor="adm-title">Property Title *</label>
                <input
                  id="adm-title"
                  type="text"
                  className="form-field w-input"
                  required
                  maxLength={180}
                  placeholder="Oceanfront Glass Villa, Malibu"
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-location">Location / City *</label>
                <input
                  id="adm-location"
                  type="text"
                  className="form-field w-input"
                  required
                  maxLength={160}
                  placeholder="Malibu, CA"
                  value={form.location}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, location: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-currency">Currency</label>
                <select
                  id="adm-currency"
                  className="form-field w-select"
                  value={formCurrency}
                  onChange={(e) =>
                    handleCurrencyChange(e.target.value === '£' ? '£' : '$')
                  }
                >
                  <option value="$">USD ($) — United States</option>
                  <option value="£">GBP (£) — United Kingdom</option>
                </select>
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-price">
                  Offering Price ({formCurrency === '£' ? 'GBP £' : 'USD $'}) *
                </label>
                <input
                  id="adm-price"
                  type="number"
                  min={0}
                  max={1000000000}
                  className="form-field w-input"
                  required
                  value={form.numericPrice}
                  onChange={(e) => handleNumericPriceChange(e.target.value)}
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-category">Listing Type</label>
                <select
                  id="adm-category"
                  className="form-field w-select"
                  value={form.category}
                  onChange={(e) =>
                    handleCategoryChange(
                      e.target.value as VelorasProperty['category']
                    )
                  }
                >
                  <option value="For Sale">For Sale</option>
                  <option value="New Arrival">New Arrival</option>
                  <option value="Active">Active</option>
                  <option value="For Rent">For Rent</option>
                </select>
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-visibility">Visibility</label>
                <select
                  id="adm-visibility"
                  className="form-field w-select"
                  value={form.visibility}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      visibility: e.target.value as ListingVisibility,
                    }))
                  }
                >
                  <option value="public">Public (Visible to Everyone)</option>
                  <option value="off_market">
                    Off-Market (Signed-In Private Clients Only)
                  </option>
                  <option value="draft">Draft (Admin Only)</option>
                </select>
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-mls">MLS / Reference #</label>
                <input
                  id="adm-mls"
                  type="text"
                  className="form-field w-input"
                  maxLength={40}
                  placeholder="VLR-2026-01"
                  value={form.mlsNumber || ''}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, mlsNumber: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-beds">Bedrooms</label>
                <input
                  id="adm-beds"
                  type="text"
                  className="form-field w-input"
                  maxLength={40}
                  value={form.beds}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, beds: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-baths">Bathrooms</label>
                <input
                  id="adm-baths"
                  type="text"
                  className="form-field w-input"
                  maxLength={40}
                  value={form.baths}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, baths: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-sqft">Living Area</label>
                <input
                  id="adm-sqft"
                  type="text"
                  className="form-field w-input"
                  maxLength={40}
                  value={form.sqft}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, sqft: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-image">Hero Image URL *</label>
                <input
                  id="adm-image"
                  type="text"
                  className="form-field w-input"
                  maxLength={600}
                  required
                  value={form.image}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, image: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="veloras-preset-picker">
              <span className="veloras-preset-label">
                Quick-pick from Velora&apos;s Architectural Library:
              </span>
              <div className="veloras-preset-thumbs">
                {PHOTO_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    className={`veloras-preset-btn${
                      form.image === preset.url ? ' is-selected' : ''
                    }`}
                    onClick={() =>
                      setForm((p) => ({ ...p, image: preset.url }))
                    }
                    title={preset.label}
                  >
                    <img src={preset.url} alt={preset.label} />
                  </button>
                ))}
              </div>
            </div>

            <div className="single-field-wrapper" style={{ marginTop: 16 }}>
              <label htmlFor="adm-gallery">
                Gallery Photo URLs (one per line, up to 10)
              </label>
              <textarea
                id="adm-gallery"
                className="form-field w-input"
                style={{ minHeight: 96, paddingTop: 12 }}
                value={galleryText}
                onChange={(e) => setGalleryText(e.target.value)}
              />
            </div>

            <div className="single-field-wrapper" style={{ marginTop: 16 }}>
              <label htmlFor="adm-desc">Editorial Property Description *</label>
              <textarea
                id="adm-desc"
                className="form-field message w-input"
                required
                maxLength={2000}
                placeholder="Describe architectural pedigree, views, private amenities, and neighborhood highlights..."
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>

            <label className="veloras-checkbox-row">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) =>
                  setForm((p) => ({ ...p, featured: e.target.checked }))
                }
              />
              <span>Feature prominently across Velora&apos;s Buy / Rent / Sell pages</span>
            </label>

            <div className="veloras-form-footer-row">
              <button
                type="submit"
                className="veloras-portal-primary-btn"
                disabled={saving}
              >
                {saving
                  ? 'Publishing...'
                  : editingListing
                    ? 'Save Listing Changes'
                    : 'Publish Luxury Property'}
              </button>
            </div>
          </form>
        )}

        <div className="veloras-portal-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'listings'}
            className={`veloras-portal-tab${
              activeTab === 'listings' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('listings')}
          >
            <Building2 size={16} />
            <span>Managed Properties ({allAdminListings.length})</span>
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
            <Inbox size={16} />
            <span>Client Inquiries ({allAdminInquiries.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'email'}
            className={`veloras-portal-tab${
              activeTab === 'email' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('email')}
          >
            <Mail size={16} />
            <span>Send Email</span>
          </button>
        </div>

        {activeTab === 'listings' && (
          <div className="veloras-portal-panel">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '16px 20px',
                marginBottom: 20,
                borderRadius: 12,
                border: '1px solid #e5e7eb',
                background: '#fafafa',
              }}
            >
              <div style={{ flex: '1 1 260px' }}>
                <strong style={{ display: 'block', fontSize: 15, color: '#111' }}>
                  Global Luxury Portfolio ({GLOBAL_LUXURY_CATALOG.length} US $ &amp; UK £ Properties)
                </strong>
                <span style={{ fontSize: 13, color: '#555' }}>
                  All {GLOBAL_LUXURY_CATALOG.length} US &amp; UK properties are live across Buy, Sell &amp; Rent. Save them into Firestore to edit or customize any property in your Admin Studio.
                </span>
              </div>
              <button
                type="button"
                className="veloras-portal-primary-btn"
                disabled={syncingCatalog}
                onClick={() => void handleSaveGlobalPortfolio()}
              >
                <RefreshCw size={15} />
                <span>
                  {syncingCatalog
                    ? 'Saving to Firestore...'
                    : `Save ${GLOBAL_LUXURY_CATALOG.length} to Firestore`}
                </span>
              </button>
            </div>
            {allAdminListings.length === 0 ? (
              <div className="veloras-portal-empty">
                <h3>No custom brokerage listings published yet</h3>
                <p>
                  Click &ldquo;List New Property&rdquo; above to publish a
                  public estate or private off-market residence directly into
                  Velora&apos;s live catalog.
                </p>
                <button
                  type="button"
                  className="veloras-portal-primary-btn"
                  onClick={openNewListingForm}
                >
                  <Plus size={16} />
                  <span>List Your First Property</span>
                </button>
              </div>
            ) : (
              <div className="veloras-admin-list">
                {allAdminListings.map((item) => (
                  <div key={item.id} className="veloras-admin-listing-row">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="veloras-admin-row-thumb"
                    />
                    <div className="veloras-admin-row-info">
                      <div className="veloras-admin-row-badges">
                        <span
                          className={`veloras-vis-badge vis-${item.visibility}`}
                        >
                          {item.visibility === 'off_market'
                            ? 'Off-Market'
                            : item.visibility === 'draft'
                              ? 'Draft'
                              : 'Public'}
                        </span>
                        <span className="veloras-cat-badge">
                          {item.category}
                        </span>
                        {item.featured && (
                          <span className="veloras-featured-badge">
                            <Star size={12} fill="currentColor" /> Featured
                          </span>
                        )}
                      </div>
                      <h3 className="veloras-admin-row-title">{item.title}</h3>
                      <p className="veloras-admin-row-meta">
                        <strong>{item.price}</strong> · {item.location} ·{' '}
                        {item.beds} · {item.baths} · {item.sqft}
                      </p>
                    </div>

                    <div className="veloras-admin-row-actions">
                      <select
                        aria-label={`Visibility for ${item.title}`}
                        className="veloras-admin-mini-select"
                        value={item.visibility}
                        onChange={(e) =>
                          void handleQuickVisibility(
                            item,
                            e.target.value as ListingVisibility
                          )
                        }
                      >
                        <option value="public">Public</option>
                        <option value="off_market">Off-Market</option>
                        <option value="draft">Draft</option>
                      </select>

                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => onSelectProperty(item)}
                      >
                        <Eye size={14} />
                        <span>View</span>
                      </button>

                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => openEditListingForm(item)}
                      >
                        <Pencil size={14} />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteId === item.id ? (
                        <button
                          type="button"
                          className="veloras-portal-danger-btn sm"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            void deleteListing(item.id);
                          }}
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="veloras-portal-danger-btn sm"
                          onClick={() => setConfirmDeleteId(item.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'inquiries' && (
          <div className="veloras-portal-panel">
            {allAdminInquiries.length === 0 ? (
              <div className="veloras-portal-empty">
                <h3>No client inquiries yet</h3>
                <p>
                  Tour requests, financing inquiries, and private consultations
                  submitted by signed-in clients will appear here in real time.
                </p>
              </div>
            ) : (
              <div className="veloras-inquiry-list">
                {allAdminInquiries.map((inq) => (
                  <div key={inq.id} className="veloras-inquiry-card">
                    <div className="veloras-inquiry-top">
                      <div>
                        <span
                          className={`veloras-status-badge status-${inq.status}`}
                        >
                          {inq.status.replace('_', ' ')}
                        </span>
                        <h3 className="veloras-inquiry-title">
                          {inq.fullName} —{' '}
                          {inq.propertyTitle || inq.service || 'Private Inquiry'}
                        </h3>
                        <p className="veloras-inquiry-meta">
                          {inq.email}
                          {inq.budget ? ` · ${inq.budget}` : ''}
                          {inq.location ? ` · ${inq.location}` : ''}
                        </p>
                      </div>
                      <div className="veloras-admin-row-actions">
                        <button
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          onClick={() => openEmailForInquiry(inq)}
                        >
                          <Mail size={14} />
                          <span>Email Client</span>
                        </button>
                        <button
                          type="button"
                          className="veloras-portal-danger-btn sm"
                          onClick={() => void deleteInquiryAdmin(inq.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="veloras-inquiry-message">{inq.message}</p>

                    <div className="veloras-admin-inquiry-controls">
                      <select
                        className="form-field w-select"
                        style={{ maxWidth: 220 }}
                        value={statusDrafts[inq.id] ?? inq.status}
                        onChange={(e) =>
                          setStatusDrafts((p) => ({
                            ...p,
                            [inq.id]: e.target.value as InquiryStatus,
                          }))
                        }
                      >
                        <option value="new">New Request</option>
                        <option value="in_review">Advisor Reviewing</option>
                        <option value="scheduled">Tour Scheduled</option>
                        <option value="closed">Completed</option>
                      </select>

                      <input
                        type="text"
                        className="form-field w-input"
                        maxLength={1000}
                        placeholder="Add private advisor response visible to client..."
                        value={noteDrafts[inq.id] ?? inq.advisorNote}
                        onChange={(e) =>
                          setNoteDrafts((p) => ({
                            ...p,
                            [inq.id]: e.target.value,
                          }))
                        }
                      />

                      <button
                        type="button"
                        className="veloras-portal-primary-btn sm"
                        disabled={savingInquiryId === inq.id}
                        onClick={() => void handleSaveInquiryReview(inq.id, inq)}
                      >
                        {savingInquiryId === inq.id ? 'Saving...' : 'Update'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'email' && (
          <div className="veloras-portal-panel">
            <form
              className="veloras-portal-form-card"
              onSubmit={handleSendAdminEmail}
            >
              <h2 className="veloras-form-heading">
                Send Direct Advisory Email
              </h2>

              {allAdminInquiries.length > 0 && (
                <div className="veloras-admin-email-quickpick">
                  <p className="veloras-preset-label">
                    Quick-fill from recent client inquiries:
                  </p>
                  <div className="veloras-admin-email-pills">
                    {allAdminInquiries.slice(0, 5).map((inq) => (
                      <button
                        key={inq.id}
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => openEmailForInquiry(inq)}
                      >
                        {inq.fullName} ({inq.email})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="veloras-admin-form-grid">
                <div className="single-field-wrapper">
                  <label htmlFor="admin-email-to">Recipient Email *</label>
                  <input
                    id="admin-email-to"
                    type="email"
                    className="form-field w-input"
                    placeholder="client@example.com"
                    required
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                  />
                </div>
                <div className="single-field-wrapper">
                  <label htmlFor="admin-email-name">Client Name</label>
                  <input
                    id="admin-email-name"
                    type="text"
                    className="form-field w-input"
                    placeholder="Alex Morgan"
                    value={emailRecipientName}
                    onChange={(e) => setEmailRecipientName(e.target.value)}
                  />
                </div>
                <div className="single-field-wrapper">
                  <label htmlFor="admin-email-subject">Subject *</label>
                  <input
                    id="admin-email-subject"
                    type="text"
                    className="form-field w-input"
                    placeholder="Private Showing Confirmation — Sunset Blvd Estate"
                    required
                    maxLength={180}
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                  />
                </div>
                <div className="single-field-wrapper">
                  <label htmlFor="admin-email-property">
                    Property Reference (optional)
                  </label>
                  <input
                    id="admin-email-property"
                    type="text"
                    className="form-field w-input"
                    placeholder="Beach House in Malibu"
                    maxLength={160}
                    value={emailPropertyTitle}
                    onChange={(e) => setEmailPropertyTitle(e.target.value)}
                  />
                </div>
                <div className="single-field-wrapper full">
                  <label htmlFor="admin-email-body">Message *</label>
                  <textarea
                    id="admin-email-body"
                    rows={6}
                    className="form-field message w-input"
                    placeholder="Write your personalized message, viewing details, or private off-market dossier notes..."
                    required
                    maxLength={5000}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                  />
                </div>
              </div>

              {emailStatus && (
                <p
                  className={
                    emailStatus.type === 'error'
                      ? 'veloras-portal-error'
                      : 'veloras-saved-notice'
                  }
                  style={{ marginTop: 14, maxWidth: 'none' }}
                  role="status"
                >
                  {emailStatus.text}
                </p>
              )}

              <div className="veloras-form-footer-row">
                <button
                  type="submit"
                  className="veloras-portal-primary-btn"
                  disabled={sendingEmail}
                >
                  <Send size={15} />
                  <span>{sendingEmail ? 'Sending Email...' : 'Send Email'}</span>
                </button>
                <span className="veloras-portal-email">
                  Verified sender: {user.email} (Admin-only)
                </span>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
