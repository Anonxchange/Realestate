import React, { useEffect, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import type { VelorasProperty } from '../data/velorasData';

interface ResolvedLocation {
  lat: number;
  lng: number;
  formattedAddress: string;
}

type MapStyleMode = 'roadmap' | 'satellite' | 'hybrid';

interface PropertyMapInnerProps {
  property: VelorasProperty;
  mapType: MapStyleMode;
}

const MAPS_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function PropertyMapInner({ property, mapType }: PropertyMapInnerProps) {
  const loadingStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const hasDirectCoords =
    typeof property.lat === 'number' &&
    typeof property.lng === 'number' &&
    Number.isFinite(property.lat) &&
    Number.isFinite(property.lng);

  const [resolved, setResolved] = useState<ResolvedLocation | null>(() =>
    hasDirectCoords
      ? {
          lat: property.lat as number,
          lng: property.lng as number,
          formattedAddress: property.location,
        }
      : null
  );
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(true);

  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: Promise<ResolvedLocation | null>;
  } | null>(null);

  const queryKey = hasDirectCoords
    ? `coords:${property.lat},${property.lng}`
    : `query:${property.title} | ${property.location}`;

  useEffect(() => {
    setInfoOpen(true);
    setLookupError(null);

    if (hasDirectCoords) {
      setResolved({
        lat: property.lat as number,
        lng: property.lng as number,
        formattedAddress: property.location,
      });
      return;
    }

    if (!placesLib) return;
    if (lastFetchedKeyRef.current === queryKey) return;

    let cancelled = false;

    const runLookup = async (): Promise<ResolvedLocation | null> => {
      if (inFlightRef.current && inFlightRef.current.key === queryKey) {
        return inFlightRef.current.promise;
      }

      const promise = (async (): Promise<ResolvedLocation | null> => {
        const PlaceClass = (
          placesLib as unknown as {
            Place?: {
              searchByText: (req: {
                textQuery: string;
                fields: string[];
                maxResultCount?: number;
              }) => Promise<{
                places?: Array<{
                  formattedAddress?: string;
                  location?: { lat: () => number; lng: () => number };
                }>;
              }>;
            };
          }
        ).Place;

        if (!PlaceClass?.searchByText) {
          return null;
        }

        // Try property title + location first, then fall back to location/city
        const queries = [
          `${property.title}, ${property.location}`,
          property.location,
        ];

        for (const textQuery of queries) {
          const result = await PlaceClass.searchByText({
            textQuery,
            fields: ['displayName', 'formattedAddress', 'location'],
            maxResultCount: 1,
          });
          const match = result?.places?.[0];
          const loc = match?.location;
          if (loc) {
            return {
              lat: loc.lat(),
              lng: loc.lng(),
              formattedAddress: match.formattedAddress || property.location,
            };
          }
        }
        return null;
      })();

      inFlightRef.current = { key: queryKey, promise };
      try {
        return await promise;
      } finally {
        if (inFlightRef.current?.key === queryKey) {
          inFlightRef.current = null;
        }
      }
    };

    runLookup()
      .then((loc) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = queryKey;
        if (loc) {
          setResolved(loc);
        } else {
          setLookupError('Exact map pin unavailable for this residence.');
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = queryKey;
        const msg = String(err || '');
        if (
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setLookupError('Unable to locate this address on the map right now.');
      });

    return () => {
      cancelled = true;
    };
  }, [
    hasDirectCoords,
    placesLib,
    property.lat,
    property.lng,
    property.location,
    property.title,
    queryKey,
  ]);

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="veloras-map-fallback">
        <p>Interactive map is currently unavailable for this location.</p>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${property.title}, ${property.location}`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="veloras-map-external-link"
        >
          View on Google Maps
        </a>
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="veloras-map-fallback">
        <p>{lookupError || `Locating ${property.location} on map...`}</p>
        {lookupError && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${property.title}, ${property.location}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="veloras-map-external-link"
          >
            Open in Google Maps
          </a>
        )}
      </div>
    );
  }

  const position = { lat: resolved.lat, lng: resolved.lng };
  const mapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${resolved.lat},${resolved.lng}`
  )}`;

  return (
    <div className="veloras-map-canvas">
      <GoogleMap
        key={`${property.id}-${resolved.lat}-${resolved.lng}`}
        mapId="DEMO_MAP_ID"
        defaultCenter={position}
        defaultZoom={14}
        mapTypeId={mapType}
        gestureHandling="cooperative"
        streetViewControl={true}
        mapTypeControl={false}
        fullscreenControl={true}
        internalUsageAttributionIds={MAPS_ATTRIBUTION_IDS}
        style={{ width: '100%', height: '100%' }}
      >
        <AdvancedMarker
          position={position}
          title={property.title}
          onClick={() => setInfoOpen((prev) => !prev)}
        >
          <div className="veloras-zillow-pin">
            <span>{property.price}</span>
          </div>
        </AdvancedMarker>

        {infoOpen && (
          <InfoWindow
            position={position}
            pixelOffset={[0, -42]}
            onCloseClick={() => setInfoOpen(false)}
          >
            <div className="veloras-map-infowindow">
              <img
                src={property.image}
                alt={property.title}
                className="veloras-map-infowindow-thumb"
              />
              <div className="veloras-map-infowindow-body">
                <p className="veloras-map-infowindow-price">{property.price}</p>
                <p className="veloras-map-infowindow-title">{property.title}</p>
                <p className="veloras-map-infowindow-meta">
                  {property.beds} · {property.baths} · {property.sqft}
                </p>
                <p className="veloras-map-infowindow-address">
                  {resolved.formattedAddress}
                </p>
                <a
                  href={mapsExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="veloras-map-infowindow-link"
                >
                  Open in Google Maps
                </a>
              </div>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

interface PropertyMapProps {
  property: VelorasProperty;
}

export function PropertyMap({ property }: PropertyMapProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const [mapType, setMapType] = useState<MapStyleMode>('roadmap');

  return (
    <div className="veloras-property-map-block">
      <div className="veloras-property-map-header">
        <div>
          <h2 className="veloras-map-heading">Location &amp; Neighborhood</h2>
          <p className="veloras-map-location-sub">{property.location}</p>
        </div>

        <div
          className="veloras-map-mode-switcher"
          role="group"
          aria-label="Map view style"
        >
          <button
            type="button"
            className={`veloras-map-mode-btn${
              mapType === 'roadmap' ? ' is-active' : ''
            }`}
            onClick={() => setMapType('roadmap')}
          >
            Map
          </button>
          <button
            type="button"
            className={`veloras-map-mode-btn${
              mapType === 'satellite' ? ' is-active' : ''
            }`}
            onClick={() => setMapType('satellite')}
          >
            Satellite
          </button>
          <button
            type="button"
            className={`veloras-map-mode-btn${
              mapType === 'hybrid' ? ' is-active' : ''
            }`}
            onClick={() => setMapType('hybrid')}
          >
            Hybrid
          </button>
        </div>
      </div>

      <div className="veloras-property-map-frame">
        {apiKey ? (
          <APIProvider
            apiKey={apiKey}
            language="en"
            region="US"
            libraries={['places', 'marker']}
          >
            <PropertyMapInner property={property} mapType={mapType} />
          </APIProvider>
        ) : (
          <div className="veloras-map-fallback">
            <p>
              Set <code>VITE_GOOGLE_MAPS_API_KEY</code> to display the
              interactive map for {property.location}.
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${property.title}, ${property.location}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="veloras-map-external-link"
            >
              View Location on Google Maps
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
