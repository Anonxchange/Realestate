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
  type PropertyFloorPlan,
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
  avatarUrl?: string;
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
  floorPlans?: PropertyFloorPlan[];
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

export type PofStatus = 'none' | 'submitted' | 'verified';

export interface OffMarketAccessRecord {
  userId: string;
  fullName: string;
  email: string;
  ndaAccepted: boolean;
  ndaSignedAt?: TimestampLike | null;
  pofUrl: string;
  pofFileName: string;
  pofStatus: PofStatus;
  advisorNote: string;
  updatedAt?: TimestampLike | null;
}

export type ShowingTourType = 'in_person' | 'video';
export type ShowingStatus =
  | 'requested'
  | 'confirmed'
  | 'rescheduled'
  | 'completed'
  | 'cancelled';

export interface ShowingRecord {
  id: string;
  userId?: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocation: string;
  preferredDate: string;
  preferredTime: string;
  tourType: ShowingTourType;
  notes: string;
  status: ShowingStatus;
  assignedAdvisor: string;
  advisorNote: string;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export const DEAL_ROOM_CATEGORIES = [
  'Contract & Agreement',
  'Property Disclosure',
  'Inspection & Survey',
  'Escrow & Wire Instructions',
  'Proof of Funds',
  'Mortgage Pre-Approval',
  'Government ID / KYC',
  'Signed NDA',
] as const;

export type DealRoomCategory = (typeof DEAL_ROOM_CATEGORIES)[number];

export interface ClientDocumentRecord {
  id: string;
  clientUid?: string;
  clientEmail: string;
  clientName: string;
  uploadedBy?: string;
  uploadedByRole: 'admin' | 'client';
  category: string;
  title: string;
  fileUrl: string;
  fileName: string;
  notes: string;
  createdAt?: TimestampLike | null;
}

export interface SentEmailRecord {
  id: string;
  recipientEmail: string;
  recipientName: string;
  propertyTitle: string;
  subject: string;
  message: string;
  template: string;
  includeCta: boolean;
  ctaLabel: string;
  senderEmail: string;
  sentAt?: TimestampLike | null;
}

export type ValuationStatus = 'new' | 'reviewing' | 'valuation_sent' | 'listed';

export interface SellerValuationRecord {
  id: string;
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  propertyAddress: string;
  marketCurrency: 'USD' | 'GBP' | 'CAD';
  estimatedValue: string;
  beds: string;
  baths: string;
  sqft: string;
  timeline: string;
  discreetOffMarket: boolean;
  notes: string;
  status: ValuationStatus;
  advisorNote: string;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export type OfferStatus =
  | 'submitted'
  | 'under_review'
  | 'countered'
  | 'accepted'
  | 'declined'
  | 'withdrawn';

export type ClosingStage =
  | 'loi_executed'
  | 'pof_verified'
  | 'inspection_title'
  | 'psa_signed'
  | 'escrow_funded'
  | 'closed';

export const CLOSING_STAGES: readonly {
  key: ClosingStage;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    key: 'loi_executed',
    label: 'LOI Executed',
    shortLabel: 'LOI',
    description: 'Confidential Letter of Intent signed and logged with advisory desk.',
  },
  {
    key: 'pof_verified',
    label: 'POF & KYC Verified',
    shortLabel: 'POF Verified',
    description: 'Liquid funds, purchasing entity, and private banking reference confirmed.',
  },
  {
    key: 'inspection_title',
    label: 'Inspection & Title',
    shortLabel: 'Due Diligence',
    description: 'Architectural survey, engineering review, and clean title commitment underway.',
  },
  {
    key: 'psa_signed',
    label: 'Definitive PSA',
    shortLabel: 'PSA Signed',
    description: 'Binding Purchase & Sale Agreement executed by buyer and seller counsel.',
  },
  {
    key: 'escrow_funded',
    label: 'Escrow Funded',
    shortLabel: 'Escrow Wire',
    description: 'Earnest deposit and closing funds cleared inside institutional escrow trust.',
  },
  {
    key: 'closed',
    label: 'Deed Recorded & Closed',
    shortLabel: 'Closed',
    description: 'Title transferred, settlement ledger finalized, and keys handed over.',
  },
] as const;

export interface OfferRecord {
  id: string;
  referenceNumber: string;
  userId?: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocation: string;
  askingPrice: string;
  currency: 'USD' | 'GBP' | 'CAD';
  offerAmount: number;
  earnestDeposit: number;
  financingType: string;
  closingTimeline: string;
  contingencies: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerEntity: string;
  pofUrl: string;
  pofFileName: string;
  signatureMode: 'drawn' | 'typed';
  signatureData: string;
  signedAt: string;
  notes: string;
  status: OfferStatus;
  closingStage: ClosingStage;
  advisorNote: string;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export interface SavedSearchRecord {
  id: string;
  userId: string;
  clientName: string;
  clientEmail: string;
  label: string;
  regions: string;
  minBudget: string;
  maxBudget: string;
  currency: 'USD' | 'GBP' | 'EUR' | 'CAD';
  minBeds: number;
  propertyStatus: 'For Sale' | 'For Rent' | 'Both';
  offMarketPriority: boolean;
  notes: string;
  createdAt?: TimestampLike | null;
}

export interface PortalMessageRecord {
  id: string;
  clientUid?: string;
  clientEmail: string;
  clientName: string;
  senderRole: 'admin' | 'client';
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  propertyTitle: string;
  linkedDocId: string;
  readByClient: boolean;
  readByAdmin: boolean;
  createdAt?: TimestampLike | null;
}

export interface SendPortalMessageInput {
  clientUid?: string;
  clientEmail: string;
  clientName?: string;
  subject?: string;
  body: string;
  propertyTitle?: string;
  linkedDocId?: string;
  senderRole?: 'admin' | 'client';
}

export type SentLegalDocumentStatus = 'sent' | 'signed' | 'void';

export interface SentLegalDocumentRecord {
  id: string;
  docNumber: string;
  typeId: string;
  title: string;
  subtitle: string;
  clientUid?: string;
  clientEmail: string;
  principalName: string;
  agentOrCounterparty: string;
  propertyReference: string;
  jurisdiction: string;
  effectiveDate: string;
  expirationDate: string;
  monetaryTerms: string;
  body: string;
  includeWitnessBlock: boolean;
  includeNotaryBlock: boolean;
  letterheadMode?: 'brokerage' | 'legal_counsel' | 'third_party' | 'neutral';
  issuerName?: string;
  issuerSubtitle?: string;
  issuerLicense?: string;
  issuerLogoUrl?: string;
  status: SentLegalDocumentStatus;
  signatureMode: '' | 'drawn' | 'typed';
  signatureData: string;
  signerName: string;
  signedAt?: TimestampLike | null;
  sentByEmail: string;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export interface DispatchLegalDocumentInput {
  docNumber: string;
  typeId: string;
  title: string;
  subtitle: string;
  clientUid?: string;
  clientEmail: string;
  principalName: string;
  agentOrCounterparty: string;
  propertyReference: string;
  jurisdiction: string;
  effectiveDate: string;
  expirationDate: string;
  monetaryTerms: string;
  body: string;
  includeWitnessBlock: boolean;
  includeNotaryBlock: boolean;
  letterheadMode?: 'brokerage' | 'legal_counsel' | 'third_party' | 'neutral';
  issuerName?: string;
  issuerSubtitle?: string;
  issuerLicense?: string;
  issuerLogoUrl?: string;
  notifyMessage?: string;
}

export interface SignLegalDocumentInput {
  documentId: string;
  signatureMode: 'drawn' | 'typed';
  signatureData: string;
  signerName: string;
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
  myOffMarketAccess: OffMarketAccessRecord | null;
  allAdminOffMarketAccess: OffMarketAccessRecord[];
  myShowings: ShowingRecord[];
  allAdminShowings: ShowingRecord[];
  myDocuments: ClientDocumentRecord[];
  allAdminDocuments: ClientDocumentRecord[];
  allAdminClients: UserProfileRecord[];
  allAdminSentEmails: SentEmailRecord[];
  allAdminValuations: SellerValuationRecord[];
  myOffers: OfferRecord[];
  allAdminOffers: OfferRecord[];
  mySavedSearches: SavedSearchRecord[];
  allAdminSavedSearches: SavedSearchRecord[];
  myMessages: PortalMessageRecord[];
  allAdminMessages: PortalMessageRecord[];
  unreadClientMessageCount: number;
  unreadAdminMessageCount: number;
  myLegalDocuments: SentLegalDocumentRecord[];
  allAdminLegalDocuments: SentLegalDocumentRecord[];
  liveMandatesOnly: boolean;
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
  uploadProfileAvatar: (file: File) => Promise<string>;
  removeProfileAvatar: () => Promise<void>;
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
  submitOffMarketNdaAndPof: (payload: {
    fullName: string;
    ndaAccepted: boolean;
    pofFile?: File | null;
  }) => Promise<OffMarketAccessRecord>;
  verifyClientPofAdmin: (
    targetUserId: string,
    pofStatus: PofStatus,
    advisorNote?: string
  ) => Promise<void>;
  createShowingRequest: (payload: {
    clientName: string;
    clientEmail: string;
    clientPhone?: string;
    propertyId: string;
    propertyTitle: string;
    propertyLocation: string;
    preferredDate: string;
    preferredTime: string;
    tourType: ShowingTourType;
    notes?: string;
  }) => Promise<ShowingRecord>;
  updateShowingAdmin: (
    showingId: string,
    updates: {
      status: ShowingStatus;
      assignedAdvisor: string;
      advisorNote: string;
      preferredDate?: string;
      preferredTime?: string;
    }
  ) => Promise<void>;
  deleteShowingAdmin: (showingId: string) => Promise<void>;
  uploadClientDocument: (payload: {
    clientUid?: string;
    clientEmail: string;
    clientName: string;
    category: string;
    title: string;
    notes?: string;
    file?: File | null;
    externalUrl?: string;
  }) => Promise<ClientDocumentRecord>;
  deleteClientDocument: (docId: string) => Promise<void>;
  resolveClientDocumentUrl: (fileUrl: string) => Promise<string>;
  saveSentEmailRecord: (payload: {
    recipientEmail: string;
    recipientName: string;
    propertyTitle: string;
    subject: string;
    message: string;
    template: string;
    includeCta: boolean;
    ctaLabel: string;
  }) => Promise<SentEmailRecord>;
  submitSellerValuation: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    propertyAddress: string;
    marketCurrency: 'USD' | 'GBP' | 'CAD';
    estimatedValue?: string;
    beds?: string;
    baths?: string;
    sqft?: string;
    timeline: string;
    discreetOffMarket: boolean;
    notes?: string;
  }) => Promise<SellerValuationRecord>;
  updateSellerValuationAdmin: (
    valuationId: string,
    status: ValuationStatus,
    advisorNote: string
  ) => Promise<void>;
  deleteSellerValuationAdmin: (valuationId: string) => Promise<void>;
  submitPropertyOffer: (payload: {
    propertyId: string;
    propertyTitle: string;
    propertyLocation: string;
    askingPrice: string;
    currency: 'USD' | 'GBP' | 'CAD';
    offerAmount: number;
    earnestDeposit: number;
    financingType: string;
    closingTimeline: string;
    contingencies: string;
    buyerName: string;
    buyerEmail: string;
    buyerPhone?: string;
    buyerEntity?: string;
    pofFile?: File | null;
    signatureMode: 'drawn' | 'typed';
    signatureData: string;
    notes?: string;
  }) => Promise<OfferRecord>;
  updateOfferAdmin: (
    offerId: string,
    status: OfferStatus,
    advisorNote: string,
    closingStage?: ClosingStage
  ) => Promise<void>;
  deleteOfferAdmin: (offerId: string) => Promise<void>;
  createSavedSearch: (payload: {
    label: string;
    regions: string;
    minBudget?: string;
    maxBudget?: string;
    currency?: 'USD' | 'GBP' | 'EUR' | 'CAD';
    minBeds?: number;
    propertyStatus?: 'For Sale' | 'For Rent' | 'Both';
    offMarketPriority?: boolean;
    notes?: string;
  }) => Promise<SavedSearchRecord>;
  deleteSavedSearch: (searchId: string) => Promise<void>;
  sendPortalMessage: (input: SendPortalMessageInput) => Promise<PortalMessageRecord>;
  markPortalThreadRead: (clientEmail?: string) => Promise<void>;
  dispatchLegalDocumentToClient: (
    input: DispatchLegalDocumentInput
  ) => Promise<SentLegalDocumentRecord>;
  signClientLegalDocument: (
    input: SignLegalDocumentInput
  ) => Promise<SentLegalDocumentRecord>;
  voidAdminLegalDocument: (documentId: string) => Promise<void>;
  setLiveMandatesOnlyAdmin: (enabled: boolean) => Promise<void>;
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

function sanitizeFloorPlans(raw: unknown): PropertyFloorPlan[] {
  if (!Array.isArray(raw)) return [];
  const results: PropertyFloorPlan[] = [];
  for (let i = 0; i < raw.length && results.length < 10; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const rawUrl = typeof rec.url === 'string' ? rec.url : '';
    const safeUrl = sanitizeUrl(rawUrl, '');
    if (!safeUrl) continue;
    const rawTitle =
      typeof rec.title === 'string' && rec.title.trim()
        ? rec.title.trim().slice(0, 120)
        : `Floor Plan ${results.length + 1}`;
    const rawId =
      typeof rec.id === 'string' && rec.id.trim()
        ? sanitizeId(rec.id)
        : `fp-${i + 1}-${Date.now()}`;
    results.push({ id: rawId, url: safeUrl, title: rawTitle });
  }
  return results;
}

function isMissingOptionalColumnError(message: string | undefined): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    (lower.includes('videos') || lower.includes('floor_plans')) &&
    (lower.includes('column') || lower.includes('schema cache'))
  );
}

