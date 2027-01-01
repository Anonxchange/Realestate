import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { VelorasProperty } from '../data/velorasData';

export type DisplayCurrency = 'NATIVE' | 'USD' | 'GBP' | 'EUR' | 'CAD';
export type BaseCurrency = 'USD' | 'GBP' | 'EUR' | 'CAD';

// Institutional FX rates expressed as units per 1 USD
const FX_PER_USD: Record<BaseCurrency, number> = {
  USD: 1,
  GBP: 0.785,
  EUR: 0.92,
  CAD: 1.38,
};

const CURRENCY_SYMBOLS: Record<BaseCurrency, string> = {
  USD: '$',
  GBP: '£',
  EUR: '€',
  CAD: 'CA$',
};

export const CURRENCY_OPTIONS: readonly {
  code: DisplayCurrency;
  label: string;
  shortLabel: string;
}[] = [
  { code: 'NATIVE', label: 'Local Market', shortLabel: 'Local' },
  { code: 'USD', label: 'USD ($)', shortLabel: 'USD' },
  { code: 'GBP', label: 'GBP (£)', shortLabel: 'GBP' },
  { code: 'EUR', label: 'EUR (€)', shortLabel: 'EUR' },
  { code: 'CAD', label: 'CAD (CA$)', shortLabel: 'CAD' },
] as const;

const STORAGE_CURRENCY_KEY = 'aurelian_display_currency';
const STORAGE_COMPARE_KEY = 'aurelian_compare_properties';
const MAX_COMPARE_ITEMS = 3;

export function detectNativeCurrency(
  priceStr: string,
  location?: string
): BaseCurrency {
  const s = (priceStr || '').trim();
  if (s.includes('£')) return 'GBP';
  if (s.includes('€')) return 'EUR';
  if (/CA\$|C\$/i.test(s)) return 'CAD';
  const loc = (location || '').toLowerCase();
  if (loc.includes(', uk') || loc.includes('london') || loc.includes('surrey')) {
    return 'GBP';
  }
  if (
    loc.includes('canada') ||
    loc.includes(', on') ||
    loc.includes(', bc') ||
    loc.includes('toronto') ||
    loc.includes('vancouver')
  ) {
    return 'CAD';
  }
  return 'USD';
}

export function convertCurrencyAmount(
  amount: number,
  from: BaseCurrency,
  to: BaseCurrency
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (from === to) return amount;
  const usdValue = amount / FX_PER_USD[from];
  return usdValue * FX_PER_USD[to];
}

export function formatMoneyCompact(
  amount: number,
  currency: BaseCurrency,
  isMonthlyRent = false
): string {
  const safe = Math.max(0, Math.round(amount));
  const formatted = `${CURRENCY_SYMBOLS[currency]}${safe.toLocaleString('en-US')}`;
  return isMonthlyRent ? `${formatted}/mo` : formatted;
}

