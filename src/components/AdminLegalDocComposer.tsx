import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Ban,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  FileCheck2,
  FileSignature,
  FileText,
  FolderUp,
  Landmark,
  Mail,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  useFirebase,
  type SentLegalDocumentRecord,
} from '../context/FirebaseContext';
import {
  LEGAL_DOCUMENT_TEMPLATES,
  THIRD_PARTY_DOCUMENT_REQUESTS,
  createDocumentFromTemplate,
  getLegalDocumentTemplate,
  type AttachedLegalDocument,
  type LegalDocumentTypeId,
  type LegalLetterheadMode,
  type ThirdPartyDocumentRequestDef,
} from '../data/legalDocumentTemplates';
import {
  LegalDocumentLetterhead,
  getLegalDocumentDisclaimer,
} from './LegalDocumentLetterhead';
import { LegalDocumentSignModal } from './LegalDocumentSignModal';

const LETTERHEAD_MODE_OPTIONS: readonly {
  id: 'brokerage' | 'neutral';
  label: string;
}[] = [
  {
    id: 'brokerage',
    label: 'Aurelian Brokerage Letterhead',
  },
  {
    id: 'neutral',
    label: 'Unbranded Draft (No Logo)',
  },
];

type DocWorkbenchTab = 'details' | 'clauses' | 'preview';

interface AdminLegalDocComposerProps {
  documents: AttachedLegalDocument[];
  onChange: React.Dispatch<React.SetStateAction<AttachedLegalDocument[]>>;
  selectedDocId?: string | null;
  onSelectDocId?: (id: string | null) => void;
  recipientName: string;
  recipientEmail: string;
  propertyTitle: string;
  advisorName: string;
  onUseLegalEmailCopy?: (doc: AttachedLegalDocument) => void;
  onProceedToEmail?: () => void;
}

