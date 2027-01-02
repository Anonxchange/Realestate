import React from 'react';
import {
  CheckCircle2,
  FileText,
  Mail,
  Monitor,
  Paperclip,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { VELORAS_ICONS } from '../data/velorasData';
import type { AttachedLegalDocument } from '../data/legalDocumentTemplates';

export type EmailTemplateId =
  | 'advisory'
  | 'viewing'
  | 'off_market'
  | 'receipt'
  | 'legal_package';

export interface EmailTemplateMeta {
  id: EmailTemplateId;
  label: string;
  badge: string;
  accent: string;
  defaultCtaLabel: string;
  defaultCtaPath: string;
  sampleSubject: string;
  sampleBody: string;
}

export const EMAIL_TEMPLATES: readonly EmailTemplateMeta[] = [
  {
    id: 'advisory',
    label: 'Private Advisory',
    badge: 'PRIVATE ADVISORY',
    accent: '#111eb2',
    defaultCtaLabel: 'Open Private Client Portal',
    defaultCtaPath: '/dashboard',
    sampleSubject: 'Private Advisory Follow-Up — Aurelian Private Estates',
    sampleBody:
      'Thank you for connecting with the Aurelian Private Advisory Desk. I have reviewed your acquisition criteria and curated a tailored selection of residences aligned with your preferred architecture, privacy, and location goals.\n\nPlease reply directly to this email with your preferred time for a confidential briefing, or access your Private Client Portal below to review saved estates.',
  },
  {
    id: 'viewing',
    label: 'Private Viewing',
    badge: 'PRIVATE VIEWING INVITATION',
    accent: '#161b4c',
    defaultCtaLabel: 'View Property & Itinerary',
    defaultCtaPath: '/buy',
    sampleSubject: 'Private Showing Confirmation — Bespoke Residence Tour',
    sampleBody:
      'We are pleased to confirm your private viewing appointment. Our senior advisor will meet you on-site with full architectural specifications, comparable market analysis, and private gate access instructions.\n\nDate & Time: [Insert Date & Time]\nArrival Note: Private valet and security clearance will be registered under your name.\n\nShould you wish to adjust timing or add a second residence to your itinerary, simply reply to this note.',
  },
  {
    id: 'off_market',
    label: 'Off-Market Dossier',
    badge: 'CONFIDENTIAL OFF-MARKET DOSSIER',
    accent: '#111eb2',
    defaultCtaLabel: 'Access Off-Market Vault',
    defaultCtaPath: '/dashboard',
    sampleSubject: 'Confidential Pocket Listing — Private Preview',
    sampleBody:
      'Ahead of public marketing, we are extending an exclusive preview of a discreetly represented residence matching your portfolio mandate.\n\nFull floor plans, photography, and pricing guidance are available privately inside your Aurelian Client Portal. Because this estate is held strictly off-market, we kindly ask that details remain confidential.',
  },
  {
    id: 'receipt',
    label: 'Official Receipt',
    badge: 'OFFICIAL BROKERAGE RECEIPT NOTICE',
    accent: '#0f766e',
    defaultCtaLabel: 'View Official Receipt in Portal',
    defaultCtaPath: '/dashboard',
    sampleSubject: 'Official Brokerage Receipt & Escrow Confirmation',
    sampleBody:
      'Please find confirmation that your official transaction receipt has been issued and archived in your Aurelian Private Client Portal.\n\nYou may inspect, print, or save a PDF copy of your receipt at any time from the Receipts & Documents tab inside your portal.',
  },
  {
    id: 'legal_package',
    label: 'Legal & POA Package',
    badge: 'CONFIDENTIAL LEGAL INSTRUMENT PACKAGE',
    accent: '#161b4c',
    defaultCtaLabel: 'Open Private Client Portal',
    defaultCtaPath: '/dashboard',
    sampleSubject: 'For Review & Execution: Power of Attorney & Legal Documents',
    sampleBody:
      'Please find enclosed the customized legal transaction document(s) prepared by the Aurelian Private Advisory Desk for your review and formal execution.\n\nEach attached document is formatted on official Aurelian letterhead and ready to print, save as PDF, execute, and—where applicable—notarize. Please review all party names, property references, and dates carefully with your legal counsel and return a signed copy directly to this email.',
  },
] as const;

export function getEmailTemplateMeta(id: EmailTemplateId): EmailTemplateMeta {
  return EMAIL_TEMPLATES.find((t) => t.id === id) || EMAIL_TEMPLATES[0];
}

export interface SentEmailSnapshot {
  id: string;
  to: string;
  recipientName: string;
  propertyTitle: string;
  subject: string;
  message: string;
  template: EmailTemplateId;
  includeCta: boolean;
  ctaLabel: string;
  senderEmail: string;
  sentAt: string;
  attachedDocuments?: AttachedLegalDocument[];
}

interface EmailTemplateCanvasProps {
  template: EmailTemplateId;
  to: string;
  recipientName: string;
  propertyTitle: string;
  subject: string;
  message: string;
  includeCta: boolean;
  ctaLabel: string;
  senderEmail: string;
  attachedDocuments?: AttachedLegalDocument[];
  viewport?: 'desktop' | 'mobile';
  sentBadge?: {
    id: string;
    sentAt: string;
  } | null;
}

export function EmailTemplateCanvas({
  template,
  to,
  recipientName,
  propertyTitle,
  subject,
  message,
  includeCta,
  ctaLabel,
  senderEmail,
  attachedDocuments = [],
  viewport = 'desktop',
  sentBadge = null,
}: EmailTemplateCanvasProps) {
  const meta = getEmailTemplateMeta(template);
  const displaySubject =
    subject.trim() || meta.sampleSubject;
  const displayGreeting = recipientName.trim()
    ? `Dear ${recipientName.trim()},`
    : 'Hello,';
  const paragraphs = (message.trim() || meta.sampleBody)
    .split(/\n{2,}/)
    .filter(Boolean);
  const resolvedCta = ctaLabel.trim() || meta.defaultCtaLabel;
  const siteHost =
    typeof window !== 'undefined' && window.location.host
      ? window.location.host
      : 'realestate-indol-ten.vercel.app';

  const firstSnippet = (message.trim() || meta.sampleBody)
    .replace(/\s+/g, ' ')
    .slice(0, 96);

  return (
    <div
      className={`veloras-email-preview-stage${
        viewport === 'mobile' ? ' is-mobile' : ''
      }`}
    >
      {/* Inbox List Row Preview */}
      <div className="veloras-email-inbox-strip" aria-label="Inbox appearance preview">
        <div className="veloras-email-inbox-tag">Inbox View</div>
        <div className="veloras-email-inbox-row">
          <div className="veloras-email-inbox-avatar">A</div>
          <div className="veloras-email-inbox-copy">
            <div className="veloras-email-inbox-top">
              <strong>Aurelian Private Estates</strong>
              <span>
                {sentBadge
                  ? new Date(sentBadge.sentAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Just now'}
              </span>
            </div>
            <p className="veloras-email-inbox-subject">{displaySubject}</p>
            <p className="veloras-email-inbox-snippet">
              {displayGreeting} {firstSnippet}...
            </p>
          </div>
        </div>
      </div>

      {/* Envelope Metadata Strip */}
      <div className="veloras-email-envelope">
        <div className="veloras-email-env-row">
          <span className="veloras-email-env-label">From</span>
          <span className="veloras-email-env-val">
            Aurelian Private Estates &lt;{senderEmail || 'advisory@aurelianestates.com'}&gt;
          </span>
        </div>
        <div className="veloras-email-env-row">
          <span className="veloras-email-env-label">To</span>
          <span className="veloras-email-env-val">
            {recipientName.trim() ? `${recipientName.trim()} ` : ''}
            &lt;{to.trim() || 'client@example.com'}&gt;
          </span>
        </div>
        <div className="veloras-email-env-row">
          <span className="veloras-email-env-label">Subject</span>
          <span className="veloras-email-env-val is-strong">
            {displaySubject}
          </span>
        </div>
        {attachedDocuments.length > 0 && (
          <div className="veloras-email-env-row">
            <span className="veloras-email-env-label">Files</span>
            <span className="veloras-email-env-val veloras-email-env-files">
              <Paperclip size={13} />
              <span>
                {attachedDocuments.length} printable legal attachment
                {attachedDocuments.length > 1 ? 's' : ''}:{' '}
                {attachedDocuments
                  .map((d) => `Aurelian-${d.docNumber}.html`)
                  .join(', ')}
              </span>
            </span>
          </div>
        )}
        {sentBadge && (
          <div className="veloras-email-env-sent-pill">
            <CheckCircle2 size={14} />
            <span>
              Delivered {new Date(sentBadge.sentAt).toLocaleString()} · Ref{' '}
              {sentBadge.id}
            </span>
          </div>
        )}
      </div>

      {/* Rendered Branded Email Card */}
      <div className="veloras-email-paper">
        <div
          className="veloras-email-accent-bar"
          style={{ backgroundColor: meta.accent }}
        />

        <div className="veloras-email-brand-head">
          <img
            src={VELORAS_ICONS.siteLogo}
            alt="Aurelian Private Estates"
            className="veloras-email-brand-logo"
          />
          <span
            className="veloras-email-template-badge"
            style={{ color: meta.accent }}
          >
            {meta.badge}
          </span>
        </div>

        <div className="veloras-email-body">
          <h3 className="veloras-email-subject-heading">{displaySubject}</h3>

          {propertyTitle.trim() && (
            <div
              className="veloras-email-property-callout"
              style={{ borderLeftColor: meta.accent }}
            >
              <span className="veloras-email-property-label">
                Property Reference
              </span>
              <strong className="veloras-email-property-name">
                {propertyTitle.trim()}
              </strong>
            </div>
          )}

          <p className="veloras-email-greeting">{displayGreeting}</p>

          <div className="veloras-email-paragraphs">
            {paragraphs.map((block, idx) => (
              <p key={idx} className="veloras-email-paragraph">
                {block.split('\n').map((line, lineIdx, arr) => (
                  <React.Fragment key={lineIdx}>
                    {line}
                    {lineIdx < arr.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </p>
            ))}
          </div>

          {attachedDocuments.length > 0 && (
            <div className="veloras-email-attachments-box">
              <div className="veloras-email-attachments-head">
                <Paperclip size={14} />
                <span>
                  Enclosed Legal Document Package ({attachedDocuments.length})
                </span>
              </div>
              <div className="veloras-email-attachments-list">
                {attachedDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className="veloras-email-attachment-item"
                  >
                    <FileText size={15} />
                    <div className="veloras-email-attachment-meta">
                      <strong>{doc.title}</strong>
                      <span>
                        Ref {doc.docNumber}
                        {doc.jurisdiction ? ` · ${doc.jurisdiction}` : ''}
                        {doc.effectiveDate
                          ? ` · Effective ${doc.effectiveDate}`
                          : ''}
                      </span>
                    </div>
                    <span className="veloras-email-attachment-file">
                      Aurelian-{doc.docNumber}.html
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {includeCta && (
            <div className="veloras-email-cta-wrap">
              <span
                className="veloras-email-cta-btn"
                style={{ backgroundColor: meta.accent }}
              >
                {resolvedCta} &rarr;
              </span>
            </div>
          )}

          <div className="veloras-email-signature">
            <p className="veloras-email-sig-title">
              Aurelian Private Advisory Desk
            </p>
            <p className="veloras-email-sig-meta">
              Direct Advisor: <span>{senderEmail}</span> &middot; +1 645 219
              1559
            </p>
            <p className="veloras-email-sig-meta">
              <span>{siteHost}</span>
            </p>
          </div>
        </div>

        <div className="veloras-email-footer">
          <p>
            &copy; {new Date().getFullYear()} Aurelian Private Estates, Inc.
            Confidential client correspondence intended solely for the named
            recipient.
          </p>
          <p className="veloras-email-footer-crea">
            For listings in Canada, the trademarks REALTOR®, REALTORS®, and the
            REALTOR® logo are controlled by The Canadian Real Estate Association
            (CREA). The trademarks MLS®, Multiple Listing Service® and the
            associated logos are owned by CREA. Used under license.
          </p>
        </div>
      </div>
    </div>
  );
}

interface EmailPreviewModalProps {
  mode: 'pre_send' | 'post_send';
  snapshot: {
    to: string;
    recipientName: string;
    propertyTitle: string;
    subject: string;
    message: string;
    template: EmailTemplateId;
    includeCta: boolean;
    ctaLabel: string;
    senderEmail: string;
    attachedDocuments?: AttachedLegalDocument[];
    id?: string;
    sentAt?: string;
  };
  sending?: boolean;
  canSend?: boolean;
  sendHint?: string | null;
  onClose: () => void;
  onConfirmSend?: () => void;
}

export function EmailPreviewModal({
  mode,
  snapshot,
  sending = false,
  canSend = true,
  sendHint = null,
  onClose,
  onConfirmSend,
}: EmailPreviewModalProps) {
  const [viewport, setViewport] = React.useState<'desktop' | 'mobile'>(
    'desktop'
  );
  const isPostSend = mode === 'post_send';

  return (
    <div
      className="veloras-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={
        isPostSend ? 'Sent email preview' : 'Preview email before sending'
      }
      onClick={onClose}
    >
      <div
        className="veloras-email-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="veloras-email-modal-bar">
          <div className="veloras-email-modal-title-wrap">
            {isPostSend ? (
              <CheckCircle2 size={18} className="veloras-email-sent-icon" />
            ) : (
              <Mail size={18} />
            )}
            <div>
              <h3 className="veloras-email-modal-title">
                {isPostSend
                  ? 'Delivered Email Record'
                  : 'Preview Branded Email Before Sending'}
              </h3>
              <p className="veloras-email-modal-sub">
                {isPostSend
                  ? `Exact branded email delivered to ${snapshot.to}`
                  : 'Inspect your Aurelian Private Estates letterhead, logo, and copy before dispatching to the client.'}
              </p>
            </div>
          </div>

          <div className="veloras-email-modal-controls">
            <div
              className="veloras-email-device-toggle"
              role="group"
              aria-label="Preview viewport"
            >
              <button
                type="button"
                className={`veloras-email-device-btn${
                  viewport === 'desktop' ? ' is-active' : ''
                }`}
                onClick={() => setViewport('desktop')}
                title="Desktop view"
              >
                <Monitor size={14} />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                className={`veloras-email-device-btn${
                  viewport === 'mobile' ? ' is-active' : ''
                }`}
                onClick={() => setViewport('mobile')}
                title="Mobile view"
              >
                <Smartphone size={14} />
                <span>Mobile</span>
              </button>
            </div>

            <button
              type="button"
              className="veloras-portal-outline-btn sm"
              onClick={onClose}
              aria-label="Close preview"
            >
              <X size={15} />
              <span>Close</span>
            </button>
          </div>
        </div>

        <div className="veloras-email-modal-scroll">
          <EmailTemplateCanvas
            template={snapshot.template}
            to={snapshot.to}
            recipientName={snapshot.recipientName}
            propertyTitle={snapshot.propertyTitle}
            subject={snapshot.subject}
            message={snapshot.message}
            includeCta={snapshot.includeCta}
            ctaLabel={snapshot.ctaLabel}
            senderEmail={snapshot.senderEmail}
            attachedDocuments={snapshot.attachedDocuments}
            viewport={viewport}
            sentBadge={
              isPostSend && snapshot.id && snapshot.sentAt
                ? { id: snapshot.id, sentAt: snapshot.sentAt }
                : null
            }
          />
        </div>

        <div className="veloras-email-modal-foot">
          {isPostSend ? (
            <button
              type="button"
              className="veloras-portal-primary-btn"
              onClick={onClose}
            >
              Done
            </button>
          ) : (
            <>
              {sendHint && (
                <span className="veloras-email-modal-hint">{sendHint}</span>
              )}
              <div className="veloras-email-modal-foot-actions">
                <button
                  type="button"
                  className="veloras-portal-outline-btn"
                  onClick={onClose}
                  disabled={sending}
                >
                  Back to Edit
                </button>
                <button
                  type="button"
                  className="veloras-portal-primary-btn"
                  onClick={onConfirmSend}
                  disabled={sending || !canSend}
                >
                  <Send size={15} />
                  <span>
                    {sending
                      ? 'Sending Email...'
                      : snapshot.attachedDocuments &&
                          snapshot.attachedDocuments.length > 0
                        ? `Confirm & Send + ${snapshot.attachedDocuments.length} Doc${
                            snapshot.attachedDocuments.length > 1 ? 's' : ''
                          }`
                        : 'Confirm & Send Email'}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
