import React from 'react';
import { FileCheck2, Lock, Scale, ShieldCheck } from 'lucide-react';
import type { VelorasRoute } from './Navbar';

interface LegalPageProps {
  onNavigateRoute: (route: VelorasRoute) => void;
}

export function PrivacyPolicyPage({ onNavigateRoute }: LegalPageProps) {
  return (
    <section className="veloras-legal-page section-padding">
      <div className="w-layout-blockcontainer container w-container">
        <div className="veloras-legal-shell">
          <header className="veloras-legal-header">
            <span className="veloras-legal-kicker">
              <ShieldCheck size={15} /> Global Client Confidentiality &amp; Data Protection
            </span>
            <h1 className="veloras-legal-title">Privacy Policy</h1>
            <p className="veloras-legal-meta">
              Effective Date: January 1, 2026 · Aurelian Private Estates, Inc.
            </p>
          </header>

          <div className="veloras-legal-grid">
            <article className="veloras-legal-card">
              <h2>1. Information We Collect</h2>
              <p>
                Aurelian Private Estates collects only the information necessary to
                deliver discreet real estate advisory, private viewing coordination,
                off-market portfolio access, and transaction documentation. This
                includes client contact details, acquisition preferences, executed
                Non-Disclosure Agreements (NDAs), Proof of Funds (POF) letters,
                confidential Letters of Intent (LOIs), and identity verification
                materials required under applicable anti-money-laundering (AML) laws.
              </p>
            </article>

            <article className="veloras-legal-card">
              <h2>2. Encrypted Deal Room &amp; Private Storage</h2>
              <p>
                Sensitive client materials — including Proof of Funds letters, bank
                reference certificates, signed Letters of Intent, escrow receipts,
                and transaction dossiers — are stored in private, access-controlled
                encrypted buckets accessible strictly via short-lived signed URLs to
                the verified client and authorized Managing Partners. We never sell,
                rent, or syndicate private client dossiers to third-party data
                brokers.
              </p>
            </article>

            <article className="veloras-legal-card">
              <h2>3. International Compliance (GDPR, UK GDPR &amp; CCPA)</h2>
              <p>
                Clients residing in the European Economic Area, the United Kingdom,
                California, and Canada retain full statutory rights to request
                access to, correction of, portability of, or deletion of personal
                records (subject to mandatory statutory brokerage and AML retention
                periods). To exercise any data right, contact our Privacy &amp;
                Compliance Desk at{' '}
                <a href="mailto:privacy@aurelianestates.com">
                  privacy@aurelianestates.com
                </a>{' '}
                or call <a href="tel:+16452191559">+1 645 219 1559</a>.
              </p>
            </article>

            <article className="veloras-legal-card">
              <h2>4. AML / KYC Verification &amp; Co-Brokerage Disclosure</h2>
              <p>
                Where required by U.S. FinCEN real estate reporting directives, UK
                HMRC Money Laundering Regulations, or Canadian FINTRAC compliance
                rules, Aurelian Private Estates may verify beneficial ownership and
                source of funds solely for transaction compliance and closing
                counsel coordination.
              </p>
            </article>
          </div>

          <footer className="veloras-legal-footer">
            <button
              type="button"
              className="veloras-btn-outline-sm"
              onClick={() => onNavigateRoute('/terms')}
            >
              Read Terms of Service &amp; Compliance
            </button>
            <button
              type="button"
              className="veloras-btn-primary-sm"
              onClick={() => onNavigateRoute('/contact')}
            >
              Contact Private Compliance Desk
            </button>
          </footer>
        </div>
      </div>
    </section>
  );
}

export function TermsOfServicePage({ onNavigateRoute }: LegalPageProps) {
  return (
    <section className="veloras-legal-page section-padding">
      <div className="w-layout-blockcontainer container w-container">
        <div className="veloras-legal-shell">
          <header className="veloras-legal-header">
            <span className="veloras-legal-kicker">
              <Scale size={15} /> Brokerage Governance, E-Signature &amp; Market Disclosures
            </span>
            <h1 className="veloras-legal-title">Terms of Service &amp; Disclosures</h1>
            <p className="veloras-legal-meta">
              Effective Date: January 1, 2026 · Aurelian Private Estates, Inc.
            </p>
          </header>

          <div className="veloras-legal-grid">
            <article className="veloras-legal-card">
              <h2>
                <FileCheck2 size={18} /> 1. Non-Binding Letters of Intent &amp; ESIGN Consent
              </h2>
              <p>
                Confidential Offers and Letters of Intent (&ldquo;LOIs&rdquo;) submitted
                through Aurelian Private Estates represent non-binding commercial
                expressions of interest unless explicitly stated otherwise in a
                fully executed definitive Purchase and Sale Agreement (&ldquo;PSA&rdquo;)
                prepared by licensed legal counsel. Electronic signatures affixed
                through our portal carry full evidentiary validity for NDAs and LOIs
                under the U.S. ESIGN Act, UETA, UK Electronic Communications Act,
                and Canadian PIPEDA/electronic commerce statutes.
              </p>
            </article>

            <article className="veloras-legal-card">
              <h2>
                <Lock size={18} /> 2. Off-Market Confidentiality &amp; Non-Circumvention
              </h2>
              <p>
                Access to Aurelian&apos;s Private Off-Market Vault is conditioned on
                strict confidentiality. Clients agree not to distribute pocket-listing
                addresses, architectural plans, ownership identities, or financial
                memoranda to unauthorized third parties or bypass Aurelian Private
                Estates on any property introduced through the platform.
              </p>
            </article>

            <article className="veloras-legal-card">
              <h2>3. Fair Housing, Equal Opportunity &amp; Listing Accuracy</h2>
              <p>
                Aurelian Private Estates fully supports the principles of the U.S.
                Fair Housing Act, the Equal Opportunity Act, and equivalent
                anti-discrimination housing laws across the United Kingdom, Canada,
                and Europe. All measurements, floor plans, tax estimates, mortgage
                simulations, and pricing are provided for informational purposes
                only and remain subject to independent buyer verification, prior
                sale, price adjustment, or withdrawal without notice.
              </p>
            </article>

            <article className="veloras-legal-card">
              <h2>4. Canadian CREA / MLS® &amp; International Co-Brokerage Notice</h2>
              <p>
                For listings in Canada, the trademarks REALTOR®, REALTORS®, and the
                REALTOR® logo are controlled by The Canadian Real Estate Association
                (CREA). The trademarks MLS®, Multiple Listing Service®, and
                associated logos are owned by CREA and identify the quality of
                services provided by licensed real estate professionals. Cross-border
                transactions outside our primary jurisdictions are executed in
                cooperation with locally licensed affiliate brokerages and escrow
                counsel.
              </p>
            </article>
          </div>

          <footer className="veloras-legal-footer">
            <button
              type="button"
              className="veloras-btn-outline-sm"
              onClick={() => onNavigateRoute('/privacy')}
            >
              View Privacy Policy
            </button>
            <button
              type="button"
              className="veloras-btn-primary-sm"
              onClick={() => onNavigateRoute('/contact')}
            >
              Speak with Managing Partner
            </button>
          </footer>
        </div>
      </div>
    </section>
  );
}