interface CurrencyContextValue {
  currency: DisplayCurrency;
  setCurrency: (next: DisplayCurrency) => void;
  formatPropertyPrice: (property: {
    price: string;
    numericPrice: number;
    location?: string;
    category?: string;
  }) => string;
  getConvertedNumericPrice: (property: {
    price: string;
    numericPrice: number;
    location?: string;
  }) => { amount: number; currency: BaseCurrency; isConverted: boolean };
  compareList: VelorasProperty[];
  toggleCompareProperty: (property: VelorasProperty) => {
    added: boolean;
    limitReached?: boolean;
  };
  removeCompareProperty: (propertyId: string) => void;
  clearCompareList: () => void;
  isInCompare: (propertyId: string) => boolean;
  compareModalOpen: boolean;
  setCompareModalOpen: (open: boolean) => void;
  compareNotice: string;
  clearCompareNotice: () => void;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_CURRENCY_KEY);
      if (
        saved === 'NATIVE' ||
        saved === 'USD' ||
        saved === 'GBP' ||
        saved === 'EUR' ||
        saved === 'CAD'
      ) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'NATIVE';
  });

  const [compareList, setCompareList] = useState<VelorasProperty[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_COMPARE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.slice(0, MAX_COMPARE_ITEMS);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [compareNotice, setCompareNotice] = useState('');

  const setCurrency = useCallback((next: DisplayCurrency) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(STORAGE_CURRENCY_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_COMPARE_KEY,
        JSON.stringify(compareList)
      );
    } catch {
      // ignore
    }
  }, [compareList]);

  useEffect(() => {
    if (!compareNotice) return;
    const t = window.setTimeout(() => setCompareNotice(''), 3200);
    return () => window.clearTimeout(t);
  }, [compareNotice]);

  const getConvertedNumericPrice = useCallback(
    (property: { price: string; numericPrice: number; location?: string }) => {
      const nativeCurr = detectNativeCurrency(property.price, property.location);
      const rawNumeric =
        property.numericPrice > 0
          ? property.numericPrice
          : Number((property.price || '').replace(/[^0-9.]/g, '')) || 0;

      if (currency === 'NATIVE' || currency === nativeCurr) {
        return {
          amount: rawNumeric,
          currency: nativeCurr,
          isConverted: false,
        };
      }
      const converted = convertCurrencyAmount(rawNumeric, nativeCurr, currency);
      return {
        amount: converted,
        currency,
        isConverted: true,
      };
    },
    [currency]
  );

  const formatPropertyPrice = useCallback(
    (property: {
      price: string;
      numericPrice: number;
      location?: string;
      category?: string;
    }) => {
      const nativeCurr = detectNativeCurrency(property.price, property.location);
      if (currency === 'NATIVE' || currency === nativeCurr) {
        return property.price;
      }
      const isRent =
        /\/mo|month/i.test(property.price) || property.category === 'For Rent';
      const rawNumeric =
        property.numericPrice > 0
          ? property.numericPrice
          : Number((property.price || '').replace(/[^0-9.]/g, '')) || 0;
      if (rawNumeric <= 0) return property.price;
      const converted = convertCurrencyAmount(rawNumeric, nativeCurr, currency);
      // Clean institutional rounding for high-value prices
      const rounded =
        converted >= 1_000_000
          ? Math.round(converted / 5000) * 5000
          : converted >= 50_000
            ? Math.round(converted / 500) * 500
            : Math.round(converted / 50) * 50;
      return formatMoneyCompact(rounded, currency, isRent);
    },
    [currency]
  );

  const toggleCompareProperty = useCallback(
    (property: VelorasProperty): { added: boolean; limitReached?: boolean } => {
      let result: { added: boolean; limitReached?: boolean } = { added: false };
      setCompareList((prev) => {
        const exists = prev.some((p) => p.id === property.id);
        if (exists) {
          result = { added: false };
          return prev.filter((p) => p.id !== property.id);
        }
        if (prev.length >= MAX_COMPARE_ITEMS) {
          result = { added: false, limitReached: true };
          setCompareNotice(
            'Compare up to 3 residences side-by-side. Remove one from the tray below to add another.'
          );
          return prev;
        }
        result = { added: true };
        return [...prev, property];
      });
      return result;
    },
    []
  );

  const removeCompareProperty = useCallback((propertyId: string) => {
    setCompareList((prev) => prev.filter((p) => p.id !== propertyId));
  }, []);

  const clearCompareList = useCallback(() => {
    setCompareList([]);
    setCompareModalOpen(false);
  }, []);

  const isInCompare = useCallback(
    (propertyId: string) => compareList.some((p) => p.id === propertyId),
    [compareList]
  );

  const clearCompareNotice = useCallback(() => setCompareNotice(''), []);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      setCurrency,
      formatPropertyPrice,
      getConvertedNumericPrice,
      compareList,
      toggleCompareProperty,
      removeCompareProperty,
      clearCompareList,
      isInCompare,
      compareModalOpen,
      setCompareModalOpen,
      compareNotice,
      clearCompareNotice,
    }),
    [
      currency,
      setCurrency,
      formatPropertyPrice,
      getConvertedNumericPrice,
      compareList,
      toggleCompareProperty,
      removeCompareProperty,
      clearCompareList,
      isInCompare,
      compareModalOpen,
      compareNotice,
      clearCompareNotice,
    ]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return ctx;
}
