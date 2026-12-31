import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  completeGoogleRedirectSignIn,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
} from '../firebase';
import {
  FEATURED_PROPERTIES,
  PREMIUM_PROPERTIES,
  PROPERTY_STATUS_OPTIONS,
  VELORAS_IMAGES,
  type PropertyStatus,
  type VelorasProperty,
} from '../data/velorasData';
import { GLOBAL_LUXURY_CATALOG } from '../data/globalLuxuryCatalog';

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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdminListingRecord extends VelorasProperty {
  visibility: ListingVisibility;
  featured: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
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

function mapDocToAdminListing(
  id: string,
  data: Record<string, unknown>
): AdminListingRecord {
  const image =
    typeof data.image === 'string' && data.image
      ? data.image
      : VELORAS_IMAGES.propertyGalleryDefaults[0];
  const gallery =
    Array.isArray(data.gallery) && data.gallery.length > 0
      ? data.gallery.filter((x): x is string => typeof x === 'string')
      : [image];

  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || 'Luxury Residence'),
    price: String(data.price || '$0'),
    numericPrice: Number(data.numericPrice) || 0,
    category: (data.category as VelorasProperty['category']) || 'For Sale',
    visibility: (data.visibility as ListingVisibility) || 'public',
    featured: Boolean(data.featured),
    beds: String(data.beds || '4 Beds'),
    baths: String(data.baths || '4 Full Baths'),
    sqft: String(data.sqft || '4,500 sq.ft'),
    image,
    gallery,
    location: String(data.location || 'Beverly Hills, CA'),
    description: String(data.description || ''),
    mlsNumber: data.mlsNumber ? String(data.mlsNumber) : undefined,
    createdBy: String(data.createdBy || ''),
    createdAt: (data.createdAt as Timestamp) || null,
    updatedAt: (data.updatedAt as Timestamp) || null,
  };
}

function mapDocToInquiry(
  id: string,
  data: Record<string, unknown>
): ClientInquiryRecord {
  return {
    id,
    userId: String(data.userId || ''),
    fullName: String(data.fullName || 'Private Client'),
    email: String(data.email || ''),
    service: String(data.service || ''),
    budget: String(data.budget || ''),
    location: String(data.location || ''),
    propertyTitle: String(data.propertyTitle || ''),
    message: String(data.message || ''),
    status: (data.status as InquiryStatus) || 'new',
    advisorNote: String(data.advisorNote || ''),
    createdAt: (data.createdAt as Timestamp) || null,
    updatedAt: (data.updatedAt as Timestamp) || null,
  };
}

