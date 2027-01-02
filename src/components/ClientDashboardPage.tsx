import React, { useEffect, useRef, useState } from 'react';
import {
  BellPlus,
  BellRing,
  CalendarClock,
  CalendarPlus,
  Camera,
  CheckCircle2,
  Download,
  FileSignature,
  FileText,
  FolderLock,
  Heart,
  Home,
  Inbox,
  KeyRound,
  Lock,
  MapPin,
  Printer,
  Scale,
  Search,
  SearchCheck,
  Send,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  DEAL_ROOM_CATEGORIES,
  formatReceiptMoney,
  useFirebase,
  type OfferRecord,
  type ReceiptRecord,
  type SentLegalDocumentRecord,
} from '../context/FirebaseContext';
import { useCurrency } from '../context/CurrencyContext';
import { THIRD_PARTY_DOCUMENT_REQUESTS } from '../data/legalDocumentTemplates';
import { VELORAS_ICONS, type VelorasProperty } from '../data/velorasData';
import { VELORAS_AGENTS } from '../data/velorasPagesData';
import { downloadShowingCalendarInvite } from '../utils/calendarInvite';
import { ClosingMilestoneTracker } from './ClosingMilestoneTracker';
import { LegalDocumentSignModal } from './LegalDocumentSignModal';
import { LoginPage } from './LoginPage';
import {
  ExecutedLoiPreviewModal,
  formatOfferCurrency,
} from './OfferLoiModal';
import { ReceiptDocumentModal } from './ReceiptDocumentModal';

export type DashboardSectionKey =
  | 'your-home'
  | 'inbox'
  | 'your-team'
  | 'recently-viewed'
  | 'tours'
  | 'receipts'
  | 'favorites'
  | 'updates'
  | 'account-settings';

interface ClaimedHome {
  address: string;
  estimatedValue: number;
  rentEstimate: number | null;
  source: string;
  claimedAt: string;
}

interface ClientDashboardPageProps {
  activeSection: DashboardSectionKey;
  onChangeSection: (section: DashboardSectionKey) => void;
  recentlyViewed: VelorasProperty[];
  onSelectProperty: (property: VelorasProperty) => void;
  onScheduleTour: (property: VelorasProperty) => void;
  onOpenAdmin: () => void;
  onBrowseProperties: () => void;
  onOpenAgent: (slug: string) => void;
  onBackHome: () => void;
  onOpenTerms: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  new: 'Requested',
  in_review: 'Advisor Reviewing',
  scheduled: 'Tour Confirmed',
  closed: 'Completed',
};

const SHOWING_STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  rescheduled: 'Rescheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const SECTION_TITLES: Record<DashboardSectionKey, string> = {
  'your-home': 'Your home',
  inbox: 'Advisor Inbox & E-Signatures',
  'your-team': 'Your team',
  'recently-viewed': 'Recently viewed',
  tours: 'Tours, Offers & Inquiries',
  receipts: 'Receipts & Deal Room',
  favorites: 'Favorites',
  updates: 'Off-Market Vault',
  'account-settings': 'Account settings',
};

function ClaimHomeIllustration() {
  return (
    <svg
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="veloras-zhome-illustration"
      aria-hidden="true"
    >
      {/* Left tree canopy */}
      <ellipse cx="78" cy="116" rx="56" ry="48" fill="#1D5BFF" />
      <path
        d="M78 164V94M78 122L56 104M78 112L100 96"
        stroke="#0F2A7A"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Background navy hill/tree */}
      <circle cx="164" cy="78" r="44" fill="#0E348C" />
      {/* Right foliage */}
      <path
        d="M276 164C276 122 296 86 312 86C328 86 322 126 322 164H276Z"
        fill="#1D5BFF"
      />
      <path
        d="M294 164C304 128 326 108 338 112C350 116 340 144 332 164H294Z"
        fill="#1D5BFF"
      />
      {/* Main architectural villa body */}
      <polygon points="134,82 184,38 234,82" fill="#FFFFFF" />
      <path
        d="M126 84L184 32L242 84"
        stroke="#1D5BFF"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="142" y="82" width="84" height="82" fill="#CFEAF8" />
      {/* Right wing */}
      <rect x="224" y="82" width="52" height="82" fill="#0E3B9C" />
      <rect x="224" y="50" width="22" height="34" fill="#0E3B9C" />
      <polygon points="184,38 256,38 282,82 224,82" fill="#175CFF" />
      {/* Center architectural frame */}
      <rect x="180" y="96" width="56" height="68" fill="#175CFF" />
      <rect x="188" y="104" width="40" height="24" fill="#FFFFFF" />
      <rect x="188" y="136" width="17" height="28" fill="#FFFFFF" />
      <rect x="211" y="136" width="17" height="28" fill="#FFFFFF" />
      {/* Left windows */}
      <rect x="148" y="104" width="11" height="17" fill="#FFFFFF" />
      <rect x="163" y="104" width="11" height="17" fill="#FFFFFF" />
      {/* Warm luxury door */}
      <rect x="155" y="132" width="18" height="32" rx="1" fill="#F2BE42" />
      {/* Right wing windows */}
      <rect x="242" y="104" width="10" height="16" fill="#1D5BFF" />
      <rect x="256" y="104" width="10" height="16" fill="#1D5BFF" />
      <rect x="242" y="128" width="10" height="16" fill="#1D5BFF" />
      <rect x="256" y="128" width="10" height="16" fill="#1D5BFF" />
    </svg>
  );
}

function estimateFallbackValuation(address: string): number {
  let hash = 0;
  for (let i = 0; i < address.length; i += 1) {
    hash = (hash * 31 + address.charCodeAt(i)) % 10000;
  }
  return 1850000 + Math.round(hash / 100) * 45000;
}

