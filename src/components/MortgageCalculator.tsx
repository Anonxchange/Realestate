import React, { useMemo, useState } from 'react';
import { Calculator, Globe2, TrendingUp } from 'lucide-react';
import type { VelorasProperty } from '../data/velorasData';

type CalcCurrency = 'USD' | 'GBP' | 'CAD';
type CalcMode = 'financing' | 'yield';
type TaxJurisdiction =
  | 'us_standard'
  | 'us_texas'
  | 'nyc_mansion'
  | 'uk_resident'
  | 'uk_non_resident'
  | 'toronto_resident'
  | 'toronto_non_resident';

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

function detectJurisdiction(property: VelorasProperty): TaxJurisdiction {
  const loc = property.location.toLowerCase();
  const curr = detectCurrency(property);
  if (curr === 'GBP') return 'uk_resident';
  if (curr === 'CAD') return 'toronto_resident';
  if (
    loc.includes('new york') ||
    loc.includes('manhattan') ||
    loc.includes('tribeca') ||
    loc.includes('brooklyn')
  ) {
    return 'nyc_mansion';
  }
  if (
    loc.includes('texas') ||
    loc.includes(', tx') ||
    loc.includes('houston') ||
    loc.includes('dallas') ||
    loc.includes('austin') ||
    loc.includes('katy') ||
    loc.includes('woodlands') ||
    loc.includes('cypress') ||
    loc.includes('tomball')
  ) {
    return 'us_texas';
  }
  return 'us_standard';
}

function getSymbol(currency: CalcCurrency): string {
  if (currency === 'GBP') return '£';
  if (currency === 'CAD') return 'CA$';
  return '$';
}

// Standard UK residential SDLT bands (England & Northern Ireland)
function computeUkStampDuty(price: number, nonResident: boolean): number {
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
  if (nonResident) {
    tax += price * 0.02;
  }
  return Math.round(tax);
}

// NYC Graduated Mansion Tax (1.0% to 3.9% for residences >= $1M)
function computeNycMansionTax(price: number): number {
  if (price < 1_000_000) return 0;
  let rate = 0.01;
  if (price >= 25_000_000) rate = 0.039;
  else if (price >= 20_000_000) rate = 0.0375;
  else if (price >= 15_000_000) rate = 0.035;
  else if (price >= 10_000_000) rate = 0.0325;
  else if (price >= 5_000_000) rate = 0.0225;
  else if (price >= 3_000_000) rate = 0.015;
  else if (price >= 2_000_000) rate = 0.0125;
  return Math.round(price * rate);
}

// Ontario + Toronto Municipal LTT + optional 25% Non-Resident Speculation Tax (NRST)
function computeTorontoTransferTax(price: number, nonResident: boolean): number {
  const ltt = Math.round(price * 0.044);
  const nrst = nonResident ? Math.round(price * 0.25) : 0;
  return ltt + nrst;
}

const JURISDICTION_META: Record<
  TaxJurisdiction,
  {
    label: string;
    transferTaxLabel: string;
    legalRate: number;
    defaultPropertyTaxPct: number;
    defaultTransferRate: number;
    defaultCurrency: CalcCurrency;
  }
> = {
  us_standard: {
    label: 'US Standard (State Transfer & Property Tax)',
    transferTaxLabel: 'Est. State & County Transfer Tax',
    legalRate: 0.015,
    defaultPropertyTaxPct: 1.15,
    defaultTransferRate: 0.006,
    defaultCurrency: 'USD',
  },
  us_texas: {
    label: 'Texas (No State Transfer Tax · ~1.9% Property Tax)',
    transferTaxLabel: 'State Transfer Tax (Texas Exempt)',
    legalRate: 0.015,
    defaultPropertyTaxPct: 1.9,
    defaultTransferRate: 0,
    defaultCurrency: 'USD',
  },
  nyc_mansion: {
    label: 'New York City (Graduated Mansion Tax)',
    transferTaxLabel: 'NYC Mansion & Transfer Tax',
    legalRate: 0.018,
    defaultPropertyTaxPct: 1.25,
    defaultTransferRate: 0,
    defaultCurrency: 'USD',
  },
  uk_resident: {
    label: 'UK Resident (England SDLT)',
    transferTaxLabel: 'UK Stamp Duty Land Tax (SDLT)',
    legalRate: 0.005,
    defaultPropertyTaxPct: 0.25,
    defaultTransferRate: 0,
    defaultCurrency: 'GBP',
  },
  uk_non_resident: {
    label: 'UK Overseas Buyer (+2% SDLT Surcharge)',
    transferTaxLabel: 'UK SDLT + 2% Non-Resident Surcharge',
    legalRate: 0.005,
    defaultPropertyTaxPct: 0.25,
    defaultTransferRate: 0,
    defaultCurrency: 'GBP',
  },
  toronto_resident: {
    label: 'Canada / Toronto Resident (LTT)',
    transferTaxLabel: 'Ontario & Municipal Land Transfer Tax',
    legalRate: 0.006,
    defaultPropertyTaxPct: 0.75,
    defaultTransferRate: 0,
    defaultCurrency: 'CAD',
  },
  toronto_non_resident: {
    label: 'Canada / Toronto Foreign Buyer (25% NRST)',
    transferTaxLabel: 'Toronto LTT + 25% Non-Resident Tax',
    legalRate: 0.006,
    defaultPropertyTaxPct: 0.75,
    defaultTransferRate: 0,
    defaultCurrency: 'CAD',
  },
};