function mapDocToReceipt(
  id: string,
  data: Record<string, unknown>
): ReceiptRecord {
  const rawDocType = String(data.documentType || 'Holding Deposit Receipt');
  const documentType = (
    RECEIPT_DOCUMENT_TYPES as readonly string[]
  ).includes(rawDocType)
    ? (rawDocType as ReceiptDocumentType)
    : 'Holding Deposit Receipt';

  const rawStatus = String(data.status || 'Issued');
  const status = (RECEIPT_STATUS_OPTIONS as readonly string[]).includes(
    rawStatus
  )
    ? (rawStatus as ReceiptStatus)
    : 'Issued';

  const rawPayment = String(data.paymentMethod || 'Wire Transfer');
  const paymentMethod = (
    RECEIPT_PAYMENT_METHODS as readonly string[]
  ).includes(rawPayment)
    ? (rawPayment as ReceiptPaymentMethod)
    : 'Wire Transfer';

  const currency: ReceiptCurrency = data.currency === 'GBP' ? 'GBP' : 'USD';

  return {
    id,
    receiptNumber: String(data.receiptNumber || id.toUpperCase()),
    documentType,
    status,
    clientUid: data.clientUid ? String(data.clientUid) : undefined,
    clientName: String(data.clientName || 'Private Client'),
    clientEmail: String(data.clientEmail || '').toLowerCase(),
    clientPhone: data.clientPhone ? String(data.clientPhone) : undefined,
    propertyId: data.propertyId ? String(data.propertyId) : undefined,
    propertyTitle: String(data.propertyTitle || 'Luxury Residence'),
    propertyAddress: String(data.propertyAddress || ''),
    propertyPrice: data.propertyPrice ? String(data.propertyPrice) : undefined,
    currency,
    amount: Number(data.amount) || 0,
    paymentMethod,
    paymentReference: data.paymentReference
      ? String(data.paymentReference)
      : undefined,
    escrowAgent: data.escrowAgent ? String(data.escrowAgent) : undefined,
    transactionDate: String(data.transactionDate || ''),
    termsAndNotes: data.termsAndNotes ? String(data.termsAndNotes) : undefined,
    issuedBy: String(data.issuedBy || ''),
    issuedByEmail: String(data.issuedByEmail || ''),
    createdAt: (data.createdAt as Timestamp) || null,
    updatedAt: (data.updatedAt as Timestamp) || null,
  };
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);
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

  // Complete any pending redirect sign-in and subscribe to Auth State
  useEffect(() => {
    let active = true;
    void completeGoogleRedirectSignIn().catch((error: unknown) => {
      if (!active) return;
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/unauthorized-domain') {
        setAuthRedirectError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Authentication yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code && code !== 'auth/no-auth-event') {
        setAuthRedirectError(
          `Google sign-in could not complete (${code.replace('auth/', '')}). Please try again.`
        );
      }
    });

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setAuthRedirectError('');
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Load public listings and hidden catalog tombstones once on mount (strictly bounded with limit)
  const refreshPublicListings = useCallback(async () => {
    const path = 'listings';
    try {
      const q = query(
        collection(db, path),
        where('visibility', '==', 'public'),
        limit(500)
      );
      const snap = await getDocs(q);
      const rows = snap.docs.map((d) =>
        mapDocToAdminListing(d.id, d.data() as Record<string, unknown>)
      );
      setPublicListings(rows);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }

    try {
      const hiddenSnap = await getDocs(
        query(collection(db, 'hiddenCatalog'), limit(500))
      );
      const hiddenSet = new Set<string>();
      for (const d of hiddenSnap.docs) {
        const data = d.data() as Record<string, unknown>;
        if (data.hidden !== false) {
          hiddenSet.add(String(data.listingId || d.id));
        }
      }
      setHiddenCatalogIds(hiddenSet);
    } catch {
      // Non-fatal if rules are still deploying
    }
  }, []);

  useEffect(() => {
    void refreshPublicListings();
  }, [refreshPublicListings]);

  // Verify admin status + ensure user profile exists on sign-in
  const uid = user?.uid ?? null;
  const userEmail = user?.email ?? null;
  const emailVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    if (!authReady) return;
    if (!uid || !emailVerified) {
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
    async function initAccount() {
      if (!uid) return;
      // 1. Check Admin
      const isBootstrap =
        emailVerified &&
        userEmail?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      let adminFlag = isBootstrap;
      if (!adminFlag) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', uid));
          adminFlag = adminDoc.exists();
        } catch {
          adminFlag = false;
        }
      }
      if (!cancelled) {
        setIsAdmin(adminFlag);
        setAdminCheckDone(true);
      }

      // 2. Load or initialize UserProfile
      const profilePath = `users/${uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (snap.exists()) {
          const d = snap.data() as Record<string, unknown>;
          if (!cancelled) {
            setProfile({
              uid,
              displayName: String(d.displayName || user?.displayName || 'Client'),
              email: String(d.email || userEmail || ''),
              phone: String(d.phone || ''),
              preferredRegions: String(d.preferredRegions || ''),
              budgetRange: String(d.budgetRange || ''),
              createdAt: (d.createdAt as Timestamp) || null,
              updatedAt: (d.updatedAt as Timestamp) || null,
            });
          }
        } else if (userEmail) {
          const displayName = (
            user?.displayName ||
            userEmail.split('@')[0] ||
            'Private Client'
          ).slice(0, 120);
          await setDoc(doc(db, 'users', uid), {
            uid,
            displayName,
            email: userEmail.slice(0, 160),
            phone: '',
            preferredRegions: '',
            budgetRange: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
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
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }
    }

    void initAccount();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, userEmail, emailVerified, user?.displayName]);

  // Live listener: Client's Saved Properties (/users/{uid}/saved)
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    const savedPath = `users/${uid}/saved`;
    const q = query(collection(db, savedPath), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: VelorasProperty[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: String(data.propertyId || d.id),
            slug: String(data.slug || d.id),
            title: String(data.title || 'Luxury Residence'),
            price: String(data.price || '$0'),
            numericPrice: Number(data.numericPrice) || 0,
            category:
              (data.category as VelorasProperty['category']) || 'For Sale',
            beds: String(data.beds || '4 Beds'),
            baths: String(data.baths || '4 Full Baths'),
            sqft: String(data.sqft || '4,200 sq.ft'),
            image: String(
              data.image || VELORAS_IMAGES.propertyGalleryDefaults[0]
            ),
            location: String(data.location || 'Prime Residence'),
            description: '',
          };
        });
        setSavedProperties(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, savedPath);
      }
    );
    return unsub;
  }, [authReady, uid, emailVerified]);

  // Live listener: Exclusive Off-Market Listings for verified signed-in clients
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    const path = 'listings';
    const q = query(
      collection(db, path),
      where('visibility', '==', 'off_market'),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setOffMarketListings(
          snap.docs.map((d) =>
            mapDocToAdminListing(d.id, d.data() as Record<string, unknown>)
          )
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid, emailVerified]);

  // Live listener: Client's own inquiries
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    const path = 'inquiries';
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) =>
          mapDocToInquiry(d.id, d.data() as Record<string, unknown>)
        );
        list.sort(
          (a, b) =>
            (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)
        );
        setMyInquiries(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid, emailVerified]);

  // Live listener: Client's own official brokerage receipts
  useEffect(() => {
    if (!authReady || !uid || !emailVerified || !userEmail) return;
    const path = 'receipts';
    const q = query(
      collection(db, path),
      where('clientEmail', '==', userEmail.toLowerCase()),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) =>
          mapDocToReceipt(d.id, d.data() as Record<string, unknown>)
        );
        list.sort(
          (a, b) =>
            (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)
        );
        setMyReceipts(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid, emailVerified, userEmail]);

  // Admin-only listeners: All Listings, Inquiries, Hidden Catalog & Official Receipts
  useEffect(() => {
    if (!authReady || !adminCheckDone || !isAdmin || !uid) return;
    const listingsPath = 'listings';
    const unsubListings = onSnapshot(
      query(collection(db, listingsPath), limit(500)),
      (snap) => {
        const all = snap.docs.map((d) =>
          mapDocToAdminListing(d.id, d.data() as Record<string, unknown>)
        );
        all.sort(
          (a, b) =>
            (b.updatedAt?.toMillis() || 0) - (a.updatedAt?.toMillis() || 0)
        );
        setAllAdminListings(all);
        setPublicListings(all.filter((item) => item.visibility === 'public'));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, listingsPath);
      }
    );

    const inquiriesPath = 'inquiries';
    const unsubInquiries = onSnapshot(
      query(collection(db, inquiriesPath), limit(80)),
      (snap) => {
        const all = snap.docs.map((d) =>
          mapDocToInquiry(d.id, d.data() as Record<string, unknown>)
        );
        all.sort(
          (a, b) =>
            (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)
        );
        setAllAdminInquiries(all);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, inquiriesPath);
      }
    );

    const hiddenPath = 'hiddenCatalog';
    const unsubHidden = onSnapshot(
      query(collection(db, hiddenPath), limit(500)),
      (snap) => {
        const nextSet = new Set<string>();
        for (const d of snap.docs) {
          const data = d.data() as Record<string, unknown>;
          if (data.hidden !== false) {
            nextSet.add(String(data.listingId || d.id));
          }
        }
        setHiddenCatalogIds(nextSet);
      },
      () => {
        // Ignore if hiddenCatalog rules are deploying
      }
    );

    const receiptsPath = 'receipts';
    const unsubReceipts = onSnapshot(
      query(collection(db, receiptsPath), limit(100)),
      (snap) => {
        const all = snap.docs.map((d) =>
          mapDocToReceipt(d.id, d.data() as Record<string, unknown>)
        );
        all.sort(
          (a, b) =>
            (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)
        );
        setAllAdminReceipts(all);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, receiptsPath);
      }
    );

    return () => {
      unsubListings();
      unsubInquiries();
      unsubHidden();
      unsubReceipts();
    };
  }, [authReady, adminCheckDone, isAdmin, uid]);

  const signIn = useCallback(async (loginHint?: string) => {
    setAuthRedirectError('');
    await signInWithGoogle(loginHint);
  }, []);

  const signInWithRedirect = useCallback(async (loginHint?: string) => {
    setAuthRedirectError('');
    await signInWithGoogleRedirect(loginHint);
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
  }, []);

  const saveProfile = useCallback(
    async (updates: {
      displayName: string;
      phone: string;
      preferredRegions: string;
      budgetRange: string;
    }) => {
      if (!uid || !userEmail) return;
      const path = `users/${uid}`;
      const cleanName = updates.displayName.trim().slice(0, 120) || 'Client';
      const cleanPhone = updates.phone.trim().slice(0, 40);
      const cleanRegions = updates.preferredRegions.trim().slice(0, 200);
      const cleanBudget = updates.budgetRange.trim().slice(0, 60);

      try {
        await updateDoc(doc(db, 'users', uid), {
          displayName: cleanName,
          phone: cleanPhone,
          preferredRegions: cleanRegions,
          budgetRange: cleanBudget,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: cleanName,
                phone: cleanPhone,
                preferredRegions: cleanRegions,
                budgetRange: cleanBudget,
              }
            : null
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, userEmail]
  );

  const toggleSavedProperty = useCallback(
    async (property: VelorasProperty): Promise<boolean> => {
      if (!uid || !emailVerified) return false;
      const savedId = sanitizeId(property.id);
      const path = `users/${uid}/saved/${savedId}`;
      const alreadySaved = savedProperties.some(
        (p) => sanitizeId(p.id) === savedId
      );
      try {
        if (alreadySaved) {
          await deleteDoc(doc(db, 'users', uid, 'saved', savedId));
          return false;
        }
        await setDoc(doc(db, 'users', uid, 'saved', savedId), {
          userId: uid,
          propertyId: savedId,
          slug: property.slug.slice(0, 180),
          title: property.title.slice(0, 180),
          price: property.price.slice(0, 40),
          numericPrice: Math.max(0, Math.min(1000000000, property.numericPrice)),
          category: property.category,
          image: sanitizeUrl(
            property.image,
            VELORAS_IMAGES.propertyGalleryDefaults[0]
          ),
          location: property.location.slice(0, 160),
          beds: property.beds.slice(0, 40),
          baths: property.baths.slice(0, 40),
          sqft: property.sqft.slice(0, 40),
          savedAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        handleFirestoreError(
          error,
          alreadySaved ? OperationType.DELETE : OperationType.CREATE,
          path
        );
      }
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
      const inquiryId = sanitizeId(`inq-${Date.now()}-${uid.slice(0, 6)}`);
      const path = `inquiries/${inquiryId}`;
      try {
        const docPayload: Record<string, unknown> = {
          userId: uid,
          fullName: (payload.fullName || 'Private Client').trim().slice(0, 120),
          email: payload.email.trim().slice(0, 160),
          service: (payload.service || 'Private Inquiry').trim().slice(0, 80),
          message: (payload.message || 'Requesting private advisory follow-up.')
            .trim()
            .slice(0, 2000),
          status: 'new',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (payload.budget?.trim()) {
          docPayload.budget = payload.budget.trim().slice(0, 80);
        }
        if (payload.location?.trim()) {
          docPayload.location = payload.location.trim().slice(0, 120);
        }
        if (payload.propertyTitle?.trim()) {
          docPayload.propertyTitle = payload.propertyTitle.trim().slice(0, 180);
        }
        await setDoc(doc(db, 'inquiries', inquiryId), docPayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid, emailVerified]
  );

  const updateMyInquiryMessage = useCallback(
    async (id: string, message: string) => {
      if (!uid) return;
      const safeId = sanitizeId(id);
      const path = `inquiries/${safeId}`;
      try {
        await updateDoc(doc(db, 'inquiries', safeId), {
          message: message.trim().slice(0, 2000),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid]
  );

  const createListing = useCallback(
    async (input: AdminListingInput): Promise<string> => {
      if (!uid || !isAdmin) {
        throw new Error('Administrator access required.');
      }
      const listingId = sanitizeId(`vlr-${Date.now()}`);
      const slug = `${sanitizeSlug(input.title)}-${listingId.slice(-5)}`;
      const fallbackImg = VELORAS_IMAGES.propertyGalleryDefaults[0];
      const safeImage = sanitizeUrl(input.image, fallbackImg);
      const safeGallery = input.gallery
        .map((g) => sanitizeUrl(g, ''))
        .filter(Boolean)
        .slice(0, 10);
      if (safeGallery.length === 0) {
        safeGallery.push(safeImage);
      } else if (!safeGallery.includes(safeImage)) {
        safeGallery.unshift(safeImage);
        if (safeGallery.length > 10) safeGallery.length = 10;
      }

      const payload: Record<string, unknown> = {
        slug,
        title: input.title.trim().slice(0, 180),
        price: input.price.trim().slice(0, 40),
        numericPrice: Math.max(
          0,
          Math.min(1000000000, Math.round(Number(input.numericPrice) || 0))
        ),
        category: input.category,
        visibility: input.visibility,
        featured: Boolean(input.featured),
        beds: input.beds.trim().slice(0, 40) || '4 Beds',
        baths: input.baths.trim().slice(0, 40) || '4 Full Baths',
        sqft: input.sqft.trim().slice(0, 40) || '4,800 sq.ft',
        image: safeImage,
        gallery: safeGallery,
        location: input.location.trim().slice(0, 160),
        description: input.description.trim().slice(0, 2000),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.mlsNumber?.trim()) {
        payload.mlsNumber = input.mlsNumber.trim().slice(0, 40);
      }

      const path = `listings/${listingId}`;
      try {
        await setDoc(doc(db, 'listings', listingId), payload);
        return listingId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid, isAdmin]
  );

  const importListingsBatch = useCallback(
    async (
      properties: VelorasProperty[]
    ): Promise<{ imported: number; skipped: number }> => {
      if (!uid || !isAdmin) {
        throw new Error('Administrator access required.');
      }

      const existingIds = new Set(allAdminListings.map((l) => l.id));
      const fallbackImg = VELORAS_IMAGES.propertyGalleryDefaults[0];
      const toCreate: Array<{ id: string; payload: Record<string, unknown> }> = [];
      let skipped = 0;

      for (const prop of properties.slice(0, 220)) {
        const safeId = sanitizeId(prop.id || prop.slug || prop.title);
        if (!safeId || existingIds.has(safeId)) {
          skipped++;
          continue;
        }
        existingIds.add(safeId);

        const safeSlug = (
          prop.slug ||
          `${prop.title}-${safeId}`
        )
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 180) || safeId.toLowerCase().replace(/[^a-z0-9-]+/g, '-');

        const safeTitle = (prop.title || 'Luxury Residence').trim().slice(0, 180);
        const safePrice = (prop.price || '$1,000,000').trim().slice(0, 40);
        const safeLocation = (prop.location || 'United States').trim().slice(0, 160);
        const rawDesc = (
          prop.description ||
          `Luxury residence in ${safeLocation}.`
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

        const safeCategory = normalizePropertyStatus(prop.category);

        const payload: Record<string, unknown> = {
          slug: safeSlug,
          title: safeTitle.length >= 2 ? safeTitle : 'Luxury Residence',
          price: safePrice.length >= 2 ? safePrice : '$1,000,000',
          numericPrice: Math.max(
            0,
            Math.min(1000000000, Math.round(Number(prop.numericPrice) || 0))
          ),
          category: safeCategory,
          visibility: 'public',
          featured: false,
          beds: (prop.beds || '4 Beds').trim().slice(0, 40),
          baths: (prop.baths || '3 Full Baths').trim().slice(0, 40),
          sqft: (prop.sqft || '3,800 sq.ft').trim().slice(0, 40),
          image: safeImage,
          gallery: safeGallery,
          location: safeLocation.length >= 2 ? safeLocation : 'United States',
          description: safeDesc,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (prop.mlsNumber?.trim()) {
          payload.mlsNumber = prop.mlsNumber.trim().slice(0, 40);
        }
        toCreate.push({ id: safeId, payload });
      }

      let imported = 0;
      const CHUNK_SIZE = 40;
      for (let i = 0; i < toCreate.length; i += CHUNK_SIZE) {
        const chunk = toCreate.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        for (const item of chunk) {
          batch.set(doc(db, 'listings', item.id), item.payload);
        }
        try {
          await batch.commit();
          imported += chunk.length;
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'listings');
        }
      }

      return { imported, skipped };
    },
    [uid, isAdmin, allAdminListings]
  );

  const syncBuiltInHiddenState = useCallback(
    async (listingId: string, hidden: boolean) => {
      if (!uid || !isAdmin) return;
      const safeId = sanitizeId(listingId);
      try {
        if (hidden) {
          await setDoc(doc(db, 'hiddenCatalog', safeId), {
            listingId: safeId,
            hidden: true,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
          setHiddenCatalogIds((prev) => {
            const next = new Set(prev);
            next.add(safeId);
            return next;
          });
        } else {
          await deleteDoc(doc(db, 'hiddenCatalog', safeId));
          setHiddenCatalogIds((prev) => {
            if (!prev.has(safeId)) return prev;
            const next = new Set(prev);
            next.delete(safeId);
            return next;
          });
        }
      } catch (error) {
        handleFirestoreError(
          error,
          hidden ? OperationType.WRITE : OperationType.DELETE,
          `hiddenCatalog/${safeId}`
        );
      }
    },
    [uid, isAdmin]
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
      const safeId = sanitizeId(listingId);
      const fallbackImg = VELORAS_IMAGES.propertyGalleryDefaults[0];
      const safeImage = sanitizeUrl(input.image, fallbackImg);
      const safeGallery = input.gallery
        .map((g) => sanitizeUrl(g, ''))
        .filter(Boolean)
        .slice(0, 10);
      if (safeGallery.length === 0) {
        safeGallery.push(safeImage);
      } else if (!safeGallery.includes(safeImage)) {
        safeGallery.unshift(safeImage);
        if (safeGallery.length > 10) safeGallery.length = 10;
      }

      const safeTitle = input.title.trim().slice(0, 180) || 'Luxury Residence';
      const safePrice = input.price.trim().slice(0, 40) || '$1,000,000';
      const safeLocation = input.location.trim().slice(0, 160) || 'Prime Location';
      const rawDesc = input.description.trim();
      const safeDesc = (
        rawDesc.length >= 5 ? rawDesc : `Luxury residence in ${safeLocation}.`
      ).slice(0, 2000);

      const updates: Record<string, unknown> = {
        slug: sanitizeSlug(existingDoc.slug || safeTitle),
        title: safeTitle.length >= 2 ? safeTitle : 'Luxury Residence',
        price: safePrice.length >= 2 ? safePrice : '$1,000,000',
        numericPrice: Math.max(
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
        location: safeLocation.length >= 2 ? safeLocation : 'Prime Location',
        description: safeDesc,
        updatedAt: serverTimestamp(),
      };
      if (input.mlsNumber?.trim()) {
        updates.mlsNumber = input.mlsNumber.trim().slice(0, 40);
      }

      const path = `listings/${safeId}`;
      try {
        await updateDoc(doc(db, 'listings', safeId), updates);
        if (BUILT_IN_PROPERTY_IDS.has(safeId)) {
          await syncBuiltInHiddenState(safeId, input.visibility !== 'public');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, isAdmin, syncBuiltInHiddenState]
  );

  const upsertAnyProperty = useCallback(
    async (
      baseProperty: VelorasProperty,
      overrides: Partial<AdminListingInput>
    ) => {
      if (!uid || !isAdmin) {
        throw new Error('Administrator access required.');
      }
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
        .slice(0, 10);
      if (safeGallery.length === 0) {
        safeGallery.push(safeImage);
      } else if (!safeGallery.includes(safeImage)) {
        safeGallery.unshift(safeImage);
        if (safeGallery.length > 10) safeGallery.length = 10;
      }

      const safeTitle = mergedInput.title.trim().slice(0, 180) || 'Luxury Residence';
      const safePrice = mergedInput.price.trim().slice(0, 40) || '$1,000,000';
      const safeLocation = mergedInput.location.trim().slice(0, 160) || 'Prime Location';
      const rawDesc = mergedInput.description.trim();
      const safeDesc = (
        rawDesc.length >= 5 ? rawDesc : `Luxury residence in ${safeLocation}.`
      ).slice(0, 2000);
      const safeSlug = sanitizeSlug(baseProperty.slug || `${safeTitle}-${safeId}`);

      const payload: Record<string, unknown> = {
        slug: safeSlug,
        title: safeTitle.length >= 2 ? safeTitle : 'Luxury Residence',
        price: safePrice.length >= 2 ? safePrice : '$1,000,000',
        numericPrice: Math.max(
          0,
          Math.min(1000000000, Math.round(Number(mergedInput.numericPrice) || 0))
        ),
        category: mergedInput.category,
        visibility: mergedInput.visibility,
        featured: Boolean(mergedInput.featured),
        beds: mergedInput.beds.trim().slice(0, 40) || '4 Beds',
        baths: mergedInput.baths.trim().slice(0, 40) || '4 Full Baths',
        sqft: mergedInput.sqft.trim().slice(0, 40) || '4,800 sq.ft',
        image: safeImage,
        gallery: safeGallery,
        location: safeLocation.length >= 2 ? safeLocation : 'Prime Location',
        description: safeDesc,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (mergedInput.mlsNumber?.trim()) {
        payload.mlsNumber = mergedInput.mlsNumber.trim().slice(0, 40);
      }

      const path = `listings/${safeId}`;
      try {
        await setDoc(doc(db, 'listings', safeId), payload);
        if (BUILT_IN_PROPERTY_IDS.has(safeId)) {
          await syncBuiltInHiddenState(safeId, mergedInput.visibility !== 'public');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [uid, isAdmin, allAdminListings, hiddenCatalogIds, updateListing, syncBuiltInHiddenState]
  );

  const setCatalogPropertyHidden = useCallback(
    async (propertyId: string, hidden: boolean) => {
      if (!uid || !isAdmin) return;
      const safeId = sanitizeId(propertyId);
      await syncBuiltInHiddenState(safeId, hidden);
      const existingDoc = allAdminListings.find((l) => l.id === safeId);
      if (existingDoc) {
        const nextVis: ListingVisibility = hidden ? 'draft' : 'public';
        if (existingDoc.visibility !== nextVis) {
          await updateDoc(doc(db, 'listings', safeId), {
            visibility: nextVis,
            updatedAt: serverTimestamp(),
          });
        }
      }
    },
    [uid, isAdmin, allAdminListings, syncBuiltInHiddenState]
  );

  const deleteListing = useCallback(
    async (listingId: string) => {
      if (!uid || !isAdmin) return;
      const safeId = sanitizeId(listingId);
      if (BUILT_IN_PROPERTY_IDS.has(safeId)) {
        await setCatalogPropertyHidden(safeId, true);
        return;
      }
      const path = `listings/${safeId}`;
      try {
        await deleteDoc(doc(db, 'listings', safeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid, isAdmin, setCatalogPropertyHidden]
  );

  const updateInquiryAdmin = useCallback(
    async (
      inquiryId: string,
      status: InquiryStatus,
      advisorNote: string,
      _existingDoc: ClientInquiryRecord
    ) => {
      if (!uid || !isAdmin) return;
      const safeId = sanitizeId(inquiryId);
      const path = `inquiries/${safeId}`;
      try {
        await updateDoc(doc(db, 'inquiries', safeId), {
          status,
          advisorNote: advisorNote.trim().slice(0, 1000),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, isAdmin]
  );

  const deleteInquiryAdmin = useCallback(
    async (inquiryId: string) => {
      if (!uid || !isAdmin) return;
      const safeId = sanitizeId(inquiryId);
      const path = `inquiries/${safeId}`;
      try {
        await deleteDoc(doc(db, 'inquiries', safeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid, isAdmin]
  );

  const createReceipt = useCallback(
    async (input: ReceiptInput): Promise<ReceiptRecord> => {
      if (!uid || !isAdmin || !userEmail) {
        throw new Error('Administrator access required.');
      }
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
      const safeClientEmail = input.clientEmail.trim().toLowerCase().slice(0, 160);
      const safePropTitle =
        input.propertyTitle.trim().slice(0, 180) || 'Luxury Residence';
      const safePropAddress =
        input.propertyAddress.trim().slice(0, 200) || 'Private Estate';
      const safeDate =
        input.transactionDate.trim().slice(0, 40) ||
        new Date().toISOString().slice(0, 10);

      const payload: Record<string, unknown> = {
        receiptNumber,
        documentType: input.documentType,
        status: input.status,
        clientName: safeClientName,
        clientEmail: safeClientEmail,
        propertyTitle: safePropTitle.length >= 2 ? safePropTitle : 'Luxury Residence',
        propertyAddress:
          safePropAddress.length >= 2 ? safePropAddress : 'Private Estate',
        currency: input.currency === 'GBP' ? 'GBP' : 'USD',
        amount: Math.round(safeAmount * 100) / 100,
        paymentMethod: input.paymentMethod,
        transactionDate: safeDate,
        issuedBy: uid,
        issuedByEmail: userEmail.toLowerCase().slice(0, 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (input.clientUid?.trim()) {
        payload.clientUid = sanitizeId(input.clientUid);
      }
      if (input.clientPhone?.trim()) {
        payload.clientPhone = input.clientPhone.trim().slice(0, 40);
      }
      if (input.propertyId?.trim()) {
        payload.propertyId = sanitizeId(input.propertyId);
      }
      if (input.propertyPrice?.trim()) {
        payload.propertyPrice = input.propertyPrice.trim().slice(0, 40);
      }
      if (input.paymentReference?.trim()) {
        payload.paymentReference = input.paymentReference.trim().slice(0, 120);
      }
      if (input.escrowAgent?.trim()) {
        payload.escrowAgent = input.escrowAgent.trim().slice(0, 160);
      }
      if (input.termsAndNotes?.trim()) {
        payload.termsAndNotes = input.termsAndNotes.trim().slice(0, 2000);
      }

      const path = `receipts/${receiptId}`;
      try {
        await setDoc(doc(db, 'receipts', receiptId), payload);
        return mapDocToReceipt(receiptId, payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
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
      const safeId = sanitizeId(receiptId);
      const safeAmount = Math.max(
        0,
        Math.min(1000000000, Number(input.amount) || 0)
      );
      const safeClientName =
        input.clientName.trim().slice(0, 120) || 'Private Client';
      const safeClientEmail = input.clientEmail.trim().toLowerCase().slice(0, 160);
      const safePropTitle =
        input.propertyTitle.trim().slice(0, 180) || 'Luxury Residence';
      const safePropAddress =
        input.propertyAddress.trim().slice(0, 200) || 'Private Estate';
      const safeDate =
        input.transactionDate.trim().slice(0, 40) ||
        new Date().toISOString().slice(0, 10);

      const updates: Record<string, unknown> = {
        documentType: input.documentType,
        status: input.status,
        clientName: safeClientName,
        clientEmail: safeClientEmail,
        clientPhone: (input.clientPhone || '').trim().slice(0, 40),
        propertyTitle: safePropTitle.length >= 2 ? safePropTitle : 'Luxury Residence',
        propertyAddress:
          safePropAddress.length >= 2 ? safePropAddress : 'Private Estate',
        propertyPrice: (input.propertyPrice || '').trim().slice(0, 40),
        currency: input.currency === 'GBP' ? 'GBP' : 'USD',
        amount: Math.round(safeAmount * 100) / 100,
        paymentMethod: input.paymentMethod,
        paymentReference: (input.paymentReference || '').trim().slice(0, 120),
        escrowAgent: (input.escrowAgent || '').trim().slice(0, 160),
        transactionDate: safeDate,
        termsAndNotes: (input.termsAndNotes || '').trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      };
      if (input.clientUid?.trim()) {
        updates.clientUid = sanitizeId(input.clientUid);
      }
      if (input.propertyId?.trim()) {
        updates.propertyId = sanitizeId(input.propertyId);
      }

      const path = `receipts/${safeId}`;
      try {
        await updateDoc(doc(db, 'receipts', safeId), updates);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [uid, isAdmin]
  );

  const deleteReceipt = useCallback(
    async (receiptId: string) => {
      if (!uid || !isAdmin) return;
      const safeId = sanitizeId(receiptId);
      const path = `receipts/${safeId}`;
      try {
        await deleteDoc(doc(db, 'receipts', safeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [uid, isAdmin]
  );

  const value = useMemo<FirebaseContextValue>(
    () => ({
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