function LegalLetterheadSheet({
  doc,
  recipientName,
  propertyTitle,
  printableId,
}: {
  doc: AttachedLegalDocument;
  recipientName: string;
  propertyTitle: string;
  printableId?: string;
}) {
  return (
    <article
      className="veloras-receipt-sheet veloras-legal-print-sheet"
      id={printableId}
    >
      <LegalDocumentLetterhead
        letterheadMode={doc.letterheadMode}
        issuerName={doc.issuerName}
        issuerSubtitle={doc.issuerSubtitle}
        issuerLicense={doc.issuerLicense}
        issuerLogoUrl={doc.issuerLogoUrl}
        docNumber={doc.docNumber}
        statusLabel="Draft for Execution"
        statusTone="draft"
      />

      <div className="veloras-receipt-body">
        <div className="veloras-legal-doc-banner">
          <h2>{doc.title}</h2>
          {doc.subtitle && <p>{doc.subtitle}</p>}
        </div>

        <div className="veloras-legal-meta-grid">
          <div>
            <span>Principal / Client</span>
            <strong>
              {doc.principalName ||
                recipientName ||
                '[Principal Full Legal Name]'}
            </strong>
          </div>
          <div>
            <span>
              {doc.typeId === 'poa'
                ? 'Attorney-in-Fact / Agent'
                : 'Representing Advisor / Party'}
            </span>
            <strong>
              {doc.agentOrCounterparty ||
                (doc.letterheadMode === 'brokerage'
                  ? 'Aurelian Private Advisory Desk'
                  : '[Independent Counsel / Attorney-in-Fact]')}
            </strong>
          </div>
          <div>
            <span>Subject Property</span>
            <strong>
              {doc.propertyReference || propertyTitle || '[Property Address]'}
            </strong>
          </div>
          <div>
            <span>Governing Jurisdiction</span>
            <strong>{doc.jurisdiction}</strong>
          </div>
          <div>
            <span>Effective Date</span>
            <strong>{doc.effectiveDate || 'Upon Execution'}</strong>
          </div>
          {doc.expirationDate && (
            <div>
              <span>Expiration Date</span>
              <strong>{doc.expirationDate}</strong>
            </div>
          )}
          {doc.monetaryTerms && (
            <div>
              <span>Financial Terms</span>
              <strong>{doc.monetaryTerms}</strong>
            </div>
          )}
        </div>

        <div className="veloras-legal-print-body">
          {doc.body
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

        <div className="veloras-legal-sig-grid">
          <div className="veloras-legal-sig-box">
            <span>Principal / Client</span>
            <div className="veloras-legal-sig-line" />
            <strong>
              {doc.principalName ||
                recipientName ||
                'Principal / Client Signature'}
            </strong>
            <span>Signature &amp; Date</span>
          </div>
          <div className="veloras-legal-sig-box">
            <span>Authorized Signatory</span>
            <div className="veloras-legal-sig-line" />
            <strong>
              {doc.agentOrCounterparty ||
                'Attorney-in-Fact / Authorized Representative'}
            </strong>
            <span>Accepted &amp; Acknowledged · Date</span>
          </div>
        </div>

        {doc.includeWitnessBlock && (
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

        {doc.includeNotaryBlock && (
          <div className="veloras-legal-notary-box">
            <p className="veloras-legal-notary-title">
              Notary Public Acknowledgment
            </p>
            <p>
              Jurisdiction of {doc.jurisdiction}. On this _____ day of
              __________________, 20____, before me personally appeared{' '}
              <strong>
                {doc.principalName ||
                  recipientName ||
                  '___________________________'}
              </strong>
              , known to me (or satisfactorily proven) to be the individual
              described in and who executed the foregoing instrument, and
              acknowledged that they executed the same as their free act and
              deed.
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
          {getLegalDocumentDisclaimer(doc.letterheadMode)}
        </p>
      </div>
    </article>
  );
}

export function AdminLegalDocComposer({
  documents,
  onChange,
  selectedDocId,
  onSelectDocId,
  recipientName,
  recipientEmail,
  propertyTitle,
  advisorName,
  onUseLegalEmailCopy,
  onProceedToEmail,
}: AdminLegalDocComposerProps) {
  const {
    allAdminClients,
    allAdminLegalDocuments,
    dispatchLegalDocumentToClient,
    voidAdminLegalDocument,
    sendPortalMessage,
  } = useFirebase();

  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    documents[0]?.id ?? null
  );
  const [editorTab, setEditorTab] = useState<DocWorkbenchTab>('details');
  const [printModalDoc, setPrintModalDoc] =
    useState<AttachedLegalDocument | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [dispatchDrawerOpen, setDispatchDrawerOpen] = useState(false);
  const [dispatchEmail, setDispatchEmail] = useState(recipientEmail);
  const [dispatchNote, setDispatchNote] = useState('');
  const [dispatching, setDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState('');
  const [inspectSentDoc, setInspectSentDoc] =
    useState<SentLegalDocumentRecord | null>(null);

  // Official 3rd-party PDF upload request workflow (Bank, Lawyer, Escrow)
  const [activeThirdPartyReq, setActiveThirdPartyReq] =
    useState<ThirdPartyDocumentRequestDef | null>(null);
  const [reqClientEmail, setReqClientEmail] = useState(recipientEmail);
  const [reqClientName, setReqClientName] = useState(recipientName);
  const [reqMessage, setReqMessage] = useState('');
  const [reqSending, setReqSending] = useState(false);
  const [reqError, setReqError] = useState('');
  const [reqSuccess, setReqSuccess] = useState('');

  useEffect(() => {
    if (recipientEmail && !dispatchEmail) {
      setDispatchEmail(recipientEmail);
    }
  }, [recipientEmail, dispatchEmail]);

  const activeId =
    selectedDocId !== undefined ? selectedDocId : internalSelectedId;

  const setActiveId = (id: string | null) => {
    if (onSelectDocId) {
      onSelectDocId(id);
    } else {
      setInternalSelectedId(id);
    }
  };

  const activeDoc =
    documents.find((d) => d.id === activeId) || documents[0] || null;

  useEffect(() => {
    if (!activeId && documents.length > 0) {
      setActiveId(documents[0].id);
    }
  }, [activeId, documents]);

  useEffect(() => {
    if (!printModalDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPrintModalDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [printModalDoc]);

  function flashNotice(text: string) {
    setStatusNotice(text);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === text ? null : prev));
    }, 2400);
  }

  function handleAddDocument(typeId: LegalDocumentTypeId) {
    const newDoc = createDocumentFromTemplate(typeId, {
      principalName: recipientName,
      principalEmail: recipientEmail,
      propertyReference: propertyTitle,
      agentOrCounterparty:
        typeId === 'poa' ? '' : advisorName || 'Aurelian Private Advisory Desk',
    });
    onChange((prev) => [...prev, newDoc]);
    setActiveId(newDoc.id);
    setEditorTab('details');
    flashNotice(`Added ${newDoc.title} to email package.`);
  }

  function handleUpdateDoc(id: string, patch: Partial<AttachedLegalDocument>) {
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
      issuerName: doc.issuerName,
      issuerLicense: doc.issuerLicense,
    });
    handleUpdateDoc(doc.id, { body: rebuilt });
    flashNotice('Updated clauses from current form fields.');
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
      issuerName: doc.issuerName,
      issuerLicense: doc.issuerLicense,
    });
    handleUpdateDoc(doc.id, {
      principalName: nextPrincipal,
      principalEmail: nextEmail,
      propertyReference: nextProperty,
      body: rebuilt,
    });
    flashNotice('Synced client & property details from Email Studio.');
  }

  function handleRemoveDoc(id: string) {
    const remaining = documents.filter((d) => d.id !== id);
    onChange(remaining);
    if (activeDoc?.id === id) {
      setActiveId(remaining[0]?.id ?? null);
    }
    if (printModalDoc?.id === id) {
      setPrintModalDoc(null);
    }
  }

  function handleCopyDocumentText(doc: AttachedLegalDocument) {
    const headerLine =
      doc.letterheadMode === 'brokerage'
        ? 'AURELIAN PRIVATE ESTATES ADVISORY'
        : doc.issuerName || 'FORMAL LEGAL INSTRUMENT';
    const fullText = [
      headerLine,
      `${doc.title}`,
      `Document Ref: ${doc.docNumber} | Jurisdiction: ${doc.jurisdiction}`,
      `Effective Date: ${doc.effectiveDate}${doc.expirationDate ? ` | Expiration: ${doc.expirationDate}` : ''}`,
      '',
      doc.body,
    ].join('\n');
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(fullText);
      flashNotice('Copied full document text to clipboard.');
    }
  }

  function handleOpenThirdPartyRequest(req: ThirdPartyDocumentRequestDef) {
    setActiveThirdPartyReq(req);
    setReqClientEmail(recipientEmail || reqClientEmail || '');
    setReqClientName(recipientName || reqClientName || '');
    setReqMessage(req.defaultMessage);
    setReqError('');
    setReqSuccess('');
  }

  async function handleSendThirdPartyRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!activeThirdPartyReq) return;
    setReqError('');
    setReqSuccess('');
    const cleanEmail = reqClientEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setReqError('Enter a valid client email address.');
      return;
    }
    setReqSending(true);
    try {
      const matched = allAdminClients.find(
        (c) => c.email.toLowerCase() === cleanEmail
      );
      await sendPortalMessage({
        clientUid: matched?.uid,
        clientEmail: cleanEmail,
        clientName:
          reqClientName.trim() ||
          matched?.displayName ||
          cleanEmail.split('@')[0],
        subject: activeThirdPartyReq.subject,
        body: reqMessage.trim() || activeThirdPartyReq.defaultMessage,
        propertyTitle: propertyTitle.trim() || undefined,
        linkedDocId: `request:${activeThirdPartyReq.id}`,
      });
      setReqSuccess(
        `Request sent to ${cleanEmail}'s Client Portal Inbox. They can now upload the official PDF directly to their Deal Room (${activeThirdPartyReq.dealRoomCategory}).`
      );
    } catch (err) {
      setReqError(
        err instanceof Error ? err.message : 'Unable to send document request.'
      );
    } finally {
      setReqSending(false);
    }
  }

  async function handleDispatchToClientInbox(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDoc) return;
    setDispatchError('');
    const targetEmail = (
      dispatchEmail.trim() ||
      activeDoc.principalEmail ||
      recipientEmail
    )
      .trim()
      .toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      setDispatchError('Enter a valid client email address.');
      return;
    }
    setDispatching(true);
    try {
      await dispatchLegalDocumentToClient({
        docNumber: activeDoc.docNumber,
        typeId: activeDoc.typeId,
        title: activeDoc.title,
        subtitle: activeDoc.subtitle,
        clientEmail: targetEmail,
        principalName:
          activeDoc.principalName ||
          recipientName ||
          targetEmail.split('@')[0],
        agentOrCounterparty:
          activeDoc.agentOrCounterparty ||
          (activeDoc.letterheadMode === 'brokerage'
            ? advisorName || 'Aurelian Private Advisory Desk'
            : activeDoc.issuerName || ''),
        propertyReference: activeDoc.propertyReference || propertyTitle,
        jurisdiction: activeDoc.jurisdiction,
        effectiveDate: activeDoc.effectiveDate,
        expirationDate: activeDoc.expirationDate,
        monetaryTerms: activeDoc.monetaryTerms,
        body: activeDoc.body,
        includeWitnessBlock: activeDoc.includeWitnessBlock,
        includeNotaryBlock: activeDoc.includeNotaryBlock,
        letterheadMode: activeDoc.letterheadMode,
        issuerName: activeDoc.issuerName,
        issuerSubtitle: activeDoc.issuerSubtitle,
        issuerLicense: activeDoc.issuerLicense,
        issuerLogoUrl: activeDoc.issuerLogoUrl,
        notifyMessage: dispatchNote.trim() || undefined,
      });
      setDispatchDrawerOpen(false);
      setDispatchNote('');
      flashNotice(`Dispatched to ${targetEmail}'s Client Inbox for e-signature.`);
    } catch (err) {
      setDispatchError(
        err instanceof Error ? err.message : 'Unable to dispatch document.'
      );
    } finally {
      setDispatching(false);
    }
  }

  return (
    <div className="veloras-docstudio">
      {/* Clean Studio Top Header */}
      <div className="veloras-docstudio-header">
        <div>
          <h2 className="veloras-docstudio-title">
            Power of Attorney &amp; Legal Document Studio
          </h2>
          <p className="veloras-docstudio-sub">
            Prepare editable legal instruments on Aurelian letterhead. Every
            staged document attaches automatically to your outbound email.
            {recipientEmail.trim() && (
              <>
                {' '}
                · Linked recipient:{' '}
                <strong>
                  {recipientName.trim()
                    ? `${recipientName.trim()} (${recipientEmail.trim()})`
                    : recipientEmail.trim()}
                </strong>
              </>
            )}
          </p>
        </div>

        {onProceedToEmail && (
          <button
            type="button"
            className="veloras-portal-primary-btn"
            onClick={onProceedToEmail}
          >
            <Mail size={15} />
            <span>
              {documents.length > 0
                ? `Continue to Email (${documents.length} Attached)`
                : 'Open Email Studio'}
            </span>
            <ArrowRight size={15} />
          </button>
        )}
      </div>

      {/* Two-Pane Professional Workbench */}
      <div className="veloras-docstudio-layout">
        {/* Left Rail: Attached Queue + Template Library */}
        <aside
          className="veloras-docstudio-rail"
          aria-label="Legal document templates and attached drafts"
        >
          {/* Active Package Queue */}
          <div className="veloras-docstudio-rail-section">
            <div className="veloras-docstudio-rail-head">
              <h3>Attached to Email</h3>
              <span className="veloras-docstudio-rail-count">
                {documents.length}
              </span>
            </div>

            {documents.length === 0 ? (
              <p className="veloras-docstudio-rail-empty">
                No documents attached yet. Select any template below to begin.
              </p>
            ) : (
              <div className="veloras-docstudio-queue">
                {documents.map((doc) => {
                  const selected = activeDoc?.id === doc.id;
                  const tplMeta = getLegalDocumentTemplate(doc.typeId);
                  return (
                    <div
                      key={doc.id}
                      className={`veloras-docstudio-queue-item${
                        selected ? ' is-selected' : ''
                      }`}
                    >
                      <button
                        type="button"
                        className="veloras-docstudio-queue-btn"
                        onClick={() => setActiveId(doc.id)}
                      >
                        <FileText size={15} />
                        <div className="veloras-docstudio-queue-copy">
                          <strong>{doc.title}</strong>
                          <span>
                            {doc.docNumber} · {tplMeta.shortLabel}
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="veloras-docstudio-queue-del"
                        onClick={() => handleRemoveDoc(doc.id)}
                        aria-label={`Remove ${doc.title}`}
                        title="Remove from email"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="veloras-docstudio-rail-divider" />

          {/* Clean Structured Template Library */}
          <div className="veloras-docstudio-rail-section">
            <div className="veloras-docstudio-rail-head">
              <h3>Brokerage Templates</h3>
              <span className="veloras-docstudio-rail-count">
                {LEGAL_DOCUMENT_TEMPLATES.length}
              </span>
            </div>
            <div className="veloras-docstudio-tpl-list">
              {LEGAL_DOCUMENT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="veloras-docstudio-tpl-item"
                  onClick={() => {
                    setActiveThirdPartyReq(null);
                    handleAddDocument(tpl.id);
                  }}
                >
                  <div className="veloras-docstudio-tpl-copy">
                    <span
                      className={`veloras-docstudio-tpl-cat is-${tpl.defaultLetterheadMode}`}
                    >
                      {tpl.category}
                    </span>
                    <strong>{tpl.shortLabel}</strong>
                    <span>{tpl.subtitle}</span>
                  </div>
                  <span className="veloras-docstudio-tpl-add" aria-hidden="true">
                    <Plus size={14} />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="veloras-docstudio-rail-divider" />

          {/* Official 3rd-Party PDF Requests (Mortgage Lender, Lawyer, Escrow) */}
          <div className="veloras-docstudio-rail-section">
            <div className="veloras-docstudio-rail-head">
              <h3>Request 3rd-Party PDF</h3>
              <span className="veloras-docstudio-rail-count">
                {THIRD_PARTY_DOCUMENT_REQUESTS.length}
              </span>
            </div>
            <p className="veloras-docstudio-rail-empty" style={{ marginBottom: 8 }}>
              Bank mortgage letters, attorney POAs &amp; escrow instructions must
              be issued by those third parties and uploaded to the Deal Room.
            </p>
            <div className="veloras-docstudio-tpl-list">
              {THIRD_PARTY_DOCUMENT_REQUESTS.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  className={`veloras-docstudio-tpl-item${
                    activeThirdPartyReq?.id === req.id ? ' is-selected-req' : ''
                  }`}
                  onClick={() => handleOpenThirdPartyRequest(req)}
                >
                  <div className="veloras-docstudio-tpl-copy">
                    <span className="veloras-docstudio-tpl-cat is-third_party">
                      {req.issuedBy}
                    </span>
                    <strong>{req.label}</strong>
                    <span>Uploads to: {req.dealRoomCategory}</span>
                  </div>
                  <span className="veloras-docstudio-tpl-add" aria-hidden="true">
                    <FolderUp size={14} />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="veloras-docstudio-rail-divider" />

          {/* Live Sent & Signed E-Signature Ledger */}
          <div className="veloras-docstudio-rail-section">
            <div className="veloras-docstudio-rail-head">
              <h3>Sent for E-Signature</h3>
              <span className="veloras-docstudio-rail-count">
                {allAdminLegalDocuments.length}
              </span>
            </div>
            {allAdminLegalDocuments.length === 0 ? (
              <p className="veloras-docstudio-rail-empty">
                Dispatched POAs &amp; legal instruments appear here with live
                client signature status.
              </p>
            ) : (
              <div className="veloras-docstudio-queue">
                {allAdminLegalDocuments.slice(0, 12).map((sentDoc) => (
                  <div
                    key={sentDoc.id}
                    className="veloras-docstudio-queue-item"
                  >
                    <button
                      type="button"
                      className="veloras-docstudio-queue-btn"
                      onClick={() => setInspectSentDoc(sentDoc)}
                    >
                      {sentDoc.status === 'signed' ? (
                        <CheckCircle2 size={15} style={{ color: '#0f766e' }} />
                      ) : (
                        <FileSignature size={15} />
                      )}
                      <div className="veloras-docstudio-queue-copy">
                        <strong>{sentDoc.title}</strong>
                        <span>
                          {sentDoc.principalName} ·{' '}
                          {sentDoc.status === 'signed'
                            ? 'Signed'
                            : sentDoc.status === 'void'
                              ? 'Void'
                              : 'Pending Sign'}
                        </span>
                      </div>
                    </button>
                    {sentDoc.status === 'sent' && (
                      <button
                        type="button"
                        className="veloras-docstudio-queue-del"
                        title="Void document"
                        aria-label={`Void ${sentDoc.title}`}
                        onClick={() => void voidAdminLegalDocument(sentDoc.id)}
                      >
                        <Ban size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right Main Workbench */}
        <section className="veloras-docstudio-main">
          {activeThirdPartyReq && (
            <form
              className="veloras-thirdparty-req-card"
              onSubmit={(e) => void handleSendThirdPartyRequest(e)}
            >
              <div className="veloras-thirdparty-req-head">
                <div>
                  <span className="veloras-thirdparty-eyebrow">
                    <Landmark size={12} aria-hidden="true" />
                    <span>Official 3rd-Party Document Request → Deal Room</span>
                  </span>
                  <h3>{activeThirdPartyReq.label}</h3>
                  <p>
                    Must be issued directly by{' '}
                    <strong>{activeThirdPartyReq.issuedBy}</strong>. Sending
                    this request puts an upload action card in the client&apos;s
                    Portal Inbox routed directly to{' '}
                    <strong>{activeThirdPartyReq.dealRoomCategory}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  className="veloras-admin-ghost-btn"
                  onClick={() => setActiveThirdPartyReq(null)}
                >
                  <X size={14} />
                  <span>Close</span>
                </button>
              </div>

              <div className="veloras-docstudio-dispatch-grid">
                <div className="single-field-wrapper">
                  <label htmlFor="veloras-3p-email">Client Portal Email *</label>
                  <input
                    id="veloras-3p-email"
                    type="email"
                    list="veloras-legal-clients-list"
                    className="form-field w-input"
                    placeholder="client@familyoffice.com"
                    value={reqClientEmail}
                    onChange={(e) => setReqClientEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="single-field-wrapper">
                  <label htmlFor="veloras-3p-name">Client Name</label>
                  <input
                    id="veloras-3p-name"
                    type="text"
                    className="form-field w-input"
                    placeholder="Private Client"
                    value={reqClientName}
                    onChange={(e) => setReqClientName(e.target.value)}
                  />
                </div>
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="veloras-3p-msg">Request Instructions</label>
                <textarea
                  id="veloras-3p-msg"
                  rows={3}
                  className="form-field w-input"
                  value={reqMessage}
                  onChange={(e) => setReqMessage(e.target.value)}
                />
              </div>

              {reqError && (
                <div className="veloras-auth-error" role="alert">
                  {reqError}
                </div>
              )}
              {reqSuccess && (
                <div className="veloras-esign-success" role="status">
                  <CheckCircle2 size={16} />
                  <span>{reqSuccess}</span>
                </div>
              )}

              <div className="veloras-form-footer-row" style={{ marginTop: 4 }}>
                <button
                  type="submit"
                  className="veloras-portal-primary-btn"
                  disabled={reqSending}
                >
                  <Send size={14} />
                  <span>
                    {reqSending
                      ? 'Sending Request...'
                      : 'Send Official PDF Request to Client Inbox'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {!activeDoc ? (
            <div className="veloras-docstudio-empty">
              <div className="veloras-docstudio-empty-icon">
                <FileCheck2 size={24} />
              </div>
              <h3>Create a Formal Legal Instrument</h3>
              <p>
                Choose a template from the library on the left or start
                immediately with one of our most-used advisory documents. You
                can edit all parties, dates, and clauses, print to PDF, and send
                it right alongside your main email.
              </p>
              <div className="veloras-docstudio-empty-actions">
                <button
                  type="button"
                  className="veloras-portal-primary-btn"
                  onClick={() => handleAddDocument('poa')}
                >
                  <Plus size={15} />
                  <span>New Power of Attorney (POA)</span>
                </button>
                <button
                  type="button"
                  className="veloras-portal-outline-btn"
                  onClick={() => handleAddDocument('nda')}
                >
                  <Plus size={15} />
                  <span>New Off-Market NDA</span>
                </button>
                <button
                  type="button"
                  className="veloras-portal-outline-btn"
                  onClick={() => handleAddDocument('loi')}
                >
                  <Plus size={15} />
                  <span>New Letter of Intent</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="veloras-docstudio-editor-wrap">
              {/* Document Header + Segmented View Tabs */}
              <div className="veloras-docstudio-bar">
                <div className="veloras-docstudio-bar-meta">
                  <h3>{activeDoc.title}</h3>
                  <p>
                    {activeDoc.docNumber} ·{' '}
                    {activeDoc.principalName ||
                      recipientName ||
                      'Principal TBD'}{' '}
                    · {activeDoc.jurisdiction}
                  </p>
                </div>

                <div className="veloras-docstudio-bar-actions">
                  <button
                    type="button"
                    className="veloras-portal-primary-btn sm"
                    onClick={() => {
                      setDispatchEmail(
                        activeDoc.principalEmail || recipientEmail || ''
                      );
                      setDispatchError('');
                      setDispatchDrawerOpen((prev) => !prev);
                    }}
                  >
                    <FileSignature size={13} />
                    <span>Send for E-Sign</span>
                  </button>
                  {onUseLegalEmailCopy && (
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => onUseLegalEmailCopy(activeDoc)}
                    >
                      <Mail size={13} />
                      <span>Attach to Email</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() => setPrintModalDoc(activeDoc)}
                  >
                    <Printer size={13} />
                    <span>Print / PDF</span>
                  </button>
                </div>
              </div>

              {dispatchDrawerOpen && (
                <form
                  className="veloras-docstudio-dispatch-bar"
                  onSubmit={handleDispatchToClientInbox}
                >
                  <div className="veloras-docstudio-dispatch-head">
                    <strong>
                      Dispatch &ldquo;{activeDoc.title}&rdquo; to Client Portal
                      Inbox for E-Signature
                    </strong>
                    <button
                      type="button"
                      className="veloras-docstudio-queue-del"
                      aria-label="Close dispatch panel"
                      onClick={() => setDispatchDrawerOpen(false)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <div className="veloras-docstudio-dispatch-grid">
                    <div className="single-field-wrapper">
                      <label htmlFor="dispatch-client-email">
                        Client Portal Email *
                      </label>
                      <input
                        id="dispatch-client-email"
                        type="email"
                        list="aurelian-registered-clients"
                        required
                        className="form-field w-input"
                        placeholder="client@domain.com"
                        value={dispatchEmail}
                        onChange={(e) => setDispatchEmail(e.target.value)}
                      />
                      <datalist id="aurelian-registered-clients">
                        {allAdminClients.map((c) => (
                          <option
                            key={c.uid}
                            value={c.email}
                            label={c.displayName}
                          />
                        ))}
                      </datalist>
                    </div>
                    <div className="single-field-wrapper">
                      <label htmlFor="dispatch-client-note">
                        Inbox Note (optional)
                      </label>
                      <input
                        id="dispatch-client-note"
                        type="text"
                        maxLength={400}
                        className="form-field w-input"
                        placeholder="e.g. Please review Section 2 and sign prior to Thursday closing."
                        value={dispatchNote}
                        onChange={(e) => setDispatchNote(e.target.value)}
                      />
                    </div>
                    <button
                      type="submit"
                      className="veloras-portal-primary-btn sm"
                      disabled={dispatching}
                    >
                      <Send size={13} />
                      <span>
                        {dispatching ? 'Dispatching...' : 'Dispatch to Inbox'}
                      </span>
                    </button>
                  </div>
                  {dispatchError && (
                    <p className="veloras-portal-error" role="alert">
                      {dispatchError}
                    </p>
                  )}
                </form>
              )}

              {/* Clean Segmented Sub-Tabs for the Active Document */}
              <div className="veloras-docstudio-subbar">
                <div
                  className="veloras-docstudio-subtabs"
                  role="tablist"
                  aria-label="Document editor sections"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={editorTab === 'details'}
                    className={`veloras-docstudio-subtab${
                      editorTab === 'details' ? ' is-active' : ''
                    }`}
                    onClick={() => setEditorTab('details')}
                  >
                    <SlidersHorizontal size={14} />
                    <span>Details &amp; Parties</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={editorTab === 'clauses'}
                    className={`veloras-docstudio-subtab${
                      editorTab === 'clauses' ? ' is-active' : ''
                    }`}
                    onClick={() => setEditorTab('clauses')}
                  >
                    <FileText size={14} />
                    <span>Edit Legal Clauses</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={editorTab === 'preview'}
                    className={`veloras-docstudio-subtab${
                      editorTab === 'preview' ? ' is-active' : ''
                    }`}
                    onClick={() => setEditorTab('preview')}
                  >
                    <Eye size={14} />
                    <span>Letterhead Preview</span>
                  </button>
                </div>

                {statusNotice && (
                  <span className="veloras-docstudio-toast" role="status">
                    <Check size={13} />
                    <span>{statusNotice}</span>
                  </span>
                )}
              </div>

              {/* Sub-tab 1: Details & Parties */}
              {editorTab === 'details' && (
                <div className="veloras-docstudio-pane">
                  {/* Compliant Brokerage vs. Unbranded Coordination Draft Selector */}
                  <div className="veloras-letterhead-picker">
                    <div className="veloras-letterhead-picker-head">
                      <div>
                        <strong>Document Letterhead &amp; Compliance Mode</strong>
                        <p>
                          Use <strong>Aurelian Brokerage Letterhead</strong> for
                          brokerage documents (NDA, LOI, Buyer Mandate, KYC).
                          Use <strong>Unbranded Draft</strong> for legal drafts
                          (like a POA) that the client&apos;s independent lawyer
                          will finalize and notarize.
                        </p>
                      </div>
                    </div>

                    <div
                      className="veloras-letterhead-mode-row"
                      role="radiogroup"
                      aria-label="Document letterhead mode"
                    >
                      {LETTERHEAD_MODE_OPTIONS.map((opt) => {
                        const normalizedMode: LegalLetterheadMode =
                          activeDoc.letterheadMode === 'brokerage'
                            ? 'brokerage'
                            : 'neutral';
                        const isSelected = normalizedMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            className={`veloras-letterhead-mode-btn${
                              isSelected ? ' is-active' : ''
                            }`}
                            onClick={() => {
                              if (opt.id === 'brokerage') {
                                handleUpdateDoc(activeDoc.id, {
                                  letterheadMode: 'brokerage',
                                  issuerName: 'Aurelian Private Estates',
                                  issuerSubtitle:
                                    'Private Real Estate Advisory & Transaction Desk · US · UK · Canada',
                                  issuerLicense: 'Licensed Luxury Brokerage Advisory',
                                  issuerLogoUrl: '',
                                });
                              } else {
                                handleUpdateDoc(activeDoc.id, {
                                  letterheadMode: 'neutral',
                                  issuerName: 'UNBRANDED COORDINATION DRAFT',
                                  issuerSubtitle:
                                    'For Independent Legal Counsel Review & Statutory Notarization Only',
                                  issuerLicense:
                                    'Not Legal Advice · No Brokerage Endorsement',
                                  issuerLogoUrl: '',
                                });
                              }
                            }}
                          >
                            {opt.id === 'brokerage' ? (
                              <Building2 size={13} />
                            ) : (
                              <Scale size={13} />
                            )}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="veloras-legal-editor-grid">
                    <div className="single-field-wrapper">
                      <label htmlFor={`doc-title-${activeDoc.id}`}>
                        Document Title *
                      </label>
                      <input
                        id={`doc-title-${activeDoc.id}`}
                        type="text"
                        className="form-field w-input"
                        maxLength={180}
                        value={activeDoc.title}
                        onChange={(e) =>
                          handleUpdateDoc(activeDoc.id, {
                            title: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="single-field-wrapper">
                      <label htmlFor={`doc-num-${activeDoc.id}`}>
                        Document Reference #
                      </label>
                      <input
                        id={`doc-num-${activeDoc.id}`}
                        type="text"
                        className="form-field w-input"
                        maxLength={60}
                        value={activeDoc.docNumber}
                        onChange={(e) =>
                          handleUpdateDoc(activeDoc.id, {
                            docNumber: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="single-field-wrapper">
                      <label htmlFor={`doc-principal-${activeDoc.id}`}>
                        Principal / Client Legal Name
                      </label>
                      <input
                        id={`doc-principal-${activeDoc.id}`}
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Alexander Sterling"
                        maxLength={140}
                        value={activeDoc.principalName}
                        onChange={(e) =>
                          handleUpdateDoc(activeDoc.id, {
                            principalName: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="single-field-wrapper">
                      <label htmlFor={`doc-agent-${activeDoc.id}`}>
                        {activeDoc.typeId === 'poa'
                          ? 'Attorney-in-Fact / Appointed Agent'
                          : 'Advisor / Counterparty Representative'}
                      </label>
                      <input
                        id={`doc-agent-${activeDoc.id}`}
                        type="text"
                        className="form-field w-input"
                        placeholder={
                          activeDoc.typeId === 'poa'
                            ? 'Full Legal Name or Representing Law Firm'
                            : 'Aurelian Private Advisory Desk'
                        }
                        maxLength={160}
                        value={activeDoc.agentOrCounterparty}
                        onChange={(e) =>
                          handleUpdateDoc(activeDoc.id, {
                            agentOrCounterparty: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="single-field-wrapper">
                      <label htmlFor={`doc-prop-${activeDoc.id}`}>
                        Subject Property / Estate Reference
                      </label>
                      <input
                        id={`doc-prop-${activeDoc.id}`}
                        type="text"
                        className="form-field w-input"
                        placeholder="Villa in Bel Air, Los Angeles"
                        maxLength={180}
                        value={activeDoc.propertyReference}
                        onChange={(e) =>
                          handleUpdateDoc(activeDoc.id, {
                            propertyReference: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="single-field-wrapper">
                      <label htmlFor={`doc-money-${activeDoc.id}`}>
                        Transaction Value / Deposit Terms
                      </label>
                      <input
                        id={`doc-money-${activeDoc.id}`}
                        type="text"
                        className="form-field w-input"
                        placeholder="$12,500,000 USD / £8,200,000 GBP"
                        maxLength={100}
                        value={activeDoc.monetaryTerms}
                        onChange={(e) =>
                          handleUpdateDoc(activeDoc.id, {
                            monetaryTerms: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="single-field-wrapper">
                      <label htmlFor={`doc-jur-${activeDoc.id}`}>
                        Governing Jurisdiction
                      </label>
                      <input
                        id={`doc-jur-${activeDoc.id}`}
                        type="text"
                        className="form-field w-input"
                        maxLength={140}
                        value={activeDoc.jurisdiction}
                        onChange={(e) =>
                          handleUpdateDoc(activeDoc.id, {
                            jurisdiction: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="veloras-legal-date-pair">
                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-eff-${activeDoc.id}`}>
                          Effective Date
                        </label>
                        <input
                          id={`doc-eff-${activeDoc.id}`}
                          type="date"
                          className="form-field w-input"
                          value={activeDoc.effectiveDate}
                          onChange={(e) =>
                            handleUpdateDoc(activeDoc.id, {
                              effectiveDate: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="single-field-wrapper">
                        <label htmlFor={`doc-exp-${activeDoc.id}`}>
                          Expiration Date
                        </label>
                        <input
                          id={`doc-exp-${activeDoc.id}`}
                          type="date"
                          className="form-field w-input"
                          value={activeDoc.expirationDate}
                          onChange={(e) =>
                            handleUpdateDoc(activeDoc.id, {
                              expirationDate: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="single-field-wrapper full">
                      <div className="veloras-legal-checkboxes">
                        <label className="veloras-email-cta-checkbox">
                          <input
                            type="checkbox"
                            checked={activeDoc.includeWitnessBlock}
                            onChange={(e) =>
                              handleUpdateDoc(activeDoc.id, {
                                includeWitnessBlock: e.target.checked,
                              })
                            }
                          />
                          <span>Include Witness Signature Block</span>
                        </label>
                        <label className="veloras-email-cta-checkbox">
                          <input
                            type="checkbox"
                            checked={activeDoc.includeNotaryBlock}
                            onChange={(e) =>
                              handleUpdateDoc(activeDoc.id, {
                                includeNotaryBlock: e.target.checked,
                              })
                            }
                          />
                          <span>Include Notary Public Acknowledgment Block</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="veloras-docstudio-pane-foot">
                    <div className="veloras-docstudio-pane-foot-left">
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => handleSyncFromEmail(activeDoc)}
                      >
                        <RotateCcw size={13} />
                        <span>Sync from Email Draft</span>
                      </button>
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => handleRegenerateBody(activeDoc)}
                      >
                        <RotateCcw size={13} />
                        <span>Apply Fields to Clauses</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => setEditorTab('clauses')}
                    >
                      <span>Edit Legal Clauses</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              )}

              {/* Sub-tab 2: Full Editable Clauses */}
              {editorTab === 'clauses' && (
                <div className="veloras-docstudio-pane">
                  <div className="veloras-docstudio-clause-head">
                    <label htmlFor={`doc-body-${activeDoc.id}`}>
                      Full Editable Legal Clauses &amp; Terms
                    </label>
                    <div className="veloras-docstudio-clause-tools">
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => handleRegenerateBody(activeDoc)}
                      >
                        <RotateCcw size={12} />
                        <span>Rebuild from Fields</span>
                      </button>
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => handleCopyDocumentText(activeDoc)}
                      >
                        <Copy size={12} />
                        <span>Copy Text</span>
                      </button>
                    </div>
                  </div>

                  <textarea
                    id={`doc-body-${activeDoc.id}`}
                    rows={17}
                    maxLength={12000}
                    className="form-field message w-input veloras-legal-textarea"
                    value={activeDoc.body}
                    onChange={(e) =>
                      handleUpdateDoc(activeDoc.id, { body: e.target.value })
                    }
                  />

                  <div className="veloras-docstudio-pane-foot">
                    <span className="veloras-docstudio-charcount">
                      {activeDoc.body.length.toLocaleString()} / 12,000
                      characters
                    </span>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => setEditorTab('preview')}
                    >
                      <Eye size={13} />
                      <span>Preview Formal Letterhead</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Sub-tab 3: Inline Formal Letterhead Preview */}
              {editorTab === 'preview' && (
                <div className="veloras-docstudio-pane is-preview">
                  <LegalLetterheadSheet
                    doc={activeDoc}
                    recipientName={recipientName}
                    propertyTitle={propertyTitle}
                  />
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Printable Formal Legal Document Modal (for 1-click Print / Save PDF) */}
      {printModalDoc && (
        <div
          className="veloras-receipt-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Printable document: ${printModalDoc.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPrintModalDoc(null);
          }}
        >
          <div className="veloras-receipt-modal-shell">
            <div className="veloras-receipt-toolbar no-print">
              <div className="veloras-receipt-toolbar-left">
                <ShieldCheck size={18} />
                <span>
                  Aurelian Legal Instrument · {printModalDoc.docNumber}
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
                  onClick={() => setPrintModalDoc(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <LegalLetterheadSheet
              doc={printModalDoc}
              recipientName={recipientName}
              propertyTitle={propertyTitle}
              printableId="veloras-printable-receipt"
            />
          </div>
        </div>
      )}

      {inspectSentDoc && (
        <LegalDocumentSignModal
          document={inspectSentDoc}
          canSign={false}
          onClose={() => setInspectSentDoc(null)}
        />
      )}
    </div>
  );
}
