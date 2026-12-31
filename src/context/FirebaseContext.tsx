import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session, User as SupabaseAuthUser } from '@supabase/supabase-js';
import {
  assertSupabaseClient,
  getBootstrappedAdminEmails,
  isSupabaseConfigured,
  signInWithEmailPassword,
  signInWithGoogleOAuth,
  signOutSupabase,
  signUpWithEmailPassword,
  supabase,
} from '../supabase';
import {
  FEATURED_PROPERTIES,
  PREMIUM_PROPERTIES,
  PROPERTY_STATUS_OPTIONS,
  VELORAS_IMAGES,
  type PropertyStatus,
  type PropertyVideo,
  type VelorasProperty,
} from '../data/velorasData';
import { GLOBAL_LUXURY_CATALOG } from '../data/globalLuxuryCatalog';

export interface TimestampLike {
  toDate: () => Date;
  toMillis: () => number;
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  getIdToken: () => Promise<string>;
}

export type ListingVisibility = 'public' | 'off_market' | 'draft';
export type InquiryStatus = 'new' | 'in_review' | 'scheduled' | 'closed';

export const RECEIPT_DOCUMENT_TYPES = [
  'Holding Deposit Receipt',
  'Earnest Money Receipt',
  'Reservation & Offer Acknowledgment',
  'Lease & Rent Receipt',
  'Final Closing & Settlement Receipt',
  'Brokerage Advisory Invoice',
] as const;

export type ReceiptDocumentType = (typeof RECEIPT_DOCUMENT_TYPES)[number];

export const RECEIPT_STATUS_OPTIONS = [
  'Paid',
  'Held in Escrow',
  'Pending Wire',
  'Issued',
  'Refunded',
  'Void',
] as const;

export type ReceiptStatus = (typeof RECEIPT_STATUS_OPTIONS)[number];

export const RECEIPT_PAYMENT_METHODS = [
  'Wire Transfer',
  'Escrow Trust Account',
  'Bank Transfer (BACS/CHAPS)',
  'Cashier Check',
  'ACH Transfer',
  'Private Credit Card',
  'Pending Settlement',
] as const;

export type ReceiptPaymentMethod = (typeof RECEIPT_PAYMENT_METHODS)[number];
export type ReceiptCurrency = 'USD' | 'GBP';

