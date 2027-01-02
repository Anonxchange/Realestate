import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Database,
  HardDrive,
  Loader2,
  RefreshCw,
  Square,
  CheckSquare,
  X,
} from 'lucide-react';
import type { VelorasProperty } from '../data/velorasData';

interface SimplyRetsCandidate {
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
  mlsNumber: string;
  lat?: number;
  lng?: number;
  propertyType: string;
  yearBuilt?: number;
}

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
  const [propertyType, setPropertyType] = useState<
    'all' | 'residential' | 'condominium' | 'multifamily' | 'rental'
  >('all');
  const [cityQuery, setCityQuery] = useState('');
  const [limit, setLimit] = useState<number>(100);
  const [archivePhotos, setArchivePhotos] = useState(true);

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importStage, setImportStage] = useState('');
  const [error, setError] = useState('');
  const [candidates, setCandidates] = useState<SimplyRetsCandidate[]>([]);
  const [hasFetched, setHasFetched] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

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

  async function handleFetchPreview(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError('');
    setLoadingPreview(true);
    try {
      const token = await getAccessToken();
      const response = await fetch('/api/admin/simplyrets-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'preview',
          limit,
          type: propertyType === 'all' ? '' : propertyType,
          city: cityQuery.trim(),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        listings?: SimplyRetsCandidate[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(
          data.error || `SimplyRETS request failed (HTTP ${response.status}).`
        );
      }
      const list = Array.isArray(data.listings) ? data.listings : [];
      setCandidates(list);
      setHasFetched(true);
      // Pre-select all listings that are not already in the database
      const freshIds = list
        .filter((item) => !existingListingIds.has(item.id))
        .map((item) => item.id);
      setSelectedIds(new Set(freshIds));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch SimplyRETS listings.'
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

  function selectAllNew() {
    setSelectedIds(new Set(newCandidateIds));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  async function handleConfirmImport() {
    if (selectedCandidates.length === 0) {
      setError('Select at least one listing to import.');
      return;
    }
    setError('');
    setImporting(true);
    setImportStage(
      archivePhotos
        ? `Downloading & archiving photos for ${selectedCandidates.length} listings into Supabase Storage...`
        : `Preparing ${selectedCandidates.length} listings for database import...`
    );

    try {
      const token = await getAccessToken();
      const response = await fetch('/api/admin/simplyrets-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'archive_photos',
          archivePhotosToStorage: archivePhotos,
          listings: selectedCandidates,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        listings?: SimplyRetsCandidate[];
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
        `Saving ${finalized.length} listings permanently into your Supabase database...`
      );
      const result = await onImportListings(finalized);

      const archivedCount = data.photosArchived ?? 0;
      const fallbackCount = data.photosFallback ?? 0;
      const photoNote = archivePhotos
        ? archivedCount > 0
          ? ` Archived ${archivedCount} photo${archivedCount === 1 ? '' : 's'} into Supabase Storage (listing-media).`
          : fallbackCount > 0
            ? ` Saved with direct image links (${data.storageWarning ? `Storage note: ${data.storageWarning}` : 'listing-media bucket not initialized'}).`
            : ''
        : '';

      const summary = `Imported ${result.imported} SimplyRETS MLS listing${result.imported === 1 ? '' : 's'} permanently into your database${result.skipped > 0 ? ` (${result.skipped} already existed)` : ''}.${photoNote}`;
      onImportComplete(summary);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to import SimplyRETS listings.'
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
      aria-labelledby="simplyrets-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !importing) onClose();
      }}
    >
      <div className="veloras-modal-card veloras-srets-modal">
        <div className="veloras-srets-head">
          <div>
            <span className="veloras-docstudio-tpl-cat is-brokerage">
              One-Time Free MLS Pull · SimplyRETS Sandbox
            </span>
            <h2 id="simplyrets-modal-title">
              Import MLS Listings &amp; Archive Photos to Storage
            </h2>
            <p>
              Pull real MLS-formatted properties once from SimplyRETS (zero API
              key or credit card required), save them permanently in your
              Supabase database, and archive their photos into your{' '}
              <code>listing-media</code> Storage bucket.
            </p>
          </div>
          <button
            type="button"
            className="veloras-portal-outline-btn sm"
            onClick={onClose}
            disabled={importing}
            aria-label="Close SimplyRETS importer"
          >
            <X size={15} />
          </button>
        </div>

        <form className="veloras-srets-controls" onSubmit={handleFetchPreview}>
          <div className="veloras-srets-control-group">
            <label htmlFor="srets-type">Property Type</label>
            <select
              id="srets-type"
              className="form-field w-select"
              value={propertyType}
              disabled={loadingPreview || importing}
              onChange={(e) =>
                setPropertyType(
                  e.target.value as
                    | 'all'
                    | 'residential'
                    | 'condominium'
                    | 'multifamily'
                    | 'rental'
                )
              }
            >
              <option value="all">All MLS Types (Sales, Condos &amp; Rentals)</option>
              <option value="residential">Residential Estates</option>
              <option value="condominium">Condominiums</option>
              <option value="multifamily">Multifamily Residences</option>
              <option value="rental">Luxury Rentals</option>
            </select>
          </div>

          <div className="veloras-srets-control-group">
            <label htmlFor="srets-city">City / Keyword (Optional)</label>
            <input
              id="srets-city"
              type="text"
              className="form-field w-input"
              placeholder="e.g. Houston, Katy, Woodlands"
              value={cityQuery}
              disabled={loadingPreview || importing}
              onChange={(e) => setCityQuery(e.target.value)}
            />
          </div>

          <div className="veloras-srets-control-group is-narrow">
            <label htmlFor="srets-limit">Fetch Count</label>
            <select
              id="srets-limit"
              className="form-field w-select"
              value={limit}
              disabled={loadingPreview || importing}
              onChange={(e) => setLimit(Number(e.target.value))}
            >
              <option value={100}>All available (up to 85)</option>
              <option value={50}>50 listings</option>
              <option value={30}>30 listings</option>
              <option value={20}>20 listings</option>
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
                <span>{hasFetched ? 'Refresh Preview' : 'Fetch Free MLS Listings'}</span>
              </>
            )}
          </button>
        </form>

        <label className="veloras-srets-storage-toggle">
          <input
            type="checkbox"
            checked={archivePhotos}
            disabled={importing}
            onChange={(e) => setArchivePhotos(e.target.checked)}
          />
          <HardDrive size={15} />
          <span>
            <strong>Archive photos permanently to Supabase Storage</strong>{' '}
            (<code>listing-media/images/simplyrets/</code>) so your saved
            listings never depend on external APIs again.
          </span>
        </label>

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
            <h3>Ready for One-Time SimplyRETS Pull</h3>
            <p>
              Click <strong>Fetch Free MLS Listings</strong> above to preview
              properties from the SimplyRETS MLS sandbox, pick the ones you want,
              and save them permanently into your database &amp; Storage.
            </p>
          </div>
        ) : candidates.length === 0 ? (
          <div className="veloras-srets-empty">
            <h3>No listings matched that filter</h3>
            <p>
              Clear the city keyword or switch Property Type to &ldquo;All MLS
              Types&rdquo; and fetch again.
            </p>
          </div>
        ) : (
          <>
            <div className="veloras-srets-selection-bar">
              <span>
                Found <strong>{candidates.length}</strong> MLS listings ·{' '}
                <strong>{selectedCandidates.length}</strong> selected for import
              </span>
              <div className="veloras-srets-selection-btns">
                <button
                  type="button"
                  className="veloras-portal-outline-btn sm"
                  onClick={selectAllNew}
                  disabled={importing || newCandidateIds.length === 0}
                >
                  Select All New ({newCandidateIds.length})
                </button>
                <button
                  type="button"
                  className="veloras-portal-outline-btn sm"
                  onClick={clearSelection}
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
                          <span className="veloras-srets-mls">{item.mlsNumber}</span>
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
