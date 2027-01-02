import React from 'react';
import { Scale } from 'lucide-react';
import type { LegalLetterheadMode } from '../data/legalDocumentTemplates';
import { BrandLogo } from './BrandLogo';

export interface LegalDocumentLetterheadProps {
  letterheadMode?: LegalLetterheadMode;
  issuerName?: string;
  issuerSubtitle?: string;
  issuerLicense?: string;
  issuerLogoUrl?: string;
  docNumber: string;
  statusLabel: string;
  statusTone?: 'draft' | 'signed' | 'void';
}

export function getLegalDocumentDisclaimer(
  letterheadMode: LegalLetterheadMode = 'brokerage'
): string {
  if (letterheadMode !== 'brokerage') {
    return 'Unbranded Coordination Draft — Not Legal or Lending Advice. Real estate brokerages do not practice law or underwrite mortgages. Final statutory instruments (including Powers of Attorney, deeds, mortgage notes, and escrow instructions) must be prepared, reviewed, and notarized or issued directly by qualified independent legal counsel, a licensed mortgage lender, or a licensed escrow/title company.';
  }
  return 'Prepared by Aurelian Private Estates Advisory for real estate brokerage representation and transaction coordination. Parties are advised to consult independent legal counsel, mortgage advisors, and tax professionals regarding jurisdiction-specific execution requirements.';
}

export function LegalDocumentLetterhead({
  letterheadMode = 'brokerage',
  issuerName,
  issuerSubtitle,
  issuerLicense,
  docNumber,
  statusLabel,
  statusTone = 'draft',
}: LegalDocumentLetterheadProps) {
  const isBrokerage = letterheadMode === 'brokerage';

  return (
    <header
      className={`veloras-receipt-letterhead veloras-letterhead-mode-${
        isBrokerage ? 'brokerage' : 'neutral'
      }`}
    >
      <div className="veloras-letterhead-issuer-col">
        {isBrokerage ? (
          <>
            <BrandLogo variant="nav" />
            <p className="veloras-receipt-brand-sub" style={{ marginTop: 8 }}>
              {issuerSubtitle ||
                'Private Real Estate Advisory & Transaction Desk · US · UK · Canada'}
            </p>
            {issuerLicense && (
              <p className="veloras-letterhead-license">{issuerLicense}</p>
            )}
          </>
        ) : (
          <div className="veloras-thirdparty-letterhead">
            <span className="veloras-thirdparty-eyebrow">
              <Scale size={12} aria-hidden="true" />
              <span>Unbranded Coordination Draft · No Brokerage Logo</span>
            </span>
            <strong className="veloras-thirdparty-firm-name is-serif">
              {issuerName || 'UNBRANDED COORDINATION DRAFT'}
            </strong>
            <p className="veloras-receipt-brand-sub" style={{ marginTop: 4 }}>
              {issuerSubtitle ||
                'For Independent Legal Counsel Review & Statutory Notarization Only'}
            </p>
            {issuerLicense && (
              <p className="veloras-letterhead-license">{issuerLicense}</p>
            )}
          </div>
        )}
      </div>

      <div className="veloras-receipt-number-block">
        <span className="veloras-receipt-number-label">Document Ref</span>
        <strong className="veloras-receipt-number-val">{docNumber}</strong>
        <span
          className={`veloras-legal-sheet-status${
            statusTone === 'signed'
              ? ' is-signed'
              : statusTone === 'void'
                ? ' is-void'
                : ''
          }`}
        >
          {statusLabel}
        </span>
      </div>
    </header>
  );
}
