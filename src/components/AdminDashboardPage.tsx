import React, { useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  CloudDownload,
  Download,
  Eye,
  EyeOff,
  FileText,
  Inbox,
  LogOut,
  Mail,
  MessageSquare,
  Monitor,
  Paperclip,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  Search,
  Send,
  Shield,
  Smartphone,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import {
  BUILT_IN_PROPERTY_IDS,
  RECEIPT_DOCUMENT_TYPES,
  RECEIPT_PAYMENT_METHODS,
  RECEIPT_STATUS_OPTIONS,
  formatReceiptMoney,
  useFirebase,
  type AdminListingInput,
  type ClientInquiryRecord,
  type InquiryStatus,
  type ListingVisibility,
  type ReceiptCurrency,
  type ReceiptDocumentType,
  type ReceiptInput,
  type ReceiptPaymentMethod,
  type ReceiptRecord,
  type ReceiptStatus,
} from '../context/FirebaseContext';
import { supabase } from '../supabase';
import {
  FEATURED_PROPERTIES,
  PREMIUM_PROPERTIES,
  PROPERTY_STATUS_OPTIONS,
  VELORAS_IMAGES,
  getPropertyStatusClass,
  isSoldPropertyStatus,
  type PropertyStatus,
  type VelorasProperty,
} from '../data/velorasData';
import { GLOBAL_LUXURY_CATALOG } from '../data/globalLuxuryCatalog';
import { LoginPage } from './LoginPage';
import { ReceiptDocumentModal } from './ReceiptDocumentModal';
import {
  EMAIL_TEMPLATES,
  EmailPreviewModal,
  EmailTemplateCanvas,
  getEmailTemplateMeta,
  type EmailTemplateId,
  type SentEmailSnapshot,
} from './EmailTemplatePreview';
import { ListingMediaManager } from './ListingMediaManager';
import { AdminClientsAndDealRoomTab } from './AdminClientsAndDealRoomTab';
import { AdminInboxTab } from './AdminInboxTab';
import { AdminShowingsAndValuationsTab } from './AdminShowingsAndValuationsTab';
import { AdminLegalDocComposer } from './AdminLegalDocComposer';
import { AdminSimplyRetsImportModal } from './AdminSimplyRetsImportModal';
import type { AttachedLegalDocument } from '../data/legalDocumentTemplates';
import { downloadCsv } from '../utils/csvExport';

interface UnifiedAdminProperty extends VelorasProperty {
  visibility: ListingVisibility;
  featured: boolean;
  source: 'custom' | 'homepage' | 'global';
  isBuiltIn: boolean;
  isHidden: boolean;
  hasFirestoreDoc: boolean;
}

const ADMIN_ITEMS_PER_PAGE = 20;

function isUkAdminProperty(prop: VelorasProperty): boolean {
  const loc = prop.location.toLowerCase();
  return (
    prop.price.trim().startsWith('£') ||
    loc.includes('united kingdom') ||
    loc.includes('london') ||
    loc.includes('surrey') ||
    loc.includes('cotswolds') ||
    loc.includes('edinburgh') ||
    loc.includes('berkshire') ||
    loc.includes('oxfordshire') ||
    loc.includes('somerset') ||
    loc.includes('dorset')
  );
}

interface AdminDashboardPageProps {
  onSelectProperty: (property: VelorasProperty) => void;
  onOpenClientPortal: () => void;
  onBackHome: () => void;
}

type AdminTab =
  | 'listings'
  | 'inquiries'
  | 'inbox'
  | 'showings'
  | 'clients'
  | 'receipts'
  | 'email'
  | 'legal_docs';

function createEmptyReceiptForm(): ReceiptInput {
  return {
    documentType: 'Holding Deposit Receipt',
    status: 'Held in Escrow',
    clientUid: '',
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    propertyId: '',
    propertyTitle: '',
    propertyAddress: '',
    propertyPrice: '',
    currency: 'USD',
    amount: 50000,
    paymentMethod: 'Wire Transfer',
    paymentReference: '',
    escrowAgent: 'Aurelian Private Client Escrow Trust',
    transactionDate: new Date().toISOString().slice(0, 10),
    termsAndNotes:
      'Deposit funds are held in accordance with the executed Private Reservation / Purchase Agreement and applied toward closing upon completion.',
  };
}

const PHOTO_PRESETS = [
  {
    label: 'Malibu Oceanfront Villa',
    url: '/assets/veloras/images/img-014-6493545349.webp',
  },
  {
    label: 'Beverly Hills Estate',
    url: '/assets/veloras/images/img-015-99402e0109.webp',
  },
  {
    label: 'Manhattan Penthouse',
    url: '/assets/veloras/images/img-016-237d8be391.webp',
  },
  {
    label: 'Miami Waterfront Residence',
    url: '/assets/veloras/images/img-017-d77d484d39.webp',
  },
  {
    label: 'Aspen Alpine Lodge',
    url: '/assets/veloras/images/img-018-a9d414cf33.webp',
  },
  {
    label: 'Architectural Pool Pavilion',
    url: '/assets/veloras/images/img-019-943123dd32.webp',
  },
];

const EMPTY_FORM: AdminListingInput = {
  title: '',
  price: '$4,850,000',
  numericPrice: 4850000,
  category: 'For Sale',
  visibility: 'public',
  featured: true,
  beds: '5 Beds',
  baths: '6 Full Baths',
  sqft: '6,200 sq.ft',
  image: PHOTO_PRESETS[0].url,
  gallery: [
    PHOTO_PRESETS[0].url,
    PHOTO_PRESETS[1].url,
    PHOTO_PRESETS[2].url,
    PHOTO_PRESETS[3].url,
    PHOTO_PRESETS[5].url,
  ],
  videos: [],
  floorPlans: [],
  location: 'Beverly Hills, CA',
  description: '',
  mlsNumber: '',
};

export function AdminDashboardPage({
  onSelectProperty,
  onOpenClientPortal,
  onBackHome,
}: AdminDashboardPageProps) {
  const {
    authReady,
    user,
    isAdmin,
    adminCheckDone,
    allAdminListings,
    hiddenCatalogIds,
    allAdminInquiries,
    allAdminReceipts,
    allAdminClients,
    allAdminShowings,
    allAdminValuations,
    allAdminOffers,
    allAdminSentEmails,
    allAdminMessages,
    unreadAdminMessageCount,
    allAdminLegalDocuments,
    liveMandatesOnly,
    signOut,
    createListing,
    importListingsBatch,
    upsertAnyProperty,
    setCatalogPropertyHidden,
    deleteListing,
    updateInquiryAdmin,
    deleteInquiryAdmin,
    createReceipt,
    updateReceipt,
    deleteReceipt,
    saveSentEmailRecord,
    setLiveMandatesOnlyAdmin,
  } = useFirebase();

  const [togglingMandateMode, setTogglingMandateMode] = useState(false);
  const [simplyRetsOpen, setSimplyRetsOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('listings');
  const [inboxTargetClient, setInboxTargetClient] = useState<{
    email: string;
    name: string;
  }>({ email: '', name: '' });
  const [formOpen, setFormOpen] = useState(false);
  const [editingListing, setEditingListing] =
    useState<UnifiedAdminProperty | null>(null);
  const [form, setForm] = useState<AdminListingInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyPropertyId, setBusyPropertyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formCurrency, setFormCurrency] = useState<'$' | '£'>('$');

  // Receipts & Documents state
  const [receiptFormOpen, setReceiptFormOpen] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<ReceiptRecord | null>(null);
  const [receiptForm, setReceiptForm] = useState<ReceiptInput>(() =>
    createEmptyReceiptForm()
  );
  const [savingReceipt, setSavingReceipt] = useState(false);
  const [receiptSearch, setReceiptSearch] = useState('');
  const [previewReceipt, setPreviewReceipt] = useState<ReceiptRecord | null>(null);
  const [confirmDeleteReceiptId, setConfirmDeleteReceiptId] = useState<
    string | null
  >(null);

  // Admin catalog search, filters & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<
    'all' | 'homepage' | 'us' | 'uk' | 'custom'
  >('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Per-inquiry draft state for advisor responses
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<
    Record<string, InquiryStatus>
  >({});
  const [savingInquiryId, setSavingInquiryId] = useState<string | null>(null);

  // Admin-only outbound email composer & template studio state
  const [emailTemplate, setEmailTemplate] =
    useState<EmailTemplateId>('advisory');
  const [emailTo, setEmailTo] = useState('');
  const [emailRecipientName, setEmailRecipientName] = useState('');
  const [emailPropertyTitle, setEmailPropertyTitle] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailIncludeCta, setEmailIncludeCta] = useState(true);
  const [emailCtaLabel, setEmailCtaLabel] = useState('');
  const [emailPreviewViewport, setEmailPreviewViewport] = useState<
    'desktop' | 'mobile'
  >('desktop');
  const [emailStudioMode, setEmailStudioMode] = useState<
    'split' | 'preview' | 'compose'
  >('split');
  const [emailPreSendOpen, setEmailPreSendOpen] = useState(false);
  const [lastSentEmail, setLastSentEmail] = useState<SentEmailSnapshot | null>(
    null
  );
  const [sentEmailHistory, setSentEmailHistory] = useState<SentEmailSnapshot[]>(
    []
  );
  const [viewingSentEmail, setViewingSentEmail] =
    useState<SentEmailSnapshot | null>(null);
  const [emailStudioTab, setEmailStudioTab] = useState<'compose' | 'archive'>(
    'compose'
  );
  const [attachedDocs, setAttachedDocs] = useState<AttachedLegalDocument[]>([]);
  const [selectedLegalDocId, setSelectedLegalDocId] = useState<string | null>(
    null
  );
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Unified master catalog giving admin total control over EVERY property on the site
  const unifiedCatalog = useMemo<UnifiedAdminProperty[]>(() => {
    const dbById = new Map(allAdminListings.map((doc) => [doc.id, doc]));
    const seen = new Set<string>();
    const list: UnifiedAdminProperty[] = [];

    // 1. Custom admin-created listings first
    for (const doc of allAdminListings) {
      if (!BUILT_IN_PROPERTY_IDS.has(doc.id)) {
        seen.add(doc.id);
        list.push({
          ...doc,
          source: 'custom',
          isBuiltIn: false,
          isHidden: doc.visibility === 'draft',
          hasFirestoreDoc: true,
        });
      }
    }

    // 2. Homepage Featured & Recent Added residences
    for (const base of [...FEATURED_PROPERTIES, ...PREMIUM_PROPERTIES]) {
      if (seen.has(base.id)) continue;
      seen.add(base.id);
      const override = dbById.get(base.id);
      const hiddenFlag = hiddenCatalogIds.has(base.id);
      const visibility: ListingVisibility = override
        ? override.visibility
        : hiddenFlag
          ? 'draft'
          : 'public';
      list.push({
        ...(override || base),
        visibility,
        featured: override ? override.featured : true,
        source: 'homepage',
        isBuiltIn: true,
        isHidden: hiddenFlag || visibility === 'draft',
        hasFirestoreDoc: Boolean(override),
      });
    }

    // 3. Global US ($) & UK (£) luxury catalog
    for (const base of GLOBAL_LUXURY_CATALOG) {
      if (seen.has(base.id)) continue;
      seen.add(base.id);
      const override = dbById.get(base.id);
      const hiddenFlag = hiddenCatalogIds.has(base.id);
      const visibility: ListingVisibility = override
        ? override.visibility
        : hiddenFlag
          ? 'draft'
          : 'public';
      list.push({
        ...(override || base),
        visibility,
        featured: override ? override.featured : false,
        source: 'global',
        isBuiltIn: true,
        isHidden: hiddenFlag || visibility === 'draft',
        hasFirestoreDoc: Boolean(override),
      });
    }

    return list;
  }, [allAdminListings, hiddenCatalogIds]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedCatalog.filter((item) => {
      if (sourceFilter === 'homepage' && item.source !== 'homepage') return false;
      if (sourceFilter === 'custom' && item.source !== 'custom') return false;
      if (sourceFilter === 'uk' && !isUkAdminProperty(item)) return false;
      if (sourceFilter === 'us' && isUkAdminProperty(item)) return false;

      if (statusFilter === 'off_market') {
        if (item.visibility !== 'off_market') return false;
      } else if (statusFilter === 'hidden') {
        if (!item.isHidden && item.visibility !== 'draft') return false;
      } else if (statusFilter === 'sold_any') {
        if (!isSoldPropertyStatus(item.category)) return false;
      } else if (statusFilter !== 'all') {
        if (item.category !== statusFilter) return false;
      }

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.price.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.mlsNumber || '').toLowerCase().includes(q)
      );
    });
  }, [unifiedCatalog, searchQuery, sourceFilter, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCatalog.length / ADMIN_ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * ADMIN_ITEMS_PER_PAGE;
    return filteredCatalog.slice(start, start + ADMIN_ITEMS_PER_PAGE);
  }, [filteredCatalog, safePage]);

  function openNewListingForm() {
    setEditingListing(null);
    setForm(EMPTY_FORM);
    setFormCurrency('$');
    setFeedback('');
    setFormOpen(true);
    setActiveTab('listings');
  }

  function openEditListingForm(item: UnifiedAdminProperty) {
    setEditingListing(item);
    const nextForm: AdminListingInput = {
      title: item.title,
      price: item.price,
      numericPrice: item.numericPrice,
      category: item.category,
      visibility: item.visibility,
      featured: item.featured,
      beds: item.beds,
      baths: item.baths,
      sqft: item.sqft,
      image: item.image,
      gallery: item.gallery && item.gallery.length > 0 ? item.gallery : [item.image],
      videos: item.videos ? [...item.videos] : [],
      floorPlans: item.floorPlans ? [...item.floorPlans] : [],
      location: item.location,
      description: item.description,
      mlsNumber: item.mlsNumber || '',
    };
    setForm(nextForm);
    setFormCurrency(item.price.trim().startsWith('£') ? '£' : '$');
    setFeedback('');
    setFormOpen(true);
    setActiveTab('listings');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function formatAdminPrice(
    amount: number,
    category: PropertyStatus,
    currency: '$' | '£'
  ): string {
    return category === 'For Rent'
      ? `${currency}${amount.toLocaleString()}/mo`
      : `${currency}${amount.toLocaleString()}`;
  }

  function handleNumericPriceChange(rawValue: string) {
    const cleaned = Number(rawValue.replace(/[^0-9]/g, '')) || 0;
    const formatted = formatAdminPrice(cleaned, form.category, formCurrency);
    setForm((prev) => ({
      ...prev,
      numericPrice: cleaned,
      price: formatted,
    }));
  }

  function handleCurrencyChange(nextCurrency: '$' | '£') {
    setFormCurrency(nextCurrency);
    setForm((prev) => ({
      ...prev,
      price: formatAdminPrice(prev.numericPrice, prev.category, nextCurrency),
    }));
  }

  function handleCategoryChange(nextCat: PropertyStatus) {
    const formatted = formatAdminPrice(form.numericPrice, nextCat, formCurrency);
    setForm((prev) => ({
      ...prev,
      category: nextCat,
      price: formatted,
    }));
  }

  async function handleSubmitListing(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.location.trim() || !form.description.trim()) {
      setFeedback('Please fill in the title, location, and description.');
      return;
    }
    setSaving(true);
    setFeedback('');
    const cleanGallery = (form.gallery || [])
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    const payload: AdminListingInput = {
      ...form,
      gallery:
        cleanGallery.length > 0
          ? cleanGallery
          : [form.image || VELORAS_IMAGES.propertyGalleryDefaults[0]],
      videos: (form.videos || []).slice(0, 8),
      floorPlans: (form.floorPlans || []).slice(0, 10),
    };

    try {
      if (editingListing) {
        await upsertAnyProperty(editingListing, payload);
        setFeedback(`Updated "${payload.title}" (${payload.category}) live.`);
      } else {
        await createListing(payload);
        setFeedback('New luxury estate published live.');
      }
      setFormOpen(false);
      setEditingListing(null);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to save listing. Check required fields and permissions.';
      setFeedback(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatus(
    item: UnifiedAdminProperty,
    nextCategory: PropertyStatus
  ) {
    setBusyPropertyId(item.id);
    setFeedback('');
    try {
      await upsertAnyProperty(item, { category: nextCategory });
      setFeedback(`"${item.title}" is now marked ${nextCategory}.`);
    } catch {
      setFeedback('Unable to update status. Please try again.');
    } finally {
      setBusyPropertyId(null);
    }
  }

  async function handleQuickVisibility(
    item: UnifiedAdminProperty,
    visibility: ListingVisibility
  ) {
    setBusyPropertyId(item.id);
    setFeedback('');
    try {
      await upsertAnyProperty(item, { visibility });
      setFeedback(
        visibility === 'public'
          ? `"${item.title}" is now Public.`
          : visibility === 'off_market'
            ? `"${item.title}" moved to Off-Market Vault.`
            : `"${item.title}" hidden from public catalog.`
      );
    } catch {
      setFeedback('Unable to update visibility. Please try again.');
    } finally {
      setBusyPropertyId(null);
    }
  }

  async function handleQuickFeatured(item: UnifiedAdminProperty) {
    setBusyPropertyId(item.id);
    setFeedback('');
    try {
      await upsertAnyProperty(item, { featured: !item.featured });
      setFeedback(
        !item.featured
          ? `"${item.title}" marked as Featured.`
          : `"${item.title}" removed from Featured.`
      );
    } catch {
      setFeedback('Unable to toggle featured flag.');
    } finally {
      setBusyPropertyId(null);
    }
  }

  async function handleHideOrDelete(item: UnifiedAdminProperty) {
    setBusyPropertyId(item.id);
    setFeedback('');
    setConfirmDeleteId(null);
    try {
      if (item.isBuiltIn) {
        await setCatalogPropertyHidden(item.id, !item.isHidden);
        setFeedback(
          !item.isHidden
            ? `"${item.title}" hidden from the live website.`
            : `"${item.title}" restored to the live website.`
        );
      } else {
        await deleteListing(item.id);
        setFeedback(`"${item.title}" permanently deleted.`);
      }
    } catch {
      setFeedback('Unable to complete action. Please try again.');
    } finally {
      setBusyPropertyId(null);
    }
  }

  async function handleSaveInquiryReview(
    inquiryId: string,
    existing: (typeof allAdminInquiries)[number]
  ) {
    setSavingInquiryId(inquiryId);
    try {
      const nextStatus = statusDrafts[inquiryId] ?? existing.status;
      const nextNote = noteDrafts[inquiryId] ?? existing.advisorNote;
      await updateInquiryAdmin(inquiryId, nextStatus, nextNote, existing);
    } finally {
      setSavingInquiryId(null);
    }
  }

  function openEmailStudioWithPrefill(prefill: {
    to: string;
    name?: string;
    propertyTitle?: string;
    subject: string;
    message: string;
    template?:
      | 'private_advisory'
      | 'private_viewing'
      | 'off_market_dossier'
      | 'official_receipt';
  }) {
    const mappedTemplate: EmailTemplateId =
      prefill.template === 'private_viewing'
        ? 'viewing'
        : prefill.template === 'off_market_dossier'
          ? 'off_market'
          : prefill.template === 'official_receipt'
            ? 'receipt'
            : 'advisory';
    setEmailTemplate(mappedTemplate);
    setEmailTo(prefill.to);
    setEmailRecipientName(prefill.name || '');
    setEmailPropertyTitle(prefill.propertyTitle || '');
    setEmailSubject(prefill.subject);
    setEmailBody(prefill.message);
    setEmailIncludeCta(true);
    setEmailCtaLabel('');
    setLastSentEmail(null);
    setEmailStatus(null);
    setFormOpen(false);
    setReceiptFormOpen(false);
    setActiveTab('email');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openEmailForInquiry(inq: ClientInquiryRecord) {
    setEmailTemplate(inq.propertyTitle ? 'viewing' : 'advisory');
    setEmailTo(inq.email);
    setEmailRecipientName(inq.fullName);
    setEmailPropertyTitle(inq.propertyTitle || '');
    setEmailSubject(
      inq.propertyTitle
        ? `Private Showing Update: ${inq.propertyTitle}`
        : `Aurelian Private Estates Response: ${inq.service || 'Your Inquiry'}`
    );
    setEmailBody(
      `Thank you for reaching out to Aurelian Private Estates regarding ${
        inq.propertyTitle || inq.service || 'your real estate search'
      }.\n\nWe would be delighted to arrange a private viewing at your earliest convenience. Please reply with two preferred times and our senior advisor will confirm immediately.`
    );
    setEmailIncludeCta(true);
    setEmailCtaLabel('');
    setLastSentEmail(null);
    setEmailStatus(null);
    setActiveTab('email');
  }

  function openNewReceiptForm(prefill?: {
    inquiry?: ClientInquiryRecord;
    property?: UnifiedAdminProperty;
  }) {
    const base = createEmptyReceiptForm();
    if (prefill?.inquiry) {
      base.clientUid = prefill.inquiry.userId;
      base.clientName = prefill.inquiry.fullName;
      base.clientEmail = prefill.inquiry.email;
      base.propertyTitle = prefill.inquiry.propertyTitle || '';
      base.propertyAddress = prefill.inquiry.location || '';
      const matchedProp = prefill.inquiry.propertyTitle
        ? unifiedCatalog.find(
            (p) =>
              p.title.toLowerCase() ===
              prefill.inquiry!.propertyTitle.toLowerCase()
          )
        : undefined;
      if (matchedProp) {
        base.propertyId = matchedProp.id;
        base.propertyAddress = matchedProp.location;
        base.propertyPrice = matchedProp.price;
        base.currency = isUkAdminProperty(matchedProp) ? 'GBP' : 'USD';
      }
    }
    if (prefill?.property) {
      base.propertyId = prefill.property.id;
      base.propertyTitle = prefill.property.title;
      base.propertyAddress = prefill.property.location;
      base.propertyPrice = prefill.property.price;
      base.currency = isUkAdminProperty(prefill.property) ? 'GBP' : 'USD';
      if (prefill.property.category === 'For Rent') {
        base.documentType = 'Lease & Rent Receipt';
        base.amount = prefill.property.numericPrice || 15000;
      } else if (isSoldPropertyStatus(prefill.property.category)) {
        base.documentType = 'Final Closing & Settlement Receipt';
        base.status = 'Paid';
        base.amount = prefill.property.numericPrice || 0;
      }
    }
    setEditingReceipt(null);
    setReceiptForm(base);
    setReceiptFormOpen(true);
    setFormOpen(false);
    setEditingListing(null);
    setActiveTab('receipts');
    setFeedback('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openEditReceiptForm(rcpt: ReceiptRecord) {
    setEditingReceipt(rcpt);
    setReceiptForm({
      documentType: rcpt.documentType,
      status: rcpt.status,
      clientUid: rcpt.clientUid || '',
      clientName: rcpt.clientName,
      clientEmail: rcpt.clientEmail,
      clientPhone: rcpt.clientPhone || '',
      propertyId: rcpt.propertyId || '',
      propertyTitle: rcpt.propertyTitle,
      propertyAddress: rcpt.propertyAddress,
      propertyPrice: rcpt.propertyPrice || '',
      currency: rcpt.currency,
      amount: rcpt.amount,
      paymentMethod: rcpt.paymentMethod,
      paymentReference: rcpt.paymentReference || '',
      escrowAgent: rcpt.escrowAgent || '',
      transactionDate: rcpt.transactionDate,
      termsAndNotes: rcpt.termsAndNotes || '',
    });
    setReceiptFormOpen(true);
    setActiveTab('receipts');
    setFeedback('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectPropertyForReceipt(propertyId: string) {
    if (!propertyId) {
      setReceiptForm((prev) => ({ ...prev, propertyId: '' }));
      return;
    }
    const found = unifiedCatalog.find((p) => p.id === propertyId);
    if (!found) return;
    setReceiptForm((prev) => ({
      ...prev,
      propertyId: found.id,
      propertyTitle: found.title,
      propertyAddress: found.location,
      propertyPrice: found.price,
      currency: isUkAdminProperty(found) ? 'GBP' : 'USD',
    }));
  }

  async function handleSubmitReceipt(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      !receiptForm.clientName.trim() ||
      !receiptForm.clientEmail.trim() ||
      !receiptForm.propertyTitle.trim() ||
      !receiptForm.propertyAddress.trim()
    ) {
      setFeedback(
        'Please complete the client name, client email, property title, and address.'
      );
      return;
    }
    setSavingReceipt(true);
    setFeedback('');
    try {
      if (editingReceipt) {
        await updateReceipt(editingReceipt.id, receiptForm, editingReceipt);
        setFeedback(`Updated receipt ${editingReceipt.receiptNumber}.`);
      } else {
        const created = await createReceipt(receiptForm);
        setFeedback(
          `Issued official receipt ${created.receiptNumber} for ${created.clientName}.`
        );
        setPreviewReceipt(created);
      }
      setReceiptFormOpen(false);
      setEditingReceipt(null);
    } catch {
      setFeedback(
        'Unable to save receipt. Please verify all fields and try again.'
      );
    } finally {
      setSavingReceipt(false);
    }
  }

  function openEmailForReceipt(rcpt: ReceiptRecord) {
    const formattedAmount = formatReceiptMoney(rcpt.amount, rcpt.currency);
    setEmailTemplate('receipt');
    setEmailTo(rcpt.clientEmail);
    setEmailRecipientName(rcpt.clientName);
    setEmailPropertyTitle(rcpt.propertyTitle);
    setEmailSubject(
      `Official ${rcpt.documentType} (${rcpt.receiptNumber}) — ${rcpt.propertyTitle}`
    );
    setEmailBody(
      `Please find below the official record for your ${rcpt.documentType} issued by Aurelian Private Estates Advisory.\n\n` +
        `Receipt Number: ${rcpt.receiptNumber}\n` +
        `Document Type: ${rcpt.documentType}\n` +
        `Status: ${rcpt.status}\n` +
        `Property: ${rcpt.propertyTitle} (${rcpt.propertyAddress})\n` +
        `Amount: ${formattedAmount} (${rcpt.currency})\n` +
        `Payment Method: ${rcpt.paymentMethod}\n` +
        (rcpt.paymentReference
          ? `Reference #: ${rcpt.paymentReference}\n`
          : '') +
        (rcpt.escrowAgent ? `Escrow / Trust: ${rcpt.escrowAgent}\n` : '') +
        `Date: ${rcpt.transactionDate}\n\n` +
        `You may view and download your printable PDF copy at any time by signing into your Aurelian Client Portal and opening the Receipts & Documents tab.`
    );
    setEmailIncludeCta(true);
    setEmailCtaLabel('View Official Receipt in Portal');
    setLastSentEmail(null);
    setEmailStatus(null);
    setActiveTab('email');
  }

  const filteredReceipts = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    if (!q) return allAdminReceipts;
    return allAdminReceipts.filter(
      (r) =>
        r.receiptNumber.toLowerCase().includes(q) ||
        r.clientName.toLowerCase().includes(q) ||
        r.clientEmail.toLowerCase().includes(q) ||
        r.propertyTitle.toLowerCase().includes(q) ||
        r.documentType.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [allAdminReceipts, receiptSearch]);

  function applyEmailTemplate(templateId: EmailTemplateId, fillSampleCopy: boolean) {
    const meta = getEmailTemplateMeta(templateId);
    setEmailTemplate(templateId);
    setEmailCtaLabel('');
    if (fillSampleCopy) {
      setEmailSubject(meta.sampleSubject);
      setEmailBody(meta.sampleBody);
    }
  }

  function handleUseLegalEmailCopy(doc: AttachedLegalDocument) {
    setEmailTemplate('legal_package');
    if (doc.principalName && !emailRecipientName.trim()) {
      setEmailRecipientName(doc.principalName);
    }
    if (doc.principalEmail && !emailTo.trim()) {
      setEmailTo(doc.principalEmail);
    }
    if (doc.propertyReference && !emailPropertyTitle.trim()) {
      setEmailPropertyTitle(doc.propertyReference);
    }
    const docList =
      attachedDocs.length > 1
        ? attachedDocs
            .map((d, i) => `${i + 1}. ${d.title} (Ref: ${d.docNumber})`)
            .join('\n')
        : `1. ${doc.title} (Ref: ${doc.docNumber})`;
    setEmailSubject(
      attachedDocs.length > 1
        ? `For Review & Execution: ${doc.title} & ${attachedDocs.length - 1} Additional Legal Document${
            attachedDocs.length - 1 > 1 ? 's' : ''
          }`
        : `For Review & Execution: ${doc.title} (${doc.docNumber})`
    );
    setEmailBody(
      `Please find enclosed the following prepared legal document${
        attachedDocs.length > 1 ? 's' : ''
      } for your review and execution${
        doc.propertyReference ? ` regarding ${doc.propertyReference}` : ''
      }:\n\n${docList}\n\nEach attached instrument is formatted on official Aurelian Private Estates letterhead and ready to print, save as PDF, sign${
        doc.includeNotaryBlock ? ', and notarize' : ''
      }. Kindly verify all names, dates, and property details with your counsel and reply directly to this email with your executed copy.\n\nShould any clause require modification prior to signing, let me know and I will reissue an updated draft immediately.`
    );
    setEmailStudioTab('compose');
    setActiveTab('email');
  }

  function validateEmailDraft(): string | null {
    const trimmedTo = emailTo.trim();
    if (!trimmedTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedTo)) {
      return 'Please enter a valid recipient email address.';
    }
    if (!emailSubject.trim()) {
      return 'Please enter an email subject before previewing or sending.';
    }
    if (!emailBody.trim()) {
      return 'Please enter your message before previewing or sending.';
    }
    return null;
  }

  async function dispatchAdminEmail() {
    if (!user) return;
    const validationError = validateEmailDraft();
    if (validationError) {
      setEmailStatus({ type: 'error', text: validationError });
      setEmailPreSendOpen(false);
      return;
    }

    setSendingEmail(true);
    setEmailStatus(null);
    const meta = getEmailTemplateMeta(emailTemplate);
    const resolvedCtaLabel = emailIncludeCta
      ? emailCtaLabel.trim() || meta.defaultCtaLabel
      : '';
    const docsSnapshot = attachedDocs.map((d) => ({ ...d }));
    const payload = {
      template: emailTemplate,
      to: emailTo.trim(),
      recipientName: emailRecipientName.trim(),
      propertyTitle: emailPropertyTitle.trim(),
      subject: emailSubject.trim(),
      message: emailBody.trim(),
      includeCta: emailIncludeCta,
      ctaLabel: resolvedCtaLabel,
      attachedDocuments: docsSnapshot,
    };

    const recordDelivered = (resultId?: string, sentAt?: string) => {
      const snapshot: SentEmailSnapshot = {
        id: resultId || `vlr-${Date.now()}`,
        to: payload.to,
        recipientName: payload.recipientName,
        propertyTitle: payload.propertyTitle,
        subject: payload.subject,
        message: payload.message,
        template: emailTemplate,
        includeCta: emailIncludeCta,
        ctaLabel: resolvedCtaLabel,
        senderEmail: user.email || '',
        sentAt: sentAt || new Date().toISOString(),
        attachedDocuments: docsSnapshot,
      };
      setLastSentEmail(snapshot);
      setSentEmailHistory((prev) => [snapshot, ...prev].slice(0, 12));
      const archivedMessage =
        docsSnapshot.length > 0
          ? `${payload.message}\n\n[Enclosed Legal Documents: ${docsSnapshot
              .map((d) => `${d.title} (${d.docNumber})`)
              .join(', ')}]`
          : payload.message;
      void saveSentEmailRecord({
        recipientEmail: payload.to,
        recipientName: payload.recipientName,
        propertyTitle: payload.propertyTitle,
        subject: payload.subject,
        message: archivedMessage,
        template: emailTemplate,
        includeCta: emailIncludeCta,
        ctaLabel: resolvedCtaLabel,
      });
      setEmailPreSendOpen(false);
      setViewingSentEmail(snapshot);
      setEmailStatus({
        type: 'success',
        text:
          docsSnapshot.length > 0
            ? `Branded email and ${docsSnapshot.length} attached legal document${
                docsSnapshot.length > 1 ? 's' : ''
              } delivered to ${payload.to}.`
            : `Branded email delivered to ${payload.to}.`,
      });
      setEmailSubject('');
      setEmailBody('');
      setAttachedDocs([]);
    };

    try {
      // 1. Prefer Supabase Edge Function `send-email` when deployed
      if (supabase) {
        const { data: fnData, error: fnError } = await supabase.functions.invoke<{
          sent?: boolean;
          id?: string;
          to?: string;
          sentAt?: string;
          error?: string;
        }>('send-email', { body: payload });

        if (!fnError && fnData?.sent) {
          recordDelivered(fnData.id, fnData.sentAt);
          return;
        }
        if (fnData?.error) {
          setEmailPreSendOpen(false);
          setEmailStatus({ type: 'error', text: fnData.error });
          return;
        }
      }

      // 2. Fallback to Vercel / Express `/api/admin/send-email` route
      const idToken = await user.getIdToken();
      const response = await fetch('/api/admin/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        sent?: boolean;
        id?: string;
        to?: string;
        sentAt?: string;
        error?: string;
      };
      if (!response.ok || !data.sent) {
        setEmailPreSendOpen(false);
        setEmailStatus({
          type: 'error',
          text: data.error || 'Unable to send email. Please check settings.',
        });
        return;
      }
      recordDelivered(data.id, data.sentAt);
    } catch {
      setEmailPreSendOpen(false);
      setEmailStatus({
        type: 'error',
        text: 'Network error while attempting to send email.',
      });
    } finally {
      setSendingEmail(false);
    }
  }

  async function handleSendAdminEmail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await dispatchAdminEmail();
  }

  if (!authReady || !adminCheckDone) {
    return (
      <section className="veloras-portal-section section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="veloras-portal-gate-card">
            <p className="section-label">Aurelian Admin Studio</p>
            <h1 className="section-title">Verifying brokerage credentials...</h1>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <LoginPage
        mode="admin"
        onBackHome={onBackHome}
      />
    );
  }

  if (!isAdmin) {
    return (
      <section className="veloras-portal-section section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="veloras-portal-gate-card">
            <p className="section-label">Restricted Access</p>
            <h1 className="section-title">Brokerage Admin Account Required</h1>
            <p className="section-subtitle veloras-portal-subtitle">
              Your account ({user.email}) is registered as a Private Client. You
              can manage saved estates, off-market listings, and tour requests
              inside your Client Portal.
            </p>
            <div className="veloras-portal-header-actions" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className="veloras-portal-primary-btn"
                onClick={onOpenClientPortal}
              >
                Open Private Client Portal
              </button>
              <button
                type="button"
                className="veloras-portal-outline-btn"
                onClick={() => void signOut()}
              >
                Switch Account
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const soldOutCount = unifiedCatalog.filter((l) =>
    isSoldPropertyStatus(l.category)
  ).length;
  const privateOrHiddenCount = unifiedCatalog.filter(
    (l) => l.visibility !== 'public' || l.isHidden
  ).length;
  const openInquiryCount = allAdminInquiries.filter(
    (i) => i.status !== 'closed'
  ).length;

  return (
    <section className="veloras-portal-section section-padding">
      <div className="w-layout-blockcontainer container w-container">
        <div className="veloras-portal-header">
          <div>
            <p className="section-label">
              <Shield size={14} style={{ display: 'inline', marginRight: 6 }} />
              Brokerage Admin Studio
            </p>
            <h1 className="veloras-portal-heading">
              Total Portfolio &amp; Status Control
            </h1>
            <p className="veloras-portal-email">
              Signed in as Admin · {user.email}
            </p>
          </div>

          <div className="veloras-portal-header-actions">
            <button
              type="button"
              className="veloras-portal-primary-btn"
              onClick={openNewListingForm}
            >
              <Plus size={16} />
              <span>List New Property</span>
            </button>
            <button
              type="button"
              className="veloras-portal-outline-btn"
              onClick={() => {
                setFormOpen(false);
                setEditingListing(null);
                setActiveTab('listings');
                setSimplyRetsOpen(true);
              }}
            >
              <CloudDownload size={16} />
              <span>Import MLS (Free)</span>
            </button>
            <button
              type="button"
              className="veloras-portal-outline-btn"
              onClick={() => openNewReceiptForm()}
            >
              <FileText size={16} />
              <span>Issue Receipt</span>
            </button>
            <button
              type="button"
              className="veloras-portal-outline-btn"
              onClick={() => {
                setFormOpen(false);
                setEditingListing(null);
                setActiveTab('email');
              }}
            >
              <Mail size={16} />
              <span>Email Studio</span>
            </button>
            <button
              type="button"
              className="veloras-portal-outline-btn"
              onClick={onOpenClientPortal}
            >
              Client View
            </button>
            <button
              type="button"
              className="veloras-portal-outline-btn"
              onClick={() => void signOut()}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="veloras-kpi-grid">
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Total Portfolio</span>
            <strong className="veloras-kpi-value">
              {unifiedCatalog.length}
            </strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Sold Out / Sold</span>
            <strong className="veloras-kpi-value">{soldOutCount}</strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Off-Market &amp; Hidden</span>
            <strong className="veloras-kpi-value">
              {privateOrHiddenCount}
            </strong>
          </div>
          <div className="veloras-kpi-card">
            <span className="veloras-kpi-label">Offers &amp; Inquiries</span>
            <strong className="veloras-kpi-value">
              {allAdminOffers.length + openInquiryCount}
            </strong>
          </div>
        </div>

        <div className="veloras-mandate-mode-bar">
          <div className="veloras-mandate-mode-copy">
            <strong>
              Public Portfolio Mode:{' '}
              {liveMandatesOnly
                ? 'Live Mandates Only (Demo Catalog Hidden)'
                : 'Full Global Showcase (Demo + Live Mandates)'}
            </strong>
            <p>
              {liveMandatesOnly
                ? `Showing only your ${allAdminListings.filter((l) => l.visibility === 'public').length} real Admin-published public listings across the homepage, Buy/Rent pages, and Global Search.`
                : 'Currently displaying curated showcase estates alongside your real Admin-published listings. Switch to Live Mandates Only whenever you are ready to show exclusively your own real inventory.'}
            </p>
          </div>
          <div className="veloras-mandate-mode-actions">
            <button
              type="button"
              disabled={togglingMandateMode}
              className={`veloras-mandate-pill${!liveMandatesOnly ? ' is-active' : ''}`}
              onClick={async () => {
                if (!liveMandatesOnly) return;
                setTogglingMandateMode(true);
                try {
                  await setLiveMandatesOnlyAdmin(false);
                  setFeedback('Switched public storefront to Full Global Showcase mode.');
                } finally {
                  setTogglingMandateMode(false);
                }
              }}
            >
              Demo + Live
            </button>
            <button
              type="button"
              disabled={togglingMandateMode}
              className={`veloras-mandate-pill${liveMandatesOnly ? ' is-active' : ''}`}
              onClick={async () => {
                if (liveMandatesOnly) return;
                setTogglingMandateMode(true);
                try {
                  await setLiveMandatesOnlyAdmin(true);
                  setFeedback(
                    'Switched public storefront to Live Mandates Only. Built-in demo listings are now hidden from clients.'
                  );
                } finally {
                  setTogglingMandateMode(false);
                }
              }}
            >
              Live Mandates Only
            </button>
          </div>
        </div>

        {feedback && <div className="veloras-admin-banner">{feedback}</div>}

        {formOpen && (
          <form
            className="veloras-portal-form-card veloras-admin-editor"
            onSubmit={handleSubmitListing}
          >
            <div className="veloras-admin-editor-header">
              <h2 className="veloras-form-heading">
                {editingListing
                  ? `Edit Listing — ${editingListing.title}`
                  : 'Publish New Luxury Property'}
              </h2>
              <button
                type="button"
                className="veloras-portal-outline-btn sm"
                onClick={() => {
                  setFormOpen(false);
                  setEditingListing(null);
                }}
              >
                Cancel
              </button>
            </div>

            <div className="veloras-admin-form-grid">
              <div className="single-field-wrapper">
                <label htmlFor="adm-title">Property Title *</label>
                <input
                  id="adm-title"
                  type="text"
                  className="form-field w-input"
                  required
                  maxLength={180}
                  placeholder="Oceanfront Glass Villa, Malibu"
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-location">Location / City *</label>
                <input
                  id="adm-location"
                  type="text"
                  className="form-field w-input"
                  required
                  maxLength={160}
                  placeholder="Malibu, CA"
                  value={form.location}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, location: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-currency">Currency</label>
                <select
                  id="adm-currency"
                  className="form-field w-select"
                  value={formCurrency}
                  onChange={(e) =>
                    handleCurrencyChange(e.target.value === '£' ? '£' : '$')
                  }
                >
                  <option value="$">USD ($) — United States</option>
                  <option value="£">GBP (£) — United Kingdom</option>
                </select>
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-price">
                  Offering Price ({formCurrency === '£' ? 'GBP £' : 'USD $'}) *
                </label>
                <input
                  id="adm-price"
                  type="number"
                  min={0}
                  max={1000000000}
                  className="form-field w-input"
                  required
                  value={form.numericPrice}
                  onChange={(e) => handleNumericPriceChange(e.target.value)}
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-category">Property Status</label>
                <select
                  id="adm-category"
                  className="form-field w-select"
                  value={form.category}
                  onChange={(e) =>
                    handleCategoryChange(e.target.value as PropertyStatus)
                  }
                >
                  {PROPERTY_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-visibility">Visibility</label>
                <select
                  id="adm-visibility"
                  className="form-field w-select"
                  value={form.visibility}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      visibility: e.target.value as ListingVisibility,
                    }))
                  }
                >
                  <option value="public">Public (Visible to Everyone)</option>
                  <option value="off_market">
                    Off-Market (Signed-In Private Clients Only)
                  </option>
                  <option value="draft">Hidden / Draft (Admin Only)</option>
                </select>
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-mls">MLS / Reference #</label>
                <input
                  id="adm-mls"
                  type="text"
                  className="form-field w-input"
                  maxLength={40}
                  placeholder="VLR-2026-01"
                  value={form.mlsNumber || ''}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, mlsNumber: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-beds">Bedrooms</label>
                <input
                  id="adm-beds"
                  type="text"
                  className="form-field w-input"
                  maxLength={40}
                  value={form.beds}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, beds: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-baths">Bathrooms</label>
                <input
                  id="adm-baths"
                  type="text"
                  className="form-field w-input"
                  maxLength={40}
                  value={form.baths}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, baths: e.target.value }))
                  }
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="adm-sqft">Living Area</label>
                <input
                  id="adm-sqft"
                  type="text"
                  className="form-field w-input"
                  maxLength={40}
                  value={form.sqft}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, sqft: e.target.value }))
                  }
                />
              </div>
            </div>

            <ListingMediaManager
              coverImage={form.image}
              gallery={form.gallery}
              videos={form.videos || []}
              floorPlans={form.floorPlans || []}
              photoPresets={PHOTO_PRESETS}
              onChangeCover={(nextUrl) =>
                setForm((p) => ({ ...p, image: nextUrl }))
              }
              onChangeGallery={(nextGallery) =>
                setForm((p) => ({ ...p, gallery: nextGallery }))
              }
              onChangeVideos={(nextVideos) =>
                setForm((p) => ({ ...p, videos: nextVideos }))
              }
              onChangeFloorPlans={(nextPlans) =>
                setForm((p) => ({ ...p, floorPlans: nextPlans }))
              }
            />

            <div className="single-field-wrapper" style={{ marginTop: 16 }}>
              <label htmlFor="adm-desc">Editorial Property Description *</label>
              <textarea
                id="adm-desc"
                className="form-field message w-input"
                required
                maxLength={2000}
                placeholder="Describe architectural pedigree, views, private amenities, and neighborhood highlights..."
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>

            <label className="veloras-checkbox-row">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) =>
                  setForm((p) => ({ ...p, featured: e.target.checked }))
                }
              />
              <span>Feature prominently across Aurelian Buy / Rent / Sell pages</span>
            </label>

            <div className="veloras-form-footer-row">
              <button
                type="submit"
                className="veloras-portal-primary-btn"
                disabled={saving}
              >
                {saving
                  ? 'Publishing...'
                  : editingListing
                    ? 'Save Listing Changes'
                    : 'Publish Luxury Property'}
              </button>
            </div>
          </form>
        )}

        <div className="veloras-portal-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'listings'}
            className={`veloras-portal-tab${
              activeTab === 'listings' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('listings')}
          >
            <Building2 size={16} />
            <span>All Properties ({unifiedCatalog.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'inquiries'}
            className={`veloras-portal-tab${
              activeTab === 'inquiries' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('inquiries')}
          >
            <Inbox size={16} />
            <span>Inquiries ({allAdminInquiries.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'inbox'}
            className={`veloras-portal-tab${
              activeTab === 'inbox' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('inbox')}
          >
            <MessageSquare size={16} />
            <span>
              Client Inbox
              {unreadAdminMessageCount > 0
                ? ` (${unreadAdminMessageCount} new)`
                : allAdminMessages.length > 0
                  ? ` (${allAdminMessages.length})`
                  : ''}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'showings'}
            className={`veloras-portal-tab${
              activeTab === 'showings' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('showings')}
          >
            <CalendarClock size={16} />
            <span>
              Deals, Offers &amp; Showings (
              {allAdminOffers.length +
                allAdminShowings.length +
                allAdminValuations.length}
              )
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'clients'}
            className={`veloras-portal-tab${
              activeTab === 'clients' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('clients')}
          >
            <Users size={16} />
            <span>Clients &amp; Deal Room ({allAdminClients.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'receipts'}
            className={`veloras-portal-tab${
              activeTab === 'receipts' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('receipts')}
          >
            <FileText size={16} />
            <span>Receipts ({allAdminReceipts.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'email'}
            className={`veloras-portal-tab${
              activeTab === 'email' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('email')}
          >
            <Mail size={16} />
            <span>Email Studio</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'legal_docs'}
            className={`veloras-portal-tab${
              activeTab === 'legal_docs' ? ' is-active' : ''
            }`}
            onClick={() => setActiveTab('legal_docs')}
          >
            <Scale size={16} />
            <span>
              POA &amp; Legal Docs
              {attachedDocs.length + allAdminLegalDocuments.length > 0
                ? ` (${attachedDocs.length + allAdminLegalDocuments.length})`
                : ''}
            </span>
          </button>
        </div>

        {activeTab === 'inbox' && (
          <div className="veloras-portal-panel">
            <AdminInboxTab
              initialClientEmail={inboxTargetClient.email}
              initialClientName={inboxTargetClient.name}
              onDraftLegalDocForClient={(client) => {
                setEmailTo(client.email);
                setEmailRecipientName(client.name);
                setActiveTab('legal_docs');
              }}
              onComposeEmailForClient={(client) => {
                openEmailStudioWithPrefill({
                  to: client.email,
                  name: client.name,
                  subject: `Private Advisory Follow-Up — Aurelian Private Estates`,
                  message: `Hello ${client.name},\n\nFollowing up on our private portal conversation with additional details for your review.\n\nWarm regards,\nAurelian Private Advisory`,
                  template: 'private_advisory',
                });
              }}
            />
          </div>
        )}

        {activeTab === 'showings' && (
          <div className="veloras-portal-panel">
            <AdminShowingsAndValuationsTab
              onComposeEmail={(prefill) => openEmailStudioWithPrefill(prefill)}
            />
          </div>
        )}

        {activeTab === 'clients' && (
          <div className="veloras-portal-panel">
            <AdminClientsAndDealRoomTab
              onComposeEmail={(prefill) => openEmailStudioWithPrefill(prefill)}
              onMessageClientInbox={(client) => {
                setInboxTargetClient(client);
                setActiveTab('inbox');
              }}
            />
          </div>
        )}

        {activeTab === 'listings' && (
          <div className="veloras-portal-panel">
            <div className="veloras-admin-toolbar">
              <div className="veloras-admin-search-wrap">
                <Search size={16} className="veloras-admin-search-icon" />
                <input
                  type="text"
                  className="veloras-admin-search-input"
                  placeholder="Search any property by name, city, price, or MLS#..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="veloras-admin-filter-group">
                <select
                  aria-label="Filter by catalog source"
                  className="veloras-admin-mini-select"
                  value={sourceFilter}
                  onChange={(e) => {
                    setSourceFilter(
                      e.target.value as
                        | 'all'
                        | 'homepage'
                        | 'us'
                        | 'uk'
                        | 'custom'
                    );
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">All Markets &amp; Sources</option>
                  <option value="homepage">Homepage Showcase</option>
                  <option value="us">United States · $</option>
                  <option value="uk">United Kingdom · £</option>
                  <option value="custom">Custom Created</option>
                </select>

                <select
                  aria-label="Filter by property status"
                  className="veloras-admin-mini-select"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">All Statuses</option>
                  <option value="sold_any">Sold Out / Sold</option>
                  {PROPERTY_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="off_market">Off-Market Vault</option>
                  <option value="hidden">Hidden / Draft</option>
                </select>
              </div>
            </div>

            <div className="veloras-admin-results-meta">
              <span>
                Showing{' '}
                <strong>
                  {filteredCatalog.length === 0
                    ? 0
                    : (safePage - 1) * ADMIN_ITEMS_PER_PAGE + 1}
                  –
                  {Math.min(
                    safePage * ADMIN_ITEMS_PER_PAGE,
                    filteredCatalog.length
                  )}
                </strong>{' '}
                of <strong>{filteredCatalog.length}</strong> properties · Edit
                status, mark Sold Out, change price/photos, or hide any estate
                instantly.
              </span>
            </div>

            {pageItems.length === 0 ? (
              <div className="veloras-portal-empty">
                <h3>No matching properties found</h3>
                <p>
                  Adjust your search or status filters, or click &ldquo;List New
                  Property&rdquo; to publish a new residence.
                </p>
              </div>
            ) : (
              <div className="veloras-admin-list">
                {pageItems.map((item) => {
                  const isBusy = busyPropertyId === item.id;
                  const isSold = isSoldPropertyStatus(item.category);
                  const statusClass = getPropertyStatusClass(item.category);
                  return (
                    <div
                      key={item.id}
                      className={`veloras-admin-listing-row${item.isHidden ? ' is-hidden-row' : ''}`}
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="veloras-admin-row-thumb"
                      />
                      <div className="veloras-admin-row-info">
                        <div className="veloras-admin-row-badges">
                          <span
                            className={`veloras-vis-badge vis-${item.visibility}`}
                          >
                            {item.visibility === 'off_market'
                              ? 'Off-Market'
                              : item.visibility === 'draft' || item.isHidden
                                ? 'Hidden'
                                : 'Public'}
                          </span>
                          <span
                            className={`veloras-cat-badge${statusClass ? ` ${statusClass}` : ''}`}
                          >
                            {item.category}
                          </span>
                          {item.source === 'homepage' && (
                            <span className="veloras-source-badge">
                              Homepage
                            </span>
                          )}
                          {item.source === 'custom' && (
                            <span className="veloras-source-badge is-custom">
                              Custom
                            </span>
                          )}
                          {item.featured && (
                            <span className="veloras-featured-badge">
                              <Star size={12} fill="currentColor" /> Featured
                            </span>
                          )}
                        </div>
                        <h3 className="veloras-admin-row-title">{item.title}</h3>
                        <p className="veloras-admin-row-meta">
                          <strong>{item.price}</strong> · {item.location} ·{' '}
                          {item.beds} · {item.baths} · {item.sqft}
                        </p>
                      </div>

                      <div className="veloras-admin-row-actions">
                        <select
                          aria-label={`Status for ${item.title}`}
                          className="veloras-admin-mini-select"
                          disabled={isBusy}
                          value={item.category}
                          onChange={(e) =>
                            void handleQuickStatus(
                              item,
                              e.target.value as PropertyStatus
                            )
                          }
                        >
                          {PROPERTY_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={isBusy}
                          className={`veloras-admin-sold-toggle${isSold ? ' is-sold' : ''}`}
                          onClick={() =>
                            void handleQuickStatus(
                              item,
                              isSold ? 'For Sale' : 'Sold Out'
                            )
                          }
                        >
                          {isSold ? 'Re-open' : 'Sold Out'}
                        </button>

                        <select
                          aria-label={`Visibility for ${item.title}`}
                          className="veloras-admin-mini-select"
                          disabled={isBusy}
                          value={item.visibility}
                          onChange={(e) =>
                            void handleQuickVisibility(
                              item,
                              e.target.value as ListingVisibility
                            )
                          }
                        >
                          <option value="public">Public</option>
                          <option value="off_market">Off-Market</option>
                          <option value="draft">Hidden / Draft</option>
                        </select>

                        <button
                          type="button"
                          disabled={isBusy}
                          title={
                            item.featured
                              ? 'Remove from Featured'
                              : 'Mark as Featured'
                          }
                          aria-label={
                            item.featured
                              ? `Remove ${item.title} from Featured`
                              : `Mark ${item.title} as Featured`
                          }
                          className={`veloras-portal-outline-btn sm${item.featured ? ' is-star-active' : ''}`}
                          onClick={() => void handleQuickFeatured(item)}
                        >
                          <Star
                            size={14}
                            fill={item.featured ? 'currentColor' : 'none'}
                          />
                        </button>

                        <button
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          onClick={() => onSelectProperty(item)}
                        >
                          <Eye size={14} />
                          <span>View</span>
                        </button>

                        <button
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          onClick={() => openEditListingForm(item)}
                        >
                          <Pencil size={14} />
                          <span>Edit &amp; Media</span>
                        </button>

                        {item.isBuiltIn ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            title={
                              item.isHidden
                                ? 'Restore to live site'
                                : 'Hide from live site'
                            }
                            className={
                              item.isHidden
                                ? 'veloras-portal-outline-btn sm'
                                : 'veloras-portal-danger-btn sm'
                            }
                            onClick={() => void handleHideOrDelete(item)}
                          >
                            {item.isHidden ? (
                              <>
                                <RotateCcw size={14} />
                                <span>Restore</span>
                              </>
                            ) : (
                              <>
                                <EyeOff size={14} />
                                <span>Hide</span>
                              </>
                            )}
                          </button>
                        ) : confirmDeleteId === item.id ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            className="veloras-portal-danger-btn sm"
                            onClick={() => void handleHideOrDelete(item)}
                          >
                            Confirm Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label={`Delete ${item.title}`}
                            className="veloras-portal-danger-btn sm"
                            onClick={() => setConfirmDeleteId(item.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="veloras-admin-pagination">
                <button
                  type="button"
                  className="veloras-portal-outline-btn sm"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="veloras-admin-page-count">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  className="veloras-portal-outline-btn sm"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'inquiries' && (
          <div className="veloras-portal-panel">
            {allAdminInquiries.length === 0 ? (
              <div className="veloras-portal-empty">
                <h3>No client inquiries yet</h3>
                <p>
                  Tour requests, financing inquiries, and private consultations
                  submitted by signed-in clients will appear here in real time.
                </p>
              </div>
            ) : (
              <>
                <div
                  className="veloras-admin-toolbar"
                  style={{ justifyContent: 'flex-end', marginBottom: 14 }}
                >
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() =>
                      downloadCsv(
                        'aurelian-inquiries',
                        [
                          'ID',
                          'Client Name',
                          'Email',
                          'Property / Service',
                          'Budget',
                          'Location',
                          'Status',
                          'Message',
                          'Advisor Note',
                          'Submitted At',
                        ],
                        allAdminInquiries.map((inq) => [
                          inq.id,
                          inq.fullName,
                          inq.email,
                          inq.propertyTitle || inq.service,
                          inq.budget,
                          inq.location,
                          inq.status,
                          inq.message,
                          inq.advisorNote,
                          inq.createdAt ? inq.createdAt.toDate().toISOString() : '',
                        ])
                      )
                    }
                  >
                    <Download size={14} />
                    <span>Export Inquiries CSV</span>
                  </button>
                </div>
                <div className="veloras-inquiry-list">
                {allAdminInquiries.map((inq) => (
                  <div key={inq.id} className="veloras-inquiry-card">
                    <div className="veloras-inquiry-top">
                      <div>
                        <span
                          className={`veloras-status-badge status-${inq.status}`}
                        >
                          {inq.status.replace('_', ' ')}
                        </span>
                        <h3 className="veloras-inquiry-title">
                          {inq.fullName} —{' '}
                          {inq.propertyTitle || inq.service || 'Private Inquiry'}
                        </h3>
                        <p className="veloras-inquiry-meta">
                          {inq.email}
                          {inq.budget ? ` · ${inq.budget}` : ''}
                          {inq.location ? ` · ${inq.location}` : ''}
                        </p>
                      </div>
                      <div className="veloras-admin-row-actions">
                        <button
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          onClick={() => {
                            setInboxTargetClient({
                              email: inq.email,
                              name: inq.fullName,
                            });
                            setActiveTab('inbox');
                          }}
                        >
                          <MessageSquare size={14} />
                          <span>Message Inbox</span>
                        </button>
                        <button
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          onClick={() => openNewReceiptForm({ inquiry: inq })}
                        >
                          <FileText size={14} />
                          <span>Issue Receipt</span>
                        </button>
                        <button
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          onClick={() => openEmailForInquiry(inq)}
                        >
                          <Mail size={14} />
                          <span>Email Client</span>
                        </button>
                        <button
                          type="button"
                          className="veloras-portal-danger-btn sm"
                          onClick={() => void deleteInquiryAdmin(inq.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="veloras-inquiry-message">{inq.message}</p>

                    <div className="veloras-admin-inquiry-controls">
                      <select
                        className="form-field w-select"
                        style={{ maxWidth: 220 }}
                        value={statusDrafts[inq.id] ?? inq.status}
                        onChange={(e) =>
                          setStatusDrafts((p) => ({
                            ...p,
                            [inq.id]: e.target.value as InquiryStatus,
                          }))
                        }
                      >
                        <option value="new">New Request</option>
                        <option value="in_review">Advisor Reviewing</option>
                        <option value="scheduled">Tour Scheduled</option>
                        <option value="closed">Completed</option>
                      </select>

                      <input
                        type="text"
                        className="form-field w-input"
                        maxLength={1000}
                        placeholder="Add private advisor response visible to client..."
                        value={noteDrafts[inq.id] ?? inq.advisorNote}
                        onChange={(e) =>
                          setNoteDrafts((p) => ({
                            ...p,
                            [inq.id]: e.target.value,
                          }))
                        }
                      />

                      <button
                        type="button"
                        className="veloras-portal-primary-btn sm"
                        disabled={savingInquiryId === inq.id}
                        onClick={() => void handleSaveInquiryReview(inq.id, inq)}
                      >
                        {savingInquiryId === inq.id ? 'Saving...' : 'Update'}
                      </button>
                    </div>
                  </div>
                ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'receipts' && (
          <div className="veloras-portal-panel">
            <div className="veloras-admin-toolbar">
              <div className="veloras-admin-search-wrap">
                <Search size={16} className="veloras-admin-search-icon" />
                <input
                  type="text"
                  className="veloras-admin-search-input"
                  placeholder="Search receipts by number, client name, email, property, or status..."
                  value={receiptSearch}
                  onChange={(e) => setReceiptSearch(e.target.value)}
                />
              </div>
              <div className="veloras-admin-row-actions">
                {filteredReceipts.length > 0 && (
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() =>
                      downloadCsv(
                        'aurelian-receipts',
                        [
                          'Receipt #',
                          'Document Type',
                          'Status',
                          'Client Name',
                          'Client Email',
                          'Property',
                          'Address',
                          'Currency',
                          'Amount',
                          'Payment Method',
                          'Reference',
                          'Transaction Date',
                        ],
                        filteredReceipts.map((r) => [
                          r.receiptNumber,
                          r.documentType,
                          r.status,
                          r.clientName,
                          r.clientEmail,
                          r.propertyTitle,
                          r.propertyAddress,
                          r.currency,
                          r.amount,
                          r.paymentMethod,
                          r.paymentReference || '',
                          r.transactionDate,
                        ])
                      )
                    }
                  >
                    <Download size={14} />
                    <span>Export CSV</span>
                  </button>
                )}
                <button
                  type="button"
                  className="veloras-portal-primary-btn sm"
                  onClick={() => openNewReceiptForm()}
                >
                  <Plus size={15} />
                  <span>Create Official Receipt</span>
                </button>
              </div>
            </div>

            {receiptFormOpen && (
              <form
                className="veloras-portal-form-card veloras-admin-editor"
                onSubmit={handleSubmitReceipt}
              >
                <div className="veloras-admin-editor-header">
                  <h2 className="veloras-form-heading">
                    {editingReceipt
                      ? `Edit Receipt — ${editingReceipt.receiptNumber}`
                      : 'Issue Official Real Estate Receipt / Document'}
                  </h2>
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() => {
                      setReceiptFormOpen(false);
                      setEditingReceipt(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>

                <div className="veloras-admin-form-grid">
                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-type">Document Type *</label>
                    <select
                      id="rcpt-type"
                      className="form-field w-select"
                      value={receiptForm.documentType}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          documentType: e.target.value as ReceiptDocumentType,
                        }))
                      }
                    >
                      {RECEIPT_DOCUMENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-status">Receipt Status *</label>
                    <select
                      id="rcpt-status"
                      className="form-field w-select"
                      value={receiptForm.status}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          status: e.target.value as ReceiptStatus,
                        }))
                      }
                    >
                      {RECEIPT_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-client-name">Client Full Name *</label>
                    <input
                      id="rcpt-client-name"
                      type="text"
                      className="form-field w-input"
                      required
                      maxLength={120}
                      placeholder="Evelyn Sterling"
                      value={receiptForm.clientName}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          clientName: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-client-email">
                      Client Email * (links automatically to Client Portal)
                    </label>
                    <input
                      id="rcpt-client-email"
                      type="email"
                      className="form-field w-input"
                      required
                      maxLength={160}
                      placeholder="client@example.com"
                      value={receiptForm.clientEmail}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          clientEmail: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-client-phone">Client Phone</label>
                    <input
                      id="rcpt-client-phone"
                      type="tel"
                      className="form-field w-input"
                      maxLength={40}
                      placeholder="+1 645 219 1559"
                      value={receiptForm.clientPhone || ''}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          clientPhone: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-date">Transaction / Issue Date *</label>
                    <input
                      id="rcpt-date"
                      type="date"
                      className="form-field w-input"
                      required
                      value={receiptForm.transactionDate}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          transactionDate: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper full">
                    <label htmlFor="rcpt-pick-prop">
                      Quick-Fill from Portfolio Property (optional)
                    </label>
                    <select
                      id="rcpt-pick-prop"
                      className="form-field w-select"
                      value={receiptForm.propertyId || ''}
                      onChange={(e) =>
                        handleSelectPropertyForReceipt(e.target.value)
                      }
                    >
                      <option value="">
                        — Select a property to auto-fill title, address &amp; currency —
                      </option>
                      {unifiedCatalog.map((prop) => (
                        <option key={prop.id} value={prop.id}>
                          {prop.title} ({prop.location}) · {prop.price}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-prop-title">Property Title *</label>
                    <input
                      id="rcpt-prop-title"
                      type="text"
                      className="form-field w-input"
                      required
                      maxLength={180}
                      placeholder="Belgravia Townhouse"
                      value={receiptForm.propertyTitle}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          propertyTitle: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-prop-addr">Property Address / Market *</label>
                    <input
                      id="rcpt-prop-addr"
                      type="text"
                      className="form-field w-input"
                      required
                      maxLength={200}
                      placeholder="Mayfair, London, United Kingdom"
                      value={receiptForm.propertyAddress}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          propertyAddress: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-currency">Currency *</label>
                    <select
                      id="rcpt-currency"
                      className="form-field w-select"
                      value={receiptForm.currency}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          currency: e.target.value as ReceiptCurrency,
                        }))
                      }
                    >
                      <option value="USD">USD ($) — United States</option>
                      <option value="GBP">GBP (£) — United Kingdom</option>
                    </select>
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-amount">
                      Receipt Amount ({receiptForm.currency === 'GBP' ? '£' : '$'}) *
                    </label>
                    <input
                      id="rcpt-amount"
                      type="number"
                      min={0}
                      max={1000000000}
                      step="0.01"
                      className="form-field w-input"
                      required
                      value={receiptForm.amount}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          amount: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-prop-price">
                      Property Sale / Lease Price (optional)
                    </label>
                    <input
                      id="rcpt-prop-price"
                      type="text"
                      className="form-field w-input"
                      maxLength={40}
                      placeholder="$14,800,000 or £9,500,000"
                      value={receiptForm.propertyPrice || ''}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          propertyPrice: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-payment-method">Payment Method *</label>
                    <select
                      id="rcpt-payment-method"
                      className="form-field w-select"
                      value={receiptForm.paymentMethod}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          paymentMethod: e.target.value as ReceiptPaymentMethod,
                        }))
                      }
                    >
                      {RECEIPT_PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-ref">Wire / Escrow / Check Reference</label>
                    <input
                      id="rcpt-ref"
                      type="text"
                      className="form-field w-input"
                      maxLength={120}
                      placeholder="WIRE-884210 / ESC-2026-09"
                      value={receiptForm.paymentReference || ''}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          paymentReference: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper">
                    <label htmlFor="rcpt-escrow">Escrow Holder / Solicitor</label>
                    <input
                      id="rcpt-escrow"
                      type="text"
                      className="form-field w-input"
                      maxLength={160}
                      placeholder="First American Title / London Client Trust"
                      value={receiptForm.escrowAgent || ''}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          escrowAgent: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="single-field-wrapper full">
                    <label htmlFor="rcpt-notes">
                      Terms, Contingencies &amp; Advisory Notes
                    </label>
                    <textarea
                      id="rcpt-notes"
                      rows={4}
                      maxLength={2000}
                      className="form-field message w-input"
                      placeholder="Include deposit refundability terms, target closing/completion date, lease period, or fee breakdown..."
                      value={receiptForm.termsAndNotes || ''}
                      onChange={(e) =>
                        setReceiptForm((p) => ({
                          ...p,
                          termsAndNotes: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="veloras-form-footer-row">
                  <button
                    type="submit"
                    className="veloras-portal-primary-btn"
                    disabled={savingReceipt}
                  >
                    <FileText size={15} />
                    <span>
                      {savingReceipt
                        ? 'Saving Receipt...'
                        : editingReceipt
                          ? 'Update Official Receipt'
                          : 'Issue & Preview Receipt'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {filteredReceipts.length === 0 ? (
              <div className="veloras-portal-empty">
                <FileText size={30} />
                <h3>No official receipts issued yet</h3>
                <p>
                  Issue Holding Deposit Receipts, Earnest Money Receipts,
                  Reservation Acknowledgments, Lease Receipts, or Final Closing
                  Statements. Clients automatically receive PDF copies in their
                  Client Portal.
                </p>
                <button
                  type="button"
                  className="veloras-portal-primary-btn"
                  onClick={() => openNewReceiptForm()}
                >
                  Issue First Receipt
                </button>
              </div>
            ) : (
              <div className="veloras-receipt-list">
                {filteredReceipts.map((rcpt) => (
                  <article key={rcpt.id} className="veloras-receipt-card">
                    <div className="veloras-receipt-card-main">
                      <div className="veloras-admin-row-badges">
                        <span className="veloras-source-badge">
                          {rcpt.receiptNumber}
                        </span>
                        <span className="veloras-receipt-mini-status">
                          {rcpt.status}
                        </span>
                        <span className="veloras-receipt-type-tag">
                          {rcpt.documentType}
                        </span>
                      </div>
                      <h3 className="veloras-admin-row-title">
                        {rcpt.propertyTitle} —{' '}
                        <span className="veloras-tabular">
                          {formatReceiptMoney(rcpt.amount, rcpt.currency)}
                        </span>
                      </h3>
                      <p className="veloras-admin-row-meta">
                        <strong>{rcpt.clientName}</strong> ({rcpt.clientEmail}) ·{' '}
                        {rcpt.paymentMethod} · {rcpt.transactionDate}
                      </p>
                    </div>

                    <div className="veloras-admin-row-actions">
                      <button
                        type="button"
                        className="veloras-portal-primary-btn sm"
                        onClick={() => setPreviewReceipt(rcpt)}
                      >
                        <Printer size={14} />
                        <span>View / PDF</span>
                      </button>
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => openEmailForReceipt(rcpt)}
                      >
                        <Mail size={14} />
                        <span>Email</span>
                      </button>
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => openEditReceiptForm(rcpt)}
                      >
                        <Pencil size={14} />
                        <span>Edit</span>
                      </button>
                      {confirmDeleteReceiptId === rcpt.id ? (
                        <button
                          type="button"
                          className="veloras-portal-danger-btn sm"
                          onClick={() => {
                            setConfirmDeleteReceiptId(null);
                            void deleteReceipt(rcpt.id);
                          }}
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete receipt ${rcpt.receiptNumber}`}
                          className="veloras-portal-danger-btn sm"
                          onClick={() => setConfirmDeleteReceiptId(rcpt.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'legal_docs' && (
          <div className="veloras-portal-panel">
            <AdminLegalDocComposer
              documents={attachedDocs}
              onChange={setAttachedDocs}
              selectedDocId={selectedLegalDocId}
              onSelectDocId={setSelectedLegalDocId}
              recipientName={emailRecipientName}
              recipientEmail={emailTo}
              propertyTitle={emailPropertyTitle}
              advisorName={user.displayName || 'Aurelian Private Advisory Desk'}
              onUseLegalEmailCopy={handleUseLegalEmailCopy}
              onProceedToEmail={() => {
                setEmailStudioTab('compose');
                setActiveTab('email');
              }}
            />
          </div>
        )}

        {activeTab === 'email' && (
          <div className="veloras-portal-panel">
            {lastSentEmail && (
              <div className="veloras-email-sent-banner" role="status">
                <div className="veloras-email-sent-banner-left">
                  <CheckCircle2 size={22} className="veloras-email-sent-icon" />
                  <div>
                    <p className="veloras-email-sent-banner-title">
                      Email Delivered Successfully
                    </p>
                    <p className="veloras-email-sent-banner-sub">
                      Sent <strong>{lastSentEmail.subject}</strong> to{' '}
                      <strong>{lastSentEmail.to}</strong> at{' '}
                      {new Date(lastSentEmail.sentAt).toLocaleTimeString()} · Ref{' '}
                      {lastSentEmail.id}
                    </p>
                  </div>
                </div>
                <div className="veloras-email-sent-banner-actions">
                  <button
                    type="button"
                    className="veloras-portal-primary-btn sm"
                    onClick={() => setViewingSentEmail(lastSentEmail)}
                  >
                    <Eye size={14} />
                    <span>View Sent Email</span>
                  </button>
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() => setLastSentEmail(null)}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            <div className="veloras-email-mode-bar">
              <div
                className="veloras-email-mode-pills"
                role="tablist"
                aria-label="Email workspace sections"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={emailStudioTab === 'compose'}
                  className={`veloras-email-mode-btn${
                    emailStudioTab === 'compose' ? ' is-active' : ''
                  }`}
                  onClick={() => setEmailStudioTab('compose')}
                >
                  <Mail size={14} />
                  <span>Compose Email</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={emailStudioTab === 'archive'}
                  className={`veloras-email-mode-btn${
                    emailStudioTab === 'archive' ? ' is-active' : ''
                  }`}
                  onClick={() => setEmailStudioTab('archive')}
                >
                  <Inbox size={14} />
                  <span>
                    Sent Archive (
                    {allAdminSentEmails.length +
                      sentEmailHistory.filter(
                        (s) =>
                          !allAdminSentEmails.some(
                            (p) =>
                              p.subject === s.subject &&
                              p.recipientEmail.toLowerCase() ===
                                s.to.toLowerCase()
                          )
                      ).length}
                    )
                  </span>
                </button>
              </div>

              {emailStudioTab === 'compose' && (
                <div className="veloras-email-studio-tools">
                  <div
                    className="veloras-email-mode-pills"
                    role="group"
                    aria-label="Email studio layout"
                  >
                    <button
                      type="button"
                      className={`veloras-email-mode-btn${
                        emailStudioMode === 'split' ? ' is-active' : ''
                      }`}
                      onClick={() => setEmailStudioMode('split')}
                    >
                      Split
                    </button>
                    <button
                      type="button"
                      className={`veloras-email-mode-btn${
                        emailStudioMode === 'compose' ? ' is-active' : ''
                      }`}
                      onClick={() => setEmailStudioMode('compose')}
                    >
                      Editor
                    </button>
                    <button
                      type="button"
                      className={`veloras-email-mode-btn${
                        emailStudioMode === 'preview' ? ' is-active' : ''
                      }`}
                      onClick={() => setEmailStudioMode('preview')}
                    >
                      Preview
                    </button>
                  </div>
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() => setActiveTab('legal_docs')}
                  >
                    <Scale size={14} />
                    <span>
                      POA &amp; Docs
                      {attachedDocs.length > 0
                        ? ` (${attachedDocs.length})`
                        : ''}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {emailStudioTab === 'archive' ? (
              (() => {
                const combinedHistory: SentEmailSnapshot[] = [
                  ...allAdminSentEmails.map((rec) => {
                    const tpl: EmailTemplateId =
                      rec.template === 'viewing' ||
                      rec.template === 'off_market' ||
                      rec.template === 'receipt' ||
                      rec.template === 'legal_package'
                        ? rec.template
                        : rec.template === 'dossier'
                          ? 'off_market'
                          : 'advisory';
                    return {
                      id: rec.id,
                      to: rec.recipientEmail,
                      recipientName: rec.recipientName,
                      propertyTitle: rec.propertyTitle,
                      subject: rec.subject,
                      message: rec.message,
                      template: tpl,
                      includeCta: rec.includeCta,
                      ctaLabel: rec.ctaLabel,
                      senderEmail: rec.senderEmail,
                      sentAt: rec.sentAt
                        ? rec.sentAt.toDate().toISOString()
                        : new Date().toISOString(),
                    };
                  }),
                  ...sentEmailHistory.filter(
                    (s) =>
                      !allAdminSentEmails.some(
                        (p) =>
                          p.subject === s.subject &&
                          p.recipientEmail.toLowerCase() === s.to.toLowerCase()
                      )
                  ),
                ];

                return (
                  <div className="veloras-portal-form-card veloras-email-archive-card">
                    <div className="veloras-email-archive-head">
                      <div>
                        <h2
                          className="veloras-form-heading"
                          style={{ marginBottom: 4 }}
                        >
                          Sent Email Archive
                        </h2>
                        <p className="veloras-email-compose-sub">
                          Review previously delivered advisory emails and legal
                          packages.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="veloras-portal-primary-btn sm"
                        onClick={() => setEmailStudioTab('compose')}
                      >
                        <Plus size={14} />
                        <span>New Email</span>
                      </button>
                    </div>

                    {combinedHistory.length === 0 ? (
                      <p className="veloras-dealroom-empty">
                        No emails have been sent yet. Compose your first branded
                        advisory email to see it archived here.
                      </p>
                    ) : (
                      <div className="veloras-email-history-list">
                        {combinedHistory.slice(0, 30).map((item) => (
                          <div
                            key={item.id}
                            className="veloras-email-history-row"
                          >
                            <div className="veloras-email-history-meta">
                              <strong>{item.subject}</strong>
                              <span>
                                To {item.to} ·{' '}
                                {getEmailTemplateMeta(item.template).label} ·{' '}
                                {new Date(item.sentAt).toLocaleString()}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="veloras-portal-outline-btn sm"
                              onClick={() => setViewingSentEmail(item)}
                            >
                              <Eye size={13} />
                              <span>View Sent</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (

            <div
              className={`veloras-email-studio-grid${
                emailStudioMode !== 'split' ? ' is-single-col' : ''
              }`}
            >
              {/* Left: Compose & Template Controls */}
              {emailStudioMode !== 'preview' && (
              <form
                className="veloras-portal-form-card veloras-email-compose-card"
                onSubmit={handleSendAdminEmail}
              >
                <div className="veloras-email-compose-head">
                  <div>
                    <h2 className="veloras-form-heading" style={{ marginBottom: 4 }}>
                      Branded Advisory Email Studio
                    </h2>
                    <p className="veloras-email-compose-sub">
                      Choose an Aurelian letterhead template, edit your copy,
                      and preview the exact design before and after sending.
                    </p>
                  </div>
                </div>

                {/* Template Selector */}
                <div className="veloras-email-template-section">
                  <div className="veloras-email-template-head">
                    <span className="veloras-preset-label" style={{ margin: 0 }}>
                      Email Template Design
                    </span>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => applyEmailTemplate(emailTemplate, true)}
                    >
                      Insert Template Copy
                    </button>
                  </div>
                  <div
                    className="veloras-email-template-grid"
                    role="radiogroup"
                    aria-label="Email template design"
                  >
                    {EMAIL_TEMPLATES.map((tpl) => {
                      const active = emailTemplate === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`veloras-email-template-pill${
                            active ? ' is-active' : ''
                          }`}
                          onClick={() => applyEmailTemplate(tpl.id, false)}
                        >
                          <span
                            className="veloras-email-template-dot"
                            style={{ backgroundColor: tpl.accent }}
                          />
                          <span>{tpl.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {allAdminInquiries.length > 0 && (
                  <div className="veloras-admin-email-quickpick">
                    <p className="veloras-preset-label">
                      Quick-fill from recent client inquiries:
                    </p>
                    <div className="veloras-admin-email-pills">
                      {allAdminInquiries.slice(0, 5).map((inq) => (
                        <button
                          key={inq.id}
                          type="button"
                          className="veloras-portal-outline-btn sm"
                          onClick={() => openEmailForInquiry(inq)}
                        >
                          {inq.fullName} ({inq.email})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="veloras-admin-form-grid">
                  <div className="single-field-wrapper">
                    <label htmlFor="admin-email-to">Recipient Email *</label>
                    <input
                      id="admin-email-to"
                      type="email"
                      className="form-field w-input"
                      placeholder="client@example.com"
                      required
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="admin-email-name">Client Name</label>
                    <input
                      id="admin-email-name"
                      type="text"
                      className="form-field w-input"
                      placeholder="Alex Morgan"
                      value={emailRecipientName}
                      onChange={(e) => setEmailRecipientName(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="admin-email-subject">Subject *</label>
                    <input
                      id="admin-email-subject"
                      type="text"
                      className="form-field w-input"
                      placeholder="Private Showing Confirmation — Sunset Blvd Estate"
                      required
                      maxLength={180}
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="admin-email-property">
                      Property Reference (optional)
                    </label>
                    <input
                      id="admin-email-property"
                      type="text"
                      className="form-field w-input"
                      placeholder="Beach House in Malibu"
                      maxLength={160}
                      value={emailPropertyTitle}
                      onChange={(e) => setEmailPropertyTitle(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper full">
                    <label htmlFor="admin-email-body">Message *</label>
                    <textarea
                      id="admin-email-body"
                      rows={6}
                      className="form-field message w-input"
                      placeholder="Write your personalized message, viewing details, or private off-market dossier notes..."
                      required
                      maxLength={5000}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper full">
                    <div className="veloras-email-cta-config">
                      <label className="veloras-email-cta-checkbox">
                        <input
                          type="checkbox"
                          checked={emailIncludeCta}
                          onChange={(e) => setEmailIncludeCta(e.target.checked)}
                        />
                        <span>Include branded call-to-action button</span>
                      </label>
                      {emailIncludeCta && (
                        <input
                          type="text"
                          className="form-field w-input"
                          placeholder={
                            getEmailTemplateMeta(emailTemplate).defaultCtaLabel
                          }
                          maxLength={80}
                          value={emailCtaLabel}
                          onChange={(e) => setEmailCtaLabel(e.target.value)}
                          aria-label="Call-to-action button label"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Slim Legal Attachments Bar (Links cleanly to POA & Legal Docs tab) */}
                <div className="veloras-email-docbar">
                  <div className="veloras-email-docbar-head">
                    <div className="veloras-email-docbar-title">
                      <Paperclip size={15} />
                      <span>
                        Attached POA &amp; Legal Documents (
                        {attachedDocs.length})
                      </span>
                    </div>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => setActiveTab('legal_docs')}
                    >
                      <Plus size={13} />
                      <span>
                        {attachedDocs.length > 0
                          ? 'Manage / Edit Docs'
                          : 'Add POA or Legal Doc'}
                      </span>
                    </button>
                  </div>

                  {attachedDocs.length === 0 ? (
                    <p className="veloras-email-docbar-empty">
                      No legal instruments attached. Open the{' '}
                      <strong>POA &amp; Legal Docs</strong> tab to draft a Power
                      of Attorney, NDA, Letter of Intent, or Escrow
                      Authorization for this email.
                    </p>
                  ) : (
                    <div className="veloras-email-docbar-list">
                      {attachedDocs.map((doc) => (
                        <div
                          key={doc.id}
                          className="veloras-email-docbar-item"
                        >
                          <div className="veloras-email-docbar-meta">
                            <strong>{doc.title}</strong>
                            <span>
                              {doc.docNumber} ·{' '}
                              {doc.principalName ||
                                emailRecipientName ||
                                'Principal TBD'}
                            </span>
                          </div>
                          <div className="veloras-email-docbar-actions">
                            <button
                              type="button"
                              className="veloras-portal-outline-btn sm"
                              onClick={() => {
                                setSelectedLegalDocId(doc.id);
                                setActiveTab('legal_docs');
                              }}
                            >
                              <Pencil size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="veloras-docstudio-queue-del"
                              aria-label={`Remove ${doc.title}`}
                              onClick={() =>
                                setAttachedDocs((prev) =>
                                  prev.filter((d) => d.id !== doc.id)
                                )
                              }
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {emailStatus && (
                  <p
                    className={
                      emailStatus.type === 'error'
                        ? 'veloras-portal-error'
                        : 'veloras-saved-notice'
                    }
                    style={{ marginTop: 14, maxWidth: 'none' }}
                    role="status"
                  >
                    {emailStatus.text}
                  </p>
                )}

                <div className="veloras-form-footer-row">
                  <div className="veloras-email-action-group">
                    <button
                      type="button"
                      className="veloras-portal-outline-btn"
                      disabled={sendingEmail}
                      onClick={() => {
                        setEmailStatus(null);
                        setEmailPreSendOpen(true);
                      }}
                    >
                      <Eye size={15} />
                      <span>Preview Before Send</span>
                    </button>
                    <button
                      type="submit"
                      className="veloras-portal-primary-btn"
                      disabled={sendingEmail}
                    >
                      <Send size={15} />
                      <span>
                        {sendingEmail
                          ? 'Sending Email...'
                          : attachedDocs.length > 0
                            ? `Send Email + ${attachedDocs.length} Doc${
                                attachedDocs.length > 1 ? 's' : ''
                              }`
                            : 'Send Email'}
                      </span>
                    </button>
                  </div>
                  <span className="veloras-portal-email">
                    Verified sender: {user.email}
                  </span>
                </div>
              </form>
              )}

              {/* Right: Always-Live Branded Email Preview */}
              {emailStudioMode !== 'compose' && (
              <div className="veloras-email-live-panel">
                <div className="veloras-email-live-bar">
                  <div>
                    <p className="veloras-email-live-title">
                      Live Branded Preview
                    </p>
                    <p className="veloras-email-live-sub">
                      Updates in real time with your Aurelian logo &amp;
                      letterhead
                    </p>
                  </div>
                  <div
                    className="veloras-email-device-toggle"
                    role="group"
                    aria-label="Live preview viewport"
                  >
                    <button
                      type="button"
                      className={`veloras-email-device-btn${
                        emailPreviewViewport === 'desktop' ? ' is-active' : ''
                      }`}
                      onClick={() => setEmailPreviewViewport('desktop')}
                      aria-label="Desktop preview"
                    >
                      <Monitor size={14} />
                      <span>Desktop</span>
                    </button>
                    <button
                      type="button"
                      className={`veloras-email-device-btn${
                        emailPreviewViewport === 'mobile' ? ' is-active' : ''
                      }`}
                      onClick={() => setEmailPreviewViewport('mobile')}
                      aria-label="Mobile preview"
                    >
                      <Smartphone size={14} />
                      <span>Mobile</span>
                    </button>
                  </div>
                </div>

                <EmailTemplateCanvas
                  template={emailTemplate}
                  to={emailTo}
                  recipientName={emailRecipientName}
                  propertyTitle={emailPropertyTitle}
                  subject={emailSubject}
                  message={emailBody}
                  includeCta={emailIncludeCta}
                  ctaLabel={emailCtaLabel}
                  senderEmail={user.email || ''}
                  attachedDocuments={attachedDocs}
                  viewport={emailPreviewViewport}
                />
              </div>
              )}
            </div>
            )}
          </div>
        )}
      </div>

      <ReceiptDocumentModal
        receipt={previewReceipt}
        onClose={() => setPreviewReceipt(null)}
        isAdmin
        onEmailReceipt={(rcpt) => {
          setPreviewReceipt(null);
          openEmailForReceipt(rcpt);
        }}
      />

      {emailPreSendOpen && (
        <EmailPreviewModal
          mode="pre_send"
          snapshot={{
            to: emailTo.trim(),
            recipientName: emailRecipientName.trim(),
            propertyTitle: emailPropertyTitle.trim(),
            subject: emailSubject.trim(),
            message: emailBody.trim(),
            template: emailTemplate,
            includeCta: emailIncludeCta,
            ctaLabel: emailCtaLabel.trim(),
            senderEmail: user.email || '',
            attachedDocuments: attachedDocs,
          }}
          sending={sendingEmail}
          canSend={!validateEmailDraft()}
          sendHint={validateEmailDraft()}
          onClose={() => setEmailPreSendOpen(false)}
          onConfirmSend={() => void dispatchAdminEmail()}
        />
      )}

      {viewingSentEmail && (
        <EmailPreviewModal
          mode="post_send"
          snapshot={viewingSentEmail}
          onClose={() => setViewingSentEmail(null)}
        />
      )}

      {simplyRetsOpen && (
        <AdminSimplyRetsImportModal
          existingListingIds={new Set(allAdminListings.map((l) => l.id))}
          getAccessToken={() => user.getIdToken()}
          onImportListings={importListingsBatch}
          onClose={() => setSimplyRetsOpen(false)}
          onImportComplete={(summary) => {
            setFeedback(summary);
            setSourceFilter('custom');
            setCurrentPage(1);
          }}
        />
      )}
    </section>
  );
}