export interface ReceiptRecord {
  id: string;
  receiptNumber: string;
  documentType: ReceiptDocumentType;
  status: ReceiptStatus;
  clientUid?: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  propertyId?: string;
  propertyTitle: string;
  propertyAddress: string;
  propertyPrice?: string;
  currency: ReceiptCurrency;
  amount: number;
  paymentMethod: ReceiptPaymentMethod;
  paymentReference?: string;
  escrowAgent?: string;
  transactionDate: string;
  termsAndNotes?: string;
  issuedBy: string;
  issuedByEmail: string;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export interface ReceiptInput {
  documentType: ReceiptDocumentType;
  status: ReceiptStatus;
  clientUid?: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  propertyId?: string;
  propertyTitle: string;
  propertyAddress: string;
  propertyPrice?: string;
  currency: ReceiptCurrency;
  amount: number;
  paymentMethod: ReceiptPaymentMethod;
  paymentReference?: string;
  escrowAgent?: string;
  transactionDate: string;
  termsAndNotes?: string;
}

export function formatReceiptMoney(
  amount: number,
  currency: ReceiptCurrency
): string {
  const symbol = currency === 'GBP' ? '£' : '$';
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return `${symbol}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const BUILT_IN_PROPERTY_IDS: ReadonlySet<string> = new Set([
  ...FEATURED_PROPERTIES.map((p) => p.id),
  ...PREMIUM_PROPERTIES.map((p) => p.id),
  ...GLOBAL_LUXURY_CATALOG.map((p) => p.id),
]);

const VALID_STATUS_SET: ReadonlySet<string> = new Set(PROPERTY_STATUS_OPTIONS);

export function normalizePropertyStatus(raw: unknown): PropertyStatus {
  if (typeof raw === 'string' && VALID_STATUS_SET.has(raw)) {
    return raw as PropertyStatus;
  }
  return 'For Sale';
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  preferredRegions: string;
  budgetRange: string;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export interface AdminListingRecord extends VelorasProperty {
  visibility: ListingVisibility;
  featured: boolean;
  createdBy: string;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export interface AdminListingInput {
  title: string;
  price: string;
  numericPrice: number;
  category: VelorasProperty['category'];
  visibility: ListingVisibility;
  featured: boolean;
  beds: string;
  baths: string;
  sqft: string;
  image: string;
  gallery: string[];
  videos?: PropertyVideo[];
  location: string;
  description: string;
  mlsNumber?: string;
}

export interface ClientInquiryRecord {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  service: string;
  budget: string;
  location: string;
  propertyTitle: string;
  message: string;
  status: InquiryStatus;
  advisorNote: string;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

interface FirebaseContextValue {
  supabaseConfigured: boolean;
  authReady: boolean;
  user: AppUser | null;
  isAdmin: boolean;
  adminCheckDone: boolean;
  profile: UserProfileRecord | null;
  savedProperties: VelorasProperty[];
  publicListings: AdminListingRecord[];
  offMarketListings: AdminListingRecord[];
  allAdminListings: AdminListingRecord[];
  hiddenCatalogIds: Set<string>;
  myInquiries: ClientInquiryRecord[];
  allAdminInquiries: ClientInquiryRecord[];
  myReceipts: ReceiptRecord[];
  allAdminReceipts: ReceiptRecord[];
  authRedirectError: string;
  signIn: (loginHint?: string) => Promise<void>;
  signInWithRedirect: (loginHint?: string) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (params: {
    email: string;
    password: string;
    fullName?: string;
    isProfessional?: boolean;
  }) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  saveProfile: (updates: {
    displayName: string;
    phone: string;
    preferredRegions: string;
    budgetRange: string;
  }) => Promise<void>;
  toggleSavedProperty: (property: VelorasProperty) => Promise<boolean>;
  createClientInquiry: (payload: {
    fullName: string;
    email: string;
    service: string;
    budget?: string;
    location?: string;
    propertyTitle?: string;
    message: string;
  }) => Promise<void>;
  updateMyInquiryMessage: (id: string, message: string) => Promise<void>;
  createListing: (input: AdminListingInput) => Promise<string>;
  importListingsBatch: (
    properties: VelorasProperty[]
  ) => Promise<{ imported: number; skipped: number }>;
  updateListing: (
    listingId: string,
    input: AdminListingInput,
    existingDoc: AdminListingRecord
  ) => Promise<void>;
  upsertAnyProperty: (
    baseProperty: VelorasProperty,
    overrides: Partial<AdminListingInput>
  ) => Promise<void>;
  setCatalogPropertyHidden: (
    propertyId: string,
    hidden: boolean
  ) => Promise<void>;
  deleteListing: (listingId: string) => Promise<void>;
  updateInquiryAdmin: (
    inquiryId: string,
    status: InquiryStatus,
    advisorNote: string,
    existingDoc: ClientInquiryRecord
  ) => Promise<void>;
  deleteInquiryAdmin: (inquiryId: string) => Promise<void>;
  createReceipt: (input: ReceiptInput) => Promise<ReceiptRecord>;
  updateReceipt: (
    receiptId: string,
    input: ReceiptInput,
    existing: ReceiptRecord
  ) => Promise<void>;
  deleteReceipt: (receiptId: string) => Promise<void>;
  refreshPublicListings: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function toTimestampLike(raw: unknown): TimestampLike | null {
  if (!raw) return null;
  if (typeof raw === 'string' || typeof raw === 'number') {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      const ms = d.getTime();
      return {
        toDate: () => new Date(ms),
        toMillis: () => ms,
      };
    }
  }
  return null;
}

function mapSupabaseUser(
  sbUser: SupabaseAuthUser | null,
  session: Session | null
): AppUser | null {
  if (!sbUser) return null;
  const meta = (sbUser.user_metadata || {}) as Record<string, unknown>;
  const displayName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    sbUser.email?.split('@')[0] ||
    'Private Client';
  const photoURL =
    (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) ||
    (typeof meta.picture === 'string' && meta.picture.trim()) ||
    null;

  // Any active Supabase session has already satisfied the project's email verification policy
  const emailVerified = Boolean(
    sbUser.email_confirmed_at || sbUser.confirmed_at || session?.access_token
  );

  return {
    uid: sbUser.id,
    email: sbUser.email ?? null,
    displayName,
    photoURL,
    emailVerified,
    getIdToken: async () => {
      if (!supabase) return '';
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token || session?.access_token || '';
    },
  };
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 140);
  return cleaned || `estate-${Date.now()}`;
}

function sanitizeUrl(url: string, fallback: string): string {
  const trimmed = url.trim().slice(0, 600);
  if (trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function isUuid(value: string | undefined): boolean {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value.trim()
  );
}

function sanitizeVideos(raw: unknown): PropertyVideo[] {
  if (!Array.isArray(raw)) return [];
  const results: PropertyVideo[] = [];
  for (let i = 0; i < raw.length && results.length < 8; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const rawUrl = typeof rec.url === 'string' ? rec.url : '';
    const safeUrl = sanitizeUrl(rawUrl, '');
    if (!safeUrl) continue;
    const rawTitle =
      typeof rec.title === 'string' && rec.title.trim()
        ? rec.title.trim().slice(0, 120)
        : `Property Video ${results.length + 1}`;
    const rawId =
      typeof rec.id === 'string' && rec.id.trim()
        ? sanitizeId(rec.id)
        : `vid-${i + 1}-${Date.now()}`;
    const kind: 'upload' | 'external' =
      rec.kind === 'upload' ? 'upload' : 'external';
    results.push({ id: rawId, url: safeUrl, title: rawTitle, kind });
  }
  return results;
}

function isMissingVideosColumnError(message: string | undefined): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return lower.includes('videos') && (lower.includes('column') || lower.includes('schema cache'));
}

function mapRowToAdminListing(row: Record<string, unknown>): AdminListingRecord {
  const id = String(row.id || '');
  const image =
    typeof row.image === 'string' && row.image
      ? row.image
      : VELORAS_IMAGES.propertyGalleryDefaults[0];
  const rawGallery = Array.isArray(row.gallery) ? row.gallery : [];
  const gallery =
    rawGallery.length > 0
      ? rawGallery.filter((x): x is string => typeof x === 'string')
      : [image];
  const videos = sanitizeVideos(row.videos);

  return {
    id,
    slug: String(row.slug || id),
    title: String(row.title || 'Luxury Residence'),
    price: String(row.price || '$0'),
    numericPrice: Number(row.numeric_price ?? row.numericPrice) || 0,
    category: normalizePropertyStatus(row.category),
    visibility: (row.visibility as ListingVisibility) || 'public',
    featured: Boolean(row.featured),
    beds: String(row.beds || '4 Beds'),
    baths: String(row.baths || '4 Full Baths'),
    sqft: String(row.sqft || '4,500 sq.ft'),
    image,
    gallery,
    videos,
    location: String(row.location || 'Beverly Hills, CA'),
    description: String(row.description || ''),
    mlsNumber: row.mls_number
      ? String(row.mls_number)
      : row.mlsNumber
        ? String(row.mlsNumber)
        : undefined,
    createdBy: String(row.created_by ?? row.createdBy ?? ''),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
    updatedAt: toTimestampLike(row.updated_at ?? row.updatedAt),
  };
}

function mapRowToInquiry(row: Record<string, unknown>): ClientInquiryRecord {
  return {
    id: String(row.id || ''),
    userId: String(row.user_id ?? row.userId ?? ''),
    fullName: String(row.full_name ?? row.fullName ?? 'Private Client'),
    email: String(row.email || ''),
    service: String(row.service || ''),
    budget: String(row.budget || ''),
    location: String(row.location || ''),
    propertyTitle: String(row.property_title ?? row.propertyTitle ?? ''),
    message: String(row.message || ''),
    status: (row.status as InquiryStatus) || 'new',
    advisorNote: String(row.advisor_note ?? row.advisorNote ?? ''),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
    updatedAt: toTimestampLike(row.updated_at ?? row.updatedAt),
  };
}

function mapRowToReceipt(row: Record<string, unknown>): ReceiptRecord {
  const rawDocType = String(
    row.document_type ?? row.documentType ?? 'Holding Deposit Receipt'
  );
  const documentType = (
    RECEIPT_DOCUMENT_TYPES as readonly string[]
  ).includes(rawDocType)
    ? (rawDocType as ReceiptDocumentType)
    : 'Holding Deposit Receipt';

  const rawStatus = String(row.status || 'Issued');
  const status = (RECEIPT_STATUS_OPTIONS as readonly string[]).includes(
    rawStatus
  )
    ? (rawStatus as ReceiptStatus)
    : 'Issued';

  const rawPayment = String(
    row.payment_method ?? row.paymentMethod ?? 'Wire Transfer'
  );
  const paymentMethod = (
    RECEIPT_PAYMENT_METHODS as readonly string[]
  ).includes(rawPayment)
    ? (rawPayment as ReceiptPaymentMethod)
    : 'Wire Transfer';

  const currency: ReceiptCurrency = row.currency === 'GBP' ? 'GBP' : 'USD';

  return {
    id: String(row.id || ''),
    receiptNumber: String(
      row.receipt_number ?? row.receiptNumber ?? String(row.id || '').toUpperCase()
    ),
    documentType,
    status,
    clientUid: row.client_uid
      ? String(row.client_uid)
      : row.clientUid
        ? String(row.clientUid)
        : undefined,
    clientName: String(row.client_name ?? row.clientName ?? 'Private Client'),
    clientEmail: String(row.client_email ?? row.clientEmail ?? '').toLowerCase(),
    clientPhone: row.client_phone
      ? String(row.client_phone)
      : row.clientPhone
        ? String(row.clientPhone)
        : undefined,
    propertyId: row.property_id
      ? String(row.property_id)
      : row.propertyId
        ? String(row.propertyId)
        : undefined,
    propertyTitle: String(
      row.property_title ?? row.propertyTitle ?? 'Luxury Residence'
    ),
    propertyAddress: String(row.property_address ?? row.propertyAddress ?? ''),
    propertyPrice: row.property_price
      ? String(row.property_price)
      : row.propertyPrice
        ? String(row.propertyPrice)
        : undefined,
    currency,
    amount: Number(row.amount) || 0,
    paymentMethod,
    paymentReference: row.payment_reference
      ? String(row.payment_reference)
      : row.paymentReference
        ? String(row.paymentReference)
        : undefined,
    escrowAgent: row.escrow_agent
      ? String(row.escrow_agent)
      : row.escrowAgent
        ? String(row.escrowAgent)
        : undefined,
    transactionDate: String(row.transaction_date ?? row.transactionDate ?? ''),
    termsAndNotes: row.terms_and_notes
      ? String(row.terms_and_notes)
      : row.termsAndNotes
        ? String(row.termsAndNotes)
        : undefined,
    issuedBy: String(row.issued_by ?? row.issuedBy ?? ''),
    issuedByEmail: String(row.issued_by_email ?? row.issuedByEmail ?? ''),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
    updatedAt: toTimestampLike(row.updated_at ?? row.updatedAt),
  };
}

function mapRowToSavedProperty(row: Record<string, unknown>): VelorasProperty {
  return {
    id: String(row.property_id || ''),
    slug: String(row.slug || row.property_id || ''),
    title: String(row.title || 'Luxury Residence'),
    price: String(row.price || '$0'),
    numericPrice: Number(row.numeric_price) || 0,
    category: normalizePropertyStatus(row.category),
    beds: String(row.beds || '4 Beds'),
    baths: String(row.baths || '4 Full Baths'),
    sqft: String(row.sqft || '4,200 sq.ft'),
    image: String(row.image || VELORAS_IMAGES.propertyGalleryDefaults[0]),
    location: String(row.location || 'Prime Residence'),
    description: '',
  };
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [user, setUser] = useState<AppUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(!isSupabaseConfigured);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [savedProperties, setSavedProperties] = useState<VelorasProperty[]>([]);
  const [publicListings, setPublicListings] = useState<AdminListingRecord[]>(
    []
  );
  const [offMarketListings, setOffMarketListings] = useState<
    AdminListingRecord[]
  >([]);
  const [allAdminListings, setAllAdminListings] = useState<
    AdminListingRecord[]
  >([]);
  const [hiddenCatalogIds, setHiddenCatalogIds] = useState<Set<string>>(
    () => new Set()
  );
  const [myInquiries, setMyInquiries] = useState<ClientInquiryRecord[]>([]);
  const [allAdminInquiries, setAllAdminInquiries] = useState<
    ClientInquiryRecord[]
  >([]);
  const [myReceipts, setMyReceipts] = useState<ReceiptRecord[]>([]);
  const [allAdminReceipts, setAllAdminReceipts] = useState<ReceiptRecord[]>([]);
  const [authRedirectError, setAuthRedirectError] = useState('');

  // Subscribe to Supabase Auth state
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      setAdminCheckDone(true);
      return;
    }

    // Surface any OAuth error returned in query/hash params
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(
        window.location.hash.replace(/^#/, '')
      );
      const oauthErr =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error');
      if (oauthErr) {
        setAuthRedirectError(oauthErr);
      }
    }

    let active = true;

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const session = data.session ?? null;
        setUser(mapSupabaseUser(session?.user ?? null, session));
        setAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const mapped = mapSupabaseUser(session?.user ?? null, session ?? null);
      setUser(mapped);
      if (mapped) {
        setAuthRedirectError('');
      }
      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load public listings and hidden catalog tombstones
  const refreshPublicListings = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data: listRows, error } = await supabase
        .from('listings')
        .select('*')
        .eq('visibility', 'public')
        .order('updated_at', { ascending: false })
        .limit(500);

      if (!error && Array.isArray(listRows)) {
        setPublicListings(
          listRows.map((row) =>
            mapRowToAdminListing(row as Record<string, unknown>)
          )
        );
      }
    } catch {
      // Keep built-in catalog visible if schema has not been applied yet
    }

    try {
      const { data: hiddenRows, error } = await supabase
        .from('hidden_catalog')
        .select('listing_id, hidden')
        .limit(500);

      if (!error && Array.isArray(hiddenRows)) {
        const nextSet = new Set<string>();
        for (const row of hiddenRows) {
          if (row.hidden !== false && row.listing_id) {
            nextSet.add(String(row.listing_id));
          }
        }
        setHiddenCatalogIds(nextSet);
      }
    } catch {
      // Non-fatal if schema is still being initialized
    }
  }, []);

  useEffect(() => {
    void refreshPublicListings();
  }, [refreshPublicListings]);

  const uid = user?.uid ?? null;
  const userEmail = user?.email ?? null;
  const emailVerified = Boolean(user?.emailVerified);

  // Check Admin status + load or initialize UserProfile
  useEffect(() => {
    if (!authReady) return;
    if (!supabase || !uid || !emailVerified) {
      setIsAdmin(false);
      setAdminCheckDone(true);
      setProfile(null);
      setSavedProperties([]);
      setOffMarketListings([]);
      setAllAdminListings([]);
      setMyInquiries([]);
      setAllAdminInquiries([]);
      setMyReceipts([]);
      setAllAdminReceipts([]);
      return;
    }

    let cancelled = false;
    setAdminCheckDone(false);

    async function initAccount() {
      if (!supabase || !uid) return;

      // 1. Check admin privileges (bootstrapped list + public.admins table)
      const bootstrapped = getBootstrappedAdminEmails();
      let adminFlag = Boolean(
        userEmail && bootstrapped.has(userEmail.toLowerCase())
      );

      if (!adminFlag) {
        try {
          const { data: adminRow } = await supabase
            .from('admins')
            .select('user_id')
            .eq('user_id', uid)
            .maybeSingle();
          adminFlag = Boolean(adminRow?.user_id);
        } catch {
          adminFlag = false;
        }
      }

      if (!cancelled) {
        setIsAdmin(adminFlag);
        setAdminCheckDone(true);
      }

      // 2. Load or initialize Profile
      try {
        const { data: profRow } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', uid)
          .maybeSingle();

        if (profRow && !cancelled) {
          setProfile({
            uid,
            displayName: String(
              profRow.display_name || user?.displayName || 'Private Client'
            ),
            email: String(profRow.email || userEmail || ''),
            phone: String(profRow.phone || ''),
            preferredRegions: String(profRow.preferred_regions || ''),
            budgetRange: String(profRow.budget_range || ''),
            createdAt: toTimestampLike(profRow.created_at),
            updatedAt: toTimestampLike(profRow.updated_at),
          });
        } else if (userEmail) {
          const displayName = (
            user?.displayName ||
            userEmail.split('@')[0] ||
            'Private Client'
          ).slice(0, 120);

          await supabase.from('profiles').upsert(
            {
              id: uid,
              display_name: displayName,
              email: userEmail.toLowerCase().slice(0, 160),
              phone: '',
              preferred_regions: '',
              budget_range: '',
            },
            { onConflict: 'id' }
          );

          if (!cancelled) {
            setProfile({
              uid,
              displayName,
              email: userEmail,
              phone: '',
              preferredRegions: '',
              budgetRange: '',
            });
          }
        }
      } catch {
        // Non-fatal fallback profile
        if (!cancelled && userEmail) {
          setProfile({
            uid,
            displayName: user?.displayName || userEmail.split('@')[0] || 'Client',
            email: userEmail,
            phone: '',
            preferredRegions: '',
            budgetRange: '',
          });
        }
      }
    }

    void initAccount();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, userEmail, emailVerified, user?.displayName]);

  // Client data loaders + Realtime subscription
  const loadClientData = useCallback(async () => {
    if (!supabase || !uid || !emailVerified) return;

    const [savedRes, offMarketRes, inquiriesRes, receiptsRes] =
      await Promise.all([
        supabase
          .from('saved_properties')
          .select('*')
          .eq('user_id', uid)
          .order('saved_at', { ascending: false })
          .limit(50),
        supabase
          .from('listings')
          .select('*')
          .eq('visibility', 'off_market')
          .order('updated_at', { ascending: false })
          .limit(30),
        supabase
          .from('inquiries')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
          .limit(40),
        userEmail && isUuid(uid)
          ? (() => {
              const safeEmail = userEmail
                .toLowerCase()
                .replace(/[^a-z0-9@._+-]/g, '');
              const filter = safeEmail
                ? `client_uid.eq.${uid},client_email.eq.${safeEmail}`
                : `client_uid.eq.${uid}`;
              return supabase
                .from('receipts')
                .select('*')
                .or(filter)
                .order('created_at', { ascending: false })
                .limit(50);
            })()
          : Promise.resolve({ data: [], error: null }),
      ]);

    if (!savedRes.error && Array.isArray(savedRes.data)) {
      setSavedProperties(
        savedRes.data.map((r) =>
          mapRowToSavedProperty(r as Record<string, unknown>)
        )
      );
    }
    if (!offMarketRes.error && Array.isArray(offMarketRes.data)) {
      setOffMarketListings(
        offMarketRes.data.map((r) =>
          mapRowToAdminListing(r as Record<string, unknown>)
        )
      );
    }
    if (!inquiriesRes.error && Array.isArray(inquiriesRes.data)) {
      setMyInquiries(
        inquiriesRes.data.map((r) =>
          mapRowToInquiry(r as Record<string, unknown>)
        )
      );
    }
    if (!receiptsRes.error && Array.isArray(receiptsRes.data)) {
      setMyReceipts(
        receiptsRes.data.map((r) =>
          mapRowToReceipt(r as Record<string, unknown>)
        )
      );
    }
  }, [uid, emailVerified, userEmail]);

  useEffect(() => {
    if (!supabase || !authReady || !uid || !emailVerified) return;
    const client = supabase;
    void loadClientData();

    const channel = client
      .channel(`veloras-client-${uid}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved_properties' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inquiries' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'receipts' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'listings' },
        () => {
          void loadClientData();
          void refreshPublicListings();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [authReady, uid, emailVerified, loadClientData, refreshPublicListings]);