const CLIENT_DOC_BUCKET = 'client-documents';
const CLIENT_DOC_MAX_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_CLIENT_DOC_TYPES: Readonly<Record<string, string>> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

async function uploadPrivateClientDocFile(
  file: File,
  folderPrefix: string
): Promise<{ storageRef: string; fileName: string }> {
  const client = assertSupabaseClient();
  const extFromType = ALLOWED_CLIENT_DOC_TYPES[file.type.toLowerCase()];
  const match = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  const extFromName = match ? match[1] : '';
  const validExts = new Set(Object.values(ALLOWED_CLIENT_DOC_TYPES));
  const ext = extFromType || (validExts.has(extFromName) ? extFromName : '');
  if (!ext) {
    throw new Error('Unsupported document format. Upload a PDF, JPG, PNG, or WebP file.');
  }
  if (file.size > CLIENT_DOC_MAX_BYTES) {
    throw new Error(`"${file.name}" exceeds the 15 MB secure document upload limit.`);
  }
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  const safePrefix = folderPrefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const objectPath = `${safePrefix}/${Date.now()}-${rand}.${ext}`;
  const { error } = await client.storage
    .from(CLIENT_DOC_BUCKET)
    .upload(objectPath, file, {
      cacheControl: '3600',
      contentType:
        file.type || (ext === 'pdf' ? 'application/pdf' : `image/${ext}`),
      upsert: false,
    });
  if (error) {
    if (/bucket.*not found|row-level security|not authorized/i.test(error.message)) {
      throw new Error(
        'Private Storage bucket "client-documents" needs to be initialized. Run the SQL upgrade block in Supabase SQL Editor first.'
      );
    }
    throw new Error(error.message);
  }
  return {
    storageRef: `storage://${CLIENT_DOC_BUCKET}/${objectPath}`,
    fileName: file.name.slice(0, 180),
  };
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
  const floorPlans = sanitizeFloorPlans(row.floor_plans ?? row.floorPlans);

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
    floorPlans,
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

function mapRowToOffMarketAccess(
  row: Record<string, unknown>
): OffMarketAccessRecord {
  const rawStatus = String(row.pof_status ?? row.pofStatus ?? 'none');
  const pofStatus: PofStatus =
    rawStatus === 'verified' || rawStatus === 'submitted' ? rawStatus : 'none';
  return {
    userId: String(row.user_id ?? row.userId ?? ''),
    fullName: String(row.full_name ?? row.fullName ?? 'Private Client'),
    email: String(row.email || '').toLowerCase(),
    ndaAccepted: Boolean(row.nda_accepted ?? row.ndaAccepted),
    ndaSignedAt: toTimestampLike(row.nda_signed_at ?? row.ndaSignedAt),
    pofUrl: String(row.pof_url ?? row.pofUrl ?? ''),
    pofFileName: String(row.pof_file_name ?? row.pofFileName ?? ''),
    pofStatus,
    advisorNote: String(row.advisor_note ?? row.advisorNote ?? ''),
    updatedAt: toTimestampLike(row.updated_at ?? row.updatedAt),
  };
}

function mapRowToShowing(row: Record<string, unknown>): ShowingRecord {
  const rawType = String(row.tour_type ?? row.tourType ?? 'in_person');
  const tourType: ShowingTourType = rawType === 'video' ? 'video' : 'in_person';
  const rawStatus = String(row.status || 'requested');
  const validStatuses: ShowingStatus[] = [
    'requested',
    'confirmed',
    'rescheduled',
    'completed',
    'cancelled',
  ];
  const status: ShowingStatus = validStatuses.includes(rawStatus as ShowingStatus)
    ? (rawStatus as ShowingStatus)
    : 'requested';
  return {
    id: String(row.id || ''),
    userId: row.user_id ? String(row.user_id) : undefined,
    clientName: String(row.client_name ?? row.clientName ?? 'Private Client'),
    clientEmail: String(row.client_email ?? row.clientEmail ?? '').toLowerCase(),
    clientPhone: String(row.client_phone ?? row.clientPhone ?? ''),
    propertyId: String(row.property_id ?? row.propertyId ?? ''),
    propertyTitle: String(row.property_title ?? row.propertyTitle ?? 'Residence'),
    propertyLocation: String(row.property_location ?? row.propertyLocation ?? ''),
    preferredDate: String(row.preferred_date ?? row.preferredDate ?? ''),
    preferredTime: String(row.preferred_time ?? row.preferredTime ?? ''),
    tourType,
    notes: String(row.notes || ''),
    status,
    assignedAdvisor: String(row.assigned_advisor ?? row.assignedAdvisor ?? 'Sofia Delgado'),
    advisorNote: String(row.advisor_note ?? row.advisorNote ?? ''),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
    updatedAt: toTimestampLike(row.updated_at ?? row.updatedAt),
  };
}

function mapRowToClientDocument(
  row: Record<string, unknown>
): ClientDocumentRecord {
  return {
    id: String(row.id || ''),
    clientUid: row.client_uid ? String(row.client_uid) : undefined,
    clientEmail: String(row.client_email ?? row.clientEmail ?? '').toLowerCase(),
    clientName: String(row.client_name ?? row.clientName ?? 'Private Client'),
    uploadedBy: row.uploaded_by ? String(row.uploaded_by) : undefined,
    uploadedByRole:
      (row.uploaded_by_role ?? row.uploadedByRole) === 'client'
        ? 'client'
        : 'admin',
    category: String(row.category || 'Contract & Agreement'),
    title: String(row.title || 'Private Document'),
    fileUrl: String(row.file_url ?? row.fileUrl ?? ''),
    fileName: String(row.file_name ?? row.fileName ?? ''),
    notes: String(row.notes || ''),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
  };
}

function mapRowToSentEmail(row: Record<string, unknown>): SentEmailRecord {
  return {
    id: String(row.id || ''),
    recipientEmail: String(row.recipient_email ?? row.recipientEmail ?? ''),
    recipientName: String(row.recipient_name ?? row.recipientName ?? ''),
    propertyTitle: String(row.property_title ?? row.propertyTitle ?? ''),
    subject: String(row.subject || ''),
    message: String(row.message || ''),
    template: String(row.template || 'private_advisory'),
    includeCta: Boolean(row.include_cta ?? row.includeCta ?? true),
    ctaLabel: String(row.cta_label ?? row.ctaLabel ?? ''),
    senderEmail: String(row.sender_email ?? row.senderEmail ?? ''),
    sentAt: toTimestampLike(row.sent_at ?? row.sentAt),
  };
}

function mapRowToSellerValuation(
  row: Record<string, unknown>
): SellerValuationRecord {
  const rawCurr = String(row.market_currency ?? row.marketCurrency ?? 'USD');
  const marketCurrency: 'USD' | 'GBP' | 'CAD' =
    rawCurr === 'GBP' || rawCurr === 'CAD' ? rawCurr : 'USD';
  const rawStatus = String(row.status || 'new');
  const validStatuses: ValuationStatus[] = [
    'new',
    'reviewing',
    'valuation_sent',
    'listed',
  ];
  const status: ValuationStatus = validStatuses.includes(
    rawStatus as ValuationStatus
  )
    ? (rawStatus as ValuationStatus)
    : 'new';
  return {
    id: String(row.id || ''),
    userId: row.user_id ? String(row.user_id) : undefined,
    fullName: String(row.full_name ?? row.fullName ?? 'Property Owner'),
    email: String(row.email || '').toLowerCase(),
    phone: String(row.phone || ''),
    propertyAddress: String(row.property_address ?? row.propertyAddress ?? ''),
    marketCurrency,
    estimatedValue: String(row.estimated_value ?? row.estimatedValue ?? ''),
    beds: String(row.beds || ''),
    baths: String(row.baths || ''),
    sqft: String(row.sqft || ''),
    timeline: String(row.timeline || '3-6 Months'),
    discreetOffMarket: Boolean(
      row.discreet_off_market ?? row.discreetOffMarket ?? true
    ),
    notes: String(row.notes || ''),
    status,
    advisorNote: String(row.advisor_note ?? row.advisorNote ?? ''),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
    updatedAt: toTimestampLike(row.updated_at ?? row.updatedAt),
  };
}

function sanitizeAvatarUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 200_000) return '';
  if (/^https?:\/\/[^\s"'<>]+$/i.test(trimmed)) return trimmed;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function readLocalAvatarCache(uid: string): string {
  if (typeof window === 'undefined' || !uid) return '';
  try {
    return sanitizeAvatarUrl(
      window.localStorage.getItem(`aurelian_avatar_${uid}`)
    );
  } catch {
    return '';
  }
}

function writeLocalAvatarCache(uid: string, avatarUrl: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    if (avatarUrl) {
      window.localStorage.setItem(`aurelian_avatar_${uid}`, avatarUrl);
    } else {
      window.localStorage.removeItem(`aurelian_avatar_${uid}`);
    }
  } catch {
    // Ignore storage quota errors
  }
}

const ALLOWED_AVATAR_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const MAX_AVATAR_RAW_BYTES = 8 * 1024 * 1024; // 8 MB before crop/compression

async function processAvatarImageFile(
  file: File
): Promise<{ blob: Blob; fallbackDataUrl: string }> {
  const mime = (file.type || '').toLowerCase();
  const hasAllowedExt = /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!ALLOWED_AVATAR_MIME_TYPES.has(mime) && !hasAllowedExt) {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }
  if (file.size > MAX_AVATAR_RAW_BYTES) {
    throw new Error('Profile image must be 8 MB or smaller.');
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image file. Please try another photo.'));
    };
    img.src = objectUrl;
  });

  const srcW = image.naturalWidth || image.width;
  const srcH = image.naturalHeight || image.height;
  if (!srcW || !srcH) {
    throw new Error('Selected file does not contain a valid image.');
  }

  const cropSize = Math.min(srcW, srcH);
  const sx = Math.floor((srcW - cropSize) / 2);
  const sy = Math.floor((srcH - cropSize) / 2);

  // High-res 320x320 square JPEG for Supabase Storage (also strips EXIF metadata)
  const storageCanvas = document.createElement('canvas');
  storageCanvas.width = 320;
  storageCanvas.height = 320;
  const storageCtx = storageCanvas.getContext('2d');
  if (!storageCtx) {
    throw new Error('Browser canvas is unavailable for image processing.');
  }
  storageCtx.fillStyle = '#ffffff';
  storageCtx.fillRect(0, 0, 320, 320);
  storageCtx.drawImage(image, sx, sy, cropSize, cropSize, 0, 0, 320, 320);

  const blob = await new Promise<Blob>((resolve, reject) => {
    storageCanvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode profile photo.'));
      },
      'image/jpeg',
      0.88
    );
  });

  // Compact 192x192 JPEG fallback for environments before the avatars bucket is created
  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = 192;
  fallbackCanvas.height = 192;
  const fallbackCtx = fallbackCanvas.getContext('2d');
  let fallbackDataUrl = '';
  if (fallbackCtx) {
    fallbackCtx.fillStyle = '#ffffff';
    fallbackCtx.fillRect(0, 0, 192, 192);
    fallbackCtx.drawImage(image, sx, sy, cropSize, cropSize, 0, 0, 192, 192);
    fallbackDataUrl = sanitizeAvatarUrl(
      fallbackCanvas.toDataURL('image/jpeg', 0.8)
    );
  }

  return { blob, fallbackDataUrl };
}

