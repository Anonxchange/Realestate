import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, BedDouble, Bath, MapPin, Maximize2, Search, X } from 'lucide-react';
import type { VelorasProperty } from '../data/velorasData';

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
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'For Sale' | 'For Rent'>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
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
            <Search size={18} className="veloras-search-input-icon" />
            <input
              ref={inputRef}
              type="search"
              className="veloras-search-input"
              placeholder="Search residences by city, neighborhood, price, MLS #, or estate name..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="veloras-search-clear-btn"
                onClick={() => setQuery('')}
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

        <div className="veloras-search-results-list">
          {results.length === 0 ? (
            <div className="veloras-search-empty">
              <h4>No residences match &ldquo;{query}&rdquo;</h4>
              <p>
                Try searching by city (London, New York, Miami, Beverly Hills,
                Toronto), price range, or clear active filters.
              </p>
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
                    <span className="veloras-search-result-price">{prop.price}</span>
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
