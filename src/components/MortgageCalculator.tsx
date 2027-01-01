import React, { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import type { VelorasProperty } from '../data/velorasData';

type CalcCurrency = 'USD' | 'GBP' | 'CAD';

interface MortgageCalculatorProps {
  property: VelorasProperty;
  onRequestPreQualification: (property: VelorasProperty) => void;
}

function detectCurrency(property: VelorasProperty): CalcCurrency {
  const price = property.price.trim();
  const loc = property.location.toLowerCase();
  if (
    price.startsWith('£') ||
    loc.includes('united kingdom') ||
    loc.includes('london') ||
    loc.includes('surrey') ||
    loc.includes('cotswolds')
  ) {
    return 'GBP';
  }
  if (
    price.startsWith('CA$') ||
    price.startsWith('C$') ||
    loc.includes('canada') ||
    loc.includes('toronto') ||
    loc.includes('vancouver') ||
    loc.includes('montreal') ||
    loc.includes('ontario')
  ) {
    return 'CAD';
  }
  return 'USD';
}

function getSymbol(currency: CalcCurrency): string {
  if (currency === 'GBP') return '£';
  if (currency === 'CAD') return 'CA$';
  return '$';
}

// Standard UK residential SDLT bands (England & Northern Ireland)
function computeUkStampDuty(price: number): number {
  if (price <= 250000) return 0;
  let tax = 0;
  if (price > 250000) {
    tax += Math.min(price - 250000, 675000) * 0.05;
  }
  if (price > 925000) {
    tax += Math.min(price - 925000, 575000) * 0.1;
  }
  if (price > 1500000) {
    tax += (price - 1500000) * 0.12;
  }
  return Math.round(tax);
}

export function MortgageCalculator({
  property,
  onRequestPreQualification,
}: MortgageCalculatorProps) {
  const isRental =
    property.category === 'For Rent' || property.price.includes('/mo');
  const [currency, setCurrency] = useState<CalcCurrency>(() =>
    detectCurrency(property)
  );
  const [downPct, setDownPct] = useState(25);
  const [interestRate, setInterestRate] = useState(6.15);
  const [termYears, setTermYears] = useState<15 | 20 | 30>(30);

  const basePrice = Math.max(property.numericPrice || 0, 0);

  const breakdown = useMemo(() => {
    const downAmount = Math.round((basePrice * downPct) / 100);
    const loanAmount = Math.max(0, basePrice - downAmount);
    const monthlyRate = interestRate / 100 / 12;
    const totalMonths = termYears * 12;

    const monthlyPI =
      loanAmount === 0
        ? 0
        : monthlyRate === 0
          ? Math.round(loanAmount / totalMonths)
          : Math.round(
              (loanAmount *
                (monthlyRate * Math.pow(1 + monthlyRate, totalMonths))) /
                (Math.pow(1 + monthlyRate, totalMonths) - 1)
            );

    const annualTaxRate =
      currency === 'GBP' ? 0.0025 : currency === 'CAD' ? 0.0075 : 0.011;
    const monthlyTaxIns = Math.round((basePrice * (annualTaxRate + 0.003)) / 12);
    const totalMonthly = monthlyPI + monthlyTaxIns;

    const closingEstimate =
      currency === 'GBP'
        ? computeUkStampDuty(basePrice) + Math.round(basePrice * 0.005)
        : currency === 'CAD'
          ? Math.round(basePrice * 0.024)
          : Math.round(basePrice * 0.022);

    const closingLabel =
      currency === 'GBP'
        ? 'Est. UK Stamp Duty (SDLT) & Legal'
        : currency === 'CAD'
          ? 'Est. Land Transfer Tax & Closing'
          : 'Est. Buyer Closing & Title Costs';

    return {
      downAmount,
      loanAmount,
      monthlyPI,
      monthlyTaxIns,
      totalMonthly,
      closingEstimate,
      closingLabel,
    };
  }, [basePrice, downPct, interestRate, termYears, currency]);

  if (isRental || basePrice <= 0) {
    return null;
  }

  const sym = getSymbol(currency);

  return (
    <div className="veloras-calc-card">
      <div className="veloras-calc-head">
        <div>
          <span className="veloras-calc-kicker">
            <Calculator size={14} aria-hidden="true" />
            Private Financing &amp; Closing Estimator
          </span>
          <h2 className="veloras-calc-title">
            Jumbo Mortgage &amp; Acquisition Cost
          </h2>
        </div>

        <div className="veloras-calc-currency-tabs" role="group" aria-label="Currency">
          {(['USD', 'GBP', 'CAD'] as const).map((code) => (
            <button
              key={code}
              type="button"
              className={`veloras-calc-curr-btn${currency === code ? ' is-active' : ''}`}
              onClick={() => setCurrency(code)}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      <div className="veloras-calc-grid">
        <div className="veloras-calc-controls">
          <div className="veloras-calc-control">
            <div className="veloras-calc-label-row">
              <label htmlFor="calc-down">Down Payment</label>
              <strong>
                {downPct}% ({sym}
                {breakdown.downAmount.toLocaleString()})
              </strong>
            </div>
            <input
              id="calc-down"
              type="range"
              min={10}
              max={80}
              step={5}
              value={downPct}
              onChange={(e) => setDownPct(Number(e.target.value))}
              className="veloras-calc-slider"
            />
          </div>

          <div className="veloras-calc-control">
            <div className="veloras-calc-label-row">
              <label htmlFor="calc-rate">Private Bank Rate (APR)</label>
              <strong>{interestRate.toFixed(2)}%</strong>
            </div>
            <input
              id="calc-rate"
              type="range"
              min={3.5}
              max={9.0}
              step={0.05}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="veloras-calc-slider"
            />
          </div>

          <div className="veloras-calc-control">
            <div className="veloras-calc-label-row">
              <span>Amortization Term</span>
              <strong>{termYears} Years Fixed</strong>
            </div>
            <div className="veloras-calc-term-row">
              {([15, 20, 30] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  className={`veloras-calc-term-btn${termYears === yr ? ' is-active' : ''}`}
                  onClick={() => setTermYears(yr)}
                >
                  {yr} yr
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="veloras-calc-summary">
          <div className="veloras-calc-monthly-box">
            <span>Estimated Monthly Payment</span>
            <strong className="veloras-tabular">
              {sym}
              {breakdown.totalMonthly.toLocaleString()}/mo
            </strong>
          </div>

          <dl className="veloras-calc-ledger">
            <div>
              <dt>Principal &amp; Interest</dt>
              <dd className="veloras-tabular">
                {sym}
                {breakdown.monthlyPI.toLocaleString()}/mo
              </dd>
            </div>
            <div>
              <dt>Est. Tax &amp; Insurance</dt>
              <dd className="veloras-tabular">
                {sym}
                {breakdown.monthlyTaxIns.toLocaleString()}/mo
              </dd>
            </div>
            <div>
              <dt>Financed Loan Principal</dt>
              <dd className="veloras-tabular">
                {sym}
                {breakdown.loanAmount.toLocaleString()}
              </dd>
            </div>
            <div className="is-highlight">
              <dt>{breakdown.closingLabel}</dt>
              <dd className="veloras-tabular">
                {sym}
                {breakdown.closingEstimate.toLocaleString()}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            className="veloras-portal-primary-btn sm"
            style={{ width: '100%' }}
            onClick={() => onRequestPreQualification(property)}
          >
            Request Private Banking Introduction
          </button>
        </div>
      </div>

      <p className="veloras-calc-disclaimer">
        Illustrative estimate only. Actual private-bank terms, jumbo LTV
        thresholds, and municipal transfer taxes vary by jurisdiction and buyer
        residency status.
      </p>
    </div>
  );
}