function mapRowToProfile(row: Record<string, unknown>): UserProfileRecord {
  return {
    uid: String(row.id || ''),
    displayName: String(row.display_name || 'Private Client'),
    email: String(row.email || '').toLowerCase(),
    phone: String(row.phone || ''),
    preferredRegions: String(row.preferred_regions || ''),
    budgetRange: String(row.budget_range || ''),
    avatarUrl: sanitizeAvatarUrl(row.avatar_url),
    createdAt: toTimestampLike(row.created_at),
    updatedAt: toTimestampLike(row.updated_at),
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

function mapRowToOffer(row: Record<string, unknown>): OfferRecord {
  const validStatuses: OfferStatus[] = [
    'submitted',
    'under_review',
    'countered',
    'accepted',
    'declined',
    'withdrawn',
  ];
  const rawStatus = String(row.status || 'submitted');
  const status: OfferStatus = validStatuses.includes(rawStatus as OfferStatus)
    ? (rawStatus as OfferStatus)
    : 'submitted';
  const validStages: ClosingStage[] = [
    'loi_executed',
    'pof_verified',
    'inspection_title',
    'psa_signed',
    'escrow_funded',
    'closed',
  ];
  const rawStage = String(row.closing_stage ?? row.closingStage ?? 'loi_executed');
  const closingStage: ClosingStage = validStages.includes(rawStage as ClosingStage)
    ? (rawStage as ClosingStage)
    : 'loi_executed';
  const rawCurr = String(row.currency || 'USD').toUpperCase();
  const currency: 'USD' | 'GBP' | 'CAD' =
    rawCurr === 'GBP' ? 'GBP' : rawCurr === 'CAD' ? 'CAD' : 'USD';

  return {
    id: String(row.id || ''),
    referenceNumber: String(
      row.reference_number ?? row.referenceNumber ?? String(row.id || '').toUpperCase()
    ),
    userId: row.user_id ? String(row.user_id) : undefined,
    propertyId: String(row.property_id ?? row.propertyId ?? ''),
    propertyTitle: String(row.property_title ?? row.propertyTitle ?? 'Private Residence'),
    propertyLocation: String(row.property_location ?? row.propertyLocation ?? ''),
    askingPrice: String(row.asking_price ?? row.askingPrice ?? ''),
    currency,
    offerAmount: Number(row.offer_amount ?? row.offerAmount ?? 0) || 0,
    earnestDeposit: Number(row.earnest_deposit ?? row.earnestDeposit ?? 0) || 0,
    financingType: String(row.financing_type ?? row.financingType ?? 'All-Cash'),
    closingTimeline: String(row.closing_timeline ?? row.closingTimeline ?? '30 Days'),
    contingencies: String(row.contingencies ?? ''),
    buyerName: String(row.buyer_name ?? row.buyerName ?? 'Private Buyer'),
    buyerEmail: String(row.buyer_email ?? row.buyerEmail ?? '').toLowerCase(),
    buyerPhone: String(row.buyer_phone ?? row.buyerPhone ?? ''),
    buyerEntity: String(row.buyer_entity ?? row.buyerEntity ?? ''),
    pofUrl: String(row.pof_url ?? row.pofUrl ?? ''),
    pofFileName: String(row.pof_file_name ?? row.pofFileName ?? ''),
    signatureMode:
      String(row.signature_mode ?? row.signatureMode) === 'typed' ? 'typed' : 'drawn',
    signatureData: String(row.signature_data ?? row.signatureData ?? ''),
    signedAt: String(row.signed_at ?? row.signedAt ?? ''),
    notes: String(row.notes ?? ''),
    status,
    closingStage,
    advisorNote: String(row.advisor_note ?? row.advisorNote ?? ''),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
    updatedAt: toTimestampLike(row.updated_at ?? row.updatedAt),
  };
}

function mapRowToSavedSearch(row: Record<string, unknown>): SavedSearchRecord {
  const rawCurr = String(row.currency || 'USD').toUpperCase();
  const currency: 'USD' | 'GBP' | 'EUR' | 'CAD' =
    rawCurr === 'GBP'
      ? 'GBP'
      : rawCurr === 'EUR'
        ? 'EUR'
        : rawCurr === 'CAD'
          ? 'CAD'
          : 'USD';
  const rawStatus = String(row.property_status ?? row.propertyStatus ?? 'For Sale');
  const propertyStatus: 'For Sale' | 'For Rent' | 'Both' =
    rawStatus === 'For Rent' || rawStatus === 'Both' ? rawStatus : 'For Sale';
  return {
    id: String(row.id || ''),
    userId: String(row.user_id ?? row.userId ?? ''),
    clientName: String(row.client_name ?? row.clientName ?? 'Private Client'),
    clientEmail: String(row.client_email ?? row.clientEmail ?? '').toLowerCase(),
    label: String(row.label || 'Acquisition Brief'),
    regions: String(row.regions || ''),
    minBudget: String(row.min_budget ?? row.minBudget ?? ''),
    maxBudget: String(row.max_budget ?? row.maxBudget ?? ''),
    currency,
    minBeds: Math.max(0, Number(row.min_beds ?? row.minBeds ?? 0) || 0),
    propertyStatus,
    offMarketPriority: Boolean(row.off_market_priority ?? row.offMarketPriority ?? true),
    notes: String(row.notes || ''),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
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

function mapRowToPortalMessage(
  row: Record<string, unknown>
): PortalMessageRecord {
  const rawRole = String(row.sender_role ?? row.senderRole ?? 'admin');
  const senderRole: 'admin' | 'client' = rawRole === 'client' ? 'client' : 'admin';
  return {
    id: String(row.id || ''),
    clientUid: row.client_uid
      ? String(row.client_uid)
      : row.clientUid
        ? String(row.clientUid)
        : undefined,
    clientEmail: String(row.client_email ?? row.clientEmail ?? '').toLowerCase(),
    clientName: String(row.client_name ?? row.clientName ?? 'Private Client'),
    senderRole,
    senderName: String(row.sender_name ?? row.senderName ?? 'Aurelian Advisory'),
    senderEmail: String(row.sender_email ?? row.senderEmail ?? '').toLowerCase(),
    subject: String(row.subject ?? ''),
    body: String(row.body ?? ''),
    propertyTitle: String(row.property_title ?? row.propertyTitle ?? ''),
    linkedDocId: String(row.linked_doc_id ?? row.linkedDocId ?? ''),
    readByClient: Boolean(row.read_by_client ?? row.readByClient ?? false),
    readByAdmin: Boolean(row.read_by_admin ?? row.readByAdmin ?? false),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
  };
}

function mapRowToLegalDocument(
  row: Record<string, unknown>
): SentLegalDocumentRecord {
  const rawStatus = String(row.status || 'sent');
  const status: SentLegalDocumentStatus =
    rawStatus === 'signed' || rawStatus === 'void' ? rawStatus : 'sent';
  const rawSigMode = String(row.signature_mode ?? row.signatureMode ?? '');
  const signatureMode: '' | 'drawn' | 'typed' =
    rawSigMode === 'drawn' || rawSigMode === 'typed' ? rawSigMode : '';
  return {
    id: String(row.id || ''),
    docNumber: String(row.doc_number ?? row.docNumber ?? ''),
    typeId: String(row.type_id ?? row.typeId ?? 'special_poa'),
    title: String(row.title || 'Legal Instrument'),
    subtitle: String(row.subtitle ?? ''),
    clientUid: row.client_uid
      ? String(row.client_uid)
      : row.clientUid
        ? String(row.clientUid)
        : undefined,
    clientEmail: String(row.client_email ?? row.clientEmail ?? '').toLowerCase(),
    principalName: String(row.principal_name ?? row.principalName ?? 'Private Client'),
    agentOrCounterparty: String(
      row.agent_or_counterparty ?? row.agentOrCounterparty ?? ''
    ),
    propertyReference: String(row.property_reference ?? row.propertyReference ?? ''),
    jurisdiction: String(row.jurisdiction ?? ''),
    effectiveDate: String(row.effective_date ?? row.effectiveDate ?? ''),
    expirationDate: String(row.expiration_date ?? row.expirationDate ?? ''),
    monetaryTerms: String(row.monetary_terms ?? row.monetaryTerms ?? ''),
    body: String(row.body ?? ''),
    includeWitnessBlock: Boolean(
      row.include_witness_block ?? row.includeWitnessBlock ?? true
    ),
    includeNotaryBlock: Boolean(
      row.include_notary_block ?? row.includeNotaryBlock ?? true
    ),
    letterheadMode: (() => {
      const m = String(row.letterhead_mode ?? row.letterheadMode ?? '');
      if (
        m === 'brokerage' ||
        m === 'legal_counsel' ||
        m === 'third_party' ||
        m === 'neutral'
      ) {
        return m;
      }
      const t = String(row.type_id ?? row.typeId ?? '');
      if (t === 'poa' || t === 'special_poa') return 'neutral';
      if (t === 'legal_retainer') return 'legal_counsel';
      if (
        t === 'mortgage_commitment' ||
        t === 'mortgage_note' ||
        t === 'escrow_instructions'
      ) {
        return 'third_party';
      }
      return 'brokerage';
    })(),
    issuerName: String(row.issuer_name ?? row.issuerName ?? ''),
    issuerSubtitle: String(row.issuer_subtitle ?? row.issuerSubtitle ?? ''),
    issuerLicense: String(row.issuer_license ?? row.issuerLicense ?? ''),
    issuerLogoUrl: sanitizeAvatarUrl(row.issuer_logo_url ?? row.issuerLogoUrl),
    status,
    signatureMode,
    signatureData: String(row.signature_data ?? row.signatureData ?? ''),
    signerName: String(row.signer_name ?? row.signerName ?? ''),
    signedAt: toTimestampLike(row.signed_at ?? row.signedAt),
    sentByEmail: String(row.sent_by_email ?? row.sentByEmail ?? '').toLowerCase(),
    createdAt: toTimestampLike(row.created_at ?? row.createdAt),
    updatedAt: toTimestampLike(row.updated_at ?? row.updatedAt),
  };
}

const LOCAL_MESSAGES_KEY = 'aurelian_portal_messages_v1';
const LOCAL_LEGAL_DOCS_KEY = 'aurelian_legal_documents_v1';

function readLocalRows(key: string): Record<string, unknown>[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Record<string, unknown>[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRows(key: string, rows: Record<string, unknown>[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(rows.slice(0, 200)));
  } catch {
    // Ignore quota errors
  }
}

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const seen = new Set<string>();
  const merged: T[] = [];
  for (const item of primary) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  for (const item of secondary) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

function isMissingTableError(message: string | undefined): boolean {
  if (!message) return false;
  return /relation .* does not exist|schema cache|could not find the table/i.test(
    message
  );
}

function triggerPublicConfirmationEmail(payload: {
  kind: 'inquiry' | 'showing' | 'valuation' | 'offer';
  recipientEmail: string;
  recipientName: string;
  propertyTitle?: string;
  referenceNumber?: string;
  summary?: string;
}): void {
  if (typeof window === 'undefined' || !payload.recipientEmail) return;
  void (async () => {
    try {
      if (supabase && isSupabaseConfigured) {
        const { error } = await supabase.functions.invoke('confirm-submission', {
          body: payload,
        });
        if (!error) return;
      }
    } catch {
      // Fall through to local/Vercel server endpoint
    }
    try {
      await fetch('/api/public/confirm-submission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // Fire-and-forget confirmation email must never interrupt user flow
    }
  })();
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
  const [myOffMarketAccess, setMyOffMarketAccess] =
    useState<OffMarketAccessRecord | null>(null);
  const [allAdminOffMarketAccess, setAllAdminOffMarketAccess] = useState<
    OffMarketAccessRecord[]
  >([]);
  const [myShowings, setMyShowings] = useState<ShowingRecord[]>([]);
  const [allAdminShowings, setAllAdminShowings] = useState<ShowingRecord[]>([]);
  const [myDocuments, setMyDocuments] = useState<ClientDocumentRecord[]>([]);
  const [allAdminDocuments, setAllAdminDocuments] = useState<
    ClientDocumentRecord[]
  >([]);
  const [allAdminClients, setAllAdminClients] = useState<UserProfileRecord[]>(
    []
  );
  const [allAdminSentEmails, setAllAdminSentEmails] = useState<
    SentEmailRecord[]
  >([]);
  const [allAdminValuations, setAllAdminValuations] = useState<
    SellerValuationRecord[]
  >([]);
  const [myOffers, setMyOffers] = useState<OfferRecord[]>([]);
  const [allAdminOffers, setAllAdminOffers] = useState<OfferRecord[]>([]);
  const [mySavedSearches, setMySavedSearches] = useState<SavedSearchRecord[]>([]);
  const [allAdminSavedSearches, setAllAdminSavedSearches] = useState<
    SavedSearchRecord[]
  >([]);
  const [myMessages, setMyMessages] = useState<PortalMessageRecord[]>([]);
  const [allAdminMessages, setAllAdminMessages] = useState<
    PortalMessageRecord[]
  >([]);
  const [myLegalDocuments, setMyLegalDocuments] = useState<
    SentLegalDocumentRecord[]
  >([]);
  const [allAdminLegalDocuments, setAllAdminLegalDocuments] = useState<
    SentLegalDocumentRecord[]
  >([]);
  const [liveMandatesOnly, setLiveMandatesOnly] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('aurelian_live_mandates_only') === 'true';
    } catch {
      return false;
    }
  });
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

    try {
      const { data: settingsRow, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'portfolio_mode')
        .maybeSingle();

      if (!error && settingsRow?.value && typeof settingsRow.value === 'object') {
        const flag = Boolean(
          (settingsRow.value as Record<string, unknown>).liveMandatesOnly
        );
        setLiveMandatesOnly(flag);
        try {
          window.localStorage.setItem(
            'aurelian_live_mandates_only',
            flag ? 'true' : 'false'
          );
        } catch {
          // ignore storage errors
        }
      }
    } catch {
      // Non-fatal if site_settings table is not yet created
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
      setMyOffMarketAccess(null);
      setAllAdminOffMarketAccess([]);
      setMyShowings([]);
      setAllAdminShowings([]);
      setMyDocuments([]);
      setAllAdminDocuments([]);
      setAllAdminClients([]);
      setAllAdminSentEmails([]);
      setAllAdminValuations([]);
      setMyOffers([]);
      setAllAdminOffers([]);
      setMySavedSearches([]);
      setAllAdminSavedSearches([]);
      setMyMessages([]);
      setAllAdminMessages([]);
      setMyLegalDocuments([]);
      setAllAdminLegalDocuments([]);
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
          const resolvedAvatar =
            sanitizeAvatarUrl(profRow.avatar_url) ||
            sanitizeAvatarUrl(user?.photoURL) ||
            readLocalAvatarCache(uid);
          setProfile({
            uid,
            displayName: String(
              profRow.display_name || user?.displayName || 'Private Client'
            ),
            email: String(profRow.email || userEmail || ''),
            phone: String(profRow.phone || ''),
            preferredRegions: String(profRow.preferred_regions || ''),
            budgetRange: String(profRow.budget_range || ''),
            avatarUrl: resolvedAvatar,
            createdAt: toTimestampLike(profRow.created_at),
            updatedAt: toTimestampLike(profRow.updated_at),
          });
        } else if (userEmail) {
          const displayName = (
            user?.displayName ||
            userEmail.split('@')[0] ||
            'Private Client'
          ).slice(0, 120);
          const resolvedAvatar =
            sanitizeAvatarUrl(user?.photoURL) || readLocalAvatarCache(uid);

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
              avatarUrl: resolvedAvatar,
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
            avatarUrl:
              sanitizeAvatarUrl(user?.photoURL) || readLocalAvatarCache(uid),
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

    // Load optional upgrade tables gracefully (never fail if SQL upgrade hasn't been applied yet)
    const safeEmail = userEmail
      ? userEmail.toLowerCase().replace(/[^a-z0-9@._+-]/g, '')
      : '';
    const [
      ndaRes,
      showingsRes,
      docsRes,
      offersRes,
      savedSearchesRes,
      messagesRes,
      legalDocsRes,
    ] = await Promise.all([
      supabase
        .from('off_market_access')
        .select('*')
        .eq('user_id', uid)
        .maybeSingle()
        .then((res) => res, () => ({ data: null, error: true })),
      isUuid(uid)
        ? supabase
            .from('showings')
            .select('*')
            .or(
              safeEmail
                ? `user_id.eq.${uid},client_email.eq.${safeEmail}`
                : `user_id.eq.${uid}`
            )
            .order('created_at', { ascending: false })
            .limit(40)
            .then((res) => res, () => ({ data: null, error: true }))
        : Promise.resolve({ data: null, error: null }),
      isUuid(uid)
        ? supabase
            .from('client_documents')
            .select('*')
            .or(
              safeEmail
                ? `client_uid.eq.${uid},client_email.eq.${safeEmail}`
                : `client_uid.eq.${uid}`
            )
            .order('created_at', { ascending: false })
            .limit(50)
            .then((res) => res, () => ({ data: null, error: true }))
        : Promise.resolve({ data: null, error: null }),
      isUuid(uid)
        ? supabase
            .from('offers')
            .select('*')
            .or(
              safeEmail
                ? `user_id.eq.${uid},buyer_email.eq.${safeEmail}`
                : `user_id.eq.${uid}`
            )
            .order('created_at', { ascending: false })
            .limit(40)
            .then((res) => res, () => ({ data: null, error: true }))
        : Promise.resolve({ data: null, error: null }),
      isUuid(uid)
        ? supabase
            .from('saved_searches')
            .select('*')
            .eq('user_id', uid)
            .order('created_at', { ascending: false })
            .limit(30)
            .then((res) => res, () => ({ data: null, error: true }))
        : Promise.resolve({ data: null, error: null }),
      isUuid(uid)
        ? supabase
            .from('portal_messages')
            .select('*')
            .or(
              safeEmail
                ? `client_uid.eq.${uid},client_email.eq.${safeEmail}`
                : `client_uid.eq.${uid}`
            )
            .order('created_at', { ascending: true })
            .limit(150)
            .then((res) => res, () => ({ data: null, error: true }))
        : Promise.resolve({ data: null, error: null }),
      isUuid(uid)
        ? supabase
            .from('legal_documents')
            .select('*')
            .or(
              safeEmail
                ? `client_uid.eq.${uid},client_email.eq.${safeEmail}`
                : `client_uid.eq.${uid}`
            )
            .order('created_at', { ascending: false })
            .limit(60)
            .then((res) => res, () => ({ data: null, error: true }))
        : Promise.resolve({ data: null, error: null }),
    ]);

    if (!ndaRes.error && ndaRes.data) {
      setMyOffMarketAccess(
        mapRowToOffMarketAccess(ndaRes.data as Record<string, unknown>)
      );
    } else if (!ndaRes.error && !ndaRes.data) {
      setMyOffMarketAccess(null);
    }
    if (!showingsRes.error && Array.isArray(showingsRes.data)) {
      setMyShowings(
        showingsRes.data.map((r) =>
          mapRowToShowing(r as Record<string, unknown>)
        )
      );
    }
    if (!docsRes.error && Array.isArray(docsRes.data)) {
      setMyDocuments(
        docsRes.data.map((r) =>
          mapRowToClientDocument(r as Record<string, unknown>)
        )
      );
    }
    if (!offersRes.error && Array.isArray(offersRes.data)) {
      setMyOffers(
        offersRes.data.map((r) => mapRowToOffer(r as Record<string, unknown>))
      );
    }
    if (!savedSearchesRes.error && Array.isArray(savedSearchesRes.data)) {
      setMySavedSearches(
        savedSearchesRes.data.map((r) =>
          mapRowToSavedSearch(r as Record<string, unknown>)
        )
      );
    }

    const localClientMsgs = readLocalRows(LOCAL_MESSAGES_KEY)
      .map(mapRowToPortalMessage)
      .filter(
        (m) =>
          (uid && m.clientUid === uid) ||
          (safeEmail && m.clientEmail.toLowerCase() === safeEmail)
      );
    const remoteClientMsgs =
      !messagesRes.error && Array.isArray(messagesRes.data)
        ? messagesRes.data.map((r) =>
            mapRowToPortalMessage(r as Record<string, unknown>)
          )
        : [];
    setMyMessages(
      mergeById(remoteClientMsgs, localClientMsgs).sort(
        (a, b) =>
          (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0)
      )
    );

    const localClientDocs = readLocalRows(LOCAL_LEGAL_DOCS_KEY)
      .map(mapRowToLegalDocument)
      .filter(
        (d) =>
          (uid && d.clientUid === uid) ||
          (safeEmail && d.clientEmail.toLowerCase() === safeEmail)
      );
    const remoteClientDocs =
      !legalDocsRes.error && Array.isArray(legalDocsRes.data)
        ? legalDocsRes.data.map((r) =>
            mapRowToLegalDocument(r as Record<string, unknown>)
          )
        : [];
    setMyLegalDocuments(
      mergeById(remoteClientDocs, localClientDocs).sort(
        (a, b) =>
          (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
      )
    );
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
        { event: '*', schema: 'public', table: 'off_market_access' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'showings' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'client_documents' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'offers' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved_searches' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'portal_messages' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'legal_documents' },
        () => void loadClientData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        () => void refreshPublicListings()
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

    const [
      listingsRes,
      inquiriesRes,
      hiddenRes,
      receiptsRes,
      clientsRes,
      ndaAllRes,
      showingsAllRes,
      docsAllRes,
      emailsAllRes,
      valuationsAllRes,
      offersAllRes,
      savedSearchesAllRes,
      messagesAllRes,
      legalDocsAllRes,
    ] = await Promise.all([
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
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('off_market_access')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(200)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('showings')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(120)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('client_documents')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('sent_emails')
        .select('*')
        .order('sent_at', { ascending: false })
        .limit(100)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('seller_valuations')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('offers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(120)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('saved_searches')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('portal_messages')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(400)
        .then((res) => res, () => ({ data: null, error: true })),
      supabase
        .from('legal_documents')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)
        .then((res) => res, () => ({ data: null, error: true })),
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

    if (!clientsRes.error && Array.isArray(clientsRes.data)) {
      setAllAdminClients(
        clientsRes.data.map((r) =>
          mapRowToProfile(r as Record<string, unknown>)
        )
      );
    }

    if (!ndaAllRes.error && Array.isArray(ndaAllRes.data)) {
      setAllAdminOffMarketAccess(
        ndaAllRes.data.map((r) =>
          mapRowToOffMarketAccess(r as Record<string, unknown>)
        )
      );
    }

    if (!showingsAllRes.error && Array.isArray(showingsAllRes.data)) {
      setAllAdminShowings(
        showingsAllRes.data.map((r) =>
          mapRowToShowing(r as Record<string, unknown>)
        )
      );
    }

    if (!docsAllRes.error && Array.isArray(docsAllRes.data)) {
      setAllAdminDocuments(
        docsAllRes.data.map((r) =>
          mapRowToClientDocument(r as Record<string, unknown>)
        )
      );
    }

    if (!emailsAllRes.error && Array.isArray(emailsAllRes.data)) {
      setAllAdminSentEmails(
        emailsAllRes.data.map((r) =>
          mapRowToSentEmail(r as Record<string, unknown>)
        )
      );
    }

    if (!valuationsAllRes.error && Array.isArray(valuationsAllRes.data)) {
      setAllAdminValuations(
        valuationsAllRes.data.map((r) =>
          mapRowToSellerValuation(r as Record<string, unknown>)
        )
      );
    }

    if (!offersAllRes.error && Array.isArray(offersAllRes.data)) {
      setAllAdminOffers(
        offersAllRes.data.map((r) => mapRowToOffer(r as Record<string, unknown>))
      );
    }

    if (!savedSearchesAllRes.error && Array.isArray(savedSearchesAllRes.data)) {
      setAllAdminSavedSearches(
        savedSearchesAllRes.data.map((r) =>
          mapRowToSavedSearch(r as Record<string, unknown>)
        )
      );
    }

    const localAllMsgs = readLocalRows(LOCAL_MESSAGES_KEY).map(
      mapRowToPortalMessage
    );
    const remoteAllMsgs =
      !messagesAllRes.error && Array.isArray(messagesAllRes.data)
        ? messagesAllRes.data.map((r) =>
            mapRowToPortalMessage(r as Record<string, unknown>)
          )
        : [];
    setAllAdminMessages(
      mergeById(remoteAllMsgs, localAllMsgs).sort(
        (a, b) =>
          (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0)
      )
    );

    const localAllDocs = readLocalRows(LOCAL_LEGAL_DOCS_KEY).map(
      mapRowToLegalDocument
    );
    const remoteAllDocs =
      !legalDocsAllRes.error && Array.isArray(legalDocsAllRes.data)
        ? legalDocsAllRes.data.map((r) =>
            mapRowToLegalDocument(r as Record<string, unknown>)
          )
        : [];
    setAllAdminLegalDocuments(
      mergeById(remoteAllDocs, localAllDocs).sort(
        (a, b) =>
          (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
      )
    );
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
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'showings' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'client_documents' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'off_market_access' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'seller_valuations' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'offers' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved_searches' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'portal_messages' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'legal_documents' },
        () => void loadAdminData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        () => void refreshPublicListings()
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [authReady, adminCheckDone, isAdmin, uid, loadAdminData, refreshPublicListings]);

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
        avatarUrl: prev?.avatarUrl || '',
        createdAt: prev?.createdAt ?? null,
        updatedAt: toTimestampLike(new Date().toISOString()),
      }));
    },
    [uid, userEmail]
  );

  const uploadProfileAvatar = useCallback(
    async (file: File): Promise<string> => {
      if (!uid || !userEmail) {
        throw new Error('Please sign in to upload a profile photo.');
      }
      const client = assertSupabaseClient();
      const { blob, fallbackDataUrl } = await processAvatarImageFile(file);

      let finalUrl = '';
      const objectPath = `${uid}/avatar.jpg`;
      const { error: uploadErr } = await client.storage
        .from('avatars')
        .upload(objectPath, blob, {
          upsert: true,
          contentType: 'image/jpeg',
          cacheControl: '3600',
        });

      if (!uploadErr) {
        const { data } = client.storage.from('avatars').getPublicUrl(objectPath);
        if (data?.publicUrl) {
          finalUrl = sanitizeAvatarUrl(`${data.publicUrl}?v=${Date.now()}`);
        }
      }

      if (!finalUrl && fallbackDataUrl) {
        finalUrl = fallbackDataUrl;
      }

      if (!finalUrl) {
        throw new Error(
          uploadErr?.message ||
            'Unable to upload profile image right now. Please try again.'
        );
      }

      // Persist to profiles.avatar_url (gracefully ignores missing column before SQL upgrade)
      const nowIso = new Date().toISOString();
      const { error: profileErr } = await client
        .from('profiles')
        .update({
          avatar_url: finalUrl,
          updated_at: nowIso,
        })
        .eq('id', uid);

      if (profileErr && !/column.*avatar_url|schema cache/i.test(profileErr.message)) {
        // Best-effort upsert if profile row doesn't exist yet
        await client.from('profiles').upsert(
          {
            id: uid,
            email: userEmail.toLowerCase().slice(0, 160),
            display_name: (
              profile?.displayName ||
              user?.displayName ||
              userEmail.split('@')[0] ||
              'Private Client'
            ).slice(0, 120),
            avatar_url: finalUrl,
            updated_at: nowIso,
          },
          { onConflict: 'id' }
        );
      }

      // Only store short HTTPS URLs in auth user_metadata so JWT tokens stay compact
      if (/^https?:\/\//i.test(finalUrl)) {
        await client.auth
          .updateUser({ data: { avatar_url: finalUrl } })
          .catch(() => {});
      }

      writeLocalAvatarCache(uid, finalUrl);

      setProfile((prev) => ({
        uid,
        displayName:
          prev?.displayName ||
          user?.displayName ||
          userEmail.split('@')[0] ||
          'Private Client',
        email: prev?.email || userEmail,
        phone: prev?.phone || '',
        preferredRegions: prev?.preferredRegions || '',
        budgetRange: prev?.budgetRange || '',
        avatarUrl: finalUrl,
        createdAt: prev?.createdAt ?? null,
        updatedAt: toTimestampLike(nowIso),
      }));

      setUser((prev) => (prev ? { ...prev, photoURL: finalUrl } : prev));
      setAllAdminClients((prev) =>
        prev.map((c) => (c.uid === uid ? { ...c, avatarUrl: finalUrl } : c))
      );

      return finalUrl;
    },
    [uid, userEmail, profile?.displayName, user?.displayName]
  );

  const removeProfileAvatar = useCallback(async (): Promise<void> => {
    if (!uid || !userEmail) return;
    const client = assertSupabaseClient();

    await client.storage
      .from('avatars')
      .remove([`${uid}/avatar.jpg`])
      .catch(() => {});

    await client
      .from('profiles')
      .update({
        avatar_url: '',
        updated_at: new Date().toISOString(),
      })
      .eq('id', uid)
      .then(
        () => {},
        () => {}
      );

    await client.auth
      .updateUser({ data: { avatar_url: '' } })
      .catch(() => {});

    writeLocalAvatarCache(uid, '');

    setProfile((prev) => (prev ? { ...prev, avatarUrl: '' } : prev));
    setUser((prev) => (prev ? { ...prev, photoURL: null } : prev));
    setAllAdminClients((prev) =>
      prev.map((c) => (c.uid === uid ? { ...c, avatarUrl: '' } : c))
    );
  }, [uid, userEmail]);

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
      triggerPublicConfirmationEmail({
        kind: 'inquiry',
        recipientEmail: row.email,
        recipientName: row.full_name,
        propertyTitle: row.property_title || row.service,
        referenceNumber: row.id.toUpperCase(),
        summary: row.message.slice(0, 260),
      });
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
      const safeFloorPlans = sanitizeFloorPlans(input.floorPlans);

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
        floor_plans: safeFloorPlans,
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
        if (isMissingOptionalColumnError(error.message)) {
          const {
            videos: _omitV,
            floor_plans: _omitFp,
            ...legacyRow
          } = row;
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
      const safeFloorPlans = sanitizeFloorPlans(
        input.floorPlans ?? existingDoc.floorPlans
      );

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
        floor_plans: safeFloorPlans,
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
        if (isMissingOptionalColumnError(error.message)) {
          const {
            videos: _omitV,
            floor_plans: _omitFp,
            ...legacyUpdates
          } = updates;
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
        floorPlans:
          overrides.floorPlans ??
          existingDoc?.floorPlans ??
          baseProperty.floorPlans ?? [],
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
      const safeFloorPlans = sanitizeFloorPlans(mergedInput.floorPlans);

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
        floor_plans: safeFloorPlans,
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
        if (isMissingOptionalColumnError(error.message)) {
          const {
            videos: _omitV,
            floor_plans: _omitFp,
            ...legacyRow
          } = row;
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

  // Off-Market NDA & Proof of Funds mutations
  const submitOffMarketNdaAndPof = useCallback(
    async (payload: {
      fullName: string;
      ndaAccepted: boolean;
      pofFile?: File | null;
    }): Promise<OffMarketAccessRecord> => {
      if (!uid || !userEmail) {
        throw new Error('Please sign in to sign the confidentiality agreement.');
      }
      const client = assertSupabaseClient();
      const nowIso = new Date().toISOString();
      let pofUrl = myOffMarketAccess?.pofUrl || '';
      let pofFileName = myOffMarketAccess?.pofFileName || '';
      let pofStatus: PofStatus = myOffMarketAccess?.pofStatus || 'none';

      if (payload.pofFile) {
        const uploaded = await uploadPrivateClientDocFile(payload.pofFile, uid);
        pofUrl = uploaded.storageRef;
        pofFileName = uploaded.fileName;
        pofStatus = 'submitted';
      }

      const row = {
        user_id: uid,
        full_name: payload.fullName.trim().slice(0, 120) || 'Private Client',
        email: userEmail.toLowerCase().slice(0, 160),
        nda_accepted: Boolean(payload.ndaAccepted),
        nda_signed_at: payload.ndaAccepted ? nowIso : null,
        pof_url: pofUrl,
        pof_file_name: pofFileName,
        pof_status: pofStatus,
        updated_at: nowIso,
      };

      const { error } = await client
        .from('off_market_access')
        .upsert(row, { onConflict: 'user_id' });
      if (error) {
        if (/relation .* does not exist|schema cache/i.test(error.message)) {
          throw new Error(
            'Run the latest SQL upgrade in Supabase SQL Editor to activate persistent NDA & Proof-of-Funds records.'
          );
        }
        throw new Error(error.message);
      }

      const mapped = mapRowToOffMarketAccess(row);
      setMyOffMarketAccess(mapped);
      return mapped;
    },
    [uid, userEmail, myOffMarketAccess]
  );

  const verifyClientPofAdmin = useCallback(
    async (
      targetUserId: string,
      pofStatus: PofStatus,
      advisorNote = ''
    ) => {
      if (!uid || !isAdmin) throw new Error('Administrator access required.');
      const client = assertSupabaseClient();
      const nowIso = new Date().toISOString();
      const { error } = await client
        .from('off_market_access')
        .update({
          pof_status: pofStatus,
          advisor_note: advisorNote.trim().slice(0, 500),
          updated_at: nowIso,
        })
        .eq('user_id', targetUserId);
      if (error) throw new Error(error.message);

      setAllAdminOffMarketAccess((prev) =>
        prev.map((rec) =>
          rec.userId === targetUserId
            ? {
                ...rec,
                pofStatus,
                advisorNote: advisorNote.trim().slice(0, 500),
                updatedAt: toTimestampLike(nowIso),
              }
            : rec
        )
      );
    },
    [uid, isAdmin]
  );

  // Private Showing & Video Tour Scheduler
  const createShowingRequest = useCallback(
    async (payload: {
      clientName: string;
      clientEmail: string;
      clientPhone?: string;
      propertyId: string;
      propertyTitle: string;
      propertyLocation: string;
      preferredDate: string;
      preferredTime: string;
      tourType: ShowingTourType;
      notes?: string;
    }): Promise<ShowingRecord> => {
      const client = assertSupabaseClient();
      const nowIso = new Date().toISOString();
      const id = sanitizeId(
        `shw-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
      );
      const row = {
        id,
        user_id: uid && isUuid(uid) ? uid : null,
        client_name: payload.clientName.trim().slice(0, 120) || 'Private Client',
        client_email: payload.clientEmail.trim().toLowerCase().slice(0, 160),
        client_phone: (payload.clientPhone || '').trim().slice(0, 40),
        property_id: sanitizeId(payload.propertyId),
        property_title: payload.propertyTitle.trim().slice(0, 180) || 'Luxury Residence',
        property_location: payload.propertyLocation.trim().slice(0, 180),
        preferred_date: payload.preferredDate.trim().slice(0, 40),
        preferred_time: payload.preferredTime.trim().slice(0, 60),
        tour_type: payload.tourType === 'video' ? 'video' : 'in_person',
        notes: (payload.notes || '').trim().slice(0, 1500),
        status: 'requested',
        assigned_advisor: 'Sofia Delgado',
        advisor_note: '',
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { error } = await client.from('showings').insert(row);
      if (error) {
        if (/relation .* does not exist|schema cache/i.test(error.message)) {
          throw new Error(
            'Run the latest SQL upgrade in Supabase SQL Editor to enable Private Showing booking.'
          );
        }
        throw new Error(error.message);
      }

      const created = mapRowToShowing(row);
      if (uid) {
        setMyShowings((prev) => [created, ...prev]);
      }
      if (isAdmin) {
        setAllAdminShowings((prev) => [created, ...prev]);
      }
      triggerPublicConfirmationEmail({
        kind: 'showing',
        recipientEmail: row.client_email,
        recipientName: row.client_name,
        propertyTitle: row.property_title,
        referenceNumber: row.id.toUpperCase(),
        summary: `${row.tour_type === 'video' ? 'Private Video Tour' : 'In-Person Private Viewing'} requested for ${row.preferred_date} (${row.preferred_time}).`,
      });
      return created;
    },
    [uid, isAdmin]
  );

  const updateShowingAdmin = useCallback(
    async (
      showingId: string,
      updates: {
        status: ShowingStatus;
        assignedAdvisor: string;
        advisorNote: string;
        preferredDate?: string;
        preferredTime?: string;
      }
    ) => {
      if (!uid || !isAdmin) throw new Error('Administrator access required.');
      const client = assertSupabaseClient();
      const safeId = sanitizeId(showingId);
      const nowIso = new Date().toISOString();
      const patch: Record<string, unknown> = {
        status: updates.status,
        assigned_advisor: updates.assignedAdvisor.trim().slice(0, 120) || 'Sofia Delgado',
        advisor_note: updates.advisorNote.trim().slice(0, 1000),
        updated_at: nowIso,
      };
      if (updates.preferredDate?.trim()) {
        patch.preferred_date = updates.preferredDate.trim().slice(0, 40);
      }
      if (updates.preferredTime?.trim()) {
        patch.preferred_time = updates.preferredTime.trim().slice(0, 60);
      }

      const { error } = await client
        .from('showings')
        .update(patch)
        .eq('id', safeId);
      if (error) throw new Error(error.message);

      setAllAdminShowings((prev) =>
        prev.map((s) =>
          s.id === safeId
            ? {
                ...s,
                status: updates.status,
                assignedAdvisor: String(patch.assigned_advisor),
                advisorNote: String(patch.advisor_note),
                preferredDate:
                  (patch.preferred_date as string | undefined) ?? s.preferredDate,
                preferredTime:
                  (patch.preferred_time as string | undefined) ?? s.preferredTime,
                updatedAt: toTimestampLike(nowIso),
              }
            : s
        )
      );
    },
    [uid, isAdmin]
  );

  const deleteShowingAdmin = useCallback(
    async (showingId: string) => {
      if (!uid || !isAdmin) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(showingId);
      const { error } = await client.from('showings').delete().eq('id', safeId);
      if (error) throw new Error(error.message);
      setAllAdminShowings((prev) => prev.filter((s) => s.id !== safeId));
    },
    [uid, isAdmin]
  );

  // Client Deal Room & Document Vault
  const uploadClientDocument = useCallback(
    async (payload: {
      clientUid?: string;
      clientEmail: string;
      clientName: string;
      category: string;
      title: string;
      notes?: string;
      file?: File | null;
      externalUrl?: string;
    }): Promise<ClientDocumentRecord> => {
      if (!uid || !userEmail) {
        throw new Error('Please sign in to upload documents.');
      }
      const client = assertSupabaseClient();
      const uploaderRole: 'admin' | 'client' =
        isAdmin && payload.clientEmail.toLowerCase() !== userEmail.toLowerCase()
          ? 'admin'
          : isAdmin && payload.clientUid && payload.clientUid !== uid
            ? 'admin'
            : isAdmin
              ? 'admin'
              : 'client';

      const targetUid =
        uploaderRole === 'client'
          ? uid
          : isUuid(payload.clientUid)
            ? payload.clientUid!.trim()
            : null;
      const folderOwner = targetUid || 'shared-admin';

      let fileUrl = '';
      let fileName = '';

      if (payload.file) {
        const uploaded = await uploadPrivateClientDocFile(
          payload.file,
          folderOwner
        );
        fileUrl = uploaded.storageRef;
        fileName = uploaded.fileName;
      } else if (payload.externalUrl?.trim()) {
        const safeExt = sanitizeUrl(payload.externalUrl, '');
        if (!safeExt) {
          throw new Error('Enter a valid document URL starting with https://.');
        }
        fileUrl = safeExt;
        fileName = payload.title.trim().slice(0, 120);
      } else {
        throw new Error('Select a PDF/image file or provide a document URL.');
      }

      const id = sanitizeId(
        `doc-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
      );
      const nowIso = new Date().toISOString();
      const row = {
        id,
        client_uid: targetUid,
        client_email: (
          uploaderRole === 'client' ? userEmail : payload.clientEmail
        )
          .trim()
          .toLowerCase()
          .slice(0, 160),
        client_name: payload.clientName.trim().slice(0, 120) || 'Private Client',
        uploaded_by: uid,
        uploaded_by_role: uploaderRole,
        category: payload.category.trim().slice(0, 80) || 'Contract & Agreement',
        title: payload.title.trim().slice(0, 180) || fileName || 'Private Document',
        file_url: fileUrl,
        file_name: fileName,
        notes: (payload.notes || '').trim().slice(0, 1000),
        created_at: nowIso,
      };

      const { error } = await client.from('client_documents').insert(row);
      if (error) {
        if (/relation .* does not exist|schema cache/i.test(error.message)) {
          throw new Error(
            'Run the latest SQL upgrade in Supabase SQL Editor to activate the Deal Room.'
          );
        }
        throw new Error(error.message);
      }

      const created = mapRowToClientDocument(row);
      if (uploaderRole === 'client' || created.clientEmail === userEmail.toLowerCase()) {
        setMyDocuments((prev) => [created, ...prev]);
      }
      if (isAdmin) {
        setAllAdminDocuments((prev) => [created, ...prev]);
      }
      return created;
    },
    [uid, userEmail, isAdmin]
  );

  const deleteClientDocument = useCallback(
    async (docId: string) => {
      if (!uid) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(docId);
      const { error } = await client
        .from('client_documents')
        .delete()
        .eq('id', safeId);
      if (error) throw new Error(error.message);
      setMyDocuments((prev) => prev.filter((d) => d.id !== safeId));
      setAllAdminDocuments((prev) => prev.filter((d) => d.id !== safeId));
    },
    [uid]
  );

  const resolveClientDocumentUrl = useCallback(
    async (fileUrl: string): Promise<string> => {
      const trimmed = fileUrl.trim();
      if (!trimmed) throw new Error('Document link is empty.');
      const prefix = `storage://${CLIENT_DOC_BUCKET}/`;
      if (trimmed.startsWith(prefix)) {
        const client = assertSupabaseClient();
        const objectPath = trimmed.slice(prefix.length);
        const { data, error } = await client.storage
          .from(CLIENT_DOC_BUCKET)
          .createSignedUrl(objectPath, 3600);
        if (error || !data?.signedUrl) {
          throw new Error(
            error?.message || 'Unable to generate secure download link.'
          );
        }
        return data.signedUrl;
      }
      const safe = sanitizeUrl(trimmed, '');
      if (!safe) throw new Error('Invalid document URL.');
      return safe;
    },
    []
  );

  // Persistent Admin Sent Email Log
  const saveSentEmailRecord = useCallback(
    async (payload: {
      recipientEmail: string;
      recipientName: string;
      propertyTitle: string;
      subject: string;
      message: string;
      template: string;
      includeCta: boolean;
      ctaLabel: string;
    }): Promise<SentEmailRecord> => {
      const nowIso = new Date().toISOString();
      const id = sanitizeId(
        `eml-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
      );
      const row = {
        id,
        recipient_email: payload.recipientEmail.trim().toLowerCase().slice(0, 160),
        recipient_name: payload.recipientName.trim().slice(0, 120),
        property_title: payload.propertyTitle.trim().slice(0, 180),
        subject: payload.subject.trim().slice(0, 200),
        message: payload.message.trim().slice(0, 6000),
        template: payload.template.trim().slice(0, 40) || 'private_advisory',
        include_cta: Boolean(payload.includeCta),
        cta_label: payload.ctaLabel.trim().slice(0, 120),
        sender_email: (userEmail || '').toLowerCase().slice(0, 160),
        sent_at: nowIso,
      };
      const mapped = mapRowToSentEmail(row);
      setAllAdminSentEmails((prev) => [mapped, ...prev].slice(0, 100));

      if (supabase && isAdmin) {
        try {
          await supabase.from('sent_emails').insert(row);
        } catch {
          // Graceful fallback to local session history if table is not migrated yet
        }
      }
      return mapped;
    },
    [userEmail, isAdmin]
  );

  // Confidential Seller Valuations
  const submitSellerValuation = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone?: string;
      propertyAddress: string;
      marketCurrency: 'USD' | 'GBP' | 'CAD';
      estimatedValue?: string;
      beds?: string;
      baths?: string;
      sqft?: string;
      timeline: string;
      discreetOffMarket: boolean;
      notes?: string;
    }): Promise<SellerValuationRecord> => {
      const client = assertSupabaseClient();
      const id = sanitizeId(
        `val-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
      );
      const nowIso = new Date().toISOString();
      const row = {
        id,
        user_id: uid && isUuid(uid) ? uid : null,
        full_name: payload.fullName.trim().slice(0, 120) || 'Property Owner',
        email: payload.email.trim().toLowerCase().slice(0, 160),
        phone: (payload.phone || '').trim().slice(0, 40),
        property_address: payload.propertyAddress.trim().slice(0, 220),
        market_currency: payload.marketCurrency,
        estimated_value: (payload.estimatedValue || '').trim().slice(0, 80),
        beds: (payload.beds || '').trim().slice(0, 40),
        baths: (payload.baths || '').trim().slice(0, 40),
        sqft: (payload.sqft || '').trim().slice(0, 40),
        timeline: payload.timeline.trim().slice(0, 60) || '3-6 Months',
        discreet_off_market: Boolean(payload.discreetOffMarket),
        notes: (payload.notes || '').trim().slice(0, 2000),
        status: 'new',
        advisor_note: '',
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { error } = await client.from('seller_valuations').insert(row);
      if (error) {
        if (/relation .* does not exist|schema cache/i.test(error.message)) {
          throw new Error(
            'Run the latest SQL upgrade in Supabase SQL Editor to store seller valuation requests.'
          );
        }
        throw new Error(error.message);
      }

      const created = mapRowToSellerValuation(row);
      if (isAdmin) {
        setAllAdminValuations((prev) => [created, ...prev]);
      }
      triggerPublicConfirmationEmail({
        kind: 'valuation',
        recipientEmail: row.email,
        recipientName: row.full_name,
        propertyTitle: row.property_address,
        referenceNumber: row.id.toUpperCase(),
        summary: `Confidential valuation mandate received (${row.discreet_off_market ? 'Off-Market Priority' : 'Public Launch'}, timeline: ${row.timeline}).`,
      });
      return created;
    },
    [uid, isAdmin]
  );

  const updateSellerValuationAdmin = useCallback(
    async (
      valuationId: string,
      status: ValuationStatus,
      advisorNote: string
    ) => {
      if (!uid || !isAdmin) throw new Error('Administrator access required.');
      const client = assertSupabaseClient();
      const safeId = sanitizeId(valuationId);
      const nowIso = new Date().toISOString();
      const cleanNote = advisorNote.trim().slice(0, 1000);
      const { error } = await client
        .from('seller_valuations')
        .update({ status, advisor_note: cleanNote, updated_at: nowIso })
        .eq('id', safeId);
      if (error) throw new Error(error.message);
      setAllAdminValuations((prev) =>
        prev.map((v) =>
          v.id === safeId
            ? {
                ...v,
                status,
                advisorNote: cleanNote,
                updatedAt: toTimestampLike(nowIso),
              }
            : v
        )
      );
    },
    [uid, isAdmin]
  );

  const deleteSellerValuationAdmin = useCallback(
    async (valuationId: string) => {
      if (!uid || !isAdmin) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(valuationId);
      const { error } = await client
        .from('seller_valuations')
        .delete()
        .eq('id', safeId);
      if (error) throw new Error(error.message);
      setAllAdminValuations((prev) => prev.filter((v) => v.id !== safeId));
    },
    [uid, isAdmin]
  );

  // Confidential Offers & Letters of Intent (LOI)
  const submitPropertyOffer = useCallback(
    async (payload: {
      propertyId: string;
      propertyTitle: string;
      propertyLocation: string;
      askingPrice: string;
      currency: 'USD' | 'GBP' | 'CAD';
      offerAmount: number;
      earnestDeposit: number;
      financingType: string;
      closingTimeline: string;
      contingencies: string;
      buyerName: string;
      buyerEmail: string;
      buyerPhone?: string;
      buyerEntity?: string;
      pofFile?: File | null;
      signatureMode: 'drawn' | 'typed';
      signatureData: string;
      notes?: string;
    }): Promise<OfferRecord> => {
      const client = assertSupabaseClient();
      const nowIso = new Date().toISOString();
      const year = new Date().getFullYear();
      const rand = Math.floor(1000 + Math.random() * 9000);
      const id = sanitizeId(`loi-${Date.now()}-${rand}`);
      const referenceNumber = `AURL-LOI-${year}-${rand}`;

      let pofUrl = '';
      let pofFileName = '';
      if (payload.pofFile && uid && isUuid(uid)) {
        try {
          const uploaded = await uploadPrivateClientDocFile(payload.pofFile, uid);
          pofUrl = uploaded.storageRef;
          pofFileName = uploaded.fileName;
        } catch {
          pofFileName = payload.pofFile.name.slice(0, 120);
        }
      } else if (payload.pofFile) {
        pofFileName = payload.pofFile.name.slice(0, 120);
      }

      const row = {
        id,
        reference_number: referenceNumber,
        user_id: uid && isUuid(uid) ? uid : null,
        property_id: sanitizeId(payload.propertyId || 'property'),
        property_title: payload.propertyTitle.trim().slice(0, 180) || 'Private Residence',
        property_location: payload.propertyLocation.trim().slice(0, 180),
        asking_price: payload.askingPrice.trim().slice(0, 60),
        currency: payload.currency,
        offer_amount: Math.max(0, Number(payload.offerAmount) || 0),
        earnest_deposit: Math.max(0, Number(payload.earnestDeposit) || 0),
        financing_type: payload.financingType.trim().slice(0, 80) || 'All-Cash',
        closing_timeline: payload.closingTimeline.trim().slice(0, 60) || '30 Days',
        contingencies: payload.contingencies.trim().slice(0, 400),
        buyer_name: payload.buyerName.trim().slice(0, 120) || 'Private Buyer',
        buyer_email: payload.buyerEmail.trim().toLowerCase().slice(0, 160),
        buyer_phone: (payload.buyerPhone || '').trim().slice(0, 40),
        buyer_entity: (payload.buyerEntity || '').trim().slice(0, 160),
        pof_url: pofUrl,
        pof_file_name: pofFileName,
        signature_mode: payload.signatureMode === 'typed' ? 'typed' : 'drawn',
        signature_data: payload.signatureData.slice(0, 160000),
        signed_at: nowIso,
        notes: (payload.notes || '').trim().slice(0, 2000),
        status: 'submitted',
        closing_stage: 'loi_executed',
        advisor_note: '',
        created_at: nowIso,
        updated_at: nowIso,
      };

      let insertErr: { message: string } | null = null;
      const firstTry = await client.from('offers').insert(row);
      insertErr = firstTry.error;

      // Graceful fallback if closing_stage column has not been added to DB yet
      if (
        insertErr &&
        /closing_stage/i.test(insertErr.message) &&
        /column|schema cache/i.test(insertErr.message)
      ) {
        const { closing_stage: _ignored, ...fallbackRow } = row;
        const retry = await client.from('offers').insert(fallbackRow);
        insertErr = retry.error;
      }

      if (insertErr) {
        if (/relation .* does not exist|schema cache/i.test(insertErr.message)) {
          throw new Error(
            'Run the latest SQL upgrade in Supabase SQL Editor to store Confidential Offers & LOIs.'
          );
        }
        throw new Error(insertErr.message);
      }

      const created = mapRowToOffer(row);
      if (uid) {
        setMyOffers((prev) => [created, ...prev]);
      }
      if (isAdmin) {
        setAllAdminOffers((prev) => [created, ...prev]);
      }
      triggerPublicConfirmationEmail({
        kind: 'offer',
        recipientEmail: row.buyer_email,
        recipientName: row.buyer_name,
        propertyTitle: row.property_title,
        referenceNumber: row.reference_number,
        summary: `Confidential Letter of Intent logged (${row.currency} ${Number(row.offer_amount).toLocaleString('en-US')} · ${row.financing_type} · ${row.closing_timeline}).`,
      });
      return created;
    },
    [uid, isAdmin]
  );

  const updateOfferAdmin = useCallback(
    async (
      offerId: string,
      status: OfferStatus,
      advisorNote: string,
      closingStage?: ClosingStage
    ) => {
      if (!uid || !isAdmin) throw new Error('Administrator access required.');
      const client = assertSupabaseClient();
      const safeId = sanitizeId(offerId);
      const nowIso = new Date().toISOString();
      const cleanNote = advisorNote.trim().slice(0, 1200);
      const payload: Record<string, unknown> = {
        status,
        advisor_note: cleanNote,
        updated_at: nowIso,
      };
      if (closingStage) {
        payload.closing_stage = closingStage;
      }

      let updateErr: { message: string } | null = null;
      const firstTry = await client
        .from('offers')
        .update(payload)
        .eq('id', safeId);
      updateErr = firstTry.error;

      if (
        updateErr &&
        closingStage &&
        /closing_stage/i.test(updateErr.message) &&
        /column|schema cache/i.test(updateErr.message)
      ) {
        const { closing_stage: _ignored, ...fallbackPayload } = payload;
        const retry = await client
          .from('offers')
          .update(fallbackPayload)
          .eq('id', safeId);
        updateErr = retry.error;
      }

      if (updateErr) throw new Error(updateErr.message);
      setAllAdminOffers((prev) =>
        prev.map((o) =>
          o.id === safeId
            ? {
                ...o,
                status,
                closingStage: closingStage ?? o.closingStage,
                advisorNote: cleanNote,
                updatedAt: toTimestampLike(nowIso),
              }
            : o
        )
      );
      setMyOffers((prev) =>
        prev.map((o) =>
          o.id === safeId
            ? {
                ...o,
                status,
                closingStage: closingStage ?? o.closingStage,
                advisorNote: cleanNote,
                updatedAt: toTimestampLike(nowIso),
              }
            : o
        )
      );
    },
    [uid, isAdmin]
  );

  const deleteOfferAdmin = useCallback(
    async (offerId: string) => {
      if (!uid || !isAdmin) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(offerId);
      const { error } = await client.from('offers').delete().eq('id', safeId);
      if (error) throw new Error(error.message);
      setAllAdminOffers((prev) => prev.filter((o) => o.id !== safeId));
      setMyOffers((prev) => prev.filter((o) => o.id !== safeId));
    },
    [uid, isAdmin]
  );

  // Saved Search Criteria & Buyer Acquisition Briefs
  const createSavedSearch = useCallback(
    async (payload: {
      label: string;
      regions: string;
      minBudget?: string;
      maxBudget?: string;
      currency?: 'USD' | 'GBP' | 'EUR' | 'CAD';
      minBeds?: number;
      propertyStatus?: 'For Sale' | 'For Rent' | 'Both';
      offMarketPriority?: boolean;
      notes?: string;
    }): Promise<SavedSearchRecord> => {
      if (!uid || !userEmail) {
        throw new Error('Please sign in to save search alerts.');
      }
      const client = assertSupabaseClient();
      const nowIso = new Date().toISOString();
      const id = sanitizeId(
        `srch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      );
      const row = {
        id,
        user_id: uid,
        client_name: (
          profile?.displayName ||
          user?.displayName ||
          userEmail.split('@')[0] ||
          'Private Client'
        ).slice(0, 140),
        client_email: userEmail.toLowerCase().slice(0, 160),
        label: payload.label.trim().slice(0, 160) || 'Custom Acquisition Brief',
        regions: payload.regions.trim().slice(0, 240),
        min_budget: (payload.minBudget || '').trim().slice(0, 60),
        max_budget: (payload.maxBudget || '').trim().slice(0, 60),
        currency: payload.currency || 'USD',
        min_beds: Math.max(0, Math.min(30, Math.round(Number(payload.minBeds) || 0))),
        property_status: payload.propertyStatus || 'For Sale',
        off_market_priority: payload.offMarketPriority !== false,
        notes: (payload.notes || '').trim().slice(0, 1000),
        created_at: nowIso,
      };
      const { error } = await client.from('saved_searches').insert(row);
      if (error) {
        if (/relation .* does not exist|schema cache/i.test(error.message)) {
          throw new Error(
            'Run the latest SQL upgrade in Supabase SQL Editor to enable Saved Search Alerts.'
          );
        }
        throw new Error(error.message);
      }
      const created = mapRowToSavedSearch(row);
      setMySavedSearches((prev) => [created, ...prev]);
      if (isAdmin) {
        setAllAdminSavedSearches((prev) => [created, ...prev]);
      }
      return created;
    },
    [uid, userEmail, profile?.displayName, user?.displayName, isAdmin]
  );

  const deleteSavedSearch = useCallback(
    async (searchId: string) => {
      if (!uid) return;
      const client = assertSupabaseClient();
      const safeId = sanitizeId(searchId);
      const { error } = await client
        .from('saved_searches')
        .delete()
        .eq('id', safeId);
      if (error) throw new Error(error.message);
      setMySavedSearches((prev) => prev.filter((s) => s.id !== safeId));
      setAllAdminSavedSearches((prev) => prev.filter((s) => s.id !== safeId));
    },
    [uid]
  );

  // Client Portal Inbox & Direct Advisory Messaging
  const sendPortalMessage = useCallback(
    async (input: SendPortalMessageInput): Promise<PortalMessageRecord> => {
      if (!uid || !userEmail) {
        throw new Error('Please sign in to send messages.');
      }
      const cleanBody = input.body.trim().slice(0, 6000);
      if (!cleanBody) {
        throw new Error('Message body cannot be empty.');
      }
      const role: 'admin' | 'client' =
        input.senderRole === 'client'
          ? 'client'
          : isAdmin
            ? 'admin'
            : 'client';
      const cleanClientEmail = (
        role === 'client' ? userEmail : input.clientEmail
      )
        .trim()
        .toLowerCase()
        .slice(0, 160);
      if (!cleanClientEmail || !cleanClientEmail.includes('@')) {
        throw new Error('Select a valid client email address.');
      }
      const matchedClient = allAdminClients.find(
        (c) => c.email.toLowerCase() === cleanClientEmail
      );
      const resolvedClientUid =
        role === 'client'
          ? uid
          : isUuid(input.clientUid)
            ? input.clientUid!.trim()
            : matchedClient && isUuid(matchedClient.uid)
              ? matchedClient.uid
              : null;
      const resolvedClientName = (
        input.clientName?.trim() ||
        matchedClient?.displayName ||
        (role === 'client'
          ? profile?.displayName || user?.displayName || 'Private Client'
          : cleanClientEmail.split('@')[0])
      ).slice(0, 140);
      const resolvedSenderName =
        role === 'admin'
          ? (
              profile?.displayName ||
              user?.displayName ||
              'Aurelian Private Advisory'
            ).slice(0, 140)
          : resolvedClientName;

      const nowIso = new Date().toISOString();
      const id = sanitizeId(
        `msg-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
      );
      const row = {
        id,
        client_uid: resolvedClientUid,
        client_email: cleanClientEmail,
        client_name: resolvedClientName,
        sender_role: role,
        sender_name: resolvedSenderName,
        sender_email: userEmail.toLowerCase().slice(0, 160),
        subject: (input.subject || '').trim().slice(0, 200),
        body: cleanBody,
        property_title: (input.propertyTitle || '').trim().slice(0, 180),
        linked_doc_id: (input.linkedDocId || '').trim().slice(0, 120),
        read_by_client: role === 'client',
        read_by_admin: role === 'admin',
        created_at: nowIso,
      };

      const mapped = mapRowToPortalMessage(row);

      if (supabase) {
        const { error } = await supabase.from('portal_messages').insert(row);
        if (error) {
          if (isMissingTableError(error.message)) {
            const existing = readLocalRows(LOCAL_MESSAGES_KEY);
            writeLocalRows(LOCAL_MESSAGES_KEY, [...existing, row]);
          } else {
            throw new Error(error.message);
          }
        }
      } else {
        const existing = readLocalRows(LOCAL_MESSAGES_KEY);
        writeLocalRows(LOCAL_MESSAGES_KEY, [...existing, row]);
      }

      if (
        role === 'client' ||
        cleanClientEmail === userEmail.toLowerCase() ||
        resolvedClientUid === uid
      ) {
        setMyMessages((prev) => [...prev.filter((m) => m.id !== mapped.id), mapped]);
      }
      if (isAdmin) {
        setAllAdminMessages((prev) => [
          ...prev.filter((m) => m.id !== mapped.id),
          mapped,
        ]);
      }
      return mapped;
    },
    [uid, userEmail, isAdmin, allAdminClients, profile?.displayName, user?.displayName]
  );

  const markPortalThreadRead = useCallback(
    async (targetClientEmail?: string) => {
      if (!uid || !userEmail) return;
      const actingAsAdmin = Boolean(isAdmin && targetClientEmail);
      const emailKey = (actingAsAdmin ? targetClientEmail! : userEmail)
        .trim()
        .toLowerCase();

      if (actingAsAdmin) {
        setAllAdminMessages((prev) =>
          prev.map((m) =>
            m.clientEmail.toLowerCase() === emailKey && !m.readByAdmin
              ? { ...m, readByAdmin: true }
              : m
          )
        );
      } else {
        setMyMessages((prev) =>
          prev.map((m) => (m.readByClient ? m : { ...m, readByClient: true }))
        );
      }

      // Sync local fallback rows if present
      const localRows = readLocalRows(LOCAL_MESSAGES_KEY);
      if (localRows.length > 0) {
        const updatedLocal = localRows.map((r) => {
          const rEmail = String(r.client_email ?? '').toLowerCase();
          if (rEmail !== emailKey) return r;
          return actingAsAdmin
            ? { ...r, read_by_admin: true }
            : { ...r, read_by_client: true };
        });
        writeLocalRows(LOCAL_MESSAGES_KEY, updatedLocal);
      }

      if (!supabase) return;
      try {
        if (actingAsAdmin) {
          await supabase
            .from('portal_messages')
            .update({ read_by_admin: true })
            .ilike('client_email', emailKey)
            .eq('read_by_admin', false);
        } else {
          const safeEmail = emailKey.replace(/[^a-z0-9@._+-]/g, '');
          const filter =
            isUuid(uid) && safeEmail
              ? `client_uid.eq.${uid},client_email.eq.${safeEmail}`
              : isUuid(uid)
                ? `client_uid.eq.${uid}`
                : `client_email.eq.${safeEmail}`;
          await supabase
            .from('portal_messages')
            .update({ read_by_client: true })
            .or(filter)
            .eq('read_by_client', false);
        }
      } catch {
        // Non-fatal if table not yet created
      }
    },
    [uid, userEmail, isAdmin]
  );

  // Dispatched POA & Legal Documents (Admin Dispatch + Client E-Signature)
  const dispatchLegalDocumentToClient = useCallback(
    async (
      input: DispatchLegalDocumentInput
    ): Promise<SentLegalDocumentRecord> => {
      if (!uid || !isAdmin || !userEmail) {
        throw new Error('Administrator access required.');
      }
      const cleanEmail = input.clientEmail.trim().toLowerCase().slice(0, 160);
      if (!cleanEmail || !cleanEmail.includes('@')) {
        throw new Error('Enter a valid client email address to dispatch this document.');
      }
      const matchedClient = allAdminClients.find(
        (c) => c.email.toLowerCase() === cleanEmail
      );
      const resolvedClientUid = isUuid(input.clientUid)
        ? input.clientUid!.trim()
        : matchedClient && isUuid(matchedClient.uid)
          ? matchedClient.uid
          : null;

      const nowIso = new Date().toISOString();
      const id = sanitizeId(
        `ldoc-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
      );
      const baseRow = {
        id,
        doc_number: input.docNumber.trim().slice(0, 80) || `AURL-DOC-${Date.now()}`,
        type_id: input.typeId.trim().slice(0, 60) || 'poa',
        title: input.title.trim().slice(0, 200) || 'Legal Instrument',
        subtitle: input.subtitle.trim().slice(0, 240),
        client_uid: resolvedClientUid,
        client_email: cleanEmail,
        principal_name:
          input.principalName.trim().slice(0, 160) ||
          matchedClient?.displayName ||
          'Private Client',
        agent_or_counterparty: input.agentOrCounterparty.trim().slice(0, 180),
        property_reference: input.propertyReference.trim().slice(0, 220),
        jurisdiction: input.jurisdiction.trim().slice(0, 180),
        effective_date: input.effectiveDate.trim().slice(0, 40),
        expiration_date: input.expirationDate.trim().slice(0, 40),
        monetary_terms: input.monetaryTerms.trim().slice(0, 200),
        body: input.body.trim().slice(0, 24000),
        include_witness_block: Boolean(input.includeWitnessBlock),
        include_notary_block: Boolean(input.includeNotaryBlock),
        status: 'sent',
        signature_mode: '',
        signature_data: '',
        signer_name: '',
        signed_at: null,
        sent_by_email: userEmail.toLowerCase().slice(0, 160),
        created_at: nowIso,
        updated_at: nowIso,
      };
      const row = {
        ...baseRow,
        letterhead_mode: input.letterheadMode || 'neutral',
        issuer_name: (input.issuerName || '').trim().slice(0, 180),
        issuer_subtitle: (input.issuerSubtitle || '').trim().slice(0, 220),
        issuer_license: (input.issuerLicense || '').trim().slice(0, 160),
        issuer_logo_url: sanitizeAvatarUrl(input.issuerLogoUrl).slice(0, 120000),
      };

      const mapped = mapRowToLegalDocument(row);

      if (supabase) {
        const { error } = await supabase.from('legal_documents').insert(row);
        if (error) {
          if (/column.*(letterhead_mode|issuer_)|schema cache/i.test(error.message)) {
            const { error: retryErr } = await supabase
              .from('legal_documents')
              .insert(baseRow);
            if (retryErr) {
              if (isMissingTableError(retryErr.message)) {
                const existing = readLocalRows(LOCAL_LEGAL_DOCS_KEY);
                writeLocalRows(LOCAL_LEGAL_DOCS_KEY, [row, ...existing]);
              } else {
                throw new Error(retryErr.message);
              }
            }
          } else if (isMissingTableError(error.message)) {
            const existing = readLocalRows(LOCAL_LEGAL_DOCS_KEY);
            writeLocalRows(LOCAL_LEGAL_DOCS_KEY, [row, ...existing]);
          } else {
            throw new Error(error.message);
          }
        }
      } else {
        const existing = readLocalRows(LOCAL_LEGAL_DOCS_KEY);
        writeLocalRows(LOCAL_LEGAL_DOCS_KEY, [row, ...existing]);
      }

      setAllAdminLegalDocuments((prev) => [
        mapped,
        ...prev.filter((d) => d.id !== mapped.id),
      ]);
      if (cleanEmail === userEmail.toLowerCase() || resolvedClientUid === uid) {
        setMyLegalDocuments((prev) => [
          mapped,
          ...prev.filter((d) => d.id !== mapped.id),
        ]);
      }

      // Automatically deliver an accompanying inbox notification linking this document
      try {
        await sendPortalMessage({
          clientUid: resolvedClientUid || undefined,
          clientEmail: cleanEmail,
          clientName: mapped.principalName,
          subject: `Signature Requested: ${mapped.title} (${mapped.docNumber})`,
          body:
            input.notifyMessage?.trim() ||
            `Aurelian Private Estates has prepared "${mapped.title}" (Ref: ${mapped.docNumber}) for your review and electronic signature. Open the attached document below to review all clauses and execute securely online.`,
          propertyTitle: mapped.propertyReference,
          linkedDocId: mapped.id,
          senderRole: 'admin',
        });
      } catch {
        // Non-fatal if inbox notification fails
      }

      return mapped;
    },
    [uid, isAdmin, userEmail, allAdminClients, sendPortalMessage]
  );

  const signClientLegalDocument = useCallback(
    async (
      input: SignLegalDocumentInput
    ): Promise<SentLegalDocumentRecord> => {
      if (!uid || !userEmail) {
        throw new Error('Please sign in to execute this document.');
      }
      const safeId = sanitizeId(input.documentId);
      const cleanSigner = input.signerName.trim().slice(0, 160);
      if (cleanSigner.length < 2) {
        throw new Error('Enter your full legal name to sign.');
      }
      const cleanSigData = input.signatureData.trim().slice(0, 200000);
      if (!cleanSigData) {
        throw new Error('Provide a drawn or typed signature.');
      }
      if (
        input.signatureMode === 'drawn' &&
        !cleanSigData.startsWith('data:image/png;base64,')
      ) {
        throw new Error('Invalid drawn signature format.');
      }
      const nowIso = new Date().toISOString();
      const patch = {
        status: 'signed' as const,
        signature_mode: input.signatureMode,
        signature_data: cleanSigData,
        signer_name: cleanSigner,
        signed_at: nowIso,
        updated_at: nowIso,
      };

      const targetDoc =
        myLegalDocuments.find((d) => d.id === safeId) ||
        allAdminLegalDocuments.find((d) => d.id === safeId);

      if (supabase) {
        const { error } = await supabase
          .from('legal_documents')
          .update(patch)
          .eq('id', safeId);
        if (error && !isMissingTableError(error.message)) {
          throw new Error(error.message);
        }
      }

      // Update local fallback store if present
      const localDocs = readLocalRows(LOCAL_LEGAL_DOCS_KEY);
      if (localDocs.some((d) => String(d.id) === safeId)) {
        writeLocalRows(
          LOCAL_LEGAL_DOCS_KEY,
          localDocs.map((d) =>
            String(d.id) === safeId ? { ...d, ...patch } : d
          )
        );
      }

      const applySigned = (d: SentLegalDocumentRecord): SentLegalDocumentRecord =>
        d.id === safeId
          ? {
              ...d,
              status: 'signed',
              signatureMode: input.signatureMode,
              signatureData: cleanSigData,
              signerName: cleanSigner,
              signedAt: toTimestampLike(nowIso),
              updatedAt: toTimestampLike(nowIso),
            }
          : d;

      setMyLegalDocuments((prev) => prev.map(applySigned));
      setAllAdminLegalDocuments((prev) => prev.map(applySigned));

      const updated: SentLegalDocumentRecord = targetDoc
        ? applySigned(targetDoc)
        : mapRowToLegalDocument({ id: safeId, ...patch });

      // Post a confirmation reply in the thread so Admin gets an instant unread alert
      if (targetDoc) {
        try {
          await sendPortalMessage({
            clientUid: uid,
            clientEmail: userEmail,
            clientName: cleanSigner,
            subject: `Executed & Signed: ${targetDoc.title} (${targetDoc.docNumber})`,
            body: `${cleanSigner} has electronically executed "${targetDoc.title}" (Ref: ${targetDoc.docNumber}) on ${new Date(nowIso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}. The signed copy is now archived in both the Client Portal and Admin POA Ledger.`,
            propertyTitle: targetDoc.propertyReference,
            linkedDocId: targetDoc.id,
            senderRole: 'client',
          });
        } catch {
          // Non-fatal
        }
      }

      return updated;
    },
    [uid, userEmail, myLegalDocuments, allAdminLegalDocuments, sendPortalMessage]
  );

  const voidAdminLegalDocument = useCallback(
    async (documentId: string) => {
      if (!uid || !isAdmin) throw new Error('Administrator access required.');
      const safeId = sanitizeId(documentId);
      const nowIso = new Date().toISOString();

      if (supabase) {
        const { error } = await supabase
          .from('legal_documents')
          .update({ status: 'void', updated_at: nowIso })
          .eq('id', safeId);
        if (error && !isMissingTableError(error.message)) {
          throw new Error(error.message);
        }
      }

      const localDocs = readLocalRows(LOCAL_LEGAL_DOCS_KEY);
      if (localDocs.some((d) => String(d.id) === safeId)) {
        writeLocalRows(
          LOCAL_LEGAL_DOCS_KEY,
          localDocs.map((d) =>
            String(d.id) === safeId
              ? { ...d, status: 'void', updated_at: nowIso }
              : d
          )
        );
      }

      const markVoid = (d: SentLegalDocumentRecord): SentLegalDocumentRecord =>
        d.id === safeId
          ? { ...d, status: 'void', updatedAt: toTimestampLike(nowIso) }
          : d;
      setAllAdminLegalDocuments((prev) => prev.map(markVoid));
      setMyLegalDocuments((prev) => prev.map(markVoid));
    },
    [uid, isAdmin]
  );

  const unreadClientMessageCount = useMemo(
    () =>
      myMessages.filter((m) => m.senderRole === 'admin' && !m.readByClient)
        .length,
    [myMessages]
  );

  const unreadAdminMessageCount = useMemo(
    () =>
      allAdminMessages.filter((m) => m.senderRole === 'client' && !m.readByAdmin)
        .length,
    [allAdminMessages]
  );

  // Portfolio Display Mode ("Live Mandates Only" toggle)
  const setLiveMandatesOnlyAdmin = useCallback(
    async (enabled: boolean) => {
      if (!uid || !isAdmin) throw new Error('Administrator access required.');
      setLiveMandatesOnly(enabled);
      try {
        window.localStorage.setItem(
          'aurelian_live_mandates_only',
          enabled ? 'true' : 'false'
        );
      } catch {
        // ignore
      }
      if (!supabase) return;
      const nowIso = new Date().toISOString();
      const { error } = await supabase.from('site_settings').upsert(
        {
          key: 'portfolio_mode',
          value: { liveMandatesOnly: enabled },
          updated_by: uid,
          updated_at: nowIso,
        },
        { onConflict: 'key' }
      );
      if (error && !/relation .* does not exist|schema cache/i.test(error.message)) {
        throw new Error(error.message);
      }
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
      myOffMarketAccess,
      allAdminOffMarketAccess,
      myShowings,
      allAdminShowings,
      myDocuments,
      allAdminDocuments,
      allAdminClients,
      allAdminSentEmails,
      allAdminValuations,
      myOffers,
      allAdminOffers,
      mySavedSearches,
      allAdminSavedSearches,
      myMessages,
      allAdminMessages,
      unreadClientMessageCount,
      unreadAdminMessageCount,
      myLegalDocuments,
      allAdminLegalDocuments,
      liveMandatesOnly,
      authRedirectError,
      signIn,
      signInWithRedirect,
      signInWithPassword,
      signUpWithPassword,
      signOut,
      saveProfile,
      uploadProfileAvatar,
      removeProfileAvatar,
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
      submitOffMarketNdaAndPof,
      verifyClientPofAdmin,
      createShowingRequest,
      updateShowingAdmin,
      deleteShowingAdmin,
      uploadClientDocument,
      deleteClientDocument,
      resolveClientDocumentUrl,
      saveSentEmailRecord,
      submitSellerValuation,
      updateSellerValuationAdmin,
      deleteSellerValuationAdmin,
      submitPropertyOffer,
      updateOfferAdmin,
      deleteOfferAdmin,
      createSavedSearch,
      deleteSavedSearch,
      sendPortalMessage,
      markPortalThreadRead,
      dispatchLegalDocumentToClient,
      signClientLegalDocument,
      voidAdminLegalDocument,
      setLiveMandatesOnlyAdmin,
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
      myOffMarketAccess,
      allAdminOffMarketAccess,
      myShowings,
      allAdminShowings,
      myDocuments,
      allAdminDocuments,
      allAdminClients,
      allAdminSentEmails,
      allAdminValuations,
      myOffers,
      allAdminOffers,
      mySavedSearches,
      allAdminSavedSearches,
      myMessages,
      allAdminMessages,
      unreadClientMessageCount,
      unreadAdminMessageCount,
      myLegalDocuments,
      allAdminLegalDocuments,
      liveMandatesOnly,
      authRedirectError,
      signIn,
      signInWithRedirect,
      signInWithPassword,
      signUpWithPassword,
      signOut,
      saveProfile,
      uploadProfileAvatar,
      removeProfileAvatar,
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
      submitOffMarketNdaAndPof,
      verifyClientPofAdmin,
      createShowingRequest,
      updateShowingAdmin,
      deleteShowingAdmin,
      uploadClientDocument,
      deleteClientDocument,
      resolveClientDocumentUrl,
      saveSentEmailRecord,
      submitSellerValuation,
      updateSellerValuationAdmin,
      deleteSellerValuationAdmin,
      submitPropertyOffer,
      updateOfferAdmin,
      deleteOfferAdmin,
      createSavedSearch,
      deleteSavedSearch,
      sendPortalMessage,
      markPortalThreadRead,
      dispatchLegalDocumentToClient,
      signClientLegalDocument,
      voidAdminLegalDocument,
      setLiveMandatesOnlyAdmin,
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
