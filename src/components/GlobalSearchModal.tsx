import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BedDouble,
  Bath,
  BellPlus,
  Check,
  MapPin,
  Maximize2,
  Search,
  X,
} from 'lucide-react';
import type { VelorasProperty } from '../data/velorasData';
import { useCurrency } from '../context/CurrencyContext';
import { useFirebase } from '../context/FirebaseContext';

interface GlobalSearchModalProps {
  open: boolean;
  properties: VelorasProperty[];
  onClose: () => void;
  onSelectProperty: (property: VelorasProperty) => void;
  onBrowseCategory: (route: '/buy' | '/rent' | '/new-development') => void;
}

const QUICK_FILTERS = [
  { label: 'All Estates', query: '' },
  { label: 'For Sale', query: 'For Sale' },
  { label: 'For Rent', query: 'For Rent' },
  { label: 'London', query: 'London' },
  { label: 'New York', query: 'New York' },
  { label: 'California', query: 'California' },
  { label: 'Miami', query: 'Miami' },
  { label: 'Toronto', query: 'Toronto' },
];

export function GlobalSearchModal({
  open,
  properties,
  onClose,
  onSelectProperty,
  onBrowseCategory,
}: GlobalSearchModalProps) {
  const { formatPropertyPrice, currency } = useCurrency();
  const { user, createSavedSearch } = useFirebase();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'For Sale' | 'For Rent'>('all');
  const [savingAlert, setSavingAlert] = useState(false);
  const [savedAlertMsg, setSavedAlertMsg] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setSavedAlertMsg('');
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties
      .filter((prop) => {
        if (statusFilter !== 'all' && prop.category !== statusFilter) {
          return false;
        }
        if (!q) return true;
        const haystack = [
          prop.title,
          prop.location,
          prop.price,
          prop.category,
          prop.beds,
          prop.baths,
          prop.sqft,
          prop.mlsNumber || '',
          prop.description || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 14);
  }, [properties, query, statusFilter]);

  const totalMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties.filter((prop) => {
      if (statusFilter !== 'all' && prop.category !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        prop.title,
        prop.location,
        prop.price,
        prop.category,
        prop.mlsNumber || '',
        prop.description || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    }).length;
  }, [properties, query, statusFilter]);

  async function handleQuickSaveSearchAlert() {
    if (!user) {
      setSavedAlertMsg('Sign in via Client Portal to save alerts.');
      return;
    }
    const cleanQuery = query.trim();
    const label = cleanQuery
      ? `${cleanQuery}${statusFilter !== 'all' ? ` (${statusFilter})` : ''} Alert`
      : `${statusFilter !== 'all' ? statusFilter : 'Global'} Luxury Portfolio Alert`;
    setSavingAlert(true);
    setSavedAlertMsg('');
    try {
      await createSavedSearch({
        label,
        regions: cleanQuery || 'Global Prime Markets',
        currency: currency === 'NATIVE' ? 'USD' : currency,
        propertyStatus: statusFilter === 'all' ? 'Both' : statusFilter,
        offMarketPriority: true,
        notes: 'Saved from Global Property Search bar.',
      });
      setSavedAlertMsg('Alert saved to your Client Portal & Advisory Desk.');
    } catch (err) {
      setSavedAlertMsg(
        err instanceof Error ? err.message : 'Unable to save alert right now.'
      );
    } finally {
      setSavingAlert(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="veloras-search-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Global Private Residence Search"
      onClick={onClose}
    >
      <div
        className="veloras-search-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="veloras-search-modal-header">
          <div className="veloras-search-input-wrap">
            <Search
              size={18}
              strokeWidth={2.25}
              color="#161b4c"
              className="veloras-search-input-icon"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              className="veloras-search-input"
              placeholder="Search residences by city, neighborhood, price, MLS #, or estate name..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSavedAlertMsg('');
              }}
            />
            {query && (
              <button
                type="button"
                className="veloras-search-clear-btn"
                onClick={() => {
                  setQuery('');
                  setSavedAlertMsg('');
                }}
                aria-label="Clear search query"
              >
                Clear
              </button>
            )}
          </div>
          <button
            type="button"
            className="veloras-search-close-btn"
            onClick={onClose}
            aria-label="Close property search"
          >
            <X size={18} />
          </button>
        </div>

        <div className="veloras-search-chips-row">
          {QUICK_FILTERS.map((chip) => {
            const isStatusChip =
              chip.query === 'For Sale' || chip.query === 'For Rent';
            const active =
              chip.query === ''
                ? query === '' && statusFilter === 'all'
                : isStatusChip
                  ? statusFilter === chip.query
                  : query.toLowerCase() === chip.query.toLowerCase();
            return (
              <button
                key={chip.label}
                type="button"
                className={`veloras-search-chip${active ? ' is-active' : ''}`}
                onClick={() => {
                  setSavedAlertMsg('');
                  if (chip.query === '') {
                    setQuery('');
                    setStatusFilter('all');
                  } else if (chip.query === 'For Sale' || chip.query === 'For Rent') {
                    setStatusFilter((prev) =>
                      prev === chip.query ? 'all' : (chip.query as 'For Sale' | 'For Rent')
                    );
                  } else {
                    setQuery(chip.query);
                  }
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="veloras-search-meta-bar">
          <span>
            Showing <strong>{results.length}</strong> of{' '}
            <strong>{totalMatches}</strong> curated residences
          </span>
          <div className="veloras-search-quick-links">
            <button
              type="button"
              className="veloras-search-save-alert-btn"
              disabled={savingAlert}
              onClick={() => void handleQuickSaveSearchAlert()}
            >
              {savedAlertMsg.startsWith('Alert saved') ? (
                <Check size={13} />
              ) : (
                <BellPlus size={13} />
              )}
              <span>
                {savingAlert
                  ? 'Saving...'
                  : savedAlertMsg.startsWith('Alert saved')
                    ? 'Alert Saved'
                    : 'Save Search Alert'}
              </span>
            </button>
            <button
              type="button"
              className="veloras-search-inline-link"
              onClick={() => {
                onClose();
                onBrowseCategory('/buy');
              }}
            >
              Browse Buy Portfolio
            </button>
            <button
              type="button"
              className="veloras-search-inline-link"
              onClick={() => {
                onClose();
                onBrowseCategory('/rent');
              }}
            >
              Private Leases
            </button>
            <button
              type="button"
              className="veloras-search-inline-link"
              onClick={() => {
                onClose();
                onBrowseCategory('/new-development');
              }}
            >
              New Developments
            </button>
          </div>
        </div>

        {savedAlertMsg && (
          <div
            className="veloras-search-alert-notice"
            role="status"
          >
            {savedAlertMsg}
          </div>
        )}

        <div className="veloras-search-results-list">
          {results.length === 0 ? (
            <div className="veloras-search-empty">
              <h4>No residences match &ldquo;{query}&rdquo;</h4>
              <p>
                Try searching by city (London, New York, Miami, Beverly Hills,
                Toronto), price range, or save this criteria as a private
                off-market alert.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="veloras-btn-primary-sm"
                  onClick={() => {
                    setQuery('');
                    setStatusFilter('all');
                  }}
                >
                  Reset Search Filters
                </button>
                {user && query.trim() && (
                  <button
                    type="button"
                    className="veloras-btn-ghost-sm"
                    onClick={() => void handleQuickSaveSearchAlert()}
                  >
                    <BellPlus size={14} /> Alert Me For &ldquo;{query.trim()}&rdquo;
                  </button>
                )}
              </div>
            </div>
          ) : (
            results.map((prop) => (
              <button
                key={prop.id}
                type="button"
                className="veloras-search-result-row"
                onClick={() => {
                  onClose();
                  onSelectProperty(prop);
                }}
              >
                <img
                  src={prop.image}
                  alt={prop.title}
                  className="veloras-search-result-thumb"
                  loading="lazy"
                />
                <div className="veloras-search-result-body">
                  <div className="veloras-search-result-top">
                    <span className="veloras-search-result-title">{prop.title}</span>
                    <span className="veloras-search-result-price">
                      {formatPropertyPrice(prop)}
                    </span>
                  </div>
                  <div className="veloras-search-result-loc">
                    <MapPin size={13} />
                    <span>{prop.location}</span>
                  </div>
                  <div className="veloras-search-result-specs">
                    <span className="veloras-search-status-pill">{prop.category}</span>
                    <span>
                      <BedDouble size={12} /> {prop.beds}
                    </span>
                    <span>
                      <Bath size={12} /> {prop.baths}
                    </span>
                    <span>
                      <Maximize2 size={12} /> {prop.sqft}
                    </span>
                  </div>
                </div>
                <ArrowUpRight size={17} className="veloras-search-result-arrow" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