export function ClientDashboardPage({
  activeSection,
  onChangeSection,
  recentlyViewed,
  onSelectProperty,
  onScheduleTour,
  onOpenAdmin,
  onBrowseProperties,
  onOpenAgent,
  onBackHome,
  onOpenTerms,
}: ClientDashboardPageProps) {
  const {
    authReady,
    user,
    isAdmin,
    profile,
    savedProperties,
    offMarketListings,
    myInquiries,
    myReceipts,
    myOffMarketAccess,
    myShowings,
    myDocuments,
    myOffers,
    mySavedSearches,
    myMessages,
    unreadClientMessageCount,
    myLegalDocuments,
    saveProfile,
    uploadProfileAvatar,
    removeProfileAvatar,
    toggleSavedProperty,
    updateMyInquiryMessage,
    submitOffMarketNdaAndPof,
    uploadClientDocument,
    deleteClientDocument,
    resolveClientDocumentUrl,
    createSavedSearch,
    deleteSavedSearch,
    sendPortalMessage,
    markPortalThreadRead,
    signClientLegalDocument,
  } = useFirebase();
  const { formatPropertyPrice, toggleCompareProperty, isInCompare } =
    useCurrency();

  const [selectedReceipt, setSelectedReceipt] = useState<ReceiptRecord | null>(
    null
  );
  const [selectedOffer, setSelectedOffer] = useState<OfferRecord | null>(null);
  const [selectedLegalDoc, setSelectedLegalDoc] =
    useState<SentLegalDocumentRecord | null>(null);
  const [clientReplySubject, setClientReplySubject] = useState('');
  const [clientReplyBody, setClientReplyBody] = useState('');
  const [sendingClientReply, setSendingClientReply] = useState(false);
  const [inboxNotice, setInboxNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [avatarImgError, setAvatarImgError] = useState(false);
  const [avatarNotice, setAvatarNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const activeAvatarUrl = profile?.avatarUrl || user?.photoURL || '';
  const profileInitials = (() => {
    const src = (profile?.displayName || user?.displayName || '').trim();
    if (src) {
      const parts = src.split(/\s+/).filter(Boolean);
      return parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : src.slice(0, 2).toUpperCase();
    }
    return (user?.email || 'AP').slice(0, 2).toUpperCase();
  })();

  useEffect(() => {
    setAvatarImgError(false);
  }, [activeAvatarUrl]);

  async function handleAvatarFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarNotice(null);
    setUploadingAvatar(true);
    try {
      await uploadProfileAvatar(file);
      setAvatarImgError(false);
      setAvatarNotice({
        type: 'success',
        text: 'Profile photo updated.',
      });
    } catch (err) {
      setAvatarNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to upload profile photo right now.',
      });
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  }

  async function handleRemoveAvatar() {
    setAvatarNotice(null);
    setRemovingAvatar(true);
    try {
      await removeProfileAvatar();
      setAvatarNotice({
        type: 'success',
        text: 'Profile photo removed.',
      });
    } catch (err) {
      setAvatarNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to remove profile photo right now.',
      });
    } finally {
      setRemovingAvatar(false);
    }
  }

  const pendingLegalDocs = myLegalDocuments.filter((d) => d.status === 'sent');
  const inboxAttentionCount =
    unreadClientMessageCount + pendingLegalDocs.length;

  useEffect(() => {
    if (activeSection === 'inbox' && unreadClientMessageCount > 0) {
      void markPortalThreadRead();
    }
  }, [activeSection, unreadClientMessageCount, markPortalThreadRead]);

  async function handleClientReplySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.email) return;
    setInboxNotice(null);
    if (!clientReplyBody.trim()) {
      setInboxNotice({ type: 'error', text: 'Write a message to your advisor.' });
      return;
    }
    setSendingClientReply(true);
    try {
      await sendPortalMessage({
        clientUid: user.uid,
        clientEmail: user.email,
        clientName: profile?.displayName || user.displayName || 'Private Client',
        subject: clientReplySubject.trim(),
        body: clientReplyBody.trim(),
        senderRole: 'client',
      });
      setClientReplySubject('');
      setClientReplyBody('');
      setInboxNotice({
        type: 'success',
        text: 'Message delivered directly to Aurelian Private Advisory.',
      });
    } catch (err) {
      setInboxNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send message.',
      });
    } finally {
      setSendingClientReply(false);
    }
  }

  // Saved Search Criteria / Acquisition Brief state
  const [alertLabel, setAlertLabel] = useState('');
  const [alertRegions, setAlertRegions] = useState('');
  const [alertMinBudget, setAlertMinBudget] = useState('');
  const [alertMaxBudget, setAlertMaxBudget] = useState('');
  const [alertCurrency, setAlertCurrency] = useState<'USD' | 'GBP' | 'EUR' | 'CAD'>('USD');
  const [alertMinBeds, setAlertMinBeds] = useState('4');
  const [alertStatus, setAlertStatus] = useState<'For Sale' | 'For Rent' | 'Both'>('For Sale');
  const [alertOffMarket, setAlertOffMarket] = useState(true);
  const [alertNotes, setAlertNotes] = useState('');
  const [alertSaving, setAlertSaving] = useState(false);
  const [alertNotice, setAlertNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Off-Market NDA & Proof of Funds gate state
  const [ndaLegalName, setNdaLegalName] = useState('');
  const [ndaAgreed, setNdaAgreed] = useState(false);
  const [pofFile, setPofFile] = useState<File | null>(null);
  const [ndaSubmitting, setNdaSubmitting] = useState(false);
  const [ndaNotice, setNdaNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const pofInputRef = useRef<HTMLInputElement | null>(null);

  // Deal Room client upload state
  const [docCategory, setDocCategory] = useState<string>('Proof of Funds');
  const [docTitle, setDocTitle] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docUploading, setDocUploading] = useState(false);
  const [docOpeningId, setDocOpeningId] = useState<string | null>(null);
  const [docNotice, setDocNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const dealDocInputRef = useRef<HTMLInputElement | null>(null);

  // Your Home claim & estimate state
  const storageKey = user?.uid
    ? `veloras_claimed_home_${user.uid}`
    : 'veloras_claimed_home_guest';
  const [claimedHome, setClaimedHome] = useState<ClaimedHome | null>(null);
  const [homeAddressInput, setHomeAddressInput] = useState('');
  const [claimingHome, setClaimingHome] = useState(false);

  // Account settings state
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredRegions, setPreferredRegions] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  // Inquiry note edit state
  const [editingInquiryId, setEditingInquiryId] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        setClaimedHome(JSON.parse(saved) as ClaimedHome);
      } else {
        setClaimedHome(null);
      }
    } catch {
      setClaimedHome(null);
    }
  }, [storageKey]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setPreferredRegions(profile.preferredRegions || '');
      setBudgetRange(profile.budgetRange || '');
      setNdaLegalName((prev) => prev || profile.displayName || '');
    }
  }, [profile]);

  async function handleClaimHome(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = homeAddressInput.trim();
    if (!cleaned) return;
    setClaimingHome(true);
    try {
      const estimatedValue = estimateFallbackValuation(cleaned);
      const rentEstimate: number | null = Math.round(estimatedValue * 0.0042);
      const source = 'Aurelian Market Estimate';

      const record: ClaimedHome = {
        address: cleaned,
        estimatedValue,
        rentEstimate,
        source,
        claimedAt: new Date().toLocaleDateString(),
      };
      setClaimedHome(record);
      setHomeAddressInput('');
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(record));
      } catch {
        // Ignore storage quota issues
      }
    } finally {
      setClaimingHome(false);
    }
  }

  function handleRemoveClaimedHome() {
    setClaimedHome(null);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage error
    }
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedNotice(false);
    try {
      await saveProfile({
        displayName,
        phone,
        preferredRegions,
        budgetRange,
      });
      setProfileSavedNotice(true);
      window.setTimeout(() => setProfileSavedNotice(false), 3000);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSaveFollowUp(inquiryId: string) {
    if (!editingMessage.trim()) return;
    await updateMyInquiryMessage(inquiryId, editingMessage);
    setEditingInquiryId(null);
    setEditingMessage('');
  }

  async function handleCreateSavedSearch(e: React.FormEvent) {
    e.preventDefault();
    setAlertNotice(null);
    if (!alertLabel.trim() || !alertRegions.trim()) {
      setAlertNotice({
        type: 'error',
        text: 'Please provide an acquisition brief title and target cities or regions.',
      });
      return;
    }
    setAlertSaving(true);
    try {
      await createSavedSearch({
        label: alertLabel.trim(),
        regions: alertRegions.trim(),
        minBudget: alertMinBudget.trim(),
        maxBudget: alertMaxBudget.trim(),
        currency: alertCurrency,
        minBeds: Number(alertMinBeds) || 0,
        propertyStatus: alertStatus,
        offMarketPriority: alertOffMarket,
        notes: alertNotes.trim(),
      });
      setAlertLabel('');
      setAlertRegions('');
      setAlertMinBudget('');
      setAlertMaxBudget('');
      setAlertNotes('');
      setAlertNotice({
        type: 'success',
        text: 'Acquisition brief saved. Aurelian Private Desk will alert you first on matching pocket listings.',
      });
    } catch (err) {
      setAlertNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to save search alert right now.',
      });
    } finally {
      setAlertSaving(false);
    }
  }

  async function handleSubmitNda(e: React.FormEvent) {
    e.preventDefault();
    setNdaNotice(null);
    if (!ndaLegalName.trim()) {
      setNdaNotice({
        type: 'error',
        text: 'Please enter your full legal name to execute the NDA.',
      });
      return;
    }
    if (!ndaAgreed && !myOffMarketAccess?.ndaAccepted) {
      setNdaNotice({
        type: 'error',
        text: 'Please confirm acceptance of the Aurelian Private Estates Confidentiality & Non-Disclosure Agreement.',
      });
      return;
    }
    setNdaSubmitting(true);
    try {
      await submitOffMarketNdaAndPof({
        fullName: ndaLegalName,
        ndaAccepted: true,
        pofFile,
      });
      setPofFile(null);
      if (pofInputRef.current) pofInputRef.current.value = '';
      setNdaNotice({
        type: 'success',
        text: pofFile
          ? 'Confidentiality Agreement signed and Proof of Funds submitted for Private Desk verification.'
          : 'Confidentiality Agreement signed. Off-Market Vault unlocked.',
      });
    } catch (err) {
      setNdaNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to record NDA acceptance right now.',
      });
    } finally {
      setNdaSubmitting(false);
    }
  }

  async function handleClientDocUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.email) return;
    setDocNotice(null);
    if (!docFile) {
      setDocNotice({
        type: 'error',
        text: 'Select a PDF, JPG, PNG, or WebP document (up to 15 MB) to upload.',
      });
      return;
    }
    setDocUploading(true);
    try {
      await uploadClientDocument({
        clientUid: user.uid,
        clientEmail: user.email,
        clientName: profile?.displayName || user.displayName || 'Private Client',
        category: docCategory,
        title: docTitle.trim() || docFile.name,
        notes: docNotes,
        file: docFile,
      });
      setDocTitle('');
      setDocNotes('');
      setDocFile(null);
      if (dealDocInputRef.current) dealDocInputRef.current.value = '';
      setDocNotice({
        type: 'success',
        text: 'Document encrypted and added to your Private Deal Room.',
      });
    } catch (err) {
      setDocNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to upload document right now.',
      });
    } finally {
      setDocUploading(false);
    }
  }

  async function handleOpenSecureDocument(docId: string, fileUrl: string) {
    setDocOpeningId(docId);
    setDocNotice(null);
    try {
      const signed = await resolveClientDocumentUrl(fileUrl);
      const anchor = document.createElement('a');
      anchor.href = signed;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (err) {
      setDocNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to open secure document.',
      });
    } finally {
      setDocOpeningId(null);
    }
  }

  if (!authReady) {
    return (
      <section className="veloras-zdash-section">
        <div className="w-layout-blockcontainer container w-container">
          <h1 className="veloras-zdash-page-title">Loading your account...</h1>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <LoginPage
        mode="client"
        onBackHome={onBackHome}
        onOpenTerms={onOpenTerms}
      />
    );
  }

  return (
    <section className="veloras-zdash-section">
      <div className="veloras-zdash-subnav">
        <div className="w-layout-blockcontainer container w-container">
          <div className="veloras-zdash-subnav-row">
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'your-home' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('your-home')}
            >
              Your home
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'favorites' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('favorites')}
            >
              Favorites ({savedProperties.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'recently-viewed' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('recently-viewed')}
            >
              Recently viewed ({recentlyViewed.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'tours' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('tours')}
            >
              Tours ({myShowings.length + myInquiries.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'inbox' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('inbox')}
            >
              Inbox
              {inboxAttentionCount > 0 ? ` (${inboxAttentionCount})` : ''}
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'receipts' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('receipts')}
            >
              Deal Room (
              {myReceipts.length + myDocuments.length + myLegalDocuments.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'your-team' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('your-team')}
            >
              Your team
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'updates' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('updates')}
            >
              Updates ({offMarketListings.length})
            </button>
            <button
              type="button"
              className={`veloras-zdash-subtab${
                activeSection === 'account-settings' ? ' is-active' : ''
              }`}
              onClick={() => onChangeSection('account-settings')}
            >
              Account settings
            </button>
            {isAdmin && (
              <button
                type="button"
                className="veloras-zdash-admin-pill"
                onClick={onOpenAdmin}
              >
                <Shield size={14} aria-hidden="true" />
                <span>Admin Studio</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="w-layout-blockcontainer container w-container">
        <div className="veloras-zdash-body">
          <div className="veloras-zdash-title-row">
            <h1 className="veloras-zdash-page-title">
              {SECTION_TITLES[activeSection]}
            </h1>
            {activeSection !== 'account-settings' && (
              <button
                type="button"
                className="veloras-zdash-profile-chip"
                onClick={() => onChangeSection('account-settings')}
                title="Update profile & photo"
              >
                <span className="veloras-zdash-profile-chip-avatar">
                  {activeAvatarUrl && !avatarImgError ? (
                    <img
                      src={activeAvatarUrl}
                      alt={profile?.displayName || 'Profile photo'}
                      onError={() => setAvatarImgError(true)}
                    />
                  ) : (
                    profileInitials
                  )}
                </span>
                <span className="veloras-zdash-profile-chip-text">
                  <strong>
                    {profile?.displayName || user.displayName || 'Client Account'}
                  </strong>
                  <span>Edit photo &amp; settings</span>
                </span>
              </button>
            )}
          </div>

          {activeSection === 'your-home' && (
            <div className="veloras-zhome-stage">
              {!claimedHome ? (
                <div className="veloras-zhome-hero">
                  <ClaimHomeIllustration />
                  <h2 className="veloras-zhome-headline">
                    Put your home here
                  </h2>
                  <p className="veloras-zhome-copy">
                    Keep up-to-date on your home&apos;s estimated value so you
                    can track your investment, plan your next purchase, view
                    similar homes, and more.
                  </p>

                  <form
                    className="veloras-zhome-claim-form"
                    onSubmit={handleClaimHome}
                  >
                    <input
                      type="text"
                      className="veloras-zhome-address-input"
                      placeholder="Enter your street address, city, and state"
                      value={homeAddressInput}
                      onChange={(e) => setHomeAddressInput(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="veloras-zhome-claim-btn"
                      disabled={claimingHome}
                    >
                      {claimingHome ? 'Estimating...' : 'Add your home'}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="veloras-zhome-claimed-card">
                  <div className="veloras-zhome-claimed-top">
                    <div>
                      <p className="veloras-zhome-kicker">
                        {claimedHome.source} · Updated {claimedHome.claimedAt}
                      </p>
                      <h2 className="veloras-zhome-claimed-address">
                        {claimedHome.address}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={handleRemoveClaimedHome}
                    >
                      Change address
                    </button>
                  </div>

                  <div className="veloras-zhome-metrics">
                    <div className="veloras-zhome-metric">
                      <span>Estimated value</span>
                      <strong>
                        ${claimedHome.estimatedValue.toLocaleString()}
                      </strong>
                    </div>
                    {claimedHome.rentEstimate && (
                      <div className="veloras-zhome-metric">
                        <span>Estimated monthly rent</span>
                        <strong>
                          ${claimedHome.rentEstimate.toLocaleString()}/mo
                        </strong>
                      </div>
                    )}
                    <div className="veloras-zhome-metric">
                      <span>Saved estates</span>
                      <strong>{savedProperties.length}</strong>
                    </div>
                  </div>

                  <div className="veloras-zhome-actions">
                    <button
                      type="button"
                      className="veloras-portal-primary-btn sm"
                      onClick={onBrowseProperties}
                    >
                      Explore similar luxury homes
                    </button>
                    <button
                      type="button"
                      className="veloras-portal-outline-btn sm"
                      onClick={() => onChangeSection('your-team')}
                    >
                      Consult an Aurelian advisor
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeSection === 'inbox' && (
            <div className="veloras-portal-panel veloras-client-inbox-wrap">
              {/* Pending E-Signature Action Cards */}
              {pendingLegalDocs.length > 0 && (
                <div className="veloras-client-pending-docs">
                  <div className="veloras-client-pending-head">
                    <FileSignature size={17} />
                    <div>
                      <h3>
                        Action Required · {pendingLegalDocs.length} Legal{' '}
                        {pendingLegalDocs.length === 1
                          ? 'Instrument'
                          : 'Instruments'}{' '}
                        Awaiting Your Signature
                      </h3>
                      <p>
                        Review the full Aurelian letterhead clauses and sign
                        securely online.
                      </p>
                    </div>
                  </div>
                  <div className="veloras-client-pending-list">
                    {pendingLegalDocs.map((ldoc) => (
                      <article
                        key={ldoc.id}
                        className="veloras-client-pending-item"
                      >
                        <div>
                          <strong>{ldoc.title}</strong>
                          <span>
                            {ldoc.docNumber}
                            {ldoc.propertyReference
                              ? ` · ${ldoc.propertyReference}`
                              : ''}{' '}
                            · {ldoc.jurisdiction}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="veloras-portal-primary-btn sm"
                          onClick={() => setSelectedLegalDoc(ldoc)}
                        >
                          <FileSignature size={14} />
                          <span>Review &amp; E-Sign</span>
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Direct Conversation with Aurelian Advisory */}
              <div className="veloras-client-inbox-card">
                <div className="veloras-inbox-chat-head">
                  <div>
                    <h3>Aurelian Private Advisory Desk</h3>
                    <p>
                      Direct encrypted portal channel · Replies notify your
                      assigned managing advisor immediately
                    </p>
                  </div>
                </div>

                <div className="veloras-inbox-stream">
                  {myMessages.length === 0 ? (
                    <div className="veloras-inbox-empty-thread">
                      <Inbox size={22} />
                      <p>
                        No advisor messages yet. Direct updates, off-market
                        dossiers, and POA e-signature requests from Aurelian
                        Private Estates will appear here — or send a note below
                        to start a private thread.
                      </p>
                    </div>
                  ) : (
                    myMessages.map((msg) => {
                      const isClientMsg = msg.senderRole === 'client';
                      const isThirdPartyRequest =
                        typeof msg.linkedDocId === 'string' &&
                        msg.linkedDocId.startsWith('request:');
                      const thirdPartyReq = isThirdPartyRequest
                        ? THIRD_PARTY_DOCUMENT_REQUESTS.find(
                            (r) =>
                              r.id === msg.linkedDocId.replace(/^request:/, '')
                          ) || null
                        : null;
                      const linkedDoc =
                        msg.linkedDocId && !isThirdPartyRequest
                          ? myLegalDocuments.find(
                              (d) => d.id === msg.linkedDocId
                            ) || null
                          : null;
                      return (
                        <article
                          key={msg.id}
                          className={`veloras-inbox-bubble ${
                            isClientMsg ? 'is-outgoing' : 'is-incoming'
                          }`}
                        >
                          <div className="veloras-inbox-bubble-meta">
                            <strong>
                              {isClientMsg
                                ? 'You'
                                : `${msg.senderName} · Aurelian Advisory`}
                            </strong>
                            <span>
                              {msg.createdAt
                                ? msg.createdAt.toDate().toLocaleString(
                                    'en-US',
                                    {
                                      dateStyle: 'medium',
                                      timeStyle: 'short',
                                    }
                                  )
                                : 'Just now'}
                            </span>
                          </div>
                          {msg.subject && (
                            <h4 className="veloras-inbox-bubble-subject">
                              {msg.subject}
                            </h4>
                          )}
                          {msg.propertyTitle && (
                            <p className="veloras-inbox-bubble-prop">
                              Property: {msg.propertyTitle}
                            </p>
                          )}
                          <p className="veloras-inbox-bubble-body">{msg.body}</p>
                          {thirdPartyReq && (
                            <div className="veloras-inbox-doc-attachment">
                              <div>
                                <strong>{thirdPartyReq.label}</strong>
                                <span>
                                  Issued by: {thirdPartyReq.issuedBy} · Deal Room
                                  folder: {thirdPartyReq.dealRoomCategory}
                                </span>
                              </div>
                              <button
                                type="button"
                                className="veloras-portal-primary-btn sm"
                                onClick={() => {
                                  setDocCategory(thirdPartyReq.dealRoomCategory);
                                  setDocTitle(thirdPartyReq.label);
                                  onChangeSection('receipts');
                                }}
                              >
                                <Upload size={13} />
                                <span>Upload Official PDF to Deal Room</span>
                              </button>
                            </div>
                          )}
                          {linkedDoc && (
                            <div className="veloras-inbox-doc-attachment">
                              <div>
                                <strong>{linkedDoc.title}</strong>
                                <span>
                                  {linkedDoc.docNumber} ·{' '}
                                  {linkedDoc.status === 'signed'
                                    ? 'Signed & Executed'
                                    : linkedDoc.status === 'void'
                                      ? 'Voided'
                                      : 'Awaiting Your Signature'}
                                </span>
                              </div>
                              <button
                                type="button"
                                className={
                                  linkedDoc.status === 'sent'
                                    ? 'veloras-portal-primary-btn sm'
                                    : 'veloras-portal-outline-btn sm'
                                }
                                onClick={() => setSelectedLegalDoc(linkedDoc)}
                              >
                                {linkedDoc.status === 'sent' ? (
                                  <>
                                    <FileSignature size={13} />
                                    <span>Review &amp; E-Sign</span>
                                  </>
                                ) : (
                                  <>
                                    <Printer size={13} />
                                    <span>View / Save PDF</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>

                {inboxNotice && (
                  <p
                    className={
                      inboxNotice.type === 'error'
                        ? 'veloras-portal-error'
                        : 'veloras-saved-notice'
                    }
                    style={{ margin: '0 20px 12px', maxWidth: 'none' }}
                    role="status"
                  >
                    {inboxNotice.text}
                  </p>
                )}

                <form
                  className="veloras-inbox-composer"
                  onSubmit={handleClientReplySubmit}
                >
                  <div className="veloras-inbox-composer-meta">
                    <input
                      type="text"
                      className="form-field w-input"
                      placeholder="Optional subject (e.g. Question on Belgravia Townhouse)"
                      maxLength={180}
                      value={clientReplySubject}
                      onChange={(e) => setClientReplySubject(e.target.value)}
                    />
                  </div>
                  <div className="veloras-inbox-composer-row">
                    <textarea
                      rows={3}
                      className="form-field w-input"
                      placeholder="Write a confidential message to your Aurelian advisor..."
                      maxLength={6000}
                      value={clientReplyBody}
                      onChange={(e) => setClientReplyBody(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="veloras-portal-primary-btn"
                      disabled={sendingClientReply}
                    >
                      <Send size={14} />
                      <span>
                        {sendingClientReply ? 'Sending...' : 'Send Reply'}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {activeSection === 'favorites' && (
            <div className="veloras-portal-panel">
              {savedProperties.length === 0 ? (
                <div className="veloras-portal-empty">
                  <Heart size={30} />
                  <h3>No saved homes yet</h3>
                  <p>
                    Tap the heart icon on any residence to save it here and
                    compare your favorites across devices.
                  </p>
                  <button
                    type="button"
                    className="veloras-portal-primary-btn"
                    onClick={onBrowseProperties}
                  >
                    Search luxury homes
                  </button>
                </div>
              ) : (
                <div className="property-list">
                  {savedProperties.map((property) => (
                    <div key={property.id} className="veloras-saved-card-wrap">
                      <a
                        href={`/properties/${encodeURIComponent(property.slug)}`}
                        className="single-properties w-inline-block"
                        onClick={(e) => {
                          e.preventDefault();
                          onSelectProperty(property);
                        }}
                      >
                        <div className="properties-thumbnail-wrapper">
                          <img
                            src={property.image}
                            loading="lazy"
                            alt={property.title}
                            className="properties-image"
                          />
                        </div>
                        <div className="properties-content">
                          <div className="properties-price-wrapper">
                            <p className="properties-price">
                              {formatPropertyPrice(property)}
                            </p>
                            <p className="properties-category">
                              {property.category}
                            </p>
                          </div>
                          <p className="properties-name">{property.title}</p>
                          {property.location && (
                            <p className="veloras-portal-location-line">
                              <MapPin size={13} />
                              <span>{property.location}</span>
                            </p>
                          )}
                          <div className="properties-infos">
                            <div className="properties-info">
                              <img
                                src={VELORAS_ICONS.bed}
                                loading="lazy"
                                alt=""
                              />
                              <p className="properties-info-text">
                                {property.beds}
                              </p>
                            </div>
                            <div className="properties-info">
                              <img
                                src={VELORAS_ICONS.bath}
                                loading="lazy"
                                alt=""
                              />
                              <p className="properties-info-text">
                                {property.baths}
                              </p>
                            </div>
                            <div className="properties-info">
                              <img
                                src={VELORAS_ICONS.area}
                                loading="lazy"
                                alt=""
                              />
                              <p className="properties-info-text">
                                {property.sqft}
                              </p>
                            </div>
                          </div>
                        </div>
                      </a>

                      <div className="veloras-saved-card-actions">
                        <button
                          type="button"
                          className="veloras-portal-primary-btn sm"
                          onClick={() => onScheduleTour(property)}
                        >
                          Request a tour
                        </button>
                        <button
                          type="button"
                          className={`veloras-portal-outline-btn sm${
                            isInCompare(property.id) ? ' is-comparing' : ''
                          }`}
                          onClick={() => toggleCompareProperty(property)}
                        >
                          <Scale size={13} />
                          <span>
                            {isInCompare(property.id) ? 'Comparing' : 'Compare'}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="veloras-portal-danger-btn sm"
                          onClick={() => void toggleSavedProperty(property)}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'recently-viewed' && (
            <div className="veloras-portal-panel">
              {recentlyViewed.length === 0 ? (
                <div className="veloras-portal-empty">
                  <Home size={30} />
                  <h3>No recently viewed homes</h3>
                  <p>
                    Residences you open while browsing Aurelian Private Estates
                    will appear here automatically for quick comparison.
                  </p>
                  <button
                    type="button"
                    className="veloras-portal-primary-btn"
                    onClick={onBrowseProperties}
                  >
                    Browse listings
                  </button>
                </div>
              ) : (
                <div className="property-list">
                  {recentlyViewed.map((property) => (
                    <a
                      key={property.id}
                      href={`/properties/${encodeURIComponent(property.slug)}`}
                      className="single-properties w-inline-block"
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectProperty(property);
                      }}
                    >
                      <div className="properties-thumbnail-wrapper">
                        <img
                          src={property.image}
                          loading="lazy"
                          alt={property.title}
                          className="properties-image"
                        />
                      </div>
                      <div className="properties-content">
                        <div className="properties-price-wrapper">
                          <p className="properties-price">{property.price}</p>
                          <p className="properties-category">
                            {property.category}
                          </p>
                        </div>
                        <p className="properties-name">{property.title}</p>
                        <div className="properties-infos">
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.bed} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.beds}
                            </p>
                          </div>
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.bath} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.baths}
                            </p>
                          </div>
                          <div className="properties-info">
                            <img src={VELORAS_ICONS.area} loading="lazy" alt="" />
                            <p className="properties-info-text">
                              {property.sqft}
                            </p>
                          </div>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeSection === 'tours' && (
            <div className="veloras-portal-panel">
              {myShowings.length > 0 && (
                <div style={{ marginBottom: 28 }}>
                  <h2 className="veloras-dealroom-subheading">
                    <CalendarClock size={18} />
                    <span>Scheduled Private Showings &amp; Video Tours</span>
                  </h2>
                  <div className="veloras-inquiry-list">
                    {myShowings.map((shw) => (
                      <article key={shw.id} className="veloras-inquiry-card">
                        <div className="veloras-inquiry-top">
                          <div>
                            <div className="veloras-admin-row-badges" style={{ marginBottom: 6 }}>
                              <span className="veloras-source-badge">
                                {shw.tourType === 'video' ? (
                                  <>
                                    <Video size={12} style={{ marginRight: 4, display: 'inline' }} />
                                    Live Video Walkthrough
                                  </>
                                ) : (
                                  <>
                                    <MapPin size={12} style={{ marginRight: 4, display: 'inline' }} />
                                    In-Person Showing
                                  </>
                                )}
                              </span>
                              <span className="veloras-receipt-type-tag">
                                {shw.preferredDate} · {shw.preferredTime}
                              </span>
                            </div>
                            <h3 className="veloras-inquiry-title">
                              {shw.propertyTitle}
                            </h3>
                            <p className="veloras-inquiry-meta">
                              {shw.propertyLocation} · Assigned Advisor:{' '}
                              <strong>{shw.assignedAdvisor}</strong>
                            </p>
                          </div>
                          <span
                            className={`veloras-status-badge status-${
                              shw.status === 'confirmed'
                                ? 'scheduled'
                                : shw.status === 'completed'
                                  ? 'closed'
                                  : shw.status === 'rescheduled'
                                    ? 'in_review'
                                    : 'new'
                            }`}
                          >
                            {SHOWING_STATUS_LABELS[shw.status] || shw.status}
                          </span>
                        </div>
                        {shw.notes && (
                          <p className="veloras-inquiry-message">{shw.notes}</p>
                        )}
                        {shw.advisorNote && (
                          <div className="veloras-advisor-note-box">
                            <strong>Aurelian Advisor Confirmation</strong>
                            <p>{shw.advisorNote}</p>
                          </div>
                        )}
                        <div style={{ marginTop: 12 }}>
                          <button
                            type="button"
                            className="veloras-portal-outline-btn sm"
                            onClick={() =>
                              downloadShowingCalendarInvite({
                                propertyTitle: shw.propertyTitle,
                                propertyLocation: shw.propertyLocation,
                                preferredDate: shw.preferredDate,
                                preferredTime: shw.preferredTime,
                                tourType: shw.tourType,
                                assignedAdvisor: shw.assignedAdvisor,
                                advisorNote: shw.advisorNote,
                              })
                            }
                          >
                            <CalendarPlus size={14} />
                            <span>Add to Calendar (.ics)</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {myOffers.length > 0 && (
                <div style={{ marginBottom: 28 }}>
                  <h2 className="veloras-dealroom-subheading">
                    <FileSignature size={18} />
                    <span>Confidential Offers &amp; Letters of Intent ({myOffers.length})</span>
                  </h2>
                  <div className="veloras-inquiry-list">
                    {myOffers.map((offer) => (
                      <article key={offer.id} className="veloras-inquiry-card">
                        <div className="veloras-inquiry-top">
                          <div>
                            <div className="veloras-admin-row-badges" style={{ marginBottom: 6 }}>
                              <span className="veloras-source-badge">
                                {offer.referenceNumber}
                              </span>
                              <span className="veloras-receipt-type-tag">
                                {formatOfferCurrency(offer.offerAmount, offer.currency)}
                              </span>
                              <span className="veloras-receipt-type-tag">
                                {offer.closingTimeline}
                              </span>
                            </div>
                            <h3 className="veloras-inquiry-title">
                              {offer.propertyTitle}
                            </h3>
                            <p className="veloras-inquiry-meta">
                              {offer.propertyLocation} · {offer.financingType} · Earnest Deposit:{' '}
                              <strong>
                                {formatOfferCurrency(offer.earnestDeposit, offer.currency)}
                              </strong>
                            </p>
                          </div>
                          <span
                            className={`veloras-status-badge status-${
                              offer.status === 'accepted'
                                ? 'scheduled'
                                : offer.status === 'countered' || offer.status === 'under_review'
                                  ? 'in_review'
                                  : offer.status === 'declined' || offer.status === 'withdrawn'
                                    ? 'closed'
                                    : 'new'
                            }`}
                          >
                            {offer.status.replace('_', ' ')}
                          </span>
                        </div>
                        <ClosingMilestoneTracker
                          stage={offer.closingStage}
                          status={offer.status}
                        />
                        {offer.advisorNote && (
                          <div className="veloras-advisor-note-box">
                            <strong>Managing Partner Response / Counter-Terms</strong>
                            <p>{offer.advisorNote}</p>
                          </div>
                        )}
                        <div style={{ marginTop: 12 }}>
                          <button
                            type="button"
                            className="veloras-portal-outline-btn sm"
                            onClick={() => setSelectedOffer(offer)}
                          >
                            <Printer size={14} />
                            <span>View / Download Executed LOI PDF</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {myShowings.length === 0 &&
              myOffers.length === 0 &&
              myInquiries.length === 0 ? (
                <div className="veloras-portal-empty">
                  <CalendarClock size={30} />
                  <h3>No tours or offers submitted yet</h3>
                  <p>
                    Book an in-person private showing, live video walkthrough, or
                    submit a confidential Letter of Intent from any residence page
                    to track confirmations and partner responses here.
                  </p>
                  <button
                    type="button"
                    className="veloras-portal-primary-btn"
                    onClick={onBrowseProperties}
                  >
                    Find a home to tour
                  </button>
                </div>
              ) : (
                myInquiries.length > 0 && (
                  <div>
                    <h2 className="veloras-dealroom-subheading">
                      <Inbox size={18} />
                      <span>Private Advisory Inquiries</span>
                    </h2>
                    <div className="veloras-inquiry-list">
                      {myInquiries.map((inq) => {
                        const isEditing = editingInquiryId === inq.id;
                        return (
                          <article key={inq.id} className="veloras-inquiry-card">
                            <div className="veloras-inquiry-top">
                              <div>
                                <h3 className="veloras-inquiry-title">
                                  {inq.propertyTitle || inq.service}
                                </h3>
                                <p className="veloras-inquiry-meta">
                                  {inq.service}
                                  {inq.location ? ` · ${inq.location}` : ''}
                                  {inq.budget ? ` · ${inq.budget}` : ''}
                                </p>
                              </div>
                              <span
                                className={`veloras-status-badge status-${inq.status}`}
                              >
                                {STATUS_LABELS[inq.status] || inq.status}
                              </span>
                            </div>

                            <p className="veloras-inquiry-message">
                              {inq.message}
                            </p>

                            {inq.advisorNote && (
                              <div className="veloras-advisor-note-box">
                                <strong>Aurelian Advisor Note</strong>
                                <p>{inq.advisorNote}</p>
                              </div>
                            )}

                            {isEditing ? (
                              <div className="veloras-inquiry-edit-box">
                                <textarea
                                  className="form-field message w-input"
                                  rows={3}
                                  value={editingMessage}
                                  onChange={(e) =>
                                    setEditingMessage(e.target.value)
                                  }
                                />
                                <div className="veloras-inquiry-edit-actions">
                                  <button
                                    type="button"
                                    className="veloras-portal-primary-btn sm"
                                    onClick={() =>
                                      void handleSaveFollowUp(inq.id)
                                    }
                                  >
                                    Save update
                                  </button>
                                  <button
                                    type="button"
                                    className="veloras-portal-outline-btn sm"
                                    onClick={() => setEditingInquiryId(null)}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="veloras-portal-link-btn"
                                onClick={() => {
                                  setEditingInquiryId(inq.id);
                                  setEditingMessage(inq.message);
                                }}
                              >
                                Update preferred times or note
                              </button>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {activeSection === 'receipts' && (
            <div className="veloras-portal-panel">
              <h2 className="veloras-dealroom-subheading">
                <FileText size={18} />
                <span>Official Brokerage Receipts ({myReceipts.length})</span>
              </h2>

              {myReceipts.length === 0 ? (
                <div className="veloras-portal-empty" style={{ marginBottom: 28 }}>
                  <FileText size={28} />
                  <h3>No official receipts issued yet</h3>
                  <p>
                    Holding deposit receipts, earnest money confirmations,
                    reservation acknowledgments, lease receipts, and closing
                    statements issued by your Aurelian advisor will appear
                    here for instant PDF download.
                  </p>
                </div>
              ) : (
                <div className="veloras-receipt-list" style={{ marginBottom: 32 }}>
                  {myReceipts.map((rcpt) => (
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
                          {rcpt.propertyAddress} · {rcpt.paymentMethod} ·{' '}
                          {rcpt.transactionDate}
                        </p>
                      </div>
                      <div className="veloras-admin-row-actions">
                        <button
                          type="button"
                          className="veloras-portal-primary-btn sm"
                          onClick={() => setSelectedReceipt(rcpt)}
                        >
                          <Printer size={14} />
                          <span>View &amp; Download PDF</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Dispatched POAs & Legal Instruments */}
              {myLegalDocuments.length > 0 && (
                <div className="veloras-dealroom-box" style={{ marginBottom: 24 }}>
                  <div className="veloras-dealroom-head">
                    <div>
                      <h2
                        className="veloras-dealroom-subheading"
                        style={{ marginBottom: 4 }}
                      >
                        <FileSignature size={18} />
                        <span>
                          Power of Attorney &amp; Legal Instruments (
                          {myLegalDocuments.length})
                        </span>
                      </h2>
                      <p className="veloras-dealroom-copy">
                        Formal legal documents dispatched by Aurelian Private
                        Estates for electronic execution and archival.
                      </p>
                    </div>
                  </div>
                  <div className="veloras-receipt-list">
                    {myLegalDocuments.map((ldoc) => (
                      <article key={ldoc.id} className="veloras-receipt-card">
                        <div className="veloras-receipt-card-main">
                          <div className="veloras-admin-row-badges">
                            <span className="veloras-source-badge">
                              {ldoc.docNumber}
                            </span>
                            <span className="veloras-receipt-mini-status">
                              {ldoc.status === 'signed'
                                ? 'Executed & Signed'
                                : ldoc.status === 'void'
                                  ? 'Voided'
                                  : 'Awaiting Signature'}
                            </span>
                          </div>
                          <h3 className="veloras-admin-row-title">
                            {ldoc.title}
                          </h3>
                          <p className="veloras-admin-row-meta">
                            {ldoc.propertyReference || 'Confidential Mandate'} ·{' '}
                            {ldoc.jurisdiction}
                            {ldoc.signedAt
                              ? ` · Signed ${ldoc.signedAt.toDate().toLocaleDateString('en-US', { dateStyle: 'medium' })}`
                              : ''}
                          </p>
                        </div>
                        <div className="veloras-admin-row-actions">
                          <button
                            type="button"
                            className={
                              ldoc.status === 'sent'
                                ? 'veloras-portal-primary-btn sm'
                                : 'veloras-portal-outline-btn sm'
                            }
                            onClick={() => setSelectedLegalDoc(ldoc)}
                          >
                            {ldoc.status === 'sent' ? (
                              <>
                                <FileSignature size={14} />
                                <span>Review &amp; E-Sign</span>
                              </>
                            ) : (
                              <>
                                <Printer size={14} />
                                <span>View &amp; Download PDF</span>
                              </>
                            )}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Private Client Deal Room & Document Vault */}
              <div className="veloras-dealroom-box">
                <div className="veloras-dealroom-head">
                  <div>
                    <h2 className="veloras-dealroom-subheading" style={{ marginBottom: 4 }}>
                      <FolderLock size={18} />
                      <span>Private Deal Room &amp; Secure Document Vault</span>
                    </h2>
                    <p className="veloras-dealroom-copy">
                      Contracts, disclosures, inspection reports, and escrow
                      instructions shared by your advisor — plus secure upload
                      for your Proof of Funds, pre-approval letter, or ID.
                    </p>
                  </div>
                </div>

                {docNotice && (
                  <p
                    className={
                      docNotice.type === 'error'
                        ? 'veloras-portal-error'
                        : 'veloras-saved-notice'
                    }
                    style={{ marginBottom: 14, maxWidth: 'none' }}
                    role="status"
                  >
                    {docNotice.text}
                  </p>
                )}

                <form
                  className="veloras-dealroom-upload-form"
                  onSubmit={handleClientDocUpload}
                >
                  <div className="veloras-admin-form-grid">
                    <div className="single-field-wrapper">
                      <label htmlFor="client-doc-cat">Document Category</label>
                      <select
                        id="client-doc-cat"
                        className="form-field w-select"
                        value={docCategory}
                        onChange={(e) => setDocCategory(e.target.value)}
                      >
                        {DEAL_ROOM_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="single-field-wrapper">
                      <label htmlFor="client-doc-title">Document Title</label>
                      <input
                        id="client-doc-title"
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Private Bank Proof of Funds Letter"
                        maxLength={180}
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                      />
                    </div>
                    <div className="single-field-wrapper veloras-field-span-2">
                      <label htmlFor="client-doc-file">
                        Upload File (PDF, JPG, PNG, WebP · Max 15 MB)
                      </label>
                      <input
                        ref={dealDocInputRef}
                        id="client-doc-file"
                        type="file"
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        className="form-field w-input"
                        style={{ paddingTop: 10 }}
                        onChange={(e) =>
                          setDocFile(e.target.files?.[0] || null)
                        }
                      />
                    </div>
                    <div className="single-field-wrapper veloras-field-span-2">
                      <label htmlFor="client-doc-notes">
                        Optional Note to Advisor
                      </label>
                      <input
                        id="client-doc-notes"
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Updated liquidity confirmation for Beverly Hills offer"
                        maxLength={400}
                        value={docNotes}
                        onChange={(e) => setDocNotes(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="veloras-form-footer-row">
                    <button
                      type="submit"
                      className="veloras-portal-primary-btn sm"
                      disabled={docUploading}
                    >
                      <Upload size={14} />
                      <span>
                        {docUploading
                          ? 'Encrypting & Uploading...'
                          : 'Upload to Private Deal Room'}
                      </span>
                    </button>
                  </div>
                </form>

                {myDocuments.length === 0 ? (
                  <p className="veloras-dealroom-empty">
                    No Deal Room files shared yet. Uploaded verification
                    documents and advisor-shared contracts will appear here.
                  </p>
                ) : (
                  <div className="veloras-receipt-list" style={{ marginTop: 18 }}>
                    {myDocuments.map((doc) => (
                      <article key={doc.id} className="veloras-receipt-card">
                        <div className="veloras-receipt-card-main">
                          <div className="veloras-admin-row-badges">
                            <span className="veloras-source-badge">
                              {doc.category}
                            </span>
                            <span className="veloras-receipt-type-tag">
                              {doc.uploadedByRole === 'admin'
                                ? 'Shared by Aurelian Advisor'
                                : 'Uploaded by You'}
                            </span>
                          </div>
                          <h3 className="veloras-admin-row-title">
                            {doc.title}
                          </h3>
                          <p className="veloras-admin-row-meta">
                            {doc.fileName || 'Secure File'}
                            {doc.notes ? ` · ${doc.notes}` : ''}
                          </p>
                        </div>
                        <div className="veloras-admin-row-actions">
                          <button
                            type="button"
                            className="veloras-portal-primary-btn sm"
                            disabled={docOpeningId === doc.id}
                            onClick={() =>
                              void handleOpenSecureDocument(doc.id, doc.fileUrl)
                            }
                          >
                            <Download size={14} />
                            <span>
                              {docOpeningId === doc.id
                                ? 'Unlocking...'
                                : 'Open Document'}
                            </span>
                          </button>
                          {doc.uploadedByRole === 'client' && (
                            <button
                              type="button"
                              className="veloras-portal-danger-btn sm"
                              onClick={() => void deleteClientDocument(doc.id)}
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
            </div>
          )}

          {activeSection === 'your-team' && (
            <div className="veloras-portal-panel">
              <p className="veloras-zteam-intro">
                Connect directly with Aurelian Private Estates senior real
                estate advisors for private showings, off-market sourcing, and
                valuation guidance.
              </p>
              <div className="veloras-zteam-grid">
                {VELORAS_AGENTS.slice(0, 6).map((agent) => (
                  <article key={agent.slug} className="veloras-zteam-card">
                    <img
                      src={agent.image}
                      alt={agent.name}
                      className="veloras-zteam-photo"
                    />
                    <div className="veloras-zteam-info">
                      <h3 className="veloras-zteam-name">{agent.name}</h3>
                      <p className="veloras-zteam-role">{agent.designation}</p>
                      <p className="veloras-zteam-contact">{agent.phone}</p>
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => onOpenAgent(agent.slug)}
                      >
                        View advisor profile
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'updates' && (
            <div className="veloras-portal-panel">
              {!isAdmin && !myOffMarketAccess?.ndaAccepted ? (
                <div className="veloras-nda-gate-card">
                  <div className="veloras-nda-gate-head">
                    <div className="veloras-nda-lock-badge">
                      <Lock size={18} />
                    </div>
                    <div>
                      <p className="veloras-nda-kicker">
                        CONFIDENTIAL PRIVATE VAULT
                      </p>
                      <h2 className="veloras-nda-title">
                        Mutual Confidentiality Agreement &amp; Proof of Funds
                      </h2>
                      <p className="veloras-nda-sub">
                        To protect seller privacy, Aurelian Private Estates
                        pocket listings and off-market dossiers require a
                        one-time digital Non-Disclosure acknowledgment. You may
                        also attach Proof of Funds for priority verification.
                      </p>
                    </div>
                  </div>

                  <div className="veloras-nda-terms-box">
                    <p>
                      <strong>Summary of Confidentiality Obligations:</strong>{' '}
                      By signing below, I agree not to disclose, redistribute,
                      or publicly reference the street addresses, ownership
                      identities, offering memoranda, floor plans, or pricing
                      for any Aurelian Off-Market Estate without prior written
                      consent from Aurelian Private Estates.
                    </p>
                  </div>

                  {ndaNotice && (
                    <p
                      className={
                        ndaNotice.type === 'error'
                          ? 'veloras-portal-error'
                          : 'veloras-saved-notice'
                      }
                      style={{ marginBottom: 14, maxWidth: 'none' }}
                      role="status"
                    >
                      {ndaNotice.text}
                    </p>
                  )}

                  <form
                    className="veloras-nda-form"
                    onSubmit={handleSubmitNda}
                  >
                    <div className="veloras-admin-form-grid">
                      <div className="single-field-wrapper">
                        <label htmlFor="nda-legal-name">
                          Full Legal Name (Digital Signature) *
                        </label>
                        <input
                          id="nda-legal-name"
                          type="text"
                          className="form-field w-input"
                          placeholder="Full legal name"
                          required
                          value={ndaLegalName}
                          onChange={(e) => setNdaLegalName(e.target.value)}
                        />
                      </div>
                      <div className="single-field-wrapper">
                        <label htmlFor="nda-pof-file">
                          Optional Proof of Funds / Bank Letter (PDF or Image)
                        </label>
                        <input
                          ref={pofInputRef}
                          id="nda-pof-file"
                          type="file"
                          accept="application/pdf,image/jpeg,image/png,image/webp"
                          className="form-field w-input"
                          style={{ paddingTop: 10 }}
                          onChange={(e) =>
                            setPofFile(e.target.files?.[0] || null)
                          }
                        />
                      </div>
                    </div>

                    <label className="veloras-checkbox-row" style={{ marginTop: 14 }}>
                      <input
                        type="checkbox"
                        checked={ndaAgreed}
                        onChange={(e) => setNdaAgreed(e.target.checked)}
                      />
                      <span>
                        I accept the Aurelian Private Estates Off-Market
                        Confidentiality &amp; Non-Disclosure Agreement.
                      </span>
                    </label>

                    <div className="veloras-form-footer-row">
                      <button
                        type="submit"
                        className="veloras-portal-primary-btn"
                        disabled={ndaSubmitting}
                      >
                        <ShieldCheck size={16} />
                        <span>
                          {ndaSubmitting
                            ? 'Recording NDA...'
                            : 'Sign NDA & Unlock Off-Market Vault'}
                        </span>
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  <div className="veloras-nda-status-strip">
                    <div className="veloras-nda-status-left">
                      <CheckCircle2 size={18} />
                      <div>
                        <strong>
                          {isAdmin
                            ? 'Admin Vault Clearance Active'
                            : 'Confidentiality Agreement Signed'}
                        </strong>
                        <span>
                          {isAdmin
                            ? 'Full access to all off-market estates'
                            : myOffMarketAccess?.pofStatus === 'verified'
                              ? 'Proof of Funds Verified by Aurelian Private Desk'
                              : myOffMarketAccess?.pofStatus === 'submitted'
                                ? `Proof of Funds Submitted (${myOffMarketAccess.pofFileName || 'On File'}) — Pending Desk Review`
                                : 'NDA active · Optional Proof of Funds can be uploaded anytime in your Deal Room'}
                        </span>
                      </div>
                    </div>
                    {!isAdmin && myOffMarketAccess?.pofStatus !== 'verified' && (
                      <button
                        type="button"
                        className="veloras-portal-outline-btn sm"
                        onClick={() => onChangeSection('receipts')}
                      >
                        Upload Proof of Funds
                      </button>
                    )}
                  </div>

                  {offMarketListings.length === 0 ? (
                    <div className="veloras-portal-empty">
                      <KeyRound size={30} />
                      <h3>Private off-market feed</h3>
                      <p>
                        Your confidentiality clearance is active. Discreet
                        pocket listings and private drops published by Aurelian
                        advisors will appear here exclusively.
                      </p>
                    </div>
                  ) : (
                    <div className="property-list">
                      {offMarketListings.map((property) => (
                        <a
                          key={property.id}
                          href={`/properties/${encodeURIComponent(property.slug)}`}
                          className="single-properties w-inline-block"
                          onClick={(e) => {
                            e.preventDefault();
                            onSelectProperty(property);
                          }}
                        >
                          <div className="properties-thumbnail-wrapper">
                            <img
                              src={property.image}
                              loading="lazy"
                              alt={property.title}
                              className="properties-image"
                            />
                          </div>
                          <div className="properties-content">
                            <div className="properties-price-wrapper">
                              <p className="properties-price">
                                {property.price}
                              </p>
                              <p className="properties-category">Off-Market</p>
                            </div>
                            <p className="properties-name">{property.title}</p>
                            <div className="properties-infos">
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.bed}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {property.beds}
                                </p>
                              </div>
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.bath}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {property.baths}
                                </p>
                              </div>
                              <div className="properties-info">
                                <img
                                  src={VELORAS_ICONS.area}
                                  loading="lazy"
                                  alt=""
                                />
                                <p className="properties-info-text">
                                  {property.sqft}
                                </p>
                              </div>
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* Saved Search Criteria & Private Acquisition Briefs */}
              <div className="veloras-saved-search-section">
                <div className="veloras-dealroom-head">
                  <div>
                    <h2 className="veloras-dealroom-subheading" style={{ marginBottom: 4 }}>
                      <BellRing size={18} />
                      <span>
                        Saved Search Alerts &amp; Buyer Acquisition Briefs (
                        {mySavedSearches.length})
                      </span>
                    </h2>
                    <p className="veloras-dealroom-copy">
                      Register your exact target enclaves, budget, and bedroom
                      minimums. Our managing partners match incoming pocket
                      listings directly against active buyer briefs.
                    </p>
                  </div>
                </div>

                {alertNotice && (
                  <p
                    className={
                      alertNotice.type === 'error'
                        ? 'veloras-portal-error'
                        : 'veloras-saved-notice'
                    }
                    style={{ marginBottom: 14, maxWidth: 'none' }}
                    role="status"
                  >
                    {alertNotice.text}
                  </p>
                )}

                <form
                  className="veloras-dealroom-upload-form"
                  onSubmit={handleCreateSavedSearch}
                >
                  <div className="veloras-admin-form-grid">
                    <div className="single-field-wrapper">
                      <label htmlFor="saved-search-label">
                        Acquisition Brief Title *
                      </label>
                      <input
                        id="saved-search-label"
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Mayfair Townhouse or Malibu Oceanfront"
                        required
                        value={alertLabel}
                        onChange={(e) => setAlertLabel(e.target.value)}
                      />
                    </div>
                    <div className="single-field-wrapper">
                      <label htmlFor="saved-search-regions">
                        Target Cities / Neighborhoods *
                      </label>
                      <input
                        id="saved-search-regions"
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Mayfair, Belgravia, Beverly Hills, Tribeca"
                        required
                        value={alertRegions}
                        onChange={(e) => setAlertRegions(e.target.value)}
                      />
                    </div>
                    <div className="single-field-wrapper">
                      <label htmlFor="saved-search-min">Minimum Budget</label>
                      <input
                        id="saved-search-min"
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. $5,000,000"
                        value={alertMinBudget}
                        onChange={(e) => setAlertMinBudget(e.target.value)}
                      />
                    </div>
                    <div className="single-field-wrapper">
                      <label htmlFor="saved-search-max">Maximum Budget</label>
                      <input
                        id="saved-search-max"
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. $18,000,000"
                        value={alertMaxBudget}
                        onChange={(e) => setAlertMaxBudget(e.target.value)}
                      />
                    </div>
                    <div className="single-field-wrapper">
                      <label htmlFor="saved-search-curr">Currency &amp; Min Beds</label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <select
                          id="saved-search-curr"
                          className="form-field w-select"
                          value={alertCurrency}
                          onChange={(e) =>
                            setAlertCurrency(
                              e.target.value as 'USD' | 'GBP' | 'EUR' | 'CAD'
                            )
                          }
                        >
                          <option value="USD">USD ($)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="CAD">CAD (CA$)</option>
                        </select>
                        <select
                          aria-label="Minimum bedrooms"
                          className="form-field w-select"
                          value={alertMinBeds}
                          onChange={(e) => setAlertMinBeds(e.target.value)}
                        >
                          <option value="0">Any Beds</option>
                          <option value="2">2+ Beds</option>
                          <option value="3">3+ Beds</option>
                          <option value="4">4+ Beds</option>
                          <option value="5">5+ Beds</option>
                          <option value="6">6+ Beds</option>
                        </select>
                      </div>
                    </div>
                    <div className="single-field-wrapper">
                      <label htmlFor="saved-search-status">Mandate Type</label>
                      <select
                        id="saved-search-status"
                        className="form-field w-select"
                        value={alertStatus}
                        onChange={(e) =>
                          setAlertStatus(
                            e.target.value as 'For Sale' | 'For Rent' | 'Both'
                          )
                        }
                      >
                        <option value="For Sale">Acquisition (For Sale)</option>
                        <option value="For Rent">Private Lease (For Rent)</option>
                        <option value="Both">Acquisition &amp; Lease</option>
                      </select>
                    </div>
                    <div className="single-field-wrapper veloras-field-span-2">
                      <label htmlFor="saved-search-notes">
                        Architectural / Lifestyle Criteria (Optional)
                      </label>
                      <input
                        id="saved-search-notes"
                        type="text"
                        className="form-field w-input"
                        placeholder="e.g. Private dock, gated motor court, helipad, or full-floor penthouse"
                        value={alertNotes}
                        onChange={(e) => setAlertNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  <label className="veloras-checkbox-row" style={{ marginTop: 12 }}>
                    <input
                      type="checkbox"
                      checked={alertOffMarket}
                      onChange={(e) => setAlertOffMarket(e.target.checked)}
                    />
                    <span>
                      Prioritize discreet off-market pocket listings matching
                      this brief
                    </span>
                  </label>

                  <div className="veloras-form-footer-row">
                    <button
                      type="submit"
                      className="veloras-portal-primary-btn sm"
                      disabled={alertSaving}
                    >
                      <BellPlus size={14} />
                      <span>
                        {alertSaving
                          ? 'Saving Alert...'
                          : 'Save Acquisition Brief'}
                      </span>
                    </button>
                  </div>
                </form>

                {mySavedSearches.length > 0 && (
                  <div className="veloras-receipt-list" style={{ marginTop: 16 }}>
                    {mySavedSearches.map((srch) => (
                      <article key={srch.id} className="veloras-receipt-card">
                        <div className="veloras-receipt-card-main">
                          <div className="veloras-admin-row-badges">
                            <span className="veloras-source-badge">
                              {srch.propertyStatus}
                            </span>
                            <span className="veloras-receipt-type-tag">
                              {srch.currency}
                            </span>
                            {srch.minBeds > 0 && (
                              <span className="veloras-receipt-type-tag">
                                {srch.minBeds}+ Beds
                              </span>
                            )}
                            {srch.offMarketPriority && (
                              <span className="veloras-vis-badge vis-off_market">
                                Off-Market Priority
                              </span>
                            )}
                          </div>
                          <h3 className="veloras-admin-row-title">
                            {srch.label}
                          </h3>
                          <p className="veloras-admin-row-meta">
                            Markets: <strong>{srch.regions}</strong>
                            {srch.minBudget || srch.maxBudget
                              ? ` · Budget: ${srch.minBudget || 'Any'} – ${srch.maxBudget || 'No Cap'}`
                              : ''}
                            {srch.notes ? ` · ${srch.notes}` : ''}
                          </p>
                        </div>
                        <div className="veloras-admin-row-actions">
                          <button
                            type="button"
                            className="veloras-portal-danger-btn sm"
                            onClick={() => void deleteSavedSearch(srch.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === 'account-settings' && (
            <div className="veloras-portal-panel">
              <form
                className="veloras-portal-form-card"
                onSubmit={handleProfileSubmit}
              >
                <div className="veloras-zsettings-header">
                  <SlidersHorizontal size={20} />
                  <h2 className="veloras-form-heading" style={{ margin: 0 }}>
                    Client &amp; Renter Profile
                  </h2>
                </div>
                <p className="veloras-zsettings-email">
                  Signed in as <strong>{user.email}</strong>
                </p>

                <div className="veloras-avatar-uploader-card">
                  <div className="veloras-avatar-uploader-preview-wrap">
                    <button
                      type="button"
                      className="veloras-avatar-uploader-circle"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={uploadingAvatar || removingAvatar}
                      aria-label="Upload profile photo"
                    >
                      {activeAvatarUrl && !avatarImgError ? (
                        <img
                          src={activeAvatarUrl}
                          alt={profile?.displayName || 'Profile photo'}
                          onError={() => setAvatarImgError(true)}
                        />
                      ) : (
                        <span>{profileInitials}</span>
                      )}
                      <span className="veloras-avatar-uploader-overlay" aria-hidden="true">
                        <Camera size={16} />
                      </span>
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="veloras-sr-only"
                      onChange={handleAvatarFileChange}
                    />
                  </div>

                  <div className="veloras-avatar-uploader-meta">
                    <h3>Profile Photo</h3>
                    <p>
                      Displayed in your navigation bar, Client Portal, and advisor
                      conversations. JPG, PNG, or WebP up to 8 MB.
                    </p>
                    <div className="veloras-avatar-uploader-actions">
                      <button
                        type="button"
                        className="veloras-portal-primary-btn"
                        disabled={uploadingAvatar || removingAvatar}
                        onClick={() => avatarInputRef.current?.click()}
                      >
                        <Upload size={14} />
                        <span>
                          {uploadingAvatar
                            ? 'Uploading photo...'
                            : activeAvatarUrl
                              ? 'Change Photo'
                              : 'Upload Photo'}
                        </span>
                      </button>
                      {activeAvatarUrl && (
                        <button
                          type="button"
                          className="veloras-portal-ghost-btn"
                          disabled={uploadingAvatar || removingAvatar}
                          onClick={() => void handleRemoveAvatar()}
                        >
                          <Trash2 size={14} />
                          <span>{removingAvatar ? 'Removing...' : 'Remove'}</span>
                        </button>
                      )}
                    </div>
                    {avatarNotice && (
                      <p
                        className={
                          avatarNotice.type === 'error'
                            ? 'veloras-avatar-notice is-error'
                            : 'veloras-avatar-notice is-success'
                        }
                      >
                        {avatarNotice.text}
                      </p>
                    )}
                  </div>
                </div>

                <div className="veloras-admin-form-grid">
                  <div className="single-field-wrapper">
                    <label htmlFor="client-name">Full Name</label>
                    <input
                      id="client-name"
                      type="text"
                      className="form-field w-input"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="client-phone">Direct Phone</label>
                    <input
                      id="client-phone"
                      type="tel"
                      className="form-field w-input"
                      placeholder="+1 645 219 1559"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="client-regions">Preferred Markets</label>
                    <input
                      id="client-regions"
                      type="text"
                      className="form-field w-input"
                      placeholder="Malibu, Beverly Hills, Manhattan"
                      value={preferredRegions}
                      onChange={(e) => setPreferredRegions(e.target.value)}
                    />
                  </div>
                  <div className="single-field-wrapper">
                    <label htmlFor="client-budget">Target Budget</label>
                    <select
                      id="client-budget"
                      className="form-field w-select"
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                    >
                      <option value="">Select target budget</option>
                      <option value="$1M – $3M">$1M – $3M</option>
                      <option value="$3M – $7M">$3M – $7M</option>
                      <option value="$7M – $15M">$7M – $15M</option>
                      <option value="$15M+">$15M+</option>
                    </select>
                  </div>
                </div>

                <div className="veloras-form-footer-row">
                  <button
                    type="submit"
                    className="veloras-portal-primary-btn"
                    disabled={savingProfile}
                  >
                    {savingProfile ? 'Saving...' : 'Save account settings'}
                  </button>
                  {profileSavedNotice && (
                    <span className="veloras-saved-notice">
                      Account settings updated.
                    </span>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Zillow-style 5-tab mobile bottom navigation bar */}
      <nav
        className="veloras-zbottom-nav"
        aria-label="Client dashboard navigation"
      >
        <button
          type="button"
          className="veloras-zbottom-item"
          onClick={onBrowseProperties}
        >
          <Search size={20} />
          <span>Search</span>
        </button>
        <button
          type="button"
          className={`veloras-zbottom-item${
            activeSection === 'updates' ? ' is-active' : ''
          }`}
          onClick={() => onChangeSection('updates')}
        >
          <SearchCheck size={20} />
          <span>Updates</span>
        </button>
        <button
          type="button"
          className={`veloras-zbottom-item${
            activeSection === 'favorites' ? ' is-active' : ''
          }`}
          onClick={() => onChangeSection('favorites')}
        >
          <Heart size={20} />
          <span>Favorites</span>
        </button>
        <button
          type="button"
          className={`veloras-zbottom-item${
            activeSection === 'your-home' ? ' is-active' : ''
          }`}
          onClick={() => onChangeSection('your-home')}
        >
          <Home size={20} />
          <span>Plan</span>
        </button>
        <button
          type="button"
          className={`veloras-zbottom-item${
            activeSection === 'inbox' ? ' is-active' : ''
          }`}
          onClick={() => onChangeSection('inbox')}
        >
          <Inbox size={20} />
          <span>
            Inbox{inboxAttentionCount > 0 ? ` (${inboxAttentionCount})` : ''}
          </span>
        </button>
      </nav>
      <ReceiptDocumentModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
      <ExecutedLoiPreviewModal
        offer={selectedOffer}
        onClose={() => setSelectedOffer(null)}
      />
      {selectedLegalDoc && (
        <LegalDocumentSignModal
          document={selectedLegalDoc}
          canSign={selectedLegalDoc.status === 'sent'}
          defaultSignerName={
            profile?.displayName || user?.displayName || selectedLegalDoc.principalName
          }
          onClose={() => setSelectedLegalDoc(null)}
          onSign={signClientLegalDocument}
        />
      )}
    </section>
  );
}
