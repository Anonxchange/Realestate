import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';

export function SellerValuationSection() {
  const { user, profile, submitSellerValuation } = useFirebase();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [propertyAddress, setPropertyAddress] = useState('');
  const [marketCurrency, setMarketCurrency] = useState<'USD' | 'GBP' | 'CAD'>(
    'USD'
  );
  const [estimatedValue, setEstimatedValue] = useState('');
  const [beds, setBeds] = useState('');
  const [baths, setBaths] = useState('');
  const [sqft, setSqft] = useState('');
  const [timeline, setTimeline] = useState('3–6 Months');
  const [discreetOffMarket, setDiscreetOffMarket] = useState(true);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  useEffect(() => {
    if (profile || user) {
      setFullName((prev) => prev || profile?.displayName || user?.displayName || '');
      setEmail((prev) => prev || profile?.email || user?.email || '');
      setPhone((prev) => prev || profile?.phone || '');
    }
  }, [profile, user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorText('');
    if (!fullName.trim() || !email.trim() || !propertyAddress.trim()) {
      setErrorText(
        'Please enter your name, email address, and property address.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitSellerValuation({
        fullName,
        email,
        phone,
        propertyAddress,
        marketCurrency,
        estimatedValue,
        beds,
        baths,
        sqft,
        timeline,
        discreetOffMarket,
        notes,
      });
      setSubmittedId(created.id);
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Unable to submit valuation request right now.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="veloras-valuation-section">
      <div className="w-layout-blockcontainer container w-container">
        <div className="veloras-valuation-card">
          <div className="veloras-valuation-intro">
            <span className="veloras-valuation-kicker">
              <Lock size={14} aria-hidden="true" />
              Confidential Seller Representation
            </span>
            <h2 className="veloras-valuation-heading">
              Request a Private Estate Valuation
            </h2>
            <p className="veloras-valuation-copy">
              Whether you are considering a quiet off-market placement to
              vetted family offices or a bespoke international launch, our
              managing partners prepare a private comparative valuation within
              24 hours.
            </p>
            <ul className="veloras-valuation-pillars">
              <li>
                <ShieldCheck size={16} aria-hidden="true" />
                <span>
                  100% confidential pocket-listing option (no public MLS
                  exposure)
                </span>
              </li>
              <li>
                <ShieldCheck size={16} aria-hidden="true" />
                <span>
                  Direct placement to NDA-verified high-net-worth buyers across
                  US, UK &amp; Canada
                </span>
              </li>
              <li>
                <ShieldCheck size={16} aria-hidden="true" />
                <span>
                  Architectural photography, cinema film, and private bespoke
                  dossiers included
                </span>
              </li>
            </ul>
          </div>

          <div className="veloras-valuation-form-wrap">
            {submittedId ? (
              <div className="veloras-showing-success">
                <CheckCircle2
                  size={38}
                  className="veloras-showing-success-icon"
                />
                <h3>Confidential Dossier Requested</h3>
                <p>
                  Thank you, <strong>{fullName}</strong>. Our Senior Managing
                  Partner has received your private valuation intake for{' '}
                  <strong>{propertyAddress}</strong> and will reach out within
                  24 hours.
                </p>
                <p className="veloras-showing-ref">Dossier Ref: {submittedId}</p>
                <button
                  type="button"
                  className="veloras-portal-outline-btn sm"
                  onClick={() => {
                    setSubmittedId('');
                    setPropertyAddress('');
                    setEstimatedValue('');
                    setNotes('');
                  }}
                >
                  Submit Another Residence
                </button>
              </div>
            ) : (
              <form className="veloras-valuation-form" onSubmit={handleSubmit}>
                <div className="veloras-admin-form-grid">
                  <div className="single-field-wrapper">
                    <label htmlFor="val-name">Property Owner Name *</label>
                    <input
                      id="val-name"
                      type="text"
                      className="form-field w-input"
                      placeholder="Victoria Vance"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="val-email">Private Email *</label>
                    <input
                      id="val-email"
                      type="email"
                      className="form-field w-input"
                      placeholder="owner@privateoffice.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="val-phone">Direct Telephone</label>
                    <input
                      id="val-phone"
                      type="tel"
                      className="form-field w-input"
                      placeholder="+1 645 219 1559"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="val-currency">Market Currency</label>
                    <select
                      id="val-currency"
                      className="form-field w-select"
                      value={marketCurrency}
                      onChange={(e) =>
                        setMarketCurrency(
                          e.target.value as 'USD' | 'GBP' | 'CAD'
                        )
                      }
                    >
                      <option value="USD">United States (USD · $)</option>
                      <option value="GBP">United Kingdom (GBP · £)</option>
                      <option value="CAD">Canada (CAD · CA$)</option>
                    </select>
                  </div>
                  <div className="single-field-wrapper veloras-field-span-2">
                    <label htmlFor="val-address">
                      Estate Address or Enclave *
                    </label>
                    <input
                      id="val-address"
                      type="text"
                      className="form-field w-input"
                      placeholder="e.g. 9421 Sunset Blvd, Beverly Hills, CA / Mayfair W1K"
                      required
                      value={propertyAddress}
                      onChange={(e) => setPropertyAddress(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="val-estimate">
                      Approximate Target Valuation
                    </label>
                    <input
                      id="val-estimate"
                      type="text"
                      className="form-field w-input"
                      placeholder="e.g. $8,500,000 or £6,200,000"
                      value={estimatedValue}
                      onChange={(e) => setEstimatedValue(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="val-timeline">Preferred Timeline</label>
                    <select
                      id="val-timeline"
                      className="form-field w-select"
                      value={timeline}
                      onChange={(e) => setTimeline(e.target.value)}
                    >
                      <option value="Immediate (0–30 Days)">
                        Immediate (0–30 Days)
                      </option>
                      <option value="1–3 Months">1–3 Months</option>
                      <option value="3–6 Months">3–6 Months</option>
                      <option value="6–12 Months / Exploratory">
                        6–12 Months / Exploratory
                      </option>
                    </select>
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="val-specs">Bedrooms / Bathrooms</label>
                    <div className="veloras-valuation-mini-pair">
                      <input
                        id="val-specs"
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. 6 Beds"
                        value={beds}
                        onChange={(e) => setBeds(e.target.value)}
                      />
                      <input
                        type="text"
                        aria-label="Bathrooms"
                        className="form-field w-input"
                        placeholder="e.g. 7 Baths"
                        value={baths}
                        onChange={(e) => setBaths(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="val-sqft">Approx. Interior Sq.Ft</label>
                    <input
                      id="val-sqft"
                      type="text"
                      className="form-field w-input"
                      placeholder="e.g. 7,800 sq.ft"
                      value={sqft}
                      onChange={(e) => setSqft(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper veloras-field-span-2">
                    <label htmlFor="val-notes">
                      Architectural Highlights &amp; Confidentiality Notes
                    </label>
                    <textarea
                      id="val-notes"
                      className="form-field message w-input"
                      rows={3}
                      placeholder="Recent renovations, lot acreage, tenant status, or private showing rules..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>

                <label className="veloras-checkbox-row" style={{ marginTop: 14 }}>
                  <input
                    type="checkbox"
                    checked={discreetOffMarket}
                    onChange={(e) => setDiscreetOffMarket(e.target.checked)}
                  />
                  <span>
                    Prefer discreet / off-market placement to verified buyers
                    only
                  </span>
                </label>

                {errorText && (
                  <p className="veloras-portal-error" role="alert">
                    {errorText}
                  </p>
                )}

                <div className="veloras-form-footer-row">
                  <button
                    type="submit"
                    className="veloras-portal-primary-btn"
                    disabled={submitting}
                  >
                    {submitting
                      ? 'Submitting Confidentially...'
                      : 'Request Private Valuation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
