import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileSignature,
  Lock,
  PenTool,
  Printer,
  RotateCcw,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  useFirebase,
  type OfferRecord,
} from '../context/FirebaseContext';
import { VELORAS_ICONS, type VelorasProperty } from '../data/velorasData';

function detectCurrency(price: string): 'USD' | 'GBP' | 'CAD' {
  if (price.includes('£')) return 'GBP';
  if (price.toUpperCase().includes('CA$') || price.toUpperCase().includes('CAD')) {
    return 'CAD';
  }
  return 'USD';
}

export function formatOfferCurrency(
  amount: number,
  currency: 'USD' | 'GBP' | 'CAD'
): string {
  const symbol = currency === 'GBP' ? '£' : currency === 'CAD' ? 'CA$' : '$';
  return `${symbol}${Math.round(amount || 0).toLocaleString('en-US')}`;
}

function formatIsoTimestamp(iso?: string): string {
  if (!iso) return new Date().toUTCString();
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

function PrintableLoiDocument({ offer }: { offer: OfferRecord }) {
  return (
    <div id="veloras-printable-loi" className="veloras-loi-sheet">
      <div className="veloras-loi-sheet-header">
        <div>
          <img
            src={VELORAS_ICONS.siteLogo}
            alt="Aurelian Private Estates"
            style={{ height: '30px', width: 'auto', marginBottom: '6px' }}
          />
          <p className="veloras-loi-letterhead-sub">
            Private Acquisition Desk · New York · London · Beverly Hills · Miami · Toronto
          </p>
        </div>
        <div className="veloras-loi-ref-block">
          <div className="veloras-loi-doc-tag">CONFIDENTIAL LETTER OF INTENT</div>
          <div className="veloras-loi-ref-num">{offer.referenceNumber}</div>
          <div className="veloras-loi-ref-date">
            Executed: {formatIsoTimestamp(offer.signedAt)}
          </div>
        </div>
      </div>

      <div className="veloras-loi-sheet-banner">
        <div>
          <div className="veloras-loi-banner-label">Subject Residence</div>
          <h3 className="veloras-loi-banner-title">{offer.propertyTitle}</h3>
          <div className="veloras-loi-banner-loc">{offer.propertyLocation}</div>
        </div>
        <div className="veloras-loi-banner-price">
          <span>Proposed Acquisition Price</span>
          <strong>{formatOfferCurrency(offer.offerAmount, offer.currency)}</strong>
          {offer.askingPrice && (
            <small>Listed Guide: {offer.askingPrice}</small>
          )}
        </div>
      </div>

      <div className="veloras-loi-ledger-grid">
        <div className="veloras-loi-ledger-item">
          <span>Purchasing Party</span>
          <strong>{offer.buyerName}</strong>
        </div>
        <div className="veloras-loi-ledger-item">
          <span>Vesting Entity / Trust</span>
          <strong>{offer.buyerEntity || 'Individual / To Be Nominated at Closing'}</strong>
        </div>
        <div className="veloras-loi-ledger-item">
          <span>Buyer Email &amp; Telephone</span>
          <strong>
            {offer.buyerEmail}
            {offer.buyerPhone ? ` · ${offer.buyerPhone}` : ''}
          </strong>
        </div>
        <div className="veloras-loi-ledger-item">
          <span>Earnest Money Deposit</span>
          <strong>{formatOfferCurrency(offer.earnestDeposit, offer.currency)}</strong>
        </div>
        <div className="veloras-loi-ledger-item">
          <span>Capital Structure / Financing</span>
          <strong>{offer.financingType}</strong>
        </div>
        <div className="veloras-loi-ledger-item">
          <span>Proposed Closing Window</span>
          <strong>{offer.closingTimeline}</strong>
        </div>
      </div>

      <div className="veloras-loi-terms-box">
        <h4>Contingencies &amp; Special Conditions</h4>
        <p>{offer.contingencies || 'Standard title verification and satisfactory inspection.'}</p>
        {offer.pofFileName && (
          <p className="veloras-loi-pof-line">
            <strong>Proof of Funds Attached:</strong> {offer.pofFileName}
          </p>
        )}
        {offer.notes && (
          <p className="veloras-loi-notes-line">
            <strong>Additional Terms:</strong> {offer.notes}
          </p>
        )}
      </div>

      <div className="veloras-loi-legal-clause">
        <strong>Non-Binding Expression of Intent &amp; Electronic Execution Disclosure:</strong>{' '}
        This Confidential Letter of Intent (&ldquo;LOI&rdquo;) sets forth the principal
        commercial terms upon which the Purchasing Party proposes to acquire the
        Subject Residence through Aurelian Private Estates. Except for confidentiality
        obligations, this LOI is non-binding and remains subject to the negotiation and
        execution of a definitive Purchase and Sale Agreement (&ldquo;PSA&rdquo;) governed
        by applicable local property law. By affixing an electronic signature below, the
        undersigned affirms accuracy of funds representation and consents to electronic
        execution pursuant to the U.S. ESIGN Act, UETA, UK Electronic Communications Act,
        and equivalent international e-signature statutes.
      </div>

      <div className="veloras-loi-sig-footer">
        <div className="veloras-loi-sig-box">
          <span className="veloras-loi-sig-label">Electronic Signature of Purchasing Party</span>
          <div className="veloras-loi-sig-render">
            {offer.signatureMode === 'drawn' &&
            offer.signatureData.startsWith('data:image/') ? (
              <img
                src={offer.signatureData}
                alt={`Signature of ${offer.buyerName}`}
                className="veloras-loi-sig-img"
              />
            ) : (
              <span className="veloras-loi-typed-sig">
                {offer.signatureData || offer.buyerName}
              </span>
            )}
          </div>
          <div className="veloras-loi-sig-meta">
            Signed by {offer.buyerName} · {formatIsoTimestamp(offer.signedAt)}
          </div>
        </div>

        <div className="veloras-loi-sig-box">
          <span className="veloras-loi-sig-label">Receiving Brokerage Desk</span>
          <div className="veloras-loi-sig-render is-desk">
            <span>Aurelian Private Estates</span>
            <small>Private Acquisitions &amp; Escrow Coordination</small>
          </div>
          <div className="veloras-loi-sig-meta">
            Status: {offer.status.replace('_', ' ').toUpperCase()} · Ref {offer.referenceNumber}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExecutedLoiPreviewModal({
  offer,
  onClose,
}: {
  offer: OfferRecord | null;
  onClose: () => void;
}) {
  if (!offer) return null;

  function handlePrintLoi() {
    document.body.classList.add('veloras-printing-loi');
    const cleanup = () => {
      document.body.classList.remove('veloras-printing-loi');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1200);
  }

  return (
    <div
      className="veloras-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Executed Letter of Intent ${offer.referenceNumber}`}
      onClick={onClose}
    >
      <div
        className="veloras-loi-modal-card is-preview"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="veloras-loi-modal-topbar">
          <div>
            <span className="veloras-loi-kicker">
              <FileSignature size={14} /> Executed Confidential LOI
            </span>
            <h3>{offer.referenceNumber}</h3>
          </div>
          <div className="veloras-loi-topbar-actions">
            <button
              type="button"
              className="veloras-btn-primary-sm"
              onClick={handlePrintLoi}
            >
              <Printer size={15} /> Print / Save Executed LOI PDF
            </button>
            <button
              type="button"
              className="veloras-search-close-btn"
              onClick={onClose}
              aria-label="Close LOI preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="veloras-loi-preview-scroll">
          <PrintableLoiDocument offer={offer} />
        </div>
      </div>
    </div>
  );
}

interface OfferLoiModalProps {
  open: boolean;
  property: VelorasProperty;
  onClose: () => void;
}

const CONTINGENCY_OPTIONS = [
  'Satisfactory Physical & Architectural Inspection (10 Days)',
  'Clean Title & Survey Verification',
  'Appraisal & Private Bank Underwriting',
  'HOA / Leasehold Governing Document Review',
  'Waived Inspection (As-Is Private Acquisition)',
];

export function OfferLoiModal({ open, property, onClose }: OfferLoiModalProps) {
  const { user, profile, submitPropertyOffer } = useFirebase();
  const defaultCurrency = detectCurrency(property.price || '');
  const defaultAmount = Math.max(100000, property.numericPrice || 5000000);

  const [currency, setCurrency] = useState<'USD' | 'GBP' | 'CAD'>(defaultCurrency);
  const [offerAmount, setOfferAmount] = useState(String(defaultAmount));
  const [earnestDeposit, setEarnestDeposit] = useState(
    String(Math.round(defaultAmount * 0.05))
  );
  const [financingType, setFinancingType] = useState('All-Cash (No Financing Contingency)');
  const [closingTimeline, setClosingTimeline] = useState('30 Days');
  const [selectedContingencies, setSelectedContingencies] = useState<string[]>([
    CONTINGENCY_OPTIONS[0],
    CONTINGENCY_OPTIONS[1],
  ]);
  const [buyerName, setBuyerName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [buyerPhone, setBuyerPhone] = useState(profile?.phone || '');
  const [buyerEntity, setBuyerEntity] = useState('');
  const [notes, setNotes] = useState('');
  const [pofFile, setPofFile] = useState<File | null>(null);
  const [signatureMode, setSignatureMode] = useState<'drawn' | 'typed'>('drawn');
  const [typedSignature, setTypedSignature] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [hasDrawnStroke, setHasDrawnStroke] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedOffer, setSubmittedOffer] = useState<OfferRecord | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setCurrency(detectCurrency(property.price || ''));
    const base = Math.max(100000, property.numericPrice || 5000000);
    setOfferAmount(String(base));
    setEarnestDeposit(String(Math.round(base * 0.05)));
    if (profile?.displayName || user?.displayName) {
      const name = profile?.displayName || user?.displayName || '';
      setBuyerName((prev) => prev || name);
      setTypedSignature((prev) => prev || name);
    }
    if (user?.email) {
      setBuyerEmail((prev) => prev || user.email || '');
    }
    if (profile?.phone) {
      setBuyerPhone((prev) => prev || profile.phone || '');
    }
  }, [open, property, profile, user]);

  useEffect(() => {
    if (!open || signatureMode !== 'drawn' || submittedOffer) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#161b4c';
  }, [open, signatureMode, submittedOffer]);

  if (!open) return null;

  function getCanvasCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasCoords(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
    setHasDrawnStroke(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function handlePointerUp() {
    drawingRef.current = false;
  }

  function clearSignaturePad() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnStroke(false);
  }

  function toggleContingency(item: string) {
    setSelectedContingencies((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  }

  function handlePrintSubmitted() {
    document.body.classList.add('veloras-printing-loi');
    const cleanup = () => {
      document.body.classList.remove('veloras-printing-loi');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1200);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    const parsedOffer = Number(offerAmount.replace(/[^0-9.]/g, ''));
    const parsedDeposit = Number(earnestDeposit.replace(/[^0-9.]/g, '')) || 0;

    if (!parsedOffer || parsedOffer <= 0) {
      setErrorMsg('Please enter a valid proposed offer amount.');
      return;
    }
    if (!buyerName.trim() || !buyerEmail.trim()) {
      setErrorMsg('Please provide the purchasing party name and email address.');
      return;
    }

    let sigData = '';
    if (signatureMode === 'drawn') {
      if (!hasDrawnStroke || !canvasRef.current) {
        setErrorMsg('Please draw your electronic signature on the signature pad (or switch to Type Signature).');
        return;
      }
      sigData = canvasRef.current.toDataURL('image/png');
    } else {
      if (!typedSignature.trim()) {
        setErrorMsg('Please type your full legal name to execute this Letter of Intent.');
        return;
      }
      sigData = typedSignature.trim();
    }

    if (!acceptedTerms) {
      setErrorMsg(
        'Please confirm the non-binding Letter of Intent & ESIGN electronic signature acknowledgment.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitPropertyOffer({
        propertyId: property.id,
        propertyTitle: property.title,
        propertyLocation: property.location,
        askingPrice: property.price,
        currency,
        offerAmount: parsedOffer,
        earnestDeposit: parsedDeposit,
        financingType,
        closingTimeline,
        contingencies:
          selectedContingencies.length > 0
            ? selectedContingencies.join(' • ')
            : 'No contingencies noted',
        buyerName: buyerName.trim(),
        buyerEmail: buyerEmail.trim(),
        buyerPhone: buyerPhone.trim(),
        buyerEntity: buyerEntity.trim(),
        pofFile,
        signatureMode,
        signatureData: sigData,
        notes: notes.trim(),
      });
      setSubmittedOffer(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to submit Letter of Intent right now.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="veloras-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Submit Confidential Offer & Letter of Intent"
      onClick={onClose}
    >
      <div
        className="veloras-loi-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="veloras-loi-modal-topbar">
          <div>
            <span className="veloras-loi-kicker">
              <FileSignature size={14} /> Aurelian Private Acquisition Desk
            </span>
            <h3>
              {submittedOffer
                ? `Letter of Intent Executed — ${submittedOffer.referenceNumber}`
                : 'Submit Confidential Offer / Letter of Intent'}
            </h3>
          </div>
          <div className="veloras-loi-topbar-actions">
            {submittedOffer && (
              <button
                type="button"
                className="veloras-btn-primary-sm"
                onClick={handlePrintSubmitted}
              >
                <Printer size={15} /> Print / Save Executed LOI PDF
              </button>
            )}
            <button
              type="button"
              className="veloras-search-close-btn"
              onClick={onClose}
              aria-label="Close offer modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {submittedOffer ? (
          <div className="veloras-loi-preview-scroll">
            <div className="veloras-loi-success-strip">
              <CheckCircle2 size={20} />
              <div>
                <strong>Confidential Offer Transmitted to Managing Partner</strong>
                <p>
                  Reference <strong>{submittedOffer.referenceNumber}</strong> is now
                  logged in your Private Client Portal and encrypted Acquisition Desk.
                  Download your executed PDF copy below.
                </p>
              </div>
            </div>
            <PrintableLoiDocument offer={submittedOffer} />
          </div>
        ) : (
          <form className="veloras-loi-form" onSubmit={handleSubmit}>
            <div className="veloras-loi-property-strip">
              <img
                src={property.image}
                alt={property.title}
                className="veloras-loi-prop-thumb"
              />
              <div>
                <div className="veloras-loi-prop-title">{property.title}</div>
                <div className="veloras-loi-prop-meta">
                  {property.location} · Guide Price: <strong>{property.price}</strong>
                </div>
              </div>
            </div>

            <div className="veloras-loi-grid-3">
              <label className="veloras-loi-field">
                <span>Currency</span>
                <select
                  value={currency}
                  onChange={(e) =>
                    setCurrency(e.target.value as 'USD' | 'GBP' | 'CAD')
                  }
                >
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD (CA$)</option>
                </select>
              </label>

              <label className="veloras-loi-field">
                <span>Proposed Offer Price *</span>
                <input
                  type="number"
                  min={10000}
                  step={1000}
                  required
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                />
              </label>

              <label className="veloras-loi-field">
                <span>Earnest Deposit (Escrow)</span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={earnestDeposit}
                  onChange={(e) => setEarnestDeposit(e.target.value)}
                />
              </label>
            </div>

            <div className="veloras-loi-grid-2">
              <label className="veloras-loi-field">
                <span>Capital Structure / Financing *</span>
                <select
                  value={financingType}
                  onChange={(e) => setFinancingType(e.target.value)}
                >
                  <option value="All-Cash (No Financing Contingency)">
                    All-Cash (No Financing Contingency)
                  </option>
                  <option value="Private Bank Jumbo Mortgage (Pre-Approved)">
                    Private Bank Jumbo Mortgage (Pre-Approved)
                  </option>
                  <option value="Family Office Credit Facility / Lombard Loan">
                    Family Office Credit Facility / Lombard Loan
                  </option>
                  <option value="Cross-Border Institutional Financing">
                    Cross-Border Institutional Financing
                  </option>
                </select>
              </label>

              <label className="veloras-loi-field">
                <span>Target Closing Window *</span>
                <select
                  value={closingTimeline}
                  onChange={(e) => setClosingTimeline(e.target.value)}
                >
                  <option value="14 Days (Expedited Cash Close)">
                    14 Days (Expedited Cash Close)
                  </option>
                  <option value="30 Days">30 Days</option>
                  <option value="45 Days">45 Days</option>
                  <option value="60 Days">60 Days</option>
                  <option value="90 Days / Flexible">90 Days / Flexible</option>
                </select>
              </label>
            </div>

            <div className="veloras-loi-field">
              <span>Standard Contingencies</span>
              <div className="veloras-loi-contingencies">
                {CONTINGENCY_OPTIONS.map((item) => {
                  const checked = selectedContingencies.includes(item);
                  return (
                    <label
                      key={item}
                      className={`veloras-loi-check-chip${checked ? ' is-selected' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleContingency(item)}
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="veloras-loi-grid-2">
              <label className="veloras-loi-field">
                <span>Buyer Full Legal Name *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jonathan Mercer"
                  value={buyerName}
                  onChange={(e) => {
                    setBuyerName(e.target.value);
                    if (!typedSignature) setTypedSignature(e.target.value);
                  }}
                />
              </label>

              <label className="veloras-loi-field">
                <span>Vesting Entity / LLC / Family Trust (Optional)</span>
                <input
                  type="text"
                  placeholder="e.g. Mercer Global Holdings LLC"
                  value={buyerEntity}
                  onChange={(e) => setBuyerEntity(e.target.value)}
                />
              </label>

              <label className="veloras-loi-field">
                <span>Confidential Email *</span>
                <input
                  type="email"
                  required
                  placeholder="principal@familyoffice.com"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                />
              </label>

              <label className="veloras-loi-field">
                <span>Direct Telephone / WhatsApp</span>
                <input
                  type="tel"
                  placeholder="+1 (212) 555-0194"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                />
              </label>
            </div>

            <div className="veloras-loi-grid-2">
              <label className="veloras-loi-field">
                <span>Attach Proof of Funds / Bank Letter (Optional PDF/Image)</span>
                <div className="veloras-loi-upload-box">
                  <Upload size={15} />
                  <span>
                    {pofFile ? pofFile.name : 'Select confidential POF letter'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={(e) => setPofFile(e.target.files?.[0] || null)}
                  />
                </div>
              </label>

              <label className="veloras-loi-field">
                <span>Special Stipulations or Inclusions (Optional)</span>
                <input
                  type="text"
                  placeholder="e.g. Furnishings negotiation, art lighting, flexible occupancy"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
            </div>

            <div className="veloras-loi-signature-section">
              <div className="veloras-loi-sig-header">
                <div>
                  <strong>Electronic Execution Signature *</strong>
                  <p>
                    Draw with mouse/finger or type your full legal name to sign this
                    non-binding Letter of Intent.
                  </p>
                </div>
                <div className="veloras-loi-sig-mode-tabs">
                  <button
                    type="button"
                    className={signatureMode === 'drawn' ? 'is-active' : ''}
                    onClick={() => setSignatureMode('drawn')}
                  >
                    <PenTool size={14} /> Draw
                  </button>
                  <button
                    type="button"
                    className={signatureMode === 'typed' ? 'is-active' : ''}
                    onClick={() => setSignatureMode('typed')}
                  >
                    <Type size={14} /> Type
                  </button>
                </div>
              </div>

              {signatureMode === 'drawn' ? (
                <div className="veloras-sig-pad-wrap">
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={150}
                    className="veloras-sig-canvas"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                  />
                  <div className="veloras-sig-pad-bar">
                    <span>
                      {hasDrawnStroke
                        ? 'Signature captured'
                        : 'Sign inside the dotted box above'}
                    </span>
                    <button
                      type="button"
                      className="veloras-sig-clear-btn"
                      onClick={clearSignaturePad}
                    >
                      <RotateCcw size={13} /> Clear
                    </button>
                  </div>
                </div>
              ) : (
                <div className="veloras-typed-sig-wrap">
                  <input
                    type="text"
                    placeholder="Type your full legal name"
                    value={typedSignature}
                    onChange={(e) => setTypedSignature(e.target.value)}
                  />
                  <div className="veloras-typed-sig-preview">
                    {typedSignature.trim() || 'Your Executed Signature Preview'}
                  </div>
                </div>
              )}
            </div>

            <label className="veloras-loi-consent-row">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
              />
              <span>
                I acknowledge this Confidential Letter of Intent is a non-binding
                commercial offer subject to a definitive Purchase &amp; Sale Agreement,
                and I consent to electronic signature execution under ESIGN / UETA and
                applicable international e-signature laws.
              </span>
            </label>

            {errorMsg && <div className="veloras-loi-error">{errorMsg}</div>}

            <div className="veloras-loi-submit-row">
              <div className="veloras-loi-encrypted-note">
                <Lock size={14} /> Encrypted transmission to Aurelian Acquisition Desk
              </div>
              <button
                type="submit"
                className="veloras-btn-primary"
                disabled={submitting}
              >
                {submitting
                  ? 'Executing & Recording LOI...'
                  : 'Execute & Submit Confidential Offer'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