  // Admin data loaders + Realtime subscription
  const loadAdminData = useCallback(async () => {
    if (!supabase || !uid || !isAdmin) return;

    const [listingsRes, inquiriesRes, hiddenRes, receiptsRes] =
      await Promise.all([
        supabase
          .from('listings')
          .select('*')
          .order('updated_at', { ascending: false })
          .limit(500),
        supabase
          .from('inquiries')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(80),
        supabase
          .from('hidden_catalog')
          .select('listing_id, hidden')
          .limit(500),
        supabase
          .from('receipts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

    if (!listingsRes.error && Array.isArray(listingsRes.data)) {
      const mapped = listingsRes.data.map((r) =>
        mapRowToAdminListing(r as Record<string, unknown>)
      );
      setAllAdminListings(mapped);
      setPublicListings(mapped.filter((item) => item.visibility === 'public'));
      setOffMarketListings(
        mapped.filter((item) => item.visibility === 'off_market')
      );
    }

    if (!inquiriesRes.error && Array.isArray(inquiriesRes.data)) {
      setAllAdminInquiries(
        inquiriesRes.data.map((r) =>
          mapRowToInquiry(r as Record<string, unknown>)
        )
      );
    }

    if (!hiddenRes.error && Array.isArray(hiddenRes.data)) {
      const nextSet = new Set<string>();
      for (const row of hiddenRes.data) {
        if (row.hidden !== false && row.listing_id) {
          nextSet.add(String(row.listing_id));
        }
      }
      setHiddenCatalogIds(nextSet);
    }

    if (!receiptsRes.error && Array.isArray(receiptsRes.data)) {
      setAllAdminReceipts(
        receiptsRes.data.map((r) =>
          mapRowToReceipt(r as Record<string, unknown>)
        )
      );
    }
  }, [uid, isAdmin]);

  useEffect(() => {
    if (!supabase || !authReady || !adminCheckDone || !isAdmin || !uid) return;
    const client = supabase;
    void loadAdminData();

    const channel = client
      .channel(`veloras-admin-${uid}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'listings' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hidden_catalog' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inquiries' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'receipts' },
        () => void loadAdminData()
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [authReady, adminCheckDone, isAdmin, uid, loadAdminData]);

  // Auth actions
  const signIn = useCallback(async (loginHint?: string) => {
    setAuthRedirectError('');
    await signInWithGoogleOAuth(loginHint);
  }, []);

  const signInWithRedirect = useCallback(async (loginHint?: string) => {
    setAuthRedirectError('');
    await signInWithGoogleOAuth(loginHint);
  }, []);

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      setAuthRedirectError('');
      await signInWithEmailPassword(email, password);
    },
    []
  );

  const signUpWithPassword = useCallback(
    async (params: {
      email: string;
      password: string;
      fullName?: string;
      isProfessional?: boolean;
    }): Promise<{ needsEmailConfirmation: boolean }> => {
      setAuthRedirectError('');
      const data = await signUpWithEmailPassword(params);
      return {
        needsEmailConfirmation: Boolean(data.user && !data.session),
      };
    },
    []
  );

  const signOut = useCallback(async () => {
    await signOutSupabase();
  }, []);

  // Client mutations
  const saveProfile = useCallback(
    async (updates: {
      displayName: string;
      phone: string;
      preferredRegions: string;
      budgetRange: string;
    }) => {
      if (!uid || !userEmail) return;
      const client = assertSupabaseClient();
      const cleanName = updates.displayName.trim().slice(0, 120) || 'Client';
      const cleanPhone = updates.phone.trim().slice(0, 40);
      const cleanRegions = updates.preferredRegions.trim().slice(0, 200);
      const cleanBudget = updates.budgetRange.trim().slice(0, 60);

      const { error } = await client.from('profiles').upsert(
        {
          id: uid,
          email: userEmail.toLowerCase().slice(0, 160),
          display_name: cleanName,
          phone: cleanPhone,
          preferred_regions: cleanRegions,
          budget_range: cleanBudget,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
      if (error) throw new Error(error.message);

      setProfile((prev) => ({
        uid,
        displayName: cleanName,
        email: prev?.email || userEmail,
        phone: cleanPhone,
        preferredRegions: cleanRegions,
        budgetRange: cleanBudget,
        createdAt: prev?.createdAt ?? null,
        updatedAt: toTimestampLike(new Date().toISOString()),
      }));
    },
    [uid, userEmail]
  );

  const toggleSavedProperty = useCallback(
    async (property: VelorasProperty): Promise<boolean> => {
      if (!uid || !emailVerified) return false;
      const client = assertSupabaseClient();
      const savedId = sanitizeId(property.id);
      const alreadySaved = savedProperties.some(
        (p) => sanitizeId(p.id) === savedId
      );

      if (alreadySaved) {
        const { error } = await client
          .from('saved_properties')
          .delete()
          .eq('user_id', uid)
          .eq('property_id', savedId);
        if (error) throw new Error(error.message);
        setSavedProperties((prev) =>
          prev.filter((p) => sanitizeId(p.id) !== savedId)
        );
        return false;
      }

      const row = {
        user_id: uid,
        property_id: savedId,
        slug: property.slug.slice(0, 180),
        title: property.title.slice(0, 180),
        price: property.price.slice(0, 40),
        numeric_price: Math.max(
          0,
          Math.min(1000000000, Math.round(Number(property.numericPrice) || 0))
        ),
        category: property.category,
        image: sanitizeUrl(
          property.image,
          VELORAS_IMAGES.propertyGalleryDefaults[0]
        ),
        location: property.location.slice(0, 160),
        beds: property.beds.slice(0, 40),
        baths: property.baths.slice(0, 40),
        sqft: property.sqft.slice(0, 40),
        saved_at: new Date().toISOString(),
      };

      const { error } = await client
        .from('saved_properties')
        .upsert(row, { onConflict: 'user_id,property_id' });
      if (error) throw new Error(error.message);

      setSavedProperties((prev) => [
        mapRowToSavedProperty(row),
        ...prev.filter((p) => sanitizeId(p.id) !== savedId),
      ]);
      return true;
    },
    [uid, emailVerified, savedProperties]
  );

  const createClientInquiry = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      service: string;
      budget?: string;
      location?: string;
      propertyTitle?: string;
      message: string;
    }) => {
      if (!uid || !emailVerified) return;
      const client = assertSupabaseClient();
      const inquiryId = sanitizeId(`inq-${Date.now()}-${uid.slice(0, 6)}`);
      const nowIso = new Date().toISOString();

      const row = {
        id: inquiryId,
        user_id: uid,
        full_name: (payload.fullName || 'Private Client').trim().slice(0, 120),
        email: payload.email.trim().slice(0, 160),
        service: (payload.service || 'Private Inquiry').trim().slice(0, 80),
        budget: (payload.budget || '').trim().slice(0, 80),
        location: (payload.location || '').trim().slice(0, 120),
        property_title: (payload.propertyTitle || '').trim().slice(0, 180),
        message: (payload.message || 'Requesting private advisory follow-up.')
          .trim()
          .slice(0, 2000),
        status: 'new',
        advisor_note: '',
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { error } = await client.from('inquiries').insert(row);
      if (error) throw new Error(error.message);

      setMyInquiries((prev) => [mapRowToInquiry(row), ...prev]);
    },
    [uid, emailVerified]
  );

  const updateMyInquiryMessage = useCallback(
    async (id: string, message: string) => {
      if (!uid) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(id);
      const cleanMessage = message.trim().slice(0, 2000);
      const nowIso = new Date().toISOString();

      const { error } = await client
        .from('inquiries')
        .update({ message: cleanMessage, updated_at: nowIso })
        .eq('id', safeId)
        .eq('user_id', uid);
      if (error) throw new Error(error.message);

      setMyInquiries((prev) =>
        prev.map((item) =>
          item.id === safeId
            ? {
                ...item,
                message: cleanMessage,
                updatedAt: toTimestampLike(nowIso),
              }
            : item
        )
      );
    },
    [uid]
  );

  // Admin listing mutations
  const syncBuiltInHiddenState = useCallback(
    async (listingId: string, hidden: boolean) => {
      if (!uid || !isAdmin) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(listingId);

      if (hidden) {
        const { error } = await client.from('hidden_catalog').upsert(
          {
            listing_id: safeId,
            hidden: true,
            updated_by: uid,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'listing_id' }
        );
        if (error) throw new Error(error.message);
        setHiddenCatalogIds((prev) => {
          const next = new Set(prev);
          next.add(safeId);
          return next;
        });
      } else {
        const { error } = await client
          .from('hidden_catalog')
          .delete()
          .eq('listing_id', safeId);
        if (error) throw new Error(error.message);
        setHiddenCatalogIds((prev) => {
          if (!prev.has(safeId)) return prev;
          const next = new Set(prev);
          next.delete(safeId);
          return next;
        });
      }
    },
    [uid, isAdmin]
  );

  const createListing = useCallback(
    async (input: AdminListingInput): Promise<string> => {
      if (!uid || !isAdmin) {
        throw new Error('Administrator access required.');
      }
      const client = assertSupabaseClient();
      const listingId = sanitizeId(`vlr-${Date.now()}`);
      const slug = `${sanitizeSlug(input.title)}-${listingId.slice(-5)}`;
      const fallbackImg = VELORAS_IMAGES.propertyGalleryDefaults[0];
      const safeImage = sanitizeUrl(input.image, fallbackImg);
      const safeGallery = input.gallery
        .map((g) => sanitizeUrl(g, ''))
        .filter(Boolean)
        .slice(0, 20);
      if (safeGallery.length === 0) {
        safeGallery.push(safeImage);
      } else if (!safeGallery.includes(safeImage)) {
        safeGallery.unshift(safeImage);
        if (safeGallery.length > 20) safeGallery.length = 20;
      }
      const safeVideos = sanitizeVideos(input.videos);

      const nowIso = new Date().toISOString();
      const row = {
        id: listingId,
        slug,
        title: input.title.trim().slice(0, 180) || 'Luxury Residence',
        price: input.price.trim().slice(0, 40) || '$1,000,000',
        numeric_price: Math.max(
          0,
          Math.min(1000000000, Math.round(Number(input.numericPrice) || 0))
        ),
        category: normalizePropertyStatus(input.category),
        visibility: input.visibility,
        featured: Boolean(input.featured),
        beds: input.beds.trim().slice(0, 40) || '4 Beds',
        baths: input.baths.trim().slice(0, 40) || '4 Full Baths',
        sqft: input.sqft.trim().slice(0, 40) || '4,800 sq.ft',
        image: safeImage,
        gallery: safeGallery,
        videos: safeVideos,
        location: input.location.trim().slice(0, 160) || 'Prime Location',
        description: input.description.trim().slice(0, 2000),
        mls_number: input.mlsNumber?.trim()
          ? input.mlsNumber.trim().slice(0, 40)
          : null,
        created_by: uid,
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { error } = await client.from('listings').insert(row);
      if (error) {
        if (isMissingVideosColumnError(error.message) && safeVideos.length === 0) {
          const { videos: _omit, ...legacyRow } = row;
          const retry = await client.from('listings').insert(legacyRow);
          if (retry.error) throw new Error(retry.error.message);
        } else {
          throw new Error(error.message);
        }
      }

      void loadAdminData();
      return listingId;
    },
    [uid, isAdmin, loadAdminData]
  );

  const importListingsBatch = useCallback(
    async (
      properties: VelorasProperty[]
    ): Promise<{ imported: number; skipped: number }> => {
      if (!uid || !isAdmin) {
        throw new Error('Administrator access required.');
      }
      const client = assertSupabaseClient();
      const existingIds = new Set(allAdminListings.map((l) => l.id));
      const fallbackImg = VELORAS_IMAGES.propertyGalleryDefaults[0];
      const rows: Array<Record<string, unknown>> = [];
      let skipped = 0;
      const nowIso = new Date().toISOString();

      for (const prop of properties.slice(0, 220)) {
        const safeId = sanitizeId(prop.id || prop.slug || prop.title);
        if (!safeId || existingIds.has(safeId)) {
          skipped++;
          continue;
        }
        existingIds.add(safeId);

        const safeSlug =
          (prop.slug || `${prop.title}-${safeId}`)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
            .slice(0, 180) ||
          safeId.toLowerCase().replace(/[^a-z0-9-]+/g, '-');

        const safeTitle = (prop.title || 'Luxury Residence')
          .trim()
          .slice(0, 180);
        const safePrice = (prop.price || '$1,000,000').trim().slice(0, 40);
        const safeLocation = (prop.location || 'United States')
          .trim()
          .slice(0, 160);
        const rawDesc = (
          prop.description || `Luxury residence in ${safeLocation}.`
        ).trim();
        const safeDesc = (
          rawDesc.length >= 5 ? rawDesc : `Luxury residence in ${safeLocation}.`
        ).slice(0, 2000);
        const safeImage = sanitizeUrl(prop.image || '', fallbackImg);
        const safeGallery = (prop.gallery || [safeImage])
          .map((g) => sanitizeUrl(g, ''))
          .filter(Boolean)
          .slice(0, 10);
        if (safeGallery.length === 0) {
          safeGallery.push(safeImage);
        }

        rows.push({
          id: safeId,
          slug: safeSlug,
          title: safeTitle.length >= 2 ? safeTitle : 'Luxury Residence',
          price: safePrice.length >= 2 ? safePrice : '$1,000,000',
          numeric_price: Math.max(
            0,
            Math.min(1000000000, Math.round(Number(prop.numericPrice) || 0))
          ),
          category: normalizePropertyStatus(prop.category),
          visibility: 'public',
          featured: false,
          beds: (prop.beds || '4 Beds').trim().slice(0, 40),
          baths: (prop.baths || '3 Full Baths').trim().slice(0, 40),
          sqft: (prop.sqft || '3,800 sq.ft').trim().slice(0, 40),
          image: safeImage,
          gallery: safeGallery,
          location: safeLocation.length >= 2 ? safeLocation : 'United States',
          description: safeDesc,
          mls_number: prop.mlsNumber?.trim()
            ? prop.mlsNumber.trim().slice(0, 40)
            : null,
          created_by: uid,
          created_at: nowIso,
          updated_at: nowIso,
        });
      }

      let imported = 0;
      const CHUNK_SIZE = 40;
      for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
        const chunk = rows.slice(i, i + CHUNK_SIZE);
        const { error } = await client
          .from('listings')
          .upsert(chunk, { onConflict: 'id' });
        if (error) throw new Error(error.message);
        imported += chunk.length;
      }

      void loadAdminData();
      return { imported, skipped };
    },
    [uid, isAdmin, allAdminListings, loadAdminData]
  );

  const updateListing = useCallback(
    async (
      listingId: string,
      input: AdminListingInput,
      existingDoc: AdminListingRecord
    ) => {
      if (!uid || !isAdmin) {
        throw new Error('Administrator access required.');
      }
      const client = assertSupabaseClient();
      const safeId = sanitizeId(listingId);
      const fallbackImg = VELORAS_IMAGES.propertyGalleryDefaults[0];
      const safeImage = sanitizeUrl(input.image, fallbackImg);
      const safeGallery = input.gallery
        .map((g) => sanitizeUrl(g, ''))
        .filter(Boolean)
        .slice(0, 20);
      if (safeGallery.length === 0) {
        safeGallery.push(safeImage);
      } else if (!safeGallery.includes(safeImage)) {
        safeGallery.unshift(safeImage);
        if (safeGallery.length > 20) safeGallery.length = 20;
      }
      const safeVideos = sanitizeVideos(input.videos ?? existingDoc.videos);

      const safeTitle = input.title.trim().slice(0, 180) || 'Luxury Residence';
      const safePrice = input.price.trim().slice(0, 40) || '$1,000,000';
      const safeLocation =
        input.location.trim().slice(0, 160) || 'Prime Location';
      const rawDesc = input.description.trim();
      const safeDesc = (
        rawDesc.length >= 5 ? rawDesc : `Luxury residence in ${safeLocation}.`
      ).slice(0, 2000);

      const updates = {
        slug: sanitizeSlug(existingDoc.slug || safeTitle),
        title: safeTitle.length >= 2 ? safeTitle : 'Luxury Residence',
        price: safePrice.length >= 2 ? safePrice : '$1,000,000',
        numeric_price: Math.max(
          0,
          Math.min(1000000000, Math.round(Number(input.numericPrice) || 0))
        ),
        category: normalizePropertyStatus(input.category),
        visibility: input.visibility,
        featured: Boolean(input.featured),
        beds: input.beds.trim().slice(0, 40) || '4 Beds',
        baths: input.baths.trim().slice(0, 40) || '4 Full Baths',
        sqft: input.sqft.trim().slice(0, 40) || '4,800 sq.ft',
        image: safeImage,
        gallery: safeGallery,
        videos: safeVideos,
        location: safeLocation.length >= 2 ? safeLocation : 'Prime Location',
        description: safeDesc,
        mls_number: input.mlsNumber?.trim()
          ? input.mlsNumber.trim().slice(0, 40)
          : null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await client
        .from('listings')
        .update(updates)
        .eq('id', safeId);
      if (error) {
        if (isMissingVideosColumnError(error.message) && safeVideos.length === 0) {
          const { videos: _omit, ...legacyUpdates } = updates;
          const retry = await client
            .from('listings')
            .update(legacyUpdates)
            .eq('id', safeId);
          if (retry.error) throw new Error(retry.error.message);
        } else {
          throw new Error(error.message);
        }
      }

      if (BUILT_IN_PROPERTY_IDS.has(safeId)) {
        await syncBuiltInHiddenState(safeId, input.visibility !== 'public');
      }
      void loadAdminData();
    },
    [uid, isAdmin, syncBuiltInHiddenState, loadAdminData]
  );

  const upsertAnyProperty = useCallback(
    async (
      baseProperty: VelorasProperty,
      overrides: Partial<AdminListingInput>
    ) => {
      if (!uid || !isAdmin) {
        throw new Error('Administrator access required.');
      }
      const client = assertSupabaseClient();
      const safeId = sanitizeId(baseProperty.id);
      const existingDoc = allAdminListings.find((l) => l.id === safeId);

      const mergedInput: AdminListingInput = {
        title: overrides.title ?? existingDoc?.title ?? baseProperty.title,
        price: overrides.price ?? existingDoc?.price ?? baseProperty.price,
        numericPrice:
          overrides.numericPrice ??
          existingDoc?.numericPrice ??
          baseProperty.numericPrice,
        category: normalizePropertyStatus(
          overrides.category ?? existingDoc?.category ?? baseProperty.category
        ),
        visibility:
          overrides.visibility ??
          existingDoc?.visibility ??
          (hiddenCatalogIds.has(safeId) ? 'draft' : 'public'),
        featured: overrides.featured ?? existingDoc?.featured ?? false,
        beds: overrides.beds ?? existingDoc?.beds ?? baseProperty.beds,
        baths: overrides.baths ?? existingDoc?.baths ?? baseProperty.baths,
        sqft: overrides.sqft ?? existingDoc?.sqft ?? baseProperty.sqft,
        image: overrides.image ?? existingDoc?.image ?? baseProperty.image,
        gallery:
          overrides.gallery ??
          existingDoc?.gallery ??
          baseProperty.gallery ?? [baseProperty.image],
        videos:
          overrides.videos ??
          existingDoc?.videos ??
          baseProperty.videos ?? [],
        location:
          overrides.location ?? existingDoc?.location ?? baseProperty.location,
        description:
          overrides.description ??
          existingDoc?.description ??
          baseProperty.description,
        mlsNumber:
          overrides.mlsNumber !== undefined
            ? overrides.mlsNumber
            : existingDoc?.mlsNumber ?? baseProperty.mlsNumber,
      };

      if (existingDoc) {
        await updateListing(safeId, mergedInput, existingDoc);
        return;
      }

      const fallbackImg = VELORAS_IMAGES.propertyGalleryDefaults[0];
      const safeImage = sanitizeUrl(mergedInput.image, fallbackImg);
      const safeGallery = mergedInput.gallery
        .map((g) => sanitizeUrl(g, ''))
        .filter(Boolean)
        .slice(0, 20);
      if (safeGallery.length === 0) {
        safeGallery.push(safeImage);
      } else if (!safeGallery.includes(safeImage)) {
        safeGallery.unshift(safeImage);
        if (safeGallery.length > 20) safeGallery.length = 20;
      }
      const safeVideos = sanitizeVideos(mergedInput.videos);

      const safeTitle =
        mergedInput.title.trim().slice(0, 180) || 'Luxury Residence';
      const safePrice = mergedInput.price.trim().slice(0, 40) || '$1,000,000';
      const safeLocation =
        mergedInput.location.trim().slice(0, 160) || 'Prime Location';
      const rawDesc = mergedInput.description.trim();
      const safeDesc = (
        rawDesc.length >= 5 ? rawDesc : `Luxury residence in ${safeLocation}.`
      ).slice(0, 2000);
      const safeSlug = sanitizeSlug(
        baseProperty.slug || `${safeTitle}-${safeId}`
      );
      const nowIso = new Date().toISOString();

      const row = {
        id: safeId,
        slug: safeSlug,
        title: safeTitle.length >= 2 ? safeTitle : 'Luxury Residence',
        price: safePrice.length >= 2 ? safePrice : '$1,000,000',
        numeric_price: Math.max(
          0,
          Math.min(
            1000000000,
            Math.round(Number(mergedInput.numericPrice) || 0)
          )
        ),
        category: mergedInput.category,
        visibility: mergedInput.visibility,
        featured: Boolean(mergedInput.featured),
        beds: mergedInput.beds.trim().slice(0, 40) || '4 Beds',
        baths: mergedInput.baths.trim().slice(0, 40) || '4 Full Baths',
        sqft: mergedInput.sqft.trim().slice(0, 40) || '4,800 sq.ft',
        image: safeImage,
        gallery: safeGallery,
        videos: safeVideos,
        location: safeLocation.length >= 2 ? safeLocation : 'Prime Location',
        description: safeDesc,
        mls_number: mergedInput.mlsNumber?.trim()
          ? mergedInput.mlsNumber.trim().slice(0, 40)
          : null,
        created_by: uid,
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { error } = await client
        .from('listings')
        .upsert(row, { onConflict: 'id' });
      if (error) {
        if (isMissingVideosColumnError(error.message) && safeVideos.length === 0) {
          const { videos: _omit, ...legacyRow } = row;
          const retry = await client
            .from('listings')
            .upsert(legacyRow, { onConflict: 'id' });
          if (retry.error) throw new Error(retry.error.message);
        } else {
          throw new Error(error.message);
        }
      }

      if (BUILT_IN_PROPERTY_IDS.has(safeId)) {
        await syncBuiltInHiddenState(
          safeId,
          mergedInput.visibility !== 'public'
        );
      }
      void loadAdminData();
    },
    [
      uid,
      isAdmin,
      allAdminListings,
      hiddenCatalogIds,
      updateListing,
      syncBuiltInHiddenState,
      loadAdminData,
    ]
  );

  const setCatalogPropertyHidden = useCallback(
    async (propertyId: string, hidden: boolean) => {
      if (!uid || !isAdmin) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(propertyId);
      await syncBuiltInHiddenState(safeId, hidden);

      const existingDoc = allAdminListings.find((l) => l.id === safeId);
      if (existingDoc) {
        const nextVis: ListingVisibility = hidden ? 'draft' : 'public';
        if (existingDoc.visibility !== nextVis) {
          const { error } = await client
            .from('listings')
            .update({
              visibility: nextVis,
              updated_at: new Date().toISOString(),
            })
            .eq('id', safeId);
          if (error) throw new Error(error.message);
          void loadAdminData();
        }
      }
    },
    [uid, isAdmin, allAdminListings, syncBuiltInHiddenState, loadAdminData]
  );

  const deleteListing = useCallback(
    async (listingId: string) => {
      if (!uid || !isAdmin) return;
      const safeId = sanitizeId(listingId);
      if (BUILT_IN_PROPERTY_IDS.has(safeId)) {
        await setCatalogPropertyHidden(safeId, true);
        return;
      }
      const client = assertSupabaseClient();
      const { error } = await client.from('listings').delete().eq('id', safeId);
      if (error) throw new Error(error.message);
      setAllAdminListings((prev) => prev.filter((item) => item.id !== safeId));
      setPublicListings((prev) => prev.filter((item) => item.id !== safeId));
    },
    [uid, isAdmin, setCatalogPropertyHidden]
  );

  // Admin inquiry mutations
  const updateInquiryAdmin = useCallback(
    async (
      inquiryId: string,
      status: InquiryStatus,
      advisorNote: string,
      _existingDoc: ClientInquiryRecord
    ) => {
      if (!uid || !isAdmin) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(inquiryId);
      const cleanNote = advisorNote.trim().slice(0, 1000);
      const nowIso = new Date().toISOString();

      const { error } = await client
        .from('inquiries')
        .update({
          status,
          advisor_note: cleanNote,
          updated_at: nowIso,
        })
        .eq('id', safeId);
      if (error) throw new Error(error.message);

      setAllAdminInquiries((prev) =>
        prev.map((item) =>
          item.id === safeId
            ? {
                ...item,
                status,
                advisorNote: cleanNote,
                updatedAt: toTimestampLike(nowIso),
              }
            : item
        )
      );
    },
    [uid, isAdmin]
  );

  const deleteInquiryAdmin = useCallback(
    async (inquiryId: string) => {
      if (!uid || !isAdmin) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(inquiryId);
      const { error } = await client
        .from('inquiries')
        .delete()
        .eq('id', safeId);
      if (error) throw new Error(error.message);
      setAllAdminInquiries((prev) => prev.filter((item) => item.id !== safeId));
    },
    [uid, isAdmin]
  );

  // Admin receipt mutations
  const createReceipt = useCallback(
    async (input: ReceiptInput): Promise<ReceiptRecord> => {
      if (!uid || !isAdmin || !userEmail) {
        throw new Error('Administrator access required.');
      }
      const client = assertSupabaseClient();
      const nowYear = new Date().getFullYear();
      const randSuffix = Math.floor(1000 + Math.random() * 9000);
      const receiptId = sanitizeId(`rcpt-${Date.now()}-${randSuffix}`);
      const receiptNumber = `VLR-${nowYear}-${randSuffix}`;

      const safeAmount = Math.max(
        0,
        Math.min(1000000000, Number(input.amount) || 0)
      );
      const safeClientName =
        input.clientName.trim().slice(0, 120) || 'Private Client';
      const safeClientEmail = input.clientEmail
        .trim()
        .toLowerCase()
        .slice(0, 160);
      const safePropTitle =
        input.propertyTitle.trim().slice(0, 180) || 'Luxury Residence';
      const safePropAddress =
        input.propertyAddress.trim().slice(0, 200) || 'Private Estate';
      const safeDate =
        input.transactionDate.trim().slice(0, 40) ||
        new Date().toISOString().slice(0, 10);
      const nowIso = new Date().toISOString();

      const row = {
        id: receiptId,
        receipt_number: receiptNumber,
        document_type: input.documentType,
        status: input.status,
        client_uid: isUuid(input.clientUid) ? input.clientUid!.trim() : null,
        client_name: safeClientName,
        client_email: safeClientEmail,
        client_phone: (input.clientPhone || '').trim().slice(0, 40),
        property_id: input.propertyId?.trim()
          ? sanitizeId(input.propertyId)
          : null,
        property_title:
          safePropTitle.length >= 2 ? safePropTitle : 'Luxury Residence',
        property_address:
          safePropAddress.length >= 2 ? safePropAddress : 'Private Estate',
        property_price: (input.propertyPrice || '').trim().slice(0, 40),
        currency: input.currency === 'GBP' ? 'GBP' : 'USD',
        amount: Math.round(safeAmount * 100) / 100,
        payment_method: input.paymentMethod,
        payment_reference: (input.paymentReference || '').trim().slice(0, 120),
        escrow_agent: (input.escrowAgent || '').trim().slice(0, 160),
        transaction_date: safeDate,
        terms_and_notes: (input.termsAndNotes || '').trim().slice(0, 2000),
        issued_by: uid,
        issued_by_email: userEmail.toLowerCase().slice(0, 160),
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { error } = await client.from('receipts').insert(row);
      if (error) throw new Error(error.message);

      const created = mapRowToReceipt(row);
      setAllAdminReceipts((prev) => [created, ...prev]);
      return created;
    },
    [uid, isAdmin, userEmail]
  );

  const updateReceipt = useCallback(
    async (
      receiptId: string,
      input: ReceiptInput,
      _existing: ReceiptRecord
    ) => {
      if (!uid || !isAdmin) {
        throw new Error('Administrator access required.');
      }
      const client = assertSupabaseClient();
      const safeId = sanitizeId(receiptId);
      const safeAmount = Math.max(
        0,
        Math.min(1000000000, Number(input.amount) || 0)
      );
      const safeClientName =
        input.clientName.trim().slice(0, 120) || 'Private Client';
      const safeClientEmail = input.clientEmail
        .trim()
        .toLowerCase()
        .slice(0, 160);
      const safePropTitle =
        input.propertyTitle.trim().slice(0, 180) || 'Luxury Residence';
      const safePropAddress =
        input.propertyAddress.trim().slice(0, 200) || 'Private Estate';
      const safeDate =
        input.transactionDate.trim().slice(0, 40) ||
        new Date().toISOString().slice(0, 10);
      const nowIso = new Date().toISOString();

      const updates: Record<string, unknown> = {
        document_type: input.documentType,
        status: input.status,
        client_name: safeClientName,
        client_email: safeClientEmail,
        client_phone: (input.clientPhone || '').trim().slice(0, 40),
        property_title:
          safePropTitle.length >= 2 ? safePropTitle : 'Luxury Residence',
        property_address:
          safePropAddress.length >= 2 ? safePropAddress : 'Private Estate',
        property_price: (input.propertyPrice || '').trim().slice(0, 40),
        currency: input.currency === 'GBP' ? 'GBP' : 'USD',
        amount: Math.round(safeAmount * 100) / 100,
        payment_method: input.paymentMethod,
        payment_reference: (input.paymentReference || '').trim().slice(0, 120),
        escrow_agent: (input.escrowAgent || '').trim().slice(0, 160),
        transaction_date: safeDate,
        terms_and_notes: (input.termsAndNotes || '').trim().slice(0, 2000),
        updated_at: nowIso,
      };
      if (isUuid(input.clientUid)) {
        updates.client_uid = input.clientUid!.trim();
      }
      if (input.propertyId?.trim()) {
        updates.property_id = sanitizeId(input.propertyId);
      }

      const { error } = await client
        .from('receipts')
        .update(updates)
        .eq('id', safeId);
      if (error) throw new Error(error.message);

      void loadAdminData();
    },
    [uid, isAdmin, loadAdminData]
  );

  const deleteReceipt = useCallback(
    async (receiptId: string) => {
      if (!uid || !isAdmin) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(receiptId);
      const { error } = await client
        .from('receipts')
        .delete()
        .eq('id', safeId);
      if (error) throw new Error(error.message);
      setAllAdminReceipts((prev) => prev.filter((r) => r.id !== safeId));
    },
    [uid, isAdmin]
  );

  const value = useMemo<FirebaseContextValue>(
    () => ({
      supabaseConfigured: isSupabaseConfigured,
      authReady,
      user,
      isAdmin,
      adminCheckDone,
      profile,
      savedProperties,
      publicListings,
      offMarketListings,
      allAdminListings,
      hiddenCatalogIds,
      myInquiries,
      allAdminInquiries,
      myReceipts,
      allAdminReceipts,
      authRedirectError,
      signIn,
      signInWithRedirect,
      signInWithPassword,
      signUpWithPassword,
      signOut,
      saveProfile,
      toggleSavedProperty,
      createClientInquiry,
      updateMyInquiryMessage,
      createListing,
      importListingsBatch,
      updateListing,
      upsertAnyProperty,
      setCatalogPropertyHidden,
      deleteListing,
      updateInquiryAdmin,
      deleteInquiryAdmin,
      createReceipt,
      updateReceipt,
      deleteReceipt,
      refreshPublicListings,
    }),
    [
      authReady,
      user,
      isAdmin,
      adminCheckDone,
      profile,
      savedProperties,
      publicListings,
      offMarketListings,
      allAdminListings,
      hiddenCatalogIds,
      myInquiries,
      allAdminInquiries,
      myReceipts,
      allAdminReceipts,
      authRedirectError,
      signIn,
      signInWithRedirect,
      signInWithPassword,
      signUpWithPassword,
      signOut,
      saveProfile,
      toggleSavedProperty,
      createClientInquiry,
      updateMyInquiryMessage,
      createListing,
      importListingsBatch,
      updateListing,
      upsertAnyProperty,
      setCatalogPropertyHidden,
      deleteListing,
      updateInquiryAdmin,
      deleteInquiryAdmin,
      createReceipt,
      updateReceipt,
      deleteReceipt,
      refreshPublicListings,
    ]
  );

  return (
    <FirebaseContext.Provider value={value}>
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
