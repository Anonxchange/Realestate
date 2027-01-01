import React, { useEffect } from 'react';
import { CheckCircle2, Mail, Printer, ShieldCheck, X } from 'lucide-react';
import {
  formatReceiptMoney,
  type ReceiptRecord,
} from '../context/FirebaseContext';

interface ReceiptDocumentModalProps {
  receipt: ReceiptRecord | null;
  onClose: () => void;
  isAdmin?: boolean;
  onEmailReceipt?: (receipt: ReceiptRecord) => void;
}

function getReceiptStatusTone(status: ReceiptRecord['status']): string {
  switch (status) {
    case 'Paid':
      return 'is-paid';
    case 'Held in Escrow':
      return 'is-escrow';
    case 'Pending Wire':
      return 'is-pending';
    case 'Refunded':
    case 'Void':
      return 'is-void';
    default:
      return 'is-issued';
  }
}

export function ReceiptDocumentModal({
  receipt,
  onClose,
  isAdmin = false,
  onEmailReceipt,
}: ReceiptDocumentModalProps) {
  useEffect(() => {
    if (!receipt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [receipt, onClose]);

  if (!receipt) return null;

  const formattedAmount = formatReceiptMoney(receipt.amount, receipt.currency);

  function handlePrintPdf() {
    window.print();
  }

  return (
    <div
      className="veloras-receipt-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="veloras-receipt-doc-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="veloras-receipt-modal-shell">
        <div className="veloras-receipt-toolbar no-print">
          <div className="veloras-receipt-toolbar-left">
            <ShieldCheck size={18} />
            <span>Official Aurelian Document · {receipt.receiptNumber}</span>
          </div>
          <div className="veloras-receipt-toolbar-actions">
            {isAdmin && onEmailReceipt && (
              <button
                type="button"
                className="veloras-portal-outline-btn sm"
                onClick={() => onEmailReceipt(receipt)}
              >
                <Mail size={14} />
                <span>Email Client</span>
              </button>
            )}
            <button
              type="button"
              className="veloras-portal-primary-btn sm"
              onClick={handlePrintPdf}
            >
              <Printer size={14} />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              className="veloras-receipt-close-btn"
              aria-label="Close receipt preview"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <article className="veloras-receipt-sheet" id="veloras-printable-receipt">
          <header className="veloras-receipt-letterhead">
            <div>
              <p className="veloras-receipt-brand-kicker">
                PRIVATE LUXURY REAL ESTATE ADVISORY
              </p>
              <h2 className="veloras-receipt-brand-name">
                Aurelian Private Estates
              </h2>
              <p className="veloras-receipt-brand-sub">
                United States ($) &amp; United Kingdom (£) Private Brokerage · +1 645 219 1559
              </p>
            </div>
            <div className="veloras-receipt-number-block">
              <span className="veloras-receipt-number-label">DOCUMENT NO.</span>
              <strong className="veloras-receipt-number-val">
                {receipt.receiptNumber}
              </strong>
              <span
                className={`veloras-receipt-status-pill ${getReceiptStatusTone(receipt.status)}`}
              >
                {receipt.status}
              </span>
            </div>
          </header>

          <div className="veloras-receipt-body">
            <div className="veloras-receipt-title-bar">
              <div>
                <h1
                  id="veloras-receipt-doc-title"
                  className="veloras-receipt-doc-title"
                >
                  {receipt.documentType}
                </h1>
                <p className="veloras-receipt-date-line">
                  Transaction / Issue Date: <strong>{receipt.transactionDate}</strong>
                </p>
              </div>
              <div className="veloras-receipt-hero-amount">
                <span>
                  {receipt.documentType === 'Brokerage Advisory Invoice'
                    ? 'Amount Due / Invoiced'
                    : 'Acknowledged Amount'}
                </span>
                <strong>{formattedAmount}</strong>
                <small>{receipt.currency}</small>
              </div>
            </div>

            <div className="veloras-receipt-party-grid">
              <div className="veloras-receipt-party-box">
                <p className="veloras-receipt-section-cap">ISSUED TO (CLIENT)</p>
                <h3>{receipt.clientName}</h3>
                <p>{receipt.clientEmail}</p>
                {receipt.clientPhone && <p>{receipt.clientPhone}</p>}
              </div>

              <div className="veloras-receipt-party-box">
                <p className="veloras-receipt-section-cap">PROPERTY REFERENCE</p>
                <h3>{receipt.propertyTitle}</h3>
                <p>{receipt.propertyAddress}</p>
                {receipt.propertyPrice && (
                  <p className="veloras-receipt-prop-price">
                    Listed / Agreed Price: <strong>{receipt.propertyPrice}</strong>
                  </p>
                )}
              </div>
            </div>

            <div className="veloras-receipt-ledger">
              <p className="veloras-receipt-section-cap">
                FINANCIAL &amp; SETTLEMENT DETAILS
              </p>
              <div className="veloras-receipt-table-wrap">
              <table className="veloras-receipt-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Settlement Method</th>
                    <th className="is-right">Amount ({receipt.currency})</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>{receipt.documentType}</strong>
                      <div className="veloras-receipt-cell-sub">
                        {receipt.propertyTitle} — {receipt.propertyAddress}
                      </div>
                    </td>
                    <td>{receipt.paymentMethod}</td>
                    <td className="is-right veloras-tabular">{formattedAmount}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}>
                      <strong>
                        Total {receipt.status === 'Paid' ? 'Paid' : 'Recorded'} ({receipt.currency})
                      </strong>
                    </td>
                    <td className="is-right veloras-tabular">
                      <strong>{formattedAmount}</strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
              </div>
            </div>

            {(receipt.paymentReference || receipt.escrowAgent) && (
              <div className="veloras-receipt-meta-grid">
                {receipt.paymentReference && (
                  <div className="veloras-receipt-meta-item">
                    <span>Wire / Transaction Reference</span>
                    <strong>{receipt.paymentReference}</strong>
                  </div>
                )}
                {receipt.escrowAgent && (
                  <div className="veloras-receipt-meta-item">
                    <span>Escrow / Solicitor / Trust Account</span>
                    <strong>{receipt.escrowAgent}</strong>
                  </div>
                )}
              </div>
            )}

            <div className="veloras-receipt-notes-box">
              <p className="veloras-receipt-section-cap">
                TERMS, CONDITIONS &amp; ADVISORY NOTES
              </p>
              <p className="veloras-receipt-notes-text">
                {receipt.termsAndNotes?.trim() ||
                  'This official receipt acknowledges the above real estate transaction record with Aurelian Private Estates Advisory. All deposits and closing funds are subject to the executed Purchase Agreement, Reservation Terms, or Tenancy Agreement governing the referenced property.'}
              </p>
            </div>

            <footer className="veloras-receipt-footer">
              <div className="veloras-receipt-auth-sig">
                <CheckCircle2 size={18} />
                <div>
                  <strong>Authorized by Aurelian Private Estates</strong>
                  <p>
                    Issued by {receipt.issuedByEmail} · Confidential Client Record
                  </p>
                </div>
              </div>
              <div className="veloras-receipt-doc-stamp">
                <span>Ref ID: {receipt.id}</span>
                <span>Aurelian Private Estates</span>
              </div>
            </footer>
          </div>
        </article>
      </div>
    </div>
  );
}
