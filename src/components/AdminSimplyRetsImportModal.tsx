import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  CloudDownload,
  Database,
  HardDrive,
  Images,
  Loader2,
  RefreshCw,
  Square,
  X,
} from 'lucide-react';
import type { VelorasProperty } from '../data/velorasData';

type ImportSourceTab = 'rapidapi' | 'simplyrets';

interface ImportCandidate {
  id: string;
  slug: string;
  title: string;
  price: string;
  numericPrice: number;
  category: 'For Sale' | 'For Rent' | 'Pending' | 'Sold';
  beds: string;
  baths: string;
  sqft: string;
  image: string;
  gallery: string[];
  location: string;
  description: string;
  mlsNumber?: string;
  zpid?: string;
  lat?: number;
  lng?: number;
  propertyType?: string;
  yearBuilt?: number;
}

const CITY_PRESETS = [
  'Beverly Hills, CA',
  'Malibu, CA',
  'Miami Beach, FL',
  'New York, NY',
  'Aspen, CO',
  'Austin, TX',
  'Scottsdale, AZ',
];

interface AdminSimplyRetsImportModalProps {
  existingListingIds: Set<string>;
  getAccessToken: () => Promise<string>;
  onImportListings: (
    properties: VelorasProperty[]
  ) => Promise<{ imported: number; skipped: number }>;
  onClose: () => void;
  onImportComplete: (summary: string) => void;
}