export function MortgageCalculator({
  property,
  onRequestPreQualification,
}: MortgageCalculatorProps) {
  const isRental =
    property.category === 'For Rent' || property.price.includes('/mo');
  const basePrice = Math.max(property.numericPrice || 0, 0);

  const initialJurisdiction = detectJurisdiction(property);

  const [mode, setMode] = useState<CalcMode>('financing');
  const [currency, setCurrency] = useState<CalcCurrency>(() =>
    detectCurrency(property)
  );
  const [jurisdiction, setJurisdiction] =
    useState<TaxJurisdiction>(initialJurisdiction);
  const [downPct, setDownPct] = useState(30);
  const [interestRate, setInterestRate] = useState(6.15);
  const [propertyTaxPct, setPropertyTaxPct] = useState(
    () => JURISDICTION_META[initialJurisdiction].defaultPropertyTaxPct
  );
  const [termYears, setTermYears] = useState<15 | 20 | 30>(30);

  // Investor Rental Yield inputs
  const defaultMonthlyRent = Math.max(
    4500,
    Math.round((basePrice * 0.0046) / 500) * 500
  );
  const [monthlyRent, setMonthlyRent] = useState<number>(defaultMonthlyRent);
  const [occupancyPct, setOccupancyPct] = useState<number>(92);
  const [expenseRatioPct, setExpenseRatioPct] = useState<number>(28);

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

    const annualPropertyTax = Math.round((basePrice * propertyTaxPct) / 100);
    const monthlyPropertyTax = Math.round(annualPropertyTax / 12);
    const monthlyInsurance = Math.round((basePrice * 0.003) / 12);
    const totalMonthly = monthlyPI + monthlyPropertyTax + monthlyInsurance;

    const jMeta = JURISDICTION_META[jurisdiction];
    let transferTax = 0;
    if (jurisdiction === 'nyc_mansion') {
      transferTax = computeNycMansionTax(basePrice);
    } else if (jurisdiction === 'uk_resident') {
      transferTax = computeUkStampDuty(basePrice, false);
    } else if (jurisdiction === 'uk_non_resident') {
      transferTax = computeUkStampDuty(basePrice, true);
    } else if (jurisdiction === 'toronto_resident') {
      transferTax = computeTorontoTransferTax(basePrice, false);
    } else if (jurisdiction === 'toronto_non_resident') {
      transferTax = computeTorontoTransferTax(basePrice, true);
    } else if (jMeta.defaultTransferRate > 0) {
      transferTax = Math.round(basePrice * jMeta.defaultTransferRate);
    }

    const legalAndTitleFees = Math.round(basePrice * jMeta.legalRate);
    const closingEstimate = transferTax + legalAndTitleFees;
    const totalCashToClose = downAmount + closingEstimate;

    // Investor Yield & Cap Rate calculations
    const grossAnnualRent = Math.round(monthlyRent * 12 * (occupancyPct / 100));
    const annualOpEx = Math.round(grossAnnualRent * (expenseRatioPct / 100));
    const noi = Math.max(0, grossAnnualRent - annualOpEx - annualPropertyTax);
    const grossYieldPct = basePrice > 0 ? (grossAnnualRent / basePrice) * 100 : 0;
    const netCapRatePct = basePrice > 0 ? (noi / basePrice) * 100 : 0;
    const annualDebtService = monthlyPI * 12;
    const annualCashFlow = noi - annualDebtService;
    const cashOnCashPct =
      totalCashToClose > 0 ? (annualCashFlow / totalCashToClose) * 100 : 0;

    return {
      downAmount,
      loanAmount,
      monthlyPI,
      annualPropertyTax,
      monthlyPropertyTax,
      monthlyInsurance,
      totalMonthly,
      transferTax,
      transferTaxLabel: jMeta.transferTaxLabel,
      legalAndTitleFees,
      closingEstimate,
      totalCashToClose,
      grossAnnualRent,
      annualOpEx,
      noi,
      grossYieldPct,
      netCapRatePct,
      annualCashFlow,
      cashOnCashPct,
    };
  }, [
    basePrice,
    downPct,
    interestRate,
    propertyTaxPct,
    termYears,
    jurisdiction,
    monthlyRent,
    occupancyPct,
    expenseRatioPct,
  ]);

  if (isRental || basePrice <= 0) {
    return null;
  }

  const sym = getSymbol(currency);
  const rentMin = Math.max(2000, Math.round((basePrice * 0.002) / 500) * 500);
  const rentMax = Math.max(rentMin + 5000, Math.round((basePrice * 0.01) / 500) * 500);

  return (
    <div className="veloras-calc-card">
      <div className="veloras-calc-head">
        <div>
          <span className="veloras-calc-kicker">
            <Calculator size={14} aria-hidden="true" />
            Private Advisory Financial Modeling
          </span>
          <h2 className="veloras-calc-title">
            {mode === 'financing'
              ? 'Jumbo Financing & Tax Breakdown'
              : 'Investor Rental Yield & Net Cap Rate'}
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

      {/* Mode Switcher */}
      <div className="veloras-calc-mode-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'financing'}
          className={`veloras-calc-mode-btn${mode === 'financing' ? ' is-active' : ''}`}
          onClick={() => setMode('financing')}
        >
          <Globe2 size={14} />
          <span>Financing &amp; Taxes</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'yield'}
          className={`veloras-calc-mode-btn${mode === 'yield' ? ' is-active' : ''}`}
          onClick={() => setMode('yield')}
        >
          <TrendingUp size={14} />
          <span>Investor Rental Yield &amp; Cap Rate</span>
        </button>
      </div>

      {mode === 'financing' ? (
        <div className="veloras-calc-grid">
          <div className="veloras-calc-controls">
            <div className="veloras-calc-control">
              <div className="veloras-calc-label-row">
                <label htmlFor="calc-jurisdiction">
                  Buyer Tax Jurisdiction &amp; Residency
                </label>
              </div>
              <select
                id="calc-jurisdiction"
                className="form-field w-select veloras-calc-select"
                value={jurisdiction}
                onChange={(e) => {
                  const next = e.target.value as TaxJurisdiction;
                  setJurisdiction(next);
                  setCurrency(JURISDICTION_META[next].defaultCurrency);
                  setPropertyTaxPct(JURISDICTION_META[next].defaultPropertyTaxPct);
                }}
              >
                {(
                  Object.keys(JURISDICTION_META) as TaxJurisdiction[]
                ).map((key) => (
                  <option key={key} value={key}>
                    {JURISDICTION_META[key].label}
                  </option>
                ))}
              </select>
            </div>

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
                max={100}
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
                <label htmlFor="calc-tax">Annual Property Tax Rate</label>
                <strong>
                  {propertyTaxPct.toFixed(2)}% ({sym}
                  {breakdown.annualPropertyTax.toLocaleString()}/yr)
                </strong>
              </div>
              <input
                id="calc-tax"
                type="range"
                min={0.1}
                max={3.5}
                step={0.05}
                value={propertyTaxPct}
                onChange={(e) => setPropertyTaxPct(Number(e.target.value))}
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
              <span>Estimated Monthly Carrying Cost (Incl. Tax)</span>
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
                <dt>Property Tax ({propertyTaxPct.toFixed(2)}%/yr)</dt>
                <dd className="veloras-tabular">
                  {sym}
                  {breakdown.monthlyPropertyTax.toLocaleString()}/mo
                </dd>
              </div>
              <div>
                <dt>Homeowners Insurance</dt>
                <dd className="veloras-tabular">
                  {sym}
                  {breakdown.monthlyInsurance.toLocaleString()}/mo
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
                <dt>{breakdown.transferTaxLabel}</dt>
                <dd className="veloras-tabular">
                  {sym}
                  {breakdown.transferTax.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt>Title &amp; Legal Closing Fees</dt>
                <dd className="veloras-tabular">
                  {sym}
                  {breakdown.legalAndTitleFees.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt>Total Cash to Close (Incl. Taxes)</dt>
                <dd className="veloras-tabular">
                  {sym}
                  {breakdown.totalCashToClose.toLocaleString()}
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
      ) : (
        <div className="veloras-calc-grid">
          <div className="veloras-calc-controls">
            <div className="veloras-calc-control">
              <div className="veloras-calc-label-row">
                <label htmlFor="calc-rent">Projected Monthly Luxury Rent</label>
                <strong>
                  {sym}
                  {monthlyRent.toLocaleString()}/mo
                </strong>
              </div>
              <input
                id="calc-rent"
                type="range"
                min={rentMin}
                max={rentMax}
                step={500}
                value={Math.min(rentMax, Math.max(rentMin, monthlyRent))}
                onChange={(e) => setMonthlyRent(Number(e.target.value))}
                className="veloras-calc-slider"
              />
            </div>

            <div className="veloras-calc-control">
              <div className="veloras-calc-label-row">
                <label htmlFor="calc-occ">Annual Occupancy Rate</label>
                <strong>{occupancyPct}%</strong>
              </div>
              <input
                id="calc-occ"
                type="range"
                min={50}
                max={100}
                step={1}
                value={occupancyPct}
                onChange={(e) => setOccupancyPct(Number(e.target.value))}
                className="veloras-calc-slider"
              />
            </div>

            <div className="veloras-calc-control">
              <div className="veloras-calc-label-row">
                <label htmlFor="calc-opex">
                  Operating Expenses (HOA, Insurance, Mgmt)
                </label>
                <strong>{expenseRatioPct}% of Gross</strong>
              </div>
              <input
                id="calc-opex"
                type="range"
                min={10}
                max={55}
                step={1}
                value={expenseRatioPct}
                onChange={(e) => setExpenseRatioPct(Number(e.target.value))}
                className="veloras-calc-slider"
              />
            </div>

            <div className="veloras-calc-control">
              <div className="veloras-calc-label-row">
                <label htmlFor="calc-yield-tax">Annual Property Tax Rate</label>
                <strong>
                  {propertyTaxPct.toFixed(2)}% ({sym}
                  {breakdown.annualPropertyTax.toLocaleString()}/yr)
                </strong>
              </div>
              <input
                id="calc-yield-tax"
                type="range"
                min={0.1}
                max={3.5}
                step={0.05}
                value={propertyTaxPct}
                onChange={(e) => setPropertyTaxPct(Number(e.target.value))}
                className="veloras-calc-slider"
              />
            </div>
          </div>

          <div className="veloras-calc-summary">
            <div className="veloras-calc-monthly-box">
              <span>Projected Net Cap Rate (After Property Tax)</span>
              <strong className="veloras-tabular">
                {breakdown.netCapRatePct.toFixed(2)}%
              </strong>
            </div>

            <dl className="veloras-calc-ledger">
              <div>
                <dt>Gross Rental Yield</dt>
                <dd className="veloras-tabular">
                  {breakdown.grossYieldPct.toFixed(2)}%
                </dd>
              </div>
              <div>
                <dt>Effective Gross Annual Rent</dt>
                <dd className="veloras-tabular">
                  {sym}
                  {breakdown.grossAnnualRent.toLocaleString()}/yr
                </dd>
              </div>
              <div>
                <dt>Annual Property Tax ({propertyTaxPct.toFixed(2)}%)</dt>
                <dd className="veloras-tabular">
                  −{sym}
                  {breakdown.annualPropertyTax.toLocaleString()}/yr
                </dd>
              </div>
              <div>
                <dt>Operating Expenses</dt>
                <dd className="veloras-tabular">
                  −{sym}
                  {breakdown.annualOpEx.toLocaleString()}/yr
                </dd>
              </div>
              <div className="is-highlight">
                <dt>Net Operating Income (NOI)</dt>
                <dd className="veloras-tabular">
                  {sym}
                  {breakdown.noi.toLocaleString()}/yr
                </dd>
              </div>
              <div>
                <dt>
                  Leveraged Cash-on-Cash ({downPct}% Down)
                </dt>
                <dd className="veloras-tabular">
                  {breakdown.cashOnCashPct >= 0 ? '+' : ''}
                  {breakdown.cashOnCashPct.toFixed(2)}%
                </dd>
              </div>
            </dl>

            <button
              type="button"
              className="veloras-portal-primary-btn sm"
              style={{ width: '100%' }}
              onClick={() => onRequestPreQualification(property)}
            >
              Request Full Institutional Pro-Forma
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
