import React, { useMemo, useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Download,
  FolderLock,
  Mail,
  MessageSquare,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  DEAL_ROOM_CATEGORIES,
  useFirebase,
  type PofStatus,
} from '../context/FirebaseContext';
import { downloadCsv } from '../utils/csvExport';

interface AdminClientsAndDealRoomTabProps {
  onComposeEmail: (prefill: {
    to: string;
    name: string;
    subject: string;
    message: string;
    template?: 'private_advisory' | 'private_viewing' | 'off_market_dossier' | 'official_receipt';
  }) => void;
  onMessageClientInbox?: (client: { email: string; name: string }) => void;
}

export function AdminClientsAndDealRoomTab({
  onComposeEmail,
  onMessageClientInbox,
}: AdminClientsAndDealRoomTabProps) {
  const {
    allAdminClients,
    allAdminOffMarketAccess,
    allAdminInquiries,
    allAdminShowings,
    allAdminReceipts,
    allAdminDocuments,
    allAdminSavedSearches,
    verifyClientPofAdmin,
    uploadClientDocument,
    deleteClientDocument,
    resolveClientDocumentUrl,
    deleteSavedSearch,
  } = useFirebase();

  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Deal Room share form state
  const [shareClientUid, setShareClientUid] = useState('');
  const [shareClientEmail, setShareClientEmail] = useState('');
  const [shareClientName, setShareClientName] = useState('');
  const [shareCategory, setShareCategory] = useState<string>(
    'Contract & Agreement'
  );
  const [shareTitle, setShareTitle] = useState('');
  const [shareNotes, setShareNotes] = useState('');
  const [shareFile, setShareFile] = useState<File | null>(null);
  const [shareExternalUrl, setShareExternalUrl] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const ndaByUserId = useMemo(() => {
    const map = new Map<string, (typeof allAdminOffMarketAccess)[number]>();
    for (const rec of allAdminOffMarketAccess) {
      map.set(rec.userId, rec);
    }
    return map;
  }, [allAdminOffMarketAccess]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allAdminClients;
    return allAdminClients.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.preferredRegions.toLowerCase().includes(q) ||
        c.budgetRange.toLowerCase().includes(q)
    );
  }, [allAdminClients, search]);

  async function handleOpenUrl(id: string, fileUrl: string) {
    setBusyId(id);
    setNotice(null);
    try {
      const signed = await resolveClientDocumentUrl(fileUrl);
      const anchor = document.createElement('a');
      anchor.href = signed;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to unlock document.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handlePofStatusChange(userId: string, nextStatus: PofStatus) {
    setBusyId(`pof-${userId}`);
    setNotice(null);
    try {
      await verifyClientPofAdmin(userId, nextStatus);
      setNotice({
        type: 'success',
        text:
          nextStatus === 'verified'
            ? 'Client Proof of Funds marked as Verified.'
            : 'Client Proof of Funds status updated.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update POF status.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleShareDocument(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (!shareClientEmail.trim() || !shareTitle.trim()) {
      setNotice({
        type: 'error',
        text: 'Please provide the client email and document title.',
      });
      return;
    }
    if (!shareFile && !shareExternalUrl.trim()) {
      setNotice({
        type: 'error',
        text: 'Select a PDF/image file or enter an external document URL.',
      });
      return;
    }
    setUploadingDoc(true);
    try {
      await uploadClientDocument({
        clientUid: shareClientUid || undefined,
        clientEmail: shareClientEmail,
        clientName: shareClientName || 'Private Client',
        category: shareCategory,
        title: shareTitle,
        notes: shareNotes,
        file: shareFile,
        externalUrl: shareExternalUrl,
      });
      setShareTitle('');
      setShareNotes('');
      setShareFile(null);
      setShareExternalUrl('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setNotice({
        type: 'success',
        text: `Document shared securely into ${shareClientEmail}'s Private Deal Room.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to share document.',
      });
    } finally {
      setUploadingDoc(false);
    }
  }

  return (
    <div className="veloras-crm-stack">
      {notice && (
        <p
          className={
            notice.type === 'error'
              ? 'veloras-portal-error'
              : 'veloras-saved-notice'
          }
          style={{ marginTop: 0, maxWidth: 'none' }}
          role="status"
        >
          {notice.text}
        </p>
      )}

      {/* 1. Private Client Directory (CRM) */}
      <div className="veloras-admin-form-card" style={{ marginBottom: 0 }}>
        <div className="veloras-admin-form-header">
          <div>
            <h2 className="veloras-form-heading" style={{ margin: 0 }}>
              <Users
                size={18}
                style={{ display: 'inline', marginRight: 8, verticalAlign: -3 }}
              />
              Private Client Directory &amp; NDA / POF Verification (
              {allAdminClients.length})
            </h2>
            <p className="veloras-admin-row-meta" style={{ marginTop: 4 }}>
              Review registered buyers, budgets, NDA signatures, Proof of Funds
              status, and share documents directly to any client&apos;s Deal Room.
            </p>
          </div>
          <div className="veloras-admin-row-actions">
            {filteredClients.length > 0 && (
              <button
                type="button"
                className="veloras-portal-outline-btn sm"
                onClick={() =>
                  downloadCsv(
                    'aurelian-clients',
                    [
                      'Name',
                      'Email',
                      'Phone',
                      'Preferred Regions',
                      'Budget Range',
                      'NDA Signed',
                      'POF Status',
                    ],
                    filteredClients.map((c) => {
                      const nda = ndaByUserId.get(c.uid);
                      return [
                        c.displayName,
                        c.email,
                        c.phone,
                        c.preferredRegions,
                        c.budgetRange,
                        nda?.ndaAccepted ? 'Yes' : 'No',
                        nda?.pofStatus || 'none',
                      ];
                    })
                  )
                }
              >
                <Download size={14} />
                <span>Export CSV</span>
              </button>
            )}
            <div className="veloras-admin-search-wrap" style={{ maxWidth: 320 }}>
              <Search size={15} />
              <input
                type="text"
                className="veloras-admin-search-input"
                placeholder="Search client name, email, market..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {filteredClients.length === 0 ? (
          <div className="veloras-portal-empty">
            <Users size={28} />
            <h3>No registered client profiles found</h3>
            <p>
              Clients who create an account on Aurelian Private Estates will
              appear here automatically with their target budget, NDA status,
              and activity.
            </p>
          </div>
        ) : (
          <div className="veloras-admin-list">
            {filteredClients.map((client) => {
              const nda = ndaByUserId.get(client.uid);
              const lowerEmail = client.email.toLowerCase();
              const inqCount = allAdminInquiries.filter(
                (i) => i.email.toLowerCase() === lowerEmail
              ).length;
              const shwCount = allAdminShowings.filter(
                (s) => s.clientEmail.toLowerCase() === lowerEmail
              ).length;
              const rcptCount = allAdminReceipts.filter(
                (r) => r.clientEmail.toLowerCase() === lowerEmail
              ).length;
              const docCount = allAdminDocuments.filter(
                (d) => d.clientEmail.toLowerCase() === lowerEmail
              ).length;

              return (
                <article key={client.uid} className="veloras-crm-client-card">
                  <div className="veloras-crm-client-main">
                    <div className="veloras-admin-row-badges">
                      {nda?.ndaAccepted ? (
                        <span className="veloras-receipt-mini-status">
                          <CheckCircle2
                            size={11}
                            style={{ display: 'inline', marginRight: 4 }}
                          />
                          NDA Signed
                        </span>
                      ) : (
                        <span className="veloras-source-badge">No NDA Yet</span>
                      )}

                      {nda?.pofStatus === 'verified' ? (
                        <span className="veloras-receipt-mini-status">
                          <ShieldCheck
                            size={11}
                            style={{ display: 'inline', marginRight: 4 }}
                          />
                          POF Verified
                        </span>
                      ) : nda?.pofStatus === 'submitted' ? (
                        <span className="veloras-vis-badge vis-off_market">
                          POF Pending Review
                        </span>
                      ) : null}

                      {client.budgetRange && (
                        <span className="veloras-receipt-type-tag">
                          Budget: {client.budgetRange}
                        </span>
                      )}
                    </div>

                    <div className="veloras-crm-client-identity">
                      <span className="veloras-crm-client-avatar" aria-hidden="true">
                        {client.avatarUrl ? (
                          <img
                            src={client.avatarUrl}
                            alt={client.displayName}
                          />
                        ) : (
                          (client.displayName || client.email || 'PC')
                            .trim()
                            .slice(0, 2)
                            .toUpperCase()
                        )}
                      </span>
                      <h3 className="veloras-admin-row-title" style={{ margin: 0 }}>
                        {client.displayName}{' '}
                        <span style={{ fontWeight: 400, color: '#526074' }}>
                          · {client.email}
                        </span>
                      </h3>
                    </div>
                    <p className="veloras-admin-row-meta">
                      {client.phone ? `${client.phone} · ` : ''}
                      {client.preferredRegions
                        ? `Markets: ${client.preferredRegions} · `
                        : ''}
                      {inqCount} inquiries · {shwCount} showings · {rcptCount}{' '}
                      receipts · {docCount} deal room files
                    </p>
                  </div>

                  <div className="veloras-admin-row-actions">
                    {nda?.pofUrl && (
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        disabled={busyId === `pof-open-${client.uid}`}
                        onClick={() =>
                          void handleOpenUrl(`pof-open-${client.uid}`, nda.pofUrl)
                        }
                      >
                        <Download size={13} />
                        <span>View POF</span>
                      </button>
                    )}

                    {nda && (
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        disabled={busyId === `pof-${client.uid}`}
                        onClick={() =>
                          void handlePofStatusChange(
                            client.uid,
                            nda.pofStatus === 'verified'
                              ? 'submitted'
                              : 'verified'
                          )
                        }
                      >
                        <ShieldCheck size={13} />
                        <span>
                          {nda.pofStatus === 'verified'
                            ? 'Unverify POF'
                            : 'Verify POF'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => {
                        setShareClientUid(client.uid);
                        setShareClientEmail(client.email);
                        setShareClientName(client.displayName);
                        const el = document.getElementById(
                          'veloras-admin-dealroom-form'
                        );
                        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                    >
                      <FolderLock size={13} />
                      <span>Share Doc</span>
                    </button>

                    {onMessageClientInbox && (
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() =>
                          onMessageClientInbox({
                            email: client.email,
                            name: client.displayName,
                          })
                        }
                      >
                        <MessageSquare size={13} />
                        <span>Message Inbox</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="veloras-portal-primary-btn sm"
                      onClick={() =>
                        onComposeEmail({
                          to: client.email,
                          name: client.displayName,
                          subject: `Private Portfolio Update — Aurelian Private Estates`,
                          message: `Hello ${client.displayName},\n\nWe have curated new private residences aligned with your criteria${
                            client.preferredRegions
                              ? ` in ${client.preferredRegions}`
                              : ''
                          }. Please reply with your availability for a confidential briefing or private showing.\n\nWarm regards,\nAurelian Private Advisory`,
                          template: 'private_advisory',
                        })
                      }
                    >
                      <Mail size={13} />
                      <span>Email</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Share Document into Client Deal Room */}
      <form
        id="veloras-admin-dealroom-form"
        className="veloras-admin-form-card"
        style={{ marginBottom: 0 }}
        onSubmit={handleShareDocument}
      >
        <div className="veloras-admin-form-header">
          <div>
            <h2 className="veloras-form-heading" style={{ margin: 0 }}>
              <FolderLock
                size={18}
                style={{ display: 'inline', marginRight: 8, verticalAlign: -3 }}
              />
              Share Document to Client Deal Room
            </h2>
            <p className="veloras-admin-row-meta" style={{ marginTop: 4 }}>
              Upload contracts, property disclosures, inspection reports, or
              escrow wire instructions privately to a specific client&apos;s
              vault.
            </p>
          </div>
        </div>

        <div className="veloras-admin-form-grid">
          <div className="single-field-wrapper">
            <label htmlFor="dr-client-select">Quick-Select Registered Client</label>
            <select
              id="dr-client-select"
              className="form-field w-select"
              value={shareClientUid}
              onChange={(e) => {
                const chosen = allAdminClients.find(
                  (c) => c.uid === e.target.value
                );
                setShareClientUid(e.target.value);
                if (chosen) {
                  setShareClientEmail(chosen.email);
                  setShareClientName(chosen.displayName);
                }
              }}
            >
              <option value="">— Select client or type email below —</option>
              {allAdminClients.map((c) => (
                <option key={c.uid} value={c.uid}>
                  {c.displayName} ({c.email})
                </option>
              ))}
            </select>
          </div>

          <div className="single-field-wrapper">
            <label htmlFor="dr-email">Client Email *</label>
            <input
              id="dr-email"
              type="email"
              className="form-field w-input"
              placeholder="client@familyoffice.com"
              required
              value={shareClientEmail}
              onChange={(e) => setShareClientEmail(e.target.value)}
            />
          </div>

          <div className="single-field-wrapper">
            <label htmlFor="dr-name">Client Name</label>
            <input
              id="dr-name"
              type="text"
              className="form-field w-input"
              placeholder="Alex Morgan"
              value={shareClientName}
              onChange={(e) => setShareClientName(e.target.value)}
            />
          </div>

          <div className="single-field-wrapper">
            <label htmlFor="dr-cat">Document Category *</label>
            <select
              id="dr-cat"
              className="form-field w-select"
              value={shareCategory}
              onChange={(e) => setShareCategory(e.target.value)}
            >
              {DEAL_ROOM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="single-field-wrapper veloras-field-span-2">
            <label htmlFor="dr-title">Document Title *</label>
            <input
              id="dr-title"
              type="text"
              className="form-field w-input"
              placeholder="e.g. Purchase & Sale Agreement — 9421 Sunset Blvd"
              required
              value={shareTitle}
              onChange={(e) => setShareTitle(e.target.value)}
            />
          </div>

          <div className="single-field-wrapper">
            <label htmlFor="dr-file">Upload File (PDF, JPG, PNG · Max 15 MB)</label>
            <input
              ref={fileInputRef}
              id="dr-file"
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="form-field w-input"
              style={{ paddingTop: 10 }}
              onChange={(e) => setShareFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="single-field-wrapper">
            <label htmlFor="dr-url">Or Secure External URL (DocuSign / Drive)</label>
            <input
              id="dr-url"
              type="url"
              className="form-field w-input"
              placeholder="https://..."
              value={shareExternalUrl}
              onChange={(e) => setShareExternalUrl(e.target.value)}
            />
          </div>

          <div className="single-field-wrapper veloras-field-span-2">
            <label htmlFor="dr-notes">Advisor Note (Visible to Client)</label>
            <input
              id="dr-notes"
              type="text"
              className="form-field w-input"
              placeholder="e.g. Please review Section 4 prior to Friday's closing call."
              value={shareNotes}
              onChange={(e) => setShareNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="veloras-form-footer-row">
          <button
            type="submit"
            className="veloras-portal-primary-btn"
            disabled={uploadingDoc}
          >
            <Upload size={15} />
            <span>
              {uploadingDoc ? 'Uploading to Vault...' : 'Share to Client Deal Room'}
            </span>
          </button>
        </div>
      </form>

      {/* 3. All Deal Room Documents Ledger */}
      <div className="veloras-admin-form-card" style={{ marginBottom: 0 }}>
        <h2 className="veloras-form-heading" style={{ marginBottom: 14 }}>
          All Deal Room Documents ({allAdminDocuments.length})
        </h2>
        {allAdminDocuments.length === 0 ? (
          <p className="veloras-admin-row-meta">
            No Deal Room documents uploaded yet. Files shared by advisors or
            uploaded by clients will appear here.
          </p>
        ) : (
          <div className="veloras-receipt-list">
            {allAdminDocuments.map((doc) => (
              <article key={doc.id} className="veloras-receipt-card">
                <div className="veloras-receipt-card-main">
                  <div className="veloras-admin-row-badges">
                    <span className="veloras-source-badge">{doc.category}</span>
                    <span className="veloras-receipt-type-tag">
                      {doc.uploadedByRole === 'client'
                        ? 'Uploaded by Client'
                        : 'Shared by Admin'}
                    </span>
                  </div>
                  <h3 className="veloras-admin-row-title">{doc.title}</h3>
                  <p className="veloras-admin-row-meta">
                    {doc.clientName} ({doc.clientEmail})
                    {doc.fileName ? ` · ${doc.fileName}` : ''}
                    {doc.notes ? ` · ${doc.notes}` : ''}
                  </p>
                </div>
                <div className="veloras-admin-row-actions">
                  <button
                    type="button"
                    className="veloras-portal-primary-btn sm"
                    disabled={busyId === doc.id}
                    onClick={() => void handleOpenUrl(doc.id, doc.fileUrl)}
                  >
                    <Download size={13} />
                    <span>{busyId === doc.id ? 'Opening...' : 'Open'}</span>
                  </button>
                  <button
                    type="button"
                    className="veloras-portal-danger-btn sm"
                    onClick={() => void deleteClientDocument(doc.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* 4. Active Buyer Acquisition Briefs & Saved Search Demand */}
      <div className="veloras-admin-form-card" style={{ marginBottom: 0 }}>
        <h2 className="veloras-form-heading" style={{ marginBottom: 14 }}>
          <BellRing
            size={18}
            style={{ display: 'inline', marginRight: 8, verticalAlign: -3 }}
          />
          Buyer Acquisition Briefs &amp; Saved Search Demand (
          {allAdminSavedSearches.length})
        </h2>
        {allAdminSavedSearches.length === 0 ? (
          <p className="veloras-admin-row-meta">
            No saved buyer search alerts yet. When clients save search criteria
            from the Global Search modal or Client Portal, their target markets,
            budget, and off-market preferences appear here for instant matching.
          </p>
        ) : (
          <div className="veloras-receipt-list">
            {allAdminSavedSearches.map((srch) => (
              <article key={srch.id} className="veloras-receipt-card">
                <div className="veloras-receipt-card-main">
                  <div className="veloras-admin-row-badges">
                    <span className="veloras-source-badge">
                      {srch.propertyStatus}
                    </span>
                    <span className="veloras-receipt-type-tag">
                      {srch.currency}
                    </span>
                    {srch.minBeds > 0 && (
                      <span className="veloras-receipt-type-tag">
                        {srch.minBeds}+ Beds
                      </span>
                    )}
                    {srch.offMarketPriority && (
                      <span className="veloras-vis-badge vis-off_market">
                        Off-Market Priority
                      </span>
                    )}
                  </div>
                  <h3 className="veloras-admin-row-title">{srch.label}</h3>
                  <p className="veloras-admin-row-meta">
                    Buyer: <strong>{srch.clientName}</strong> ({srch.clientEmail}
                    ) · Target Markets: <strong>{srch.regions}</strong>
                    {srch.minBudget || srch.maxBudget
                      ? ` · Budget: ${srch.minBudget || 'Any'} – ${srch.maxBudget || 'Open'}`
                      : ''}
                    {srch.notes ? ` · Criteria: ${srch.notes}` : ''}
                  </p>
                </div>
                <div className="veloras-admin-row-actions">
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() =>
                      onComposeEmail({
                        to: srch.clientEmail,
                        name: srch.clientName,
                        subject: `Private Off-Market Match: ${srch.label}`,
                        message: `Dear ${srch.clientName},\n\nOur acquisitions desk has identified a discreet private residence matching your saved brief "${srch.label}" (${srch.regions}${
                          srch.minBudget || srch.maxBudget
                            ? `, target ${srch.minBudget || 'Flexible'} – ${srch.maxBudget || 'Flexible'} ${srch.currency}`
                            : ''
                        }${srch.minBeds > 0 ? `, ${srch.minBeds}+ bedrooms` : ''}).\n\nPlease reply directly or log in to your Aurelian Off-Market Vault to review the confidential offering dossier and arrange a private viewing.\n\nWarm regards,\nAurelian Acquisitions Desk`,
                        template: 'off_market_dossier',
                      })
                    }
                  >
                    <Mail size={13} />
                    <span>Email Matching Dossier</span>
                  </button>
                  <button
                    type="button"
                    className="veloras-portal-danger-btn sm"
                    onClick={() => void deleteSavedSearch(srch.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