export function AdminSimplyRetsImportModal({
  existingListingIds,
  getAccessToken,
  onImportListings,
  onClose,
  onImportComplete,
}: AdminSimplyRetsImportModalProps) {
  const [sourceTab, setSourceTab] = useState<ImportSourceTab>('rapidapi');
  const [rapidStatus, setRapidStatus] = useState<{
    checked: boolean;
    configured: boolean;
    host: string;
  }>({ checked: false, configured: false, host: 'real-time-real-estate-data.p.rapidapi.com' });

  // RapidAPI controls
  const [rapidCity, setRapidCity] = useState('Beverly Hills, CA');
  const [rapidMode, setRapidMode] = useState<'sale' | 'rent'>('sale');
  const [rapidMinPrice, setRapidMinPrice] = useState<number>(1000000);
  const [rapidLimit, setRapidLimit] = useState<number>(40);
  const [enrichGalleries, setEnrichGalleries] = useState(true);

  // SimplyRETS controls
  const [sretsType, setSretsType] = useState<
    'all' | 'residential' | 'condominium' | 'multifamily' | 'rental'
  >('all');
  const [sretsCity, setSretsCity] = useState('');

  // Shared controls
  const [archivePhotos, setArchivePhotos] = useState(true);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importStage, setImportStage] = useState('');
  const [error, setError] = useState('');
  const [candidates, setCandidates] = useState<ImportCandidate[]>([]);
  const [hasFetched, setHasFetched] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    async function checkRapidStatus() {
      try {
        const token = await getAccessToken();
        const res = await fetch('/api/admin/rapidapi-import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action: 'status' }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          configured?: boolean;
          host?: string;
        };
        if (!cancelled) {
          setRapidStatus({
            checked: true,
            configured: Boolean(data.configured),
            host: data.host || 'real-time-real-estate-data.p.rapidapi.com',
          });
        }
      } catch {
        if (!cancelled) {
          setRapidStatus((prev) => ({ ...prev, checked: true }));
        }
      }
    }
    void checkRapidStatus();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken]);

  const newCandidateIds = useMemo(
    () =>
      candidates
        .filter((item) => !existingListingIds.has(item.id))
        .map((item) => item.id),
    [candidates, existingListingIds]
  );

  const selectedCandidates = useMemo(
    () => candidates.filter((item) => selectedIds.has(item.id)),
    [candidates, selectedIds]
  );

  function switchSource(next: ImportSourceTab) {
    if (importing || loadingPreview) return;
    setSourceTab(next);
    setError('');
    setCandidates([]);
    setSelectedIds(new Set());
    setHasFetched(false);
  }

  async function handleFetchPreview(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError('');
    setLoadingPreview(true);
    try {
      const token = await getAccessToken();
      const endpoint =
        sourceTab === 'rapidapi'
          ? '/api/admin/rapidapi-import'
          : '/api/admin/simplyrets-import';
      const payload =
        sourceTab === 'rapidapi'
          ? {
              action: 'preview',
              city: rapidCity.trim() || 'Beverly Hills, CA',
              mode: rapidMode,
              minPrice: rapidMode === 'rent' ? 0 : rapidMinPrice,
              limit: rapidLimit,
            }
          : {
              action: 'preview',
              limit: 100,
              type: sretsType === 'all' ? '' : sretsType,
              city: sretsCity.trim(),
            };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        listings?: ImportCandidate[];
        error?: string;
        configured?: boolean;
        host?: string;
      };
      if (sourceTab === 'rapidapi' && typeof data.configured === 'boolean') {
        setRapidStatus({
          checked: true,
          configured: data.configured,
          host: data.host || rapidStatus.host,
        });
      }
      if (!response.ok) {
        throw new Error(
          data.error || `Request failed (HTTP ${response.status}).`
        );
      }

      const list = Array.isArray(data.listings) ? data.listings : [];
      setCandidates(list);
      setHasFetched(true);
      const freshIds = list
        .filter((item) => !existingListingIds.has(item.id))
        .map((item) => item.id);
      setSelectedIds(new Set(freshIds));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch listings.'
      );
    } finally {
      setLoadingPreview(false);
    }
  }

  function toggleSelection(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function handleConfirmImport() {
    if (selectedCandidates.length === 0) {
      setError('Select at least one listing to import.');
      return;
    }
    setError('');
    setImporting(true);
    setImportStage(
      sourceTab === 'rapidapi' && enrichGalleries
        ? `Fetching full HD photo galleries (up to 16 photos/house) & archiving into Supabase Storage for ${selectedCandidates.length} properties...`
        : archivePhotos
          ? `Downloading & archiving photos for ${selectedCandidates.length} listings into Supabase Storage...`
          : `Preparing ${selectedCandidates.length} listings for database import...`
    );

    try {
      const token = await getAccessToken();
      const endpoint =
        sourceTab === 'rapidapi'
          ? '/api/admin/rapidapi-import'
          : '/api/admin/simplyrets-import';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'archive_photos',
          archivePhotosToStorage: archivePhotos,
          enrichGalleries: sourceTab === 'rapidapi' ? enrichGalleries : false,
          listings: selectedCandidates,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        listings?: ImportCandidate[];
        photosArchived?: number;
        photosFallback?: number;
        storageWarning?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(
          data.error || `Failed to prepare listings (HTTP ${response.status}).`
        );
      }

      const finalized = Array.isArray(data.listings) ? data.listings : [];
      if (finalized.length === 0) {
        throw new Error('No valid listings were returned for import.');
      }

      setImportStage(
        `Saving ${finalized.length} unique properties permanently into your Supabase database...`
      );
      const result = await onImportListings(finalized);

      const archivedCount = data.photosArchived ?? 0;
      const fallbackCount = data.photosFallback ?? 0;
      const providerName = sourceTab === 'rapidapi' ? 'RapidAPI' : 'SimplyRETS';
      const photoNote = archivePhotos
        ? archivedCount > 0
          ? ` Archived ${archivedCount} unique HD photo${archivedCount === 1 ? '' : 's'} into Supabase Storage (listing-media).`
          : fallbackCount > 0
            ? ` Saved with direct image links (${data.storageWarning ? `Storage note: ${data.storageWarning}` : 'listing-media bucket not initialized'}).`
            : ''
        : '';

      const summary = `Imported ${result.imported} ${providerName} listing${result.imported === 1 ? '' : 's'} permanently into your database${result.skipped > 0 ? ` (${result.skipped} already existed)` : ''}.${photoNote}`;
      onImportComplete(summary);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to import listings.'
      );
    } finally {
      setImporting(false);
      setImportStage('');
    }
  }

  return (
    <div
      className="veloras-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mls-import-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !importing) onClose();
      }}
    >
      <div className="veloras-modal-card veloras-srets-modal">
        <div className="veloras-srets-head">
          <div>
            <span className="veloras-docstudio-tpl-cat is-brokerage">
              One-Time Listing Pull &amp; Permanent Storage Archiver
            </span>
            <h2 id="mls-import-modal-title">
              Import Real Listings (Zero Repeated Photos)
            </h2>
            <p>
              Pull real homes once via <strong>RapidAPI</strong> (up to 100
              properties per city with up to 16 unique HD photos each), archive
              all photos permanently into Supabase Storage (
              <code>listing-media</code>), and serve them straight from your own
              database with no ongoing API calls.
            </p>
          </div>
          <button
            type="button"
            className="veloras-portal-outline-btn sm"
            onClick={onClose}
            disabled={importing}
            aria-label="Close listing importer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Provider Switcher */}
        <div className="veloras-srets-provider-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={sourceTab === 'rapidapi'}
            className={`veloras-srets-provider-tab${sourceTab === 'rapidapi' ? ' is-active' : ''}`}
            onClick={() => switchSource('rapidapi')}
          >
            <strong>RapidAPI Real Estate</strong>
            <span>100+ houses · Up to 16 unique photos each</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sourceTab === 'simplyrets'}
            className={`veloras-srets-provider-tab${sourceTab === 'simplyrets' ? ' is-active' : ''}`}
            onClick={() => switchSource('simplyrets')}
          >
            <strong>SimplyRETS Free Sandbox</strong>
            <span>16 unique houses · No key needed</span>
          </button>
        </div>

        {sourceTab === 'rapidapi' && rapidStatus.checked && !rapidStatus.configured && (
          <div className="veloras-srets-setup-box" role="status">
            <AlertCircle size={17} />
            <div>
              <strong>Add your free RAPIDAPI_KEY to activate RapidAPI pulls</strong>
              <p>
                1. Subscribe free (100–500 req/mo) on RapidAPI to{' '}
                <code>real-time-real-estate-data.p.rapidapi.com</code> (or{' '}
                <code>realty-in-us.p.rapidapi.com</code> /{' '}
                <code>zillow-com1.p.rapidapi.com</code>).
                <br />
                2. Add <code>RAPIDAPI_KEY</code> (and optional{' '}
                <code>RAPIDAPI_HOST</code>) in your Secrets / Environment
                Variables.
                <br />
                3. Reload and click <strong>Fetch Real Listings</strong> below.
              </p>
            </div>
          </div>
        )}

        {sourceTab === 'rapidapi' ? (
          <>
            <div className="veloras-srets-city-presets">
              {CITY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={loadingPreview || importing}
                  className={`veloras-srets-city-chip${rapidCity === preset ? ' is-active' : ''}`}
                  onClick={() => setRapidCity(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>

            <form className="veloras-srets-controls is-rapid" onSubmit={handleFetchPreview}>
              <div className="veloras-srets-control-group">
                <label htmlFor="rapi-city">City, State</label>
                <input
                  id="rapi-city"
                  type="text"
                  className="form-field w-input"
                  placeholder="Beverly Hills, CA"
                  value={rapidCity}
                  disabled={loadingPreview || importing}
                  onChange={(e) => setRapidCity(e.target.value)}
                />
              </div>

              <div className="veloras-srets-control-group">
                <label htmlFor="rapi-mode">Listing Type</label>
                <select
                  id="rapi-mode"
                  className="form-field w-select"
                  value={rapidMode}
                  disabled={loadingPreview || importing}
                  onChange={(e) =>
                    setRapidMode(e.target.value === 'rent' ? 'rent' : 'sale')
                  }
                >
                  <option value="sale">For Sale (Homes &amp; Estates)</option>
                  <option value="rent">For Rent (Luxury Leases)</option>
                </select>
              </div>

              <div className="veloras-srets-control-group">
                <label htmlFor="rapi-minprice">Min Price</label>
                <select
                  id="rapi-minprice"
                  className="form-field w-select"
                  value={rapidMinPrice}
                  disabled={loadingPreview || importing || rapidMode === 'rent'}
                  onChange={(e) => setRapidMinPrice(Number(e.target.value))}
                >
                  <option value={0}>Any Price</option>
                  <option value={500000}>$500,000+</option>
                  <option value={1000000}>$1,000,000+</option>
                  <option value={3000000}>$3,000,000+</option>
                  <option value={5000000}>$5,000,000+</option>
                </select>
              </div>

              <div className="veloras-srets-control-group is-narrow">
                <label htmlFor="rapi-limit">Count</label>
                <select
                  id="rapi-limit"
                  className="form-field w-select"
                  value={rapidLimit}
                  disabled={loadingPreview || importing}
                  onChange={(e) => setRapidLimit(Number(e.target.value))}
                >
                  <option value={20}>20 houses</option>
                  <option value={40}>40 houses</option>
                  <option value={60}>60 houses</option>
                  <option value={100}>100 houses</option>
                </select>
              </div>

              <button
                type="submit"
                className="veloras-portal-primary-btn"
                disabled={loadingPreview || importing}
              >
                {loadingPreview ? (
                  <>
                    <Loader2 size={15} className="veloras-spin" />
                    <span>Fetching...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw size={15} />
                    <span>Fetch Real Listings</span>
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          <form className="veloras-srets-controls" onSubmit={handleFetchPreview}>
            <div className="veloras-srets-control-group">
              <label htmlFor="srets-type">Property Type</label>
              <select
                id="srets-type"
                className="form-field w-select"
                value={sretsType}
                disabled={loadingPreview || importing}
                onChange={(e) =>
                  setSretsType(
                    e.target.value as
                      | 'all'
                      | 'residential'
                      | 'condominium'
                      | 'multifamily'
                      | 'rental'
                  )
                }
              >
                <option value="all">All Types (16 Unique Houses)</option>
                <option value="residential">Residential Estates</option>
                <option value="condominium">Condominiums</option>
                <option value="multifamily">Multifamily Residences</option>
                <option value="rental">Rentals</option>
              </select>
            </div>

            <div className="veloras-srets-control-group">
              <label htmlFor="srets-city">City / Keyword (Optional)</label>
              <input
                id="srets-city"
                type="text"
                className="form-field w-input"
                placeholder="e.g. Houston, Katy, Woodlands"
                value={sretsCity}
                disabled={loadingPreview || importing}
                onChange={(e) => setSretsCity(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="veloras-portal-primary-btn"
              disabled={loadingPreview || importing}
            >
              {loadingPreview ? (
                <>
                  <Loader2 size={15} className="veloras-spin" />
                  <span>Fetching...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={15} />
                  <span>Fetch Unique Sandbox</span>
                </>
              )}
            </button>
          </form>
        )}

        <div className="veloras-srets-toggles-stack">
          <label className="veloras-srets-storage-toggle">
            <input
              type="checkbox"
              checked={archivePhotos}
              disabled={importing}
              onChange={(e) => setArchivePhotos(e.target.checked)}
            />
            <HardDrive size={15} />
            <span>
              <strong>Archive all photos permanently to Supabase Storage</strong>{' '}
              (<code>listing-media</code>) so saved listings never rely on
              external image URLs again.
            </span>
          </label>

          {sourceTab === 'rapidapi' && (
            <label className="veloras-srets-storage-toggle">
              <input
                type="checkbox"
                checked={enrichGalleries}
                disabled={importing}
                onChange={(e) => setEnrichGalleries(e.target.checked)}
              />
              <Images size={15} />
              <span>
                <strong>Fetch full HD photo gallery (up to 16 unique photos per house)</strong>{' '}
                when importing listings that returned fewer photos in search results.
              </span>
            </label>
          )}
        </div>

        {error && (
          <p className="veloras-portal-error" role="alert" style={{ margin: '0 0 12px' }}>
            {error}
          </p>
        )}

        {importing && importStage && (
          <div className="veloras-srets-progress" role="status">
            <Loader2 size={16} className="veloras-spin" />
            <span>{importStage}</span>
          </div>
        )}

        {!hasFetched ? (
          <div className="veloras-srets-empty">
            <CloudDownload size={28} />
            <h3>
              {sourceTab === 'rapidapi'
                ? 'Ready to Pull Real Houses from RapidAPI'
                : 'Ready to Pull 16 Unique SimplyRETS Sandbox Houses'}
            </h3>
            <p>
              {sourceTab === 'rapidapi'
                ? `Active host: ${rapidStatus.host}. Pick a city above and click Fetch Real Listings to preview properties with zero repeated photos, then archive them into your database & Storage in one click.`
                : 'Strictly deduplicated to 1 house per unique exterior photo (zero repeated cover images). Click Fetch Unique Sandbox above to preview.'}
            </p>
          </div>
        ) : candidates.length === 0 ? (
          <div className="veloras-srets-empty">
            <h3>No listings matched that filter</h3>
            <p>
              Try a different city, lower the minimum price, or switch Listing
              Type and fetch again.
            </p>
          </div>
        ) : (
          <>
            <div className="veloras-srets-selection-bar">
              <span>
                Found <strong>{candidates.length}</strong> unique listings ·{' '}
                <strong>{selectedCandidates.length}</strong> selected for import
              </span>
              <div className="veloras-srets-selection-btns">
                <button
                  type="button"
                  className="veloras-portal-outline-btn sm"
                  onClick={() => setSelectedIds(new Set(newCandidateIds))}
                  disabled={importing || newCandidateIds.length === 0}
                >
                  Select All New ({newCandidateIds.length})
                </button>
                <button
                  type="button"
                  className="veloras-portal-outline-btn sm"
                  onClick={() => setSelectedIds(new Set())}
                  disabled={importing || selectedIds.size === 0}
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="veloras-srets-grid">
              {candidates.map((item) => {
                const alreadySaved = existingListingIds.has(item.id);
                const checked = selectedIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={importing}
                    onClick={() => toggleSelection(item.id)}
                    className={`veloras-srets-card${checked ? ' is-selected' : ''}${alreadySaved ? ' is-saved' : ''}`}
                  >
                    <div className="veloras-srets-card-img-wrap">
                      <img
                        src={item.image}
                        alt={item.title}
                        loading="lazy"
                        className="veloras-srets-card-img"
                      />
                      <span className="veloras-srets-card-check" aria-hidden="true">
                        {checked ? <CheckSquare size={17} /> : <Square size={17} />}
                      </span>
                      <span className="veloras-srets-card-badge">
                        {item.category} · {item.gallery.length} photo
                        {item.gallery.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="veloras-srets-card-body">
                      <div className="veloras-srets-card-top">
                        <strong>{item.price}</strong>
                        {alreadySaved ? (
                          <span className="veloras-srets-saved-pill">
                            <CheckCircle2 size={12} /> Already Saved
                          </span>
                        ) : (
                          <span className="veloras-srets-mls">
                            {item.mlsNumber || 'MLS'}
                          </span>
                        )}
                      </div>
                      <h4>{item.title}</h4>
                      <p className="veloras-srets-loc">{item.location}</p>
                      <p className="veloras-srets-specs">
                        {item.beds} · {item.baths} · {item.sqft}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div className="veloras-srets-footer">
          <button
            type="button"
            className="veloras-portal-outline-btn"
            onClick={onClose}
            disabled={importing}
          >
            Cancel
          </button>
          <button
            type="button"
            className="veloras-portal-primary-btn"
            disabled={importing || selectedCandidates.length === 0}
            onClick={() => void handleConfirmImport()}
          >
            {importing ? (
              <>
                <Loader2 size={15} className="veloras-spin" />
                <span>Saving to Storage &amp; Database...</span>
              </>
            ) : (
              <>
                <Database size={15} />
                <span>
                  Import {selectedCandidates.length} Listing
                  {selectedCandidates.length === 1 ? '' : 's'} &amp; Save Permanently
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
