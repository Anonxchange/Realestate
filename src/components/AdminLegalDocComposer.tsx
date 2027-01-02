import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  FileCheck2,
  FilePlus2,
  FileText,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  LEGAL_DOCUMENT_TEMPLATES,
  createDocumentFromTemplate,
  getLegalDocumentTemplate,
  type AttachedLegalDocument,
  type LegalDocumentTypeId,
} from '../data/legalDocumentTemplates';
import { BrandLogo } from './BrandLogo';

interface AdminLegalDocComposerProps {
  documents: AttachedLegalDocument[];
  onChange: React.Dispatch<React.SetStateAction<AttachedLegalDocument[]>>;
  recipientName: string;
  recipientEmail: string;
  propertyTitle: string;
  advisorName: string;
  onUseLegalEmailCopy?: (doc: AttachedLegalDocument) => void;
}

export function AdminLegalDocComposer({
  documents,
  onChange,
  recipientName,
  recipientEmail,
  propertyTitle,
  advisorName,
  onUseLegalEmailCopy,
}: AdminLegalDocComposerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<AttachedLegalDocument | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!previewDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewDoc]);

  function handleAddDocument(typeId: LegalDocumentTypeId) {
    const newDoc = createDocumentFromTemplate(typeId, {
      principalName: recipientName,
      principalEmail: recipientEmail,
      propertyReference: propertyTitle,
      agentOrCounterparty:
        typeId === 'poa' ? '' : advisorName || 'Aurelian Private Advisory Desk',
    });
    onChange((prev) => [...prev, newDoc]);
    setExpandedId(newDoc.id);
  }

  function handleUpdateDoc(
    id: string,
    patch: Partial<AttachedLegalDocument>
  ) {
    onChange((prev) =>
      prev.map((doc) => (doc.id === id ? { ...doc, ...patch } : doc))
    );
  }

  function handleRegenerateBody(doc: AttachedLegalDocument) {
    const tpl = getLegalDocumentTemplate(doc.typeId);
    const rebuilt = tpl.buildBody({
      principalName: doc.principalName || recipientName,
      principalEmail: doc.principalEmail || recipientEmail,
      agentOrCounterparty: doc.agentOrCounterparty,
      propertyReference: doc.propertyReference || propertyTitle,
      jurisdiction: doc.jurisdiction || tpl.defaultJurisdiction,
      effectiveDate: doc.effectiveDate,
      expirationDate: doc.expirationDate,
      monetaryTerms: doc.monetaryTerms,
    });
    handleUpdateDoc(doc.id, { body: rebuilt });
  }

  function handleSyncFromEmail(doc: AttachedLegalDocument) {
    const tpl = getLegalDocumentTemplate(doc.typeId);
    const nextPrincipal = recipientName.trim() || doc.principalName;
    const nextEmail = recipientEmail.trim() || doc.principalEmail;
    const nextProperty = propertyTitle.trim() || doc.propertyReference;
    const rebuilt = tpl.buildBody({
      principalName: nextPrincipal,
      principalEmail: nextEmail,
      agentOrCounterparty: doc.agentOrCounterparty,
      propertyReference: nextProperty,
      jurisdiction: doc.jurisdiction || tpl.defaultJurisdiction,
      effectiveDate: doc.effectiveDate,
      expirationDate: doc.expirationDate,
      monetaryTerms: doc.monetaryTerms,
    });
    handleUpdateDoc(doc.id, {
      principalName: nextPrincipal,
      principalEmail: nextEmail,
      propertyReference: nextProperty,
      body: rebuilt,
    });
  }

  function handleRemoveDoc(id: string) {
    onChange((prev) => prev.filter((d) => d.id !== id));
    if (expandedId === id) setExpandedId(null);
    if (previewDoc?.id === id) setPreviewDoc(null);
  }

  function handleCopyDocumentText(doc: AttachedLegalDocument) {
    const fullText = [
      `AURELIAN PRIVATE ESTATES ADVISORY`,
      `${doc.title}`,
      `Document Ref: ${doc.docNumber} | Jurisdiction: ${doc.jurisdiction}`,
      `Effective Date: ${doc.effectiveDate}${doc.expirationDate ? ` | Expiration: ${doc.expirationDate}` : ''}`,
      '',
      doc.body,
    ].join('\n');
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(fullText);
      setCopiedId(doc.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  }

  return (
    <div className="veloras-legal-composer-box">
      <div className="veloras-legal-composer-head">
        <div>
          <p className="veloras-legal-composer-kicker">
            <FileCheck2 size={14} />
            <span>Editable Legal Document Package (Attached to Main Email)</span>
          </p>
          <p className="veloras-legal-composer-sub">
            Add a Power of Attorney (POA), Off-Market NDA, Letter of Intent, Buyer
            Mandate, POF/KYC Attestation, or Escrow Authorization. Edit any clause
            right here — attached files are delivered automatically alongside your
            email.
          </p>
        </div>
        {documents.length > 0 && (
          <span className="veloras-legal-count-badge">
            {documents.length} {documents.length === 1 ? 'Document' : 'Documents'}{' '}
            Attached
          </span>
        )}
      </div>

      {/* Quick-Add Legal Document Template Pills */}
      <div
        className="veloras-legal-template-pills"
        aria-label="Add legal document template"
      >
        {LEGAL_DOCUMENT_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            className="veloras-legal-add-pill"
            onClick={() => handleAddDocument(tpl.id)}
          >
            <FilePlus2 size={13} />
            <span>+ {tpl.shortLabel}</span>
          </button>
        ))}
      </div>

      {/* Attached & Editable Documents List */}
      {documents.length > 0 && (
        <div className="veloras-legal-doc-stack">
          {documents.map((doc) => {
            const isExpanded = expandedId === doc.id;
            const tplMeta = getLegalDocumentTemplate(doc.typeId);
            return (
              <div
                key={doc.id}
                className={`veloras-legal-doc-card${
                  isExpanded ? ' is-expanded' : ''
                }`}
              >
                <div className="veloras-legal-doc-card-head">
                  <button
                    type="button"
                    className="veloras-legal-doc-toggle"
                    onClick={() =>
                      setExpandedId((prev) => (prev === doc.id ? null : doc.id))
                    }
                    aria-expanded={isExpanded}
                  >
                    <FileText size={16} className="veloras-legal-doc-icon" />
                    <div className="veloras-legal-doc-summary">
                      <strong>{doc.title}</strong>
                      <span>
                        {doc.docNumber} · {tplMeta.shortLabel} ·{' '}
                        {doc.principalName || recipientName || 'Principal TBD'}
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp size={16} />
                    ) : (
                      <ChevronDown size={16} />
                    )}
                  </button>

                  <div className="veloras-legal-doc-head-actions">
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => setPreviewDoc(doc)}
                      title="Preview formal document and print PDF"
                    >
                      <Printer size={13} />
                      <span>Preview / PDF</span>
                    </button>
                    <button
                      type="button"
                      className="veloras-portal-danger-btn sm"
                      onClick={() => handleRemoveDoc(doc.id)}
                      aria-label={`Remove ${doc.title}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="veloras-legal-doc-editor">
                    <div className="veloras-legal-editor-toolbar">
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => handleSyncFromEmail(doc)}
                      >
                        <RotateCcw size={12} />
                        <span>Sync Client &amp; Property from Email</span>
                      </button>
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => handleRegenerateBody(doc)}
                      >
                        <RotateCcw size={12} />
                        <span>Rebuild Clauses from Fields</span>
                      </button>
                      {onUseLegalEmailCopy && (
                        <button
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          onClick={() => onUseLegalEmailCopy(doc)}
                        >
                          <FileCheck2 size={12} />
                          <span>Fill Cover Email Copy</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => handleCopyDocumentText(doc)}
                      >
                        <Copy size={12} />
                        <span>
                          {copiedId === doc.id ? 'Copied!' : 'Copy Text'}
                        </span>
                      </button>
                    </div>

                    <div className="veloras-legal-editor-grid">
                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-title-${doc.id}`}>
                          Document Title *
                        </label>
                        <input
                          id={`doc-title-${doc.id}`}
                          type="text"
                          className="form-field w-input"
                          maxLength={180}
                          value={doc.title}
                          onChange={(e) =>
                            handleUpdateDoc(doc.id, { title: e.target.value })
                          }
                        />
                      </div>

                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-num-${doc.id}`}>
                          Document Reference #
                        </label>
                        <input
                          id={`doc-num-${doc.id}`}
                          type="text"
                          className="form-field w-input"
                          maxLength={60}
                          value={doc.docNumber}
                          onChange={(e) =>
                            handleUpdateDoc(doc.id, {
                              docNumber: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-principal-${doc.id}`}>
                          Principal / Client Legal Name
                        </label>
                        <input
                          id={`doc-principal-${doc.id}`}
                          type="text"
                          className="form-field w-input"
                          placeholder="e.g. Alexander Sterling"
                          maxLength={140}
                          value={doc.principalName}
                          onChange={(e) =>
                            handleUpdateDoc(doc.id, {
                              principalName: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-agent-${doc.id}`}>
                          {doc.typeId === 'poa'
                            ? 'Attorney-in-Fact / Appointed Agent'
                            : doc.typeId === 'escrow_instructions'
                              ? 'Escrow Holder / Solicitor'
                              : 'Advisor / Counterparty Representative'}
                        </label>
                        <input
                          id={`doc-agent-${doc.id}`}
                          type="text"
                          className="form-field w-input"
                          placeholder={
                            doc.typeId === 'poa'
                              ? 'Full Legal Name or Representing Law Firm'
                              : 'Aurelian Private Advisory Desk'
                          }
                          maxLength={160}
                          value={doc.agentOrCounterparty}
                          onChange={(e) =>
                            handleUpdateDoc(doc.id, {
                              agentOrCounterparty: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-prop-${doc.id}`}>
                          Subject Property / Estate Reference
                        </label>
                        <input
                          id={`doc-prop-${doc.id}`}
                          type="text"
                          className="form-field w-input"
                          placeholder="Villa in Bel Air, Los Angeles"
                          maxLength={180}
                          value={doc.propertyReference}
                          onChange={(e) =>
                            handleUpdateDoc(doc.id, {
                              propertyReference: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-money-${doc.id}`}>
                          Transaction Value / Deposit Terms
                        </label>
                        <input
                          id={`doc-money-${doc.id}`}
                          type="text"
                          className="form-field w-input"
                          placeholder="$12,500,000 USD / £8,200,000 GBP"
                          maxLength={100}
                          value={doc.monetaryTerms}
                          onChange={(e) =>
                            handleUpdateDoc(doc.id, {
                              monetaryTerms: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-jur-${doc.id}`}>
                          Governing Jurisdiction
                        </label>
                        <input
                          id={`doc-jur-${doc.id}`}
                          type="text"
                          className="form-field w-input"
                          maxLength={140}
                          value={doc.jurisdiction}
                          onChange={(e) =>
                            handleUpdateDoc(doc.id, {
                              jurisdiction: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="veloras-legal-date-pair">
                        <div className="single-field-wrapper">
                          <label htmlFor={`doc-eff-${doc.id}`}>
                            Effective Date
                          </label>
                          <input
                            id={`doc-eff-${doc.id}`}
                            type="date"
                            className="form-field w-input"
                            value={doc.effectiveDate}
                            onChange={(e) =>
                              handleUpdateDoc(doc.id, {
                                effectiveDate: e.target.value,
                              })
                            }
                          />
                        </div>
                        <div className="single-field-wrapper">
                          <label htmlFor={`doc-exp-${doc.id}`}>
                            Expiration Date
                          </label>
                          <input
                            id={`doc-exp-${doc.id}`}
                            type="date"
                            className="form-field w-input"
                            value={doc.expirationDate}
                            onChange={(e) =>
                              handleUpdateDoc(doc.id, {
                                expirationDate: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="single-field-wrapper full">
                        <label htmlFor={`doc-body-${doc.id}`}>
                          Full Editable Document Clauses &amp; Legal Text *
                        </label>
                        <textarea
                          id={`doc-body-${doc.id}`}
                          rows={11}
                          maxLength={12000}
                          className="form-field message w-input veloras-legal-textarea"
                          value={doc.body}
                          onChange={(e) =>
                            handleUpdateDoc(doc.id, { body: e.target.value })
                          }
                        />
                      </div>

                      <div className="single-field-wrapper full">
                        <div className="veloras-legal-checkboxes">
                          <label className="veloras-email-cta-checkbox">
                            <input
                              type="checkbox"
                              checked={doc.includeWitnessBlock}
                              onChange={(e) =>
                                handleUpdateDoc(doc.id, {
                                  includeWitnessBlock: e.target.checked,
                                })
                              }
                            />
                            <span>Include Witness Signature Block</span>
                          </label>
                          <label className="veloras-email-cta-checkbox">
                            <input
                              type="checkbox"
                              checked={doc.includeNotaryBlock}
                              onChange={(e) =>
                                handleUpdateDoc(doc.id, {
                                  includeNotaryBlock: e.target.checked,
                                })
                              }
                            />
                            <span>Include Notary Public Acknowledgment Block</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Printable Formal Legal Document Preview Modal */}
      {previewDoc && (
        <div
          className="veloras-receipt-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Document preview: ${previewDoc.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewDoc(null);
          }}
        >
          <div className="veloras-receipt-modal-shell">
            <div className="veloras-receipt-toolbar no-print">
              <div className="veloras-receipt-toolbar-left">
                <ShieldCheck size={18} />
                <span>
                  Aurelian Legal Instrument · {previewDoc.docNumber}
                </span>
              </div>
              <div className="veloras-receipt-toolbar-actions">
                <button
                  type="button"
                  className="veloras-portal-primary-btn sm"
                  onClick={() => window.print()}
                >
                  <Printer size={14} />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  className="veloras-receipt-close-btn"
                  aria-label="Close document preview"
                  onClick={() => setPreviewDoc(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <article
              className="veloras-receipt-sheet veloras-legal-print-sheet"
              id="veloras-printable-receipt"
            >
              <header className="veloras-receipt-letterhead">
                <div>
                  <BrandLogo variant="nav" />
                  <p
                    className="veloras-receipt-brand-sub"
                    style={{ marginTop: 8 }}
                  >
                    Private Real Estate Advisory &amp; Transaction Desk · US · UK
                    · Canada
                  </p>
                </div>
                <div className="veloras-receipt-number-block">
                  <span className="veloras-receipt-number-label">
                    DOCUMENT REF.
                  </span>
                  <strong className="veloras-receipt-number-val">
                    {previewDoc.docNumber}
                  </strong>
                  <span className="veloras-receipt-status-pill is-issued">
                    Draft for Execution
                  </span>
                </div>
              </header>

              <div className="veloras-receipt-body">
                <div className="veloras-legal-doc-banner">
                  <h1>{previewDoc.title}</h1>
                  {previewDoc.subtitle && <p>{previewDoc.subtitle}</p>}
                </div>

                <div className="veloras-legal-meta-grid">
                  <div>
                    <span>Principal / Client</span>
                    <strong>
                      {previewDoc.principalName ||
                        recipientName ||
                        '[Principal Full Legal Name]'}
                    </strong>
                  </div>
                  <div>
                    <span>
                      {previewDoc.typeId === 'poa'
                        ? 'Attorney-in-Fact / Agent'
                        : 'Representing Advisor / Party'}
                    </span>
                    <strong>
                      {previewDoc.agentOrCounterparty ||
                        'Aurelian Private Advisory Desk'}
                    </strong>
                  </div>
                  <div>
                    <span>Subject Property</span>
                    <strong>
                      {previewDoc.propertyReference ||
                        propertyTitle ||
                        '[Property Address]'}
                    </strong>
                  </div>
                  <div>
                    <span>Governing Jurisdiction</span>
                    <strong>{previewDoc.jurisdiction}</strong>
                  </div>
                  <div>
                    <span>Effective Date</span>
                    <strong>{previewDoc.effectiveDate || 'Upon Execution'}</strong>
                  </div>
                  {previewDoc.expirationDate && (
                    <div>
                      <span>Expiration Date</span>
                      <strong>{previewDoc.expirationDate}</strong>
                    </div>
                  )}
                  {previewDoc.monetaryTerms && (
                    <div>
                      <span>Financial Terms</span>
                      <strong>{previewDoc.monetaryTerms}</strong>
                    </div>
                  )}
                </div>

                <div className="veloras-legal-print-body">
                  {previewDoc.body
                    .split(/\n{2,}/)
                    .filter(Boolean)
                    .map((para, idx) => (
                      <p key={idx}>
                        {para.split('\n').map((line, lIdx, arr) => (
                          <React.Fragment key={lIdx}>
                            {line}
                            {lIdx < arr.length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </p>
                    ))}
                </div>

                <div className="veloras-legal-sig-grid">
                  <div className="veloras-legal-sig-box">
                    <div className="veloras-legal-sig-line" />
                    <strong>
                      {previewDoc.principalName ||
                        recipientName ||
                        'Principal / Client Signature'}
                    </strong>
                    <span>Principal Signature &amp; Date</span>
                  </div>
                  <div className="veloras-legal-sig-box">
                    <div className="veloras-legal-sig-line" />
                    <strong>
                      {previewDoc.agentOrCounterparty ||
                        'Attorney-in-Fact / Authorized Representative'}
                    </strong>
                    <span>Accepted &amp; Acknowledged Signature &amp; Date</span>
                  </div>
                </div>

                {previewDoc.includeWitnessBlock && (
                  <div className="veloras-legal-sig-grid is-witness">
                    <div className="veloras-legal-sig-box">
                      <div className="veloras-legal-sig-line" />
                      <strong>Witness 1 — Signature &amp; Printed Name</strong>
                      <span>Date &amp; Residence</span>
                    </div>
                    <div className="veloras-legal-sig-box">
                      <div className="veloras-legal-sig-line" />
                      <strong>Witness 2 — Signature &amp; Printed Name</strong>
                      <span>Date &amp; Residence</span>
                    </div>
                  </div>
                )}

                {previewDoc.includeNotaryBlock && (
                  <div className="veloras-legal-notary-box">
                    <p className="veloras-legal-notary-title">
                      NOTARY PUBLIC ACKNOWLEDGMENT
                    </p>
                    <p>
                      Jurisdiction of {previewDoc.jurisdiction}. On this _____ day
                      of __________________, 20____, before me personally appeared{' '}
                      <strong>
                        {previewDoc.principalName ||
                          recipientName ||
                          '___________________________'}
                      </strong>
                      , known to me (or satisfactorily proven) to be the individual
                      described in and who executed the foregoing instrument, and
                      acknowledged that they executed the same as their free act
                      and deed.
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
                  requirements prior to signing.
                </p>
              </div>
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
