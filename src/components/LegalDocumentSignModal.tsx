import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eraser,
  FileSignature,
  PenTool,
  Printer,
  ShieldCheck,
  Type,
  X,
} from 'lucide-react';
import type { SentLegalDocumentRecord } from '../context/FirebaseContext';
import { BrandLogo } from './BrandLogo';

interface LegalDocumentSignModalProps {
  document: SentLegalDocumentRecord;
  canSign: boolean;
  defaultSignerName?: string;
  onClose: () => void;
  onSign?: (payload: {
    documentId: string;
    signatureMode: 'drawn' | 'typed';
    signatureData: string;
    signerName: string;
  }) => Promise<SentLegalDocumentRecord>;
}

function isSafePngDataUrl(value: string): boolean {
  return value.startsWith('data:image/png;base64,') && value.length < 200000;
}

export function LegalDocumentSignModal({
  document: doc,
  canSign,
  defaultSignerName,
  onClose,
  onSign,
}: LegalDocumentSignModalProps) {
  const [currentDoc, setCurrentDoc] = useState<SentLegalDocumentRecord>(doc);
  const [signatureMode, setSignatureMode] = useState<'drawn' | 'typed'>('drawn');
  const [signerName, setSignerName] = useState(
    defaultSignerName || doc.principalName || ''
  );
  const [typedSignature, setTypedSignature] = useState(
    defaultSignerName || doc.principalName || ''
  );
  const [agreedConsent, setAgreedConsent] = useState(false);
  const [hasDrawnStroke, setHasDrawnStroke] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    setCurrentDoc(doc);
  }, [doc]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (signatureMode !== 'drawn' || currentDoc.status !== 'sent' || !canSign) {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [signatureMode, currentDoc.status, canSign]);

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
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasCoords(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasDrawnStroke) setHasDrawnStroke(true);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }

  function handleClearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnStroke(false);
  }

  async function handleExecuteSignature(e: React.FormEvent) {
    e.preventDefault();
    if (!onSign) return;
    setErrorMsg('');
    setSuccessMsg('');

    const cleanName = signerName.trim();
    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full legal name before signing.');
      return;
    }
    if (!agreedConsent) {
      setErrorMsg(
        'Please confirm your consent to electronic signature execution.'
      );
      return;
    }

    let signatureData = '';
    if (signatureMode === 'drawn') {
      const canvas = canvasRef.current;
      if (!canvas || !hasDrawnStroke) {
        setErrorMsg(
          'Please draw your signature in the pad above, or switch to Type Signature.'
        );
        return;
      }
      signatureData = canvas.toDataURL('image/png');
    } else {
      const cleanTyped = typedSignature.trim() || cleanName;
      if (cleanTyped.length < 2) {
        setErrorMsg('Please type your signature.');
        return;
      }
      signatureData = cleanTyped;
    }

    setSubmitting(true);
    try {
      const signed = await onSign({
        documentId: currentDoc.id,
        signatureMode,
        signatureData,
        signerName: cleanName,
      });
      setCurrentDoc(signed);
      setSuccessMsg(
        'Document executed and archived. Both you and your Aurelian advisor now hold the signed record.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save signature.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const isSigned = currentDoc.status === 'signed';
  const isVoid = currentDoc.status === 'void';
  const signedDateLabel = currentDoc.signedAt
    ? currentDoc.signedAt.toDate().toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '';

  return (
    <div
      className="veloras-receipt-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Legal instrument: ${currentDoc.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="veloras-receipt-modal-shell">
        <div className="veloras-receipt-toolbar no-print">
          <div className="veloras-receipt-toolbar-left">
            <ShieldCheck size={18} />
            <span>
              {currentDoc.docNumber} ·{' '}
              {isSigned
                ? 'Executed & Signed'
                : isVoid
                  ? 'Voided Instrument'
                  : 'Awaiting Electronic Signature'}
            </span>
          </div>
          <div className="veloras-receipt-toolbar-actions">
            <button
              type="button"
              className="veloras-portal-primary-btn sm"
              onClick={() => window.print()}
            >
              <Printer size={14} />
              <span>{isSigned ? 'Print / Save Executed PDF' : 'Print Draft'}</span>
            </button>
            <button
              type="button"
              className="veloras-receipt-close-btn"
              aria-label="Close legal document"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Formal Aurelian Letterhead Sheet */}
        <article
          className="veloras-receipt-sheet veloras-legal-print-sheet"
          id="veloras-printable-receipt"
        >
          <header className="veloras-receipt-letterhead">
            <div>
              <BrandLogo variant="nav" />
              <p className="veloras-receipt-brand-sub" style={{ marginTop: 8 }}>
                Private Real Estate Advisory &amp; Transaction Desk · US · UK ·
                Canada
              </p>
            </div>
            <div className="veloras-receipt-number-block">
              <span className="veloras-receipt-number-label">Document Ref</span>
              <strong className="veloras-receipt-number-val">
                {currentDoc.docNumber}
              </strong>
              <span
                className={`veloras-legal-sheet-status${
                  isSigned ? ' is-signed' : isVoid ? ' is-void' : ''
                }`}
              >
                {isSigned
                  ? 'Electronically Executed'
                  : isVoid
                    ? 'Voided'
                    : 'Pending Signature'}
              </span>
            </div>
          </header>

          <div className="veloras-receipt-body">
            <div className="veloras-legal-doc-banner">
              <h2>{currentDoc.title}</h2>
              {currentDoc.subtitle && <p>{currentDoc.subtitle}</p>}
            </div>

            <div className="veloras-legal-meta-grid">
              <div>
                <span>Principal / Client</span>
                <strong>{currentDoc.principalName}</strong>
              </div>
              <div>
                <span>
                  {currentDoc.typeId === 'poa'
                    ? 'Attorney-in-Fact / Agent'
                    : 'Representing Advisor / Party'}
                </span>
                <strong>
                  {currentDoc.agentOrCounterparty ||
                    'Aurelian Private Advisory Desk'}
                </strong>
              </div>
              <div>
                <span>Subject Property</span>
                <strong>
                  {currentDoc.propertyReference || 'Confidential Mandate'}
                </strong>
              </div>
              <div>
                <span>Governing Jurisdiction</span>
                <strong>{currentDoc.jurisdiction}</strong>
              </div>
              <div>
                <span>Effective Date</span>
                <strong>{currentDoc.effectiveDate || 'Upon Execution'}</strong>
              </div>
              {currentDoc.expirationDate && (
                <div>
                  <span>Expiration Date</span>
                  <strong>{currentDoc.expirationDate}</strong>
                </div>
              )}
              {currentDoc.monetaryTerms && (
                <div>
                  <span>Financial Terms</span>
                  <strong>{currentDoc.monetaryTerms}</strong>
                </div>
              )}
            </div>

            <div className="veloras-legal-print-body">
              {currentDoc.body
                .split(/\n{2,}/)
                .filter(Boolean)
                .map((para, idx) => {
                  const trimmed = para.trim();
                  const isHeading =
                    trimmed.length < 90 &&
                    !trimmed.includes('\n') &&
                    /^[0-9A-Z\s.,&/():'-]+$/.test(trimmed);
                  if (isHeading) {
                    return <h4 key={idx}>{trimmed}</h4>;
                  }
                  return (
                    <p key={idx}>
                      {trimmed.split('\n').map((line, lIdx, arr) => (
                        <React.Fragment key={lIdx}>
                          {line}
                          {lIdx < arr.length - 1 && <br />}
                        </React.Fragment>
                      ))}
                    </p>
                  );
                })}
            </div>

            {/* Signature Lines (shows real captured signature once executed!) */}
            <div className="veloras-legal-sig-grid">
              <div className="veloras-legal-sig-box">
                <span>Principal / Client</span>
                {isSigned ? (
                  <div className="veloras-doc-signed-capture">
                    {currentDoc.signatureMode === 'drawn' &&
                    isSafePngDataUrl(currentDoc.signatureData) ? (
                      <img
                        src={currentDoc.signatureData}
                        alt={`Electronic signature of ${currentDoc.signerName}`}
                        className="veloras-doc-signed-img"
                      />
                    ) : (
                      <span className="veloras-doc-signed-script">
                        {currentDoc.signatureData || currentDoc.signerName}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="veloras-legal-sig-line" />
                )}
                <strong>
                  {isSigned
                    ? currentDoc.signerName || currentDoc.principalName
                    : currentDoc.principalName}
                </strong>
                <span>
                  {isSigned
                    ? `Signed electronically · ${signedDateLabel}`
                    : 'Signature & Date'}
                </span>
              </div>

              <div className="veloras-legal-sig-box">
                <span>Authorized Signatory</span>
                <div className="veloras-legal-sig-line" />
                <strong>
                  {currentDoc.agentOrCounterparty ||
                    'Aurelian Private Advisory Desk'}
                </strong>
                <span>Accepted &amp; Acknowledged · Date</span>
              </div>
            </div>

            {isSigned && (
              <div className="veloras-doc-signed-stamp">
                <CheckCircle2 size={18} />
                <div>
                  <strong>Electronic Execution Audit Certificate</strong>
                  <p>
                    Signed by {currentDoc.signerName} ({currentDoc.clientEmail})
                    · {signedDateLabel} · Ref {currentDoc.docNumber} · Method:{' '}
                    {currentDoc.signatureMode === 'drawn'
                      ? 'Hand-Drawn Pad'
                      : 'Typed Legal Signature'}
                  </p>
                </div>
              </div>
            )}

            {currentDoc.includeWitnessBlock && (
              <div className="veloras-legal-sig-grid is-witness">
                <div className="veloras-legal-sig-box">
                  <span>Witness #1</span>
                  <div className="veloras-legal-sig-line" />
                  <strong>Signature &amp; Printed Name</strong>
                  <span>Date &amp; Residence</span>
                </div>
                <div className="veloras-legal-sig-box">
                  <span>Witness #2</span>
                  <div className="veloras-legal-sig-line" />
                  <strong>Signature &amp; Printed Name</strong>
                  <span>Date &amp; Residence</span>
                </div>
              </div>
            )}

            {currentDoc.includeNotaryBlock && (
              <div className="veloras-legal-notary-box">
                <p className="veloras-legal-notary-title">
                  Notary Public Acknowledgment
                </p>
                <p>
                  Jurisdiction of {currentDoc.jurisdiction}. On this _____ day
                  of __________________, 20____, before me personally appeared{' '}
                  <strong>{currentDoc.principalName}</strong>, known to me (or
                  satisfactorily proven) to be the individual described in and
                  who executed the foregoing instrument, and acknowledged that
                  they executed the same as their free act and deed.
                </p>
                <div className="veloras-legal-notary-lines">
                  <div>
                    <div className="veloras-legal-sig-line" />
                    <span>Notary Public Signature</span>
                  </div>
                  <div>
                    <div className="veloras-legal-sig-line" />
                    <span>Commission Expiration &amp; Official Seal</span>
                  </div>
                </div>
              </div>
            )}

            <p className="veloras-legal-disclaimer">
              Prepared for transaction coordination through Aurelian Private
              Estates Advisory. Parties are advised to have independent legal
              counsel review jurisdiction-specific execution and notarization
              requirements prior to closing.
            </p>
          </div>
        </article>

        {/* Interactive E-Signature Execution Panel (client only, when pending) */}
        {canSign && currentDoc.status === 'sent' && onSign && (
          <form
            className="veloras-esign-panel no-print"
            onSubmit={handleExecuteSignature}
          >
            <div className="veloras-esign-panel-head">
              <div>
                <h3>
                  <FileSignature size={17} />
                  <span>Execute Document Electronically</span>
                </h3>
                <p>
                  Review all clauses above, then draw or type your signature to
                  bind this instrument and notify your Aurelian advisor
                  immediately.
                </p>
              </div>
              <div
                className="veloras-esign-mode-toggle"
                role="tablist"
                aria-label="Signature input method"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={signatureMode === 'drawn'}
                  className={signatureMode === 'drawn' ? 'is-active' : ''}
                  onClick={() => setSignatureMode('drawn')}
                >
                  <PenTool size={13} />
                  <span>Draw</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={signatureMode === 'typed'}
                  className={signatureMode === 'typed' ? 'is-active' : ''}
                  onClick={() => setSignatureMode('typed')}
                >
                  <Type size={13} />
                  <span>Type</span>
                </button>
              </div>
            </div>

            <div className="veloras-esign-fields">
              <div className="single-field-wrapper">
                <label htmlFor="veloras-esign-name">Full Legal Name *</label>
                <input
                  id="veloras-esign-name"
                  type="text"
                  required
                  maxLength={140}
                  className="form-field w-input"
                  placeholder="Enter your full legal name"
                  value={signerName}
                  onChange={(e) => {
                    setSignerName(e.target.value);
                    if (!typedSignature) setTypedSignature(e.target.value);
                  }}
                />
              </div>

              {signatureMode === 'drawn' ? (
                <div className="veloras-esign-pad-wrap">
                  <div className="veloras-esign-pad-label">
                    <span>Draw your signature below (mouse or touch)</span>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={handleClearCanvas}
                    >
                      <Eraser size={12} />
                      <span>Clear Pad</span>
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={160}
                    className="veloras-esign-canvas"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                  />
                </div>
              ) : (
                <div className="single-field-wrapper">
                  <label htmlFor="veloras-esign-typed">
                    Typed Electronic Signature
                  </label>
                  <input
                    id="veloras-esign-typed"
                    type="text"
                    maxLength={120}
                    className="form-field w-input"
                    placeholder="Type signature text"
                    value={typedSignature}
                    onChange={(e) => setTypedSignature(e.target.value)}
                  />
                  <div className="veloras-esign-typed-preview">
                    {typedSignature.trim() || signerName.trim() || 'Your Signature'}
                  </div>
                </div>
              )}

              <label className="veloras-esign-consent">
                <input
                  type="checkbox"
                  checked={agreedConsent}
                  onChange={(e) => setAgreedConsent(e.target.checked)}
                />
                <span>
                  I confirm that I have read &ldquo;{currentDoc.title}&rdquo; (
                  {currentDoc.docNumber}) in full and agree that my electronic
                  signature has the same legal validity as a handwritten
                  signature under the ESIGN Act, UETA, and UK Electronic
                  Communications Act.
                </span>
              </label>
            </div>

            {errorMsg && (
              <p className="veloras-portal-error" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="veloras-esign-actions">
              <button
                type="button"
                className="veloras-portal-outline-btn"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="veloras-portal-primary-btn"
                disabled={submitting}
              >
                <FileSignature size={15} />
                <span>
                  {submitting ? 'Executing...' : 'Execute & Sign Document'}
                </span>
              </button>
            </div>
          </form>
        )}

        {successMsg && (
          <div className="veloras-esign-success no-print" role="status">
            <CheckCircle2 size={17} />
            <span>{successMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
}
