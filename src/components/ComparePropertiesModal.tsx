import React, { useEffect } from 'react';
import {
  ArrowRight,
  BedDouble,
  Bath,
  Maximize2,
  MapPin,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import type { VelorasProperty } from '../data/velorasData';
import {
  CURRENCY_OPTIONS,
  formatMoneyCompact,
  useCurrency,
} from '../context/CurrencyContext';

interface ComparePropertiesModalProps {
  onSelectProperty: (property: VelorasProperty) => void;
}

function parseSqftNumber(sqftStr: string): number {
  const num = Number((sqftStr || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function estimateMonthlyCarryingCost(
  priceAmount: number,
  isRent: boolean
): number {
  if (priceAmount <= 0) return 0;
  if (isRent) return priceAmount;
  // Institutional benchmark: 30% down, 6.25% 30-yr mortgage + ~1.1% property tax/insurance/HOA
  const principal = priceAmount * 0.7;
  const r = 0.0625 / 12;
  const n = 360;
  const pi = (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);
  const carry = (priceAmount * 0.011) / 12;
  return Math.round(pi + carry);
}

export function ComparePropertiesModal({
  onSelectProperty,
}: ComparePropertiesModalProps) {
  const {
    currency,
    setCurrency,
    compareList,
    removeCompareProperty,
    clearCompareList,
    compareModalOpen,
    setCompareModalOpen,
    formatPropertyPrice,
    getConvertedNumericPrice,
    compareNotice,
    clearCompareNotice,
  } = useCurrency();

  useEffect(() => {
    if (!compareModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCompareModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [compareModalOpen, setCompareModalOpen]);

  if (compareList.length === 0 && !compareNotice) return null;

  return (
    <>
      {compareNotice && (
        <div
          role="status"
          className="veloras-compare-toast"
          onClick={clearCompareNotice}
        >
          <Scale size={14} />
          <span>{compareNotice}</span>
        </div>
      )}

      {/* Floating Bottom Compare Tray */}
      {compareList.length > 0 && !compareModalOpen && (
        <div className="veloras-compare-tray" role="region" aria-label="Property Comparison Tray">
          <div className="veloras-compare-tray-left">
            <span className="veloras-compare-tray-badge">
              <Scale size={13} />
              Compare ({compareList.length}/3)
            </span>
            <div className="veloras-compare-tray-thumbs">
              {compareList.map((prop) => (
                <div key={prop.id} className="veloras-compare-tray-chip">
                  <img src={prop.image} alt={prop.title} />
                  <span className="veloras-compare-tray-chip-title">
                    {prop.title}
                  </span>
                  <button
                    type="button"
                    className="veloras-compare-tray-chip-remove"
                    aria-label={`Remove ${prop.title} from comparison`}
                    onClick={() => removeCompareProperty(prop.id)}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="veloras-compare-tray-actions">
            <button
              type="button"
              className="veloras-compare-tray-clear"
              onClick={clearCompareList}
            >
              Clear
            </button>
            <button
              type="button"
              className="veloras-compare-tray-btn"
              onClick={() => setCompareModalOpen(true)}
            >
              Compare Side-by-Side
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Full Side-by-Side Comparison Matrix Modal */}
      {compareModalOpen && compareList.length > 0 && (
        <div
          className="veloras-compare-backdrop"
          onClick={() => setCompareModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Side-by-Side Residence Comparison"
        >
          <div
            className="veloras-compare-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="veloras-compare-modal-head">
              <div>
                <p className="veloras-compare-modal-eyebrow">
                  Aurelian Private Advisory Desk
                </p>
                <h2 className="veloras-compare-modal-title">
                  Side-by-Side Residence Comparison
                </h2>
              </div>
              <div className="veloras-compare-modal-head-right">
                <label className="veloras-compare-currency-wrap">
                  <span>Currency</span>
                  <select
                    value={currency}
                    onChange={(e) =>
                      setCurrency(e.target.value as typeof currency)
                    }
                    className="veloras-compare-currency-select"
                  >
                    {CURRENCY_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="veloras-compare-modal-close"
                  onClick={() => setCompareModalOpen(false)}
                  aria-label="Close comparison"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="veloras-compare-grid-scroll">
              <div
                className="veloras-compare-grid"
                style={{
                  gridTemplateColumns: `repeat(${compareList.length}, minmax(260px, 1fr))`,
                }}
              >
                {compareList.map((prop) => {
                  const isRent =
                    /\/mo|month/i.test(prop.price) ||
                    prop.category === 'For Rent';
                  const converted = getConvertedNumericPrice(prop);
                  const sqftNum = parseSqftNumber(prop.sqft);
                  const pricePerSqft =
                    !isRent && sqftNum > 0 && converted.amount > 0
                      ? Math.round(converted.amount / sqftNum)
                      : 0;
                  const estMonthly = estimateMonthlyCarryingCost(
                    converted.amount,
                    isRent
                  );

                  return (
                    <article key={prop.id} className="veloras-compare-col">
                      <div className="veloras-compare-col-media">
                        <img src={prop.image} alt={prop.title} />
                        <span className="veloras-compare-col-status">
                          {prop.category}
                        </span>
                        <button
                          type="button"
                          className="veloras-compare-col-remove"
                          onClick={() => removeCompareProperty(prop.id)}
                          aria-label={`Remove ${prop.title}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <div className="veloras-compare-col-body">
                        <h3 className="veloras-compare-col-title">
                          {prop.title}
                        </h3>
                        <p className="veloras-compare-col-loc">
                          <MapPin size={12} />
                          {prop.location}
                        </p>

                        <div className="veloras-compare-col-price">
                          {formatPropertyPrice(prop)}
                          {converted.isConverted && (
                            <span className="veloras-compare-orig-price">
                              Orig: {prop.price}
                            </span>
                          )}
                        </div>

                        <dl className="veloras-compare-metrics">
                          <div>
                            <dt>
                              <BedDouble size={13} /> Bedrooms
                            </dt>
                            <dd>{prop.beds}</dd>
                          </div>
                          <div>
                            <dt>
                              <Bath size={13} /> Bathrooms
                            </dt>
                            <dd>{prop.baths}</dd>
                          </div>
                          <div>
                            <dt>
                              <Maximize2 size={13} /> Interior Area
                            </dt>
                            <dd>{prop.sqft}</dd>
                          </div>
                          <div>
                            <dt>Price / Sq.Ft.</dt>
                            <dd>
                              {pricePerSqft > 0
                                ? formatMoneyCompact(
                                    pricePerSqft,
                                    converted.currency
                                  )
                                : isRent
                                  ? 'Lease Mandate'
                                  : 'Upon Request'}
                            </dd>
                          </div>
                          <div>
                            <dt>
                              {isRent ? 'Monthly Lease' : 'Est. Monthly Carry*'}
                            </dt>
                            <dd>
                              {estMonthly > 0
                                ? formatMoneyCompact(
                                    estMonthly,
                                    converted.currency,
                                    true
                                  )
                                : '—'}
                            </dd>
                          </div>
                        </dl>

                        <button
                          type="button"
                          className="veloras-compare-col-cta"
                          onClick={() => {
                            setCompareModalOpen(false);
                            onSelectProperty(prop);
                          }}
                        >
                          Open Residence Dossier
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="veloras-compare-modal-foot">
              <p>
                *Estimated monthly carrying cost assumes 30% down payment, 6.25%
                fixed 30-year institutional financing, plus estimated annual tax
                &amp; estate insurance (~1.1%). FX conversions are indicative.
              </p>
              <button
                type="button"
                className="veloras-compare-tray-clear"
                onClick={clearCompareList}
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
