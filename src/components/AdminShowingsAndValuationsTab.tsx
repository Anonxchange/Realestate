import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Download,
  ExternalLink,
  FileSignature,
  Home,
  Lock,
  Mail,
  MapPin,
  Printer,
  Trash2,
  Video,
} from 'lucide-react';
import {
  CLOSING_STAGES,
  useFirebase,
  type ClosingStage,
  type OfferRecord,
  type OfferStatus,
  type ShowingStatus,
  type ValuationStatus,
} from '../context/FirebaseContext';
import { downloadCsv } from '../utils/csvExport';
import { ClosingMilestoneTracker } from './ClosingMilestoneTracker';
import {
  ExecutedLoiPreviewModal,
  formatOfferCurrency,
} from './OfferLoiModal';

interface AdminShowingsAndValuationsTabProps {
  onComposeEmail: (prefill: {
    to: string;
    name: string;
    propertyTitle: string;
    subject: string;
    message: string;
    template: 'private_advisory' | 'private_viewing' | 'off_market_dossier' | 'official_receipt';
  }) => void;
}

export function AdminShowingsAndValuationsTab({
  onComposeEmail,
}: AdminShowingsAndValuationsTabProps) {
  const {
    allAdminOffers,
    allAdminShowings,
    allAdminValuations,
    updateOfferAdmin,
    deleteOfferAdmin,
    updateShowingAdmin,
    deleteShowingAdmin,
    updateSellerValuationAdmin,
    deleteSellerValuationAdmin,
    resolveClientDocumentUrl,
  } = useFirebase();

  const [offerDrafts, setOfferDrafts] = useState<
    Record<string, { status: OfferStatus; closingStage: ClosingStage; note: string }>
  >({});
  const [previewOffer, setPreviewOffer] = useState<OfferRecord | null>(null);
  const [openingPofId, setOpeningPofId] = useState<string | null>(null);
  const [showingDrafts, setShowingDrafts] = useState<
    Record<string, { status: ShowingStatus; advisor: string; note: string }>
  >({});
  const [valDrafts, setValDrafts] = useState<
    Record<string, { status: ValuationStatus; note: string }>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  async function handleSaveOffer(id: string, overrideStage?: ClosingStage) {
    const existing = allAdminOffers.find((o) => o.id === id);
    if (!existing) return;
    const draft = offerDrafts[id] || {
      status: existing.status,
      closingStage: existing.closingStage,
      note: existing.advisorNote,
    };
    const nextStage = overrideStage ?? draft.closingStage;
    const nextStatus: OfferStatus =
      overrideStage && existing.status === 'submitted'
        ? 'accepted'
        : draft.status;
    setBusyId(id);
    setNotice('');
    try {
      await updateOfferAdmin(id, nextStatus, draft.note, nextStage);
      setOfferDrafts((prev) => ({
        ...prev,
        [id]: {
          status: nextStatus,
          closingStage: nextStage,
          note: draft.note,
        },
      }));
      const stageMeta = CLOSING_STAGES.find((s) => s.key === nextStage);
      setNotice(
        `Offer ${existing.referenceNumber} updated · ${nextStatus.replace('_', ' ')} · Milestone: ${stageMeta?.label || nextStage}.`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleOpenOfferPof(offer: OfferRecord) {
    if (!offer.pofUrl) return;
    setOpeningPofId(offer.id);
    try {
      const resolved = await resolveClientDocumentUrl(offer.pofUrl);
      if (resolved) {
        const anchor = document.createElement('a');
        anchor.href = resolved;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      }
    } finally {
      setOpeningPofId(null);
    }
  }

  async function handleSaveShowing(id: string) {
    const existing = allAdminShowings.find((s) => s.id === id);
    if (!existing) return;
    const draft = showingDrafts[id] || {
      status: existing.status,
      advisor: existing.assignedAdvisor,
      note: existing.advisorNote,
    };
    setBusyId(id);
    setNotice('');
    try {
      await updateShowingAdmin(id, {
        status: draft.status,
        assignedAdvisor: draft.advisor,
        advisorNote: draft.note,
      });
      setNotice(`Showing for ${existing.propertyTitle} updated.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveValuation(id: string) {
    const existing = allAdminValuations.find((v) => v.id === id);
    if (!existing) return;
    const draft = valDrafts[id] || {
      status: existing.status,
      note: existing.advisorNote,
    };
    setBusyId(id);
    setNotice('');
    try {
      await updateSellerValuationAdmin(id, draft.status, draft.note);
      setNotice(`Seller valuation for ${existing.propertyAddress} updated.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="veloras-crm-stack">
      {notice && (
        <p
          className="veloras-saved-notice"
          style={{ marginTop: 0, maxWidth: 'none' }}
          role="status"
        >
          {notice}
        </p>
      )}

      {/* 0. Confidential Offers & Letters of Intent (LOI) */}
      <div className="veloras-admin-form-card" style={{ marginBottom: 0 }}>
        <div className="veloras-admin-form-header" style={{ marginBottom: 14 }}>
          <h2 className="veloras-form-heading" style={{ margin: 0 }}>
            <FileSignature
              size={18}
              style={{ display: 'inline', marginRight: 8, verticalAlign: -3 }}
            />
            Confidential Offers &amp; Letters of Intent ({allAdminOffers.length})
          </h2>
          {allAdminOffers.length > 0 && (
            <button
              type="button"
              className="veloras-portal-outline-btn sm"
              onClick={() =>
                downloadCsv(
                  'aurelian-offers-loi',
                  [
                    'Reference #',
                    'Property',
                    'Buyer Name',
                    'Buyer Email',
                    'Entity',
                    'Currency',
                    'Offer Amount',
                    'Earnest Deposit',
                    'Financing',
                    'Closing Timeline',
                    'Status',
                    'Closing Stage',
                    'Signed At',
                  ],
                  allAdminOffers.map((o) => [
                    o.referenceNumber,
                    o.propertyTitle,
                    o.buyerName,
                    o.buyerEmail,
                    o.buyerEntity,
                    o.currency,
                    o.offerAmount,
                    o.earnestDeposit,
                    o.financingType,
                    o.closingTimeline,
                    o.status,
                    o.closingStage,
                    o.signedAt,
                  ])
                )
              }
            >
              <Download size={14} />
              <span>Export Offers CSV</span>
            </button>
          )}
        </div>

        {allAdminOffers.length === 0 ? (
          <div className="veloras-portal-empty">
            <FileSignature size={28} />
            <h3>No offers or LOIs received yet</h3>
            <p>
              When buyers execute and submit a Confidential Offer / Letter of
              Intent on any residence, their signed offer terms, e-signature,
              and POF appear here in real time.
            </p>
          </div>
        ) : (
          <div className="veloras-inquiry-list">
            {allAdminOffers.map((offer) => {
              const draft = offerDrafts[offer.id] || {
                status: offer.status,
                closingStage: offer.closingStage,
                note: offer.advisorNote,
              };
              const currentStageIdx = Math.max(
                0,
                CLOSING_STAGES.findIndex((s) => s.key === draft.closingStage)
              );
              const nextStageObj =
                currentStageIdx < CLOSING_STAGES.length - 1
                  ? CLOSING_STAGES[currentStageIdx + 1]
                  : null;
              const currentStageMeta =
                CLOSING_STAGES[currentStageIdx] || CLOSING_STAGES[0];
              const formattedOffer = formatOfferCurrency(
                offer.offerAmount,
                offer.currency
              );
              const formattedDeposit = formatOfferCurrency(
                offer.earnestDeposit,
                offer.currency
              );
              return (
                <article key={offer.id} className="veloras-inquiry-card">
                  <div className="veloras-inquiry-top">
                    <div>
                      <div className="veloras-admin-row-badges" style={{ marginBottom: 6 }}>
                        <span className="veloras-source-badge is-custom">
                          {offer.referenceNumber}
                        </span>
                        <span className="veloras-receipt-type-tag">
                          Offer: {formattedOffer}
                        </span>
                        <span className="veloras-receipt-type-tag">
                          Deposit: {formattedDeposit}
                        </span>
                        <span className="veloras-receipt-type-tag">
                          {offer.closingTimeline}
                        </span>
                      </div>
                      <h3 className="veloras-inquiry-title">
                        {offer.propertyTitle}
                      </h3>
                      <p className="veloras-inquiry-meta">
                        Buyer: <strong>{offer.buyerName}</strong>
                        {offer.buyerEntity ? ` (${offer.buyerEntity})` : ''} ·{' '}
                        {offer.buyerEmail}
                        {offer.buyerPhone ? ` · ${offer.buyerPhone}` : ''} ·{' '}
                        {offer.financingType}
                      </p>
                    </div>
                    <span
                      className={`veloras-status-badge status-${
                        offer.status === 'accepted'
                          ? 'scheduled'
                          : offer.status === 'countered' ||
                              offer.status === 'under_review'
                            ? 'in_review'
                            : 'new'
                      }`}
                    >
                      {offer.status.replace('_', ' ')}
                    </span>
                  </div>

                  <ClosingMilestoneTracker
                    stage={draft.closingStage}
                    status={draft.status}
                    compact
                  />

                  {(offer.contingencies || offer.notes) && (
                    <p className="veloras-inquiry-message">
                      <strong>Contingencies:</strong> {offer.contingencies}
                      {offer.notes ? ` — Notes: ${offer.notes}` : ''}
                    </p>
                  )}

                  <div className="veloras-admin-form-grid" style={{ marginTop: 12 }}>
                    <div className="single-field-wrapper">
                      <label>Offer Status</label>
                      <select
                        className="form-field w-select"
                        value={draft.status}
                        onChange={(e) =>
                          setOfferDrafts((prev) => ({
                            ...prev,
                            [offer.id]: {
                              ...draft,
                              status: e.target.value as OfferStatus,
                            },
                          }))
                        }
                      >
                        <option value="submitted">Submitted</option>
                        <option value="under_review">Under Review</option>
                        <option value="countered">Counter-Offered</option>
                        <option value="accepted">Accepted — Move to PSA/Escrow</option>
                        <option value="declined">Declined</option>
                        <option value="withdrawn">Withdrawn</option>
                      </select>
                    </div>
                    <div className="single-field-wrapper">
                      <label>Escrow &amp; Closing Milestone Stage</label>
                      <select
                        className="form-field w-select"
                        value={draft.closingStage}
                        onChange={(e) =>
                          setOfferDrafts((prev) => ({
                            ...prev,
                            [offer.id]: {
                              ...draft,
                              closingStage: e.target.value as ClosingStage,
                            },
                          }))
                        }
                      >
                        {CLOSING_STAGES.map((st, idx) => (
                          <option key={st.key} value={st.key}>
                            {idx + 1}. {st.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="single-field-wrapper veloras-field-span-2">
                      <label>Managing Partner Response / Counter-Offer Terms</label>
                      <input
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Seller counters at $12,450,000 with 30-day cash close"
                        value={draft.note}
                        onChange={(e) =>
                          setOfferDrafts((prev) => ({
                            ...prev,
                            [offer.id]: { ...draft, note: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="veloras-admin-row-actions" style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="veloras-portal-primary-btn sm"
                      disabled={busyId === offer.id}
                      onClick={() => void handleSaveOffer(offer.id)}
                    >
                      {busyId === offer.id ? 'Saving...' : 'Save Decision'}
                    </button>
                    {nextStageObj &&
                      draft.status !== 'declined' &&
                      draft.status !== 'withdrawn' && (
                        <button
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          disabled={busyId === offer.id}
                          onClick={() =>
                            void handleSaveOffer(offer.id, nextStageObj.key)
                          }
                        >
                          <ArrowRight size={13} />
                          <span>Advance to {nextStageObj.shortLabel}</span>
                        </button>
                      )}
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => setPreviewOffer(offer)}
                    >
                      <Printer size={13} />
                      <span>View Signed LOI PDF</span>
                    </button>
                    {offer.pofUrl && (
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        disabled={openingPofId === offer.id}
                        onClick={() => void handleOpenOfferPof(offer)}
                      >
                        <ExternalLink size={13} />
                        <span>
                          {openingPofId === offer.id ? 'Opening...' : 'View POF'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() =>
                        onComposeEmail({
                          to: offer.buyerEmail,
                          name: offer.buyerName,
                          propertyTitle: offer.propertyTitle,
                          subject: `Closing Update (${offer.referenceNumber}) — ${offer.propertyTitle}`,
                          message: `Dear ${offer.buyerName},\n\nWe are pleased to share an update on your Confidential Letter of Intent (${offer.referenceNumber}) in the amount of ${formattedOffer} for ${offer.propertyTitle} (${offer.propertyLocation}).\n\nCurrent Desk Status: ${draft.status
                            .replace('_', ' ')
                            .toUpperCase()}\nEscrow & Closing Stage: ${currentStageMeta.label} (${currentStageMeta.description})${
                            draft.note
                              ? `\n\nManaging Partner Terms / Notes:\n${draft.note}`
                              : ''
                          }\n\nPlease sign in to your Aurelian Private Client Portal to track live closing milestones, executed LOI documents, and escrow settlement instructions.\n\nWarm regards,\nAurelian Acquisitions Desk`,
                          template: 'private_advisory',
                        })
                      }
                    >
                      <Mail size={13} />
                      <span>Email Milestone Update</span>
                    </button>
                    <button
                      type="button"
                      className="veloras-portal-danger-btn sm"
                      onClick={() => void deleteOfferAdmin(offer.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 1. Private Showings & Live Video Walkthroughs */}
      <div className="veloras-admin-form-card" style={{ marginBottom: 0 }}>
        <div className="veloras-admin-form-header" style={{ marginBottom: 14 }}>
          <h2 className="veloras-form-heading" style={{ margin: 0 }}>
            <CalendarClock
              size={18}
              style={{ display: 'inline', marginRight: 8, verticalAlign: -3 }}
            />
            Private Showings &amp; Video Tour Requests ({allAdminShowings.length})
          </h2>
          {allAdminShowings.length > 0 && (
            <button
              type="button"
              className="veloras-portal-outline-btn sm"
              onClick={() =>
                downloadCsv(
                  'aurelian-showings',
                  [
                    'ID',
                    'Client Name',
                    'Client Email',
                    'Phone',
                    'Property',
                    'Tour Type',
                    'Preferred Date',
                    'Preferred Time',
                    'Status',
                    'Assigned Advisor',
                  ],
                  allAdminShowings.map((s) => [
                    s.id,
                    s.clientName,
                    s.clientEmail,
                    s.clientPhone,
                    s.propertyTitle,
                    s.tourType,
                    s.preferredDate,
                    s.preferredTime,
                    s.status,
                    s.assignedAdvisor,
                  ])
                )
              }
            >
              <Download size={14} />
              <span>Export Showings CSV</span>
            </button>
          )}
        </div>

        {allAdminShowings.length === 0 ? (
          <div className="veloras-portal-empty">
            <CalendarClock size={28} />
            <h3>No showing appointments booked yet</h3>
            <p>
              When clients book an in-person private showing or live video
              walkthrough on any property page, appointments appear here.
            </p>
          </div>
        ) : (
          <div className="veloras-inquiry-list">
            {allAdminShowings.map((shw) => {
              const draft = showingDrafts[shw.id] || {
                status: shw.status,
                advisor: shw.assignedAdvisor,
                note: shw.advisorNote,
              };
              return (
                <article key={shw.id} className="veloras-inquiry-card">
                  <div className="veloras-inquiry-top">
                    <div>
                      <div className="veloras-admin-row-badges" style={{ marginBottom: 6 }}>
                        <span className="veloras-source-badge">
                          {shw.tourType === 'video' ? (
                            <>
                              <Video size={12} style={{ display: 'inline', marginRight: 4 }} />
                              Live Video Tour
                            </>
                          ) : (
                            <>
                              <MapPin size={12} style={{ display: 'inline', marginRight: 4 }} />
                              In-Person Private Showing
                            </>
                          )}
                        </span>
                        <span className="veloras-receipt-type-tag">
                          {shw.preferredDate} · {shw.preferredTime}
                        </span>
                      </div>
                      <h3 className="veloras-inquiry-title">
                        {shw.propertyTitle}
                      </h3>
                      <p className="veloras-inquiry-meta">
                        Client: <strong>{shw.clientName}</strong> ({shw.clientEmail}
                        {shw.clientPhone ? ` · ${shw.clientPhone}` : ''})
                      </p>
                    </div>
                    <span className={`veloras-status-badge status-${shw.status === 'confirmed' ? 'scheduled' : 'new'}`}>
                      {shw.status}
                    </span>
                  </div>

                  {shw.notes && (
                    <p className="veloras-inquiry-message">{shw.notes}</p>
                  )}

                  <div className="veloras-admin-form-grid" style={{ marginTop: 12 }}>
                    <div className="single-field-wrapper">
                      <label>Appointment Status</label>
                      <select
                        className="form-field w-select"
                        value={draft.status}
                        onChange={(e) =>
                          setShowingDrafts((prev) => ({
                            ...prev,
                            [shw.id]: {
                              ...draft,
                              status: e.target.value as ShowingStatus,
                            },
                          }))
                        }
                      >
                        <option value="requested">Requested</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="rescheduled">Rescheduled</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                    <div className="single-field-wrapper">
                      <label>Assigned Advisor</label>
                      <input
                        type="text"
                        className="form-field w-input"
                        value={draft.advisor}
                        onChange={(e) =>
                          setShowingDrafts((prev) => ({
                            ...prev,
                            [shw.id]: { ...draft, advisor: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="single-field-wrapper veloras-field-span-2">
                      <label>Confirmation / Gate Access / Video Link Note</label>
                      <input
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Confirmed with estate concierge. Zoom link sent via email."
                        value={draft.note}
                        onChange={(e) =>
                          setShowingDrafts((prev) => ({
                            ...prev,
                            [shw.id]: { ...draft, note: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="veloras-admin-row-actions" style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="veloras-portal-primary-btn sm"
                      disabled={busyId === shw.id}
                      onClick={() => void handleSaveShowing(shw.id)}
                    >
                      {busyId === shw.id ? 'Saving...' : 'Save Appointment'}
                    </button>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() =>
                        onComposeEmail({
                          to: shw.clientEmail,
                          name: shw.clientName,
                          propertyTitle: shw.propertyTitle,
                          subject: `Confirmed: ${
                            shw.tourType === 'video'
                              ? 'Live Video Walkthrough'
                              : 'Private Showing'
                          } — ${shw.propertyTitle}`,
                          message: `Hello ${shw.clientName},\n\nWe are pleased to confirm your ${
                            shw.tourType === 'video'
                              ? 'live video walkthrough'
                              : 'private in-person showing'
                          } for ${shw.propertyTitle} (${shw.propertyLocation}) on ${
                            shw.preferredDate
                          } during ${shw.preferredTime}.\n\nYour senior advisor ${
                            draft.advisor
                          } will personally host you.${
                            draft.note ? `\n\nArrival / Viewing Notes: ${draft.note}` : ''
                          }\n\nWarm regards,\nAurelian Private Concierge`,
                          template: 'private_viewing',
                        })
                      }
                    >
                      <Mail size={13} />
                      <span>Send Branded Confirmation Email</span>
                    </button>
                    <button
                      type="button"
                      className="veloras-portal-danger-btn sm"
                      onClick={() => void deleteShowingAdmin(shw.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Confidential Seller Valuation Leads */}
      <div className="veloras-admin-form-card" style={{ marginBottom: 0 }}>
        <h2 className="veloras-form-heading" style={{ marginBottom: 14 }}>
          <Home
            size={18}
            style={{ display: 'inline', marginRight: 8, verticalAlign: -3 }}
          />
          Confidential Seller Valuations ({allAdminValuations.length})
        </h2>

        {allAdminValuations.length === 0 ? (
          <div className="veloras-portal-empty">
            <Home size={28} />
            <h3>No seller valuation requests yet</h3>
            <p>
              Homeowners submitting the Private Estate Valuation form on the
              Sell page will appear here immediately.
            </p>
          </div>
        ) : (
          <div className="veloras-inquiry-list">
            {allAdminValuations.map((val) => {
              const draft = valDrafts[val.id] || {
                status: val.status,
                note: val.advisorNote,
              };
              return (
                <article key={val.id} className="veloras-inquiry-card">
                  <div className="veloras-inquiry-top">
                    <div>
                      <div className="veloras-admin-row-badges" style={{ marginBottom: 6 }}>
                        <span className="veloras-source-badge">
                          {val.marketCurrency}
                        </span>
                        {val.discreetOffMarket && (
                          <span className="veloras-vis-badge vis-off_market">
                            <Lock size={11} style={{ display: 'inline', marginRight: 4 }} />
                            Discreet Off-Market Requested
                          </span>
                        )}
                        <span className="veloras-receipt-type-tag">
                          Timeline: {val.timeline}
                        </span>
                      </div>
                      <h3 className="veloras-inquiry-title">
                        {val.propertyAddress}
                      </h3>
                      <p className="veloras-inquiry-meta">
                        Owner: <strong>{val.fullName}</strong> ({val.email}
                        {val.phone ? ` · ${val.phone}` : ''})
                        {val.estimatedValue
                          ? ` · Target: ${val.estimatedValue}`
                          : ''}
                        {val.beds || val.baths || val.sqft
                          ? ` · ${[val.beds, val.baths, val.sqft]
                              .filter(Boolean)
                              .join(' / ')}`
                          : ''}
                      </p>
                    </div>
                    <span className="veloras-status-badge status-in_review">
                      {val.status.replace('_', ' ')}
                    </span>
                  </div>

                  {val.notes && (
                    <p className="veloras-inquiry-message">{val.notes}</p>
                  )}

                  <div className="veloras-admin-form-grid" style={{ marginTop: 12 }}>
                    <div className="single-field-wrapper">
                      <label>Valuation Pipeline Status</label>
                      <select
                        className="form-field w-select"
                        value={draft.status}
                        onChange={(e) =>
                          setValDrafts((prev) => ({
                            ...prev,
                            [val.id]: {
                              ...draft,
                              status: e.target.value as ValuationStatus,
                            },
                          }))
                        }
                      >
                        <option value="new">New Intake</option>
                        <option value="reviewing">Comps In Review</option>
                        <option value="valuation_sent">Valuation Sent</option>
                        <option value="listed">Mandate Signed / Listed</option>
                      </select>
                    </div>
                    <div className="single-field-wrapper">
                      <label>Internal Valuation / Partner Note</label>
                      <input
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Prepared $9.2M–$9.8M pocket-listing dossier"
                        value={draft.note}
                        onChange={(e) =>
                          setValDrafts((prev) => ({
                            ...prev,
                            [val.id]: { ...draft, note: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="veloras-admin-row-actions" style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="veloras-portal-primary-btn sm"
                      disabled={busyId === val.id}
                      onClick={() => void handleSaveValuation(val.id)}
                    >
                      {busyId === val.id ? 'Saving...' : 'Save Status'}
                    </button>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() =>
                        onComposeEmail({
                          to: val.email,
                          name: val.fullName,
                          propertyTitle: val.propertyAddress,
                          subject: `Confidential Estate Valuation — ${val.propertyAddress}`,
                          message: `Dear ${val.fullName},\n\nThank you for entrusting Aurelian Private Estates with a confidential valuation of ${val.propertyAddress}. Our managing partners have reviewed comparable private sales in your enclave${
                            val.discreetOffMarket
                              ? ' and prepared a discreet off-market placement strategy tailored to NDA-verified buyers'
                              : ''
                          }.\n\nPlease let us know a convenient time for a brief private consultation.\n\nWarm regards,\nAurelian Managing Partners`,
                          template: 'off_market_dossier',
                        })
                      }
                    >
                      <Mail size={13} />
                      <span>Email Valuation Proposal</span>
                    </button>
                    <button
                      type="button"
                      className="veloras-portal-danger-btn sm"
                      onClick={() => void deleteSellerValuationAdmin(val.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ExecutedLoiPreviewModal
        offer={previewOffer}
        onClose={() => setPreviewOffer(null)}
      />
    </div>
  );
}
