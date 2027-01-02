import React, { useEffect, useRef, useState } from 'react';
import { Globe, Search } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import {
  CURRENCY_OPTIONS,
  useCurrency,
  type DisplayCurrency,
} from '../context/CurrencyContext';
import {
  VELORAS_ICONS,
  VELORAS_IMAGES,
  type VelorasProperty,
} from '../data/velorasData';
import type { DashboardSectionKey } from './ClientDashboardPage';
import { BrandLogo } from './BrandLogo';
import { GlobalSearchModal } from './GlobalSearchModal';
import { VelorasButton } from './VelorasButton';

export interface CartItem {
  property: VelorasProperty;
  quantity: number;
}

export type VelorasRoute =
  | '/'
  | '/buy'
  | '/sell'
  | '/rent'
  | '/new-development'
  | '/about'
  | '/contact'
  | '/agents'
  | '/blogs'
  | '/license'
  | '/careers'
  | '/privacy'
  | '/terms'
  | '/login'
  | '/dashboard'
  | '/admin';

interface NavbarProps {
  currentRoute: VelorasRoute;
  searchableProperties: VelorasProperty[];
  cartItems?: CartItem[];
  onRemoveCartItem?: (propertyId: string) => void;
  onClearCart?: () => void;
  onNavigateRoute: (route: VelorasRoute) => void;
  onNavigateSection: (sectionId: string, categoryFilter?: string | null) => void;
  onOpenDashboardSection: (section: DashboardSectionKey) => void;
  onOpenProperty: (property: VelorasProperty) => void;
  firstProperty: VelorasProperty;
}

function getUserInitials(name?: string | null, email?: string | null): string {
  const source = (name || '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const mail = (email || '').trim();
  return mail ? mail.slice(0, 2).toUpperCase() : 'AP';
}

export function Navbar({
  currentRoute,
  searchableProperties,
  onNavigateRoute,
  onNavigateSection,
  onOpenDashboardSection,
  onOpenProperty,
  firstProperty,
}: NavbarProps) {
  const { user, isAdmin, profile, signOut } = useFirebase();
  const { currency, setCurrency } = useCurrency();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  const [avatarImgError, setAvatarImgError] = useState(false);

  const initials = getUserInitials(
    profile?.displayName || user?.displayName,
    user?.email
  );
  const avatarUrl = profile?.avatarUrl || user?.photoURL || '';

  useEffect(() => {
    setAvatarImgError(false);
  }, [avatarUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
        setSearchOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth > 1180) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  function handleProfileSectionClick(section: DashboardSectionKey) {
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    onOpenDashboardSection(section);
  }

  function handleNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string,
    categoryFilter?: string | null
  ) {
    e.preventDefault();
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    onNavigateSection(sectionId, categoryFilter);
  }

  function handleRouteClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    route: VelorasRoute
  ) {
    e.preventDefault();
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    onNavigateRoute(route);
  }

  return (
    <div className="header">
      <div
        role="banner"
        data-collapse="medium"
        data-animation="default"
        className="navbar-section w-nav"
      >
        <div className="nav-container w-container">
          <div className="nav-wrapper">
            <a
              href="/"
              aria-current={currentRoute === '/' ? 'page' : undefined}
              className={`nav-logo w-nav-brand${
                currentRoute === '/' ? ' w--current' : ''
              }`}
              aria-label="home"
              onClick={(e) => handleRouteClick(e, '/')}
            >
              <BrandLogo variant="nav" className="primary-site-logo" />
            </a>

            <div className="nav-right">
              <nav role="navigation" className="menu-wrapper w-nav-menu">
                <div className="menu-content-wrapper">
                  <div className="menu-item-wrapper">
                    <div className="menu-items">
                      <div
                        ref={dropdownRef}
                        className="all-pages w-dropdown"
                        onMouseEnter={() => setDropdownOpen(true)}
                        onMouseLeave={() => setDropdownOpen(false)}
                      >
                        <div
                          className={`dropdown-toggle w-dropdown-toggle${
                            dropdownOpen ? ' w--open' : ''
                          }`}
                          id="w-dropdown-toggle-0"
                          aria-controls="w-dropdown-list-0"
                          aria-haspopup="menu"
                          aria-expanded={dropdownOpen}
                          role="button"
                          tabIndex={0}
                          onClick={() => setDropdownOpen((prev) => !prev)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setDropdownOpen((prev) => !prev);
                            }
                          }}
                        >
                          <div className="nav-dropdown-text">All Pages</div>
                          <div
                            className="dropdown-icon w-icon-dropdown-toggle"
                            aria-hidden="true"
                          />
                        </div>

                        <nav
                          className={`dropdown-list w-dropdown-list${
                            dropdownOpen ? ' w--open' : ''
                          }`}
                          id="w-dropdown-list-0"
                          aria-labelledby="w-dropdown-toggle-0"
                        >
                          <div className="menu-inner">
                            <div className="nav-list-wrapper">
                              <div className="menu-link-wrapper">
                                <div className="menu-left">
                                  <div className="nav-list">
                                    <a
                                      href="/"
                                      aria-current={
                                        currentRoute === '/'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) => handleRouteClick(e, '/')}
                                    >
                                      Homepage
                                    </a>
                                    <a
                                      href="/about"
                                      aria-current={
                                        currentRoute === '/about'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/about'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/about')
                                      }
                                    >
                                      About Us
                                    </a>
                                    <a
                                      href="/agents"
                                      aria-current={
                                        currentRoute === '/agents'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/agents'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/agents')
                                      }
                                    >
                                      Agents
                                    </a>
                                    <a
                                      href="/blogs"
                                      aria-current={
                                        currentRoute === '/blogs'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/blogs'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/blogs')
                                      }
                                    >
                                      Blogs
                                    </a>
                                    <a
                                      href="#virtual-tour"
                                      className="single-nav"
                                      onClick={(e) =>
                                        handleNavClick(e, 'virtual-tour')
                                      }
                                    >
                                      Virtual Tour
                                    </a>
                                    <a
                                      href="/careers"
                                      aria-current={
                                        currentRoute === '/careers'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/careers'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/careers')
                                      }
                                    >
                                      Careers
                                    </a>
                                  </div>

                                  <div className="nav-list">
                                    <a
                                      href="/buy"
                                      aria-current={
                                        currentRoute === '/buy'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/buy'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/buy')
                                      }
                                    >
                                      Buy Properties
                                    </a>
                                    <a
                                      href="/rent"
                                      aria-current={
                                        currentRoute === '/rent'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/rent'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/rent')
                                      }
                                    >
                                      Rent Properties
                                    </a>
                                    <a
                                      href="/sell"
                                      aria-current={
                                        currentRoute === '/sell'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/sell'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/sell')
                                      }
                                    >
                                      Sell Properties
                                    </a>
                                    <a
                                      href="#premium-properties"
                                      className="single-nav"
                                      onClick={(e) =>
                                        handleNavClick(e, 'premium-properties')
                                      }
                                    >
                                      Coming Soon
                                    </a>
                                    <a
                                      href="#properties"
                                      className="single-nav"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setDropdownOpen(false);
                                        onOpenProperty(firstProperty);
                                      }}
                                    >
                                      Property Details
                                    </a>
                                    <a
                                      href="/new-development"
                                      aria-current={
                                        currentRoute === '/new-development'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/new-development'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/new-development')
                                      }
                                    >
                                      New Development
                                    </a>
                                    <a
                                      href="#locations"
                                      className="single-nav"
                                      onClick={(e) =>
                                        handleNavClick(e, 'locations')
                                      }
                                    >
                                      Our Regions
                                    </a>
                                    <a
                                      href="/contact"
                                      aria-current={
                                        currentRoute === '/contact'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/contact'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/contact')
                                      }
                                    >
                                      Contact Us
                                    </a>
                                  </div>

                                  <div className="nav-list">
                                    <a
                                      href={user ? '/dashboard' : '/login'}
                                      aria-current={
                                        currentRoute === '/dashboard' ||
                                        currentRoute === '/login'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/dashboard' ||
                                        currentRoute === '/login'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(
                                          e,
                                          user ? '/dashboard' : '/login'
                                        )
                                      }
                                    >
                                      {user ? 'Client Portal' : 'Sign in'}
                                    </a>
                                    {isAdmin && (
                                      <a
                                        href="/admin"
                                        aria-current={
                                          currentRoute === '/admin'
                                            ? 'page'
                                            : undefined
                                        }
                                        className={`single-nav${
                                          currentRoute === '/admin'
                                            ? ' w--current'
                                            : ''
                                        }`}
                                        onClick={(e) =>
                                          handleRouteClick(e, '/admin')
                                        }
                                      >
                                        Admin Studio
                                      </a>
                                    )}
                                    <a
                                      href="#search"
                                      className="single-nav"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setDropdownOpen(false);
                                        setSearchOpen(true);
                                      }}
                                    >
                                      Global Property Search
                                    </a>
                                    <a
                                      href="#results"
                                      className="single-nav"
                                      onClick={(e) =>
                                        handleNavClick(e, 'results')
                                      }
                                    >
                                      Our Results
                                    </a>
                                    <a
                                      href="/privacy"
                                      className={`single-nav${
                                        currentRoute === '/privacy'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/privacy')
                                      }
                                    >
                                      Privacy Policy
                                    </a>
                                    <a
                                      href="/terms"
                                      className={`single-nav${
                                        currentRoute === '/terms'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/terms')
                                      }
                                    >
                                      Terms &amp; Conditions
                                    </a>
                                    <a
                                      href="/license"
                                      aria-current={
                                        currentRoute === '/license'
                                          ? 'page'
                                          : undefined
                                      }
                                      className={`single-nav${
                                        currentRoute === '/license'
                                          ? ' w--current'
                                          : ''
                                      }`}
                                      onClick={(e) =>
                                        handleRouteClick(e, '/license')
                                      }
                                    >
                                      License
                                    </a>
                                  </div>
                                </div>
                                <img
                                  src={VELORAS_IMAGES.dropdownPreview}
                                  loading="lazy"
                                  alt="Luxury residence preview"
                                  className="menu-image"
                                />
                              </div>
                            </div>
                          </div>
                        </nav>
                      </div>

                      <a
                        href="/buy"
                        aria-current={
                          currentRoute === '/buy' ? 'page' : undefined
                        }
                        className={`single-nav style-02${
                          currentRoute === '/buy' ? ' w--current' : ''
                        }`}
                        onClick={(e) => handleRouteClick(e, '/buy')}
                      >
                        Buy
                      </a>
                      <a
                        href="/rent"
                        aria-current={
                          currentRoute === '/rent' ? 'page' : undefined
                        }
                        className={`single-nav style-02${
                          currentRoute === '/rent' ? ' w--current' : ''
                        }`}
                        onClick={(e) => handleRouteClick(e, '/rent')}
                      >
                        Rent
                      </a>
                      <a
                        href="/sell"
                        aria-current={
                          currentRoute === '/sell' ? 'page' : undefined
                        }
                        className={`single-nav style-02${
                          currentRoute === '/sell' ? ' w--current' : ''
                        }`}
                        onClick={(e) => handleRouteClick(e, '/sell')}
                      >
                        Sell
                      </a>
                      <a
                        href="/new-development"
                        aria-current={
                          currentRoute === '/new-development'
                            ? 'page'
                            : undefined
                        }
                        className={`single-nav style-02${
                          currentRoute === '/new-development'
                            ? ' w--current'
                            : ''
                        }`}
                        onClick={(e) =>
                          handleRouteClick(e, '/new-development')
                        }
                      >
                        New Development
                      </a>
                    </div>

                    <div className="nav-bottom-right">
                      {!user && (
                        <a
                          href="/login"
                          aria-current={
                            currentRoute === '/login' ? 'page' : undefined
                          }
                          className={`single-nav style-02${
                            currentRoute === '/login' ? ' w--current' : ''
                          }`}
                          onClick={(e) => handleRouteClick(e, '/login')}
                        >
                          Sign in
                        </a>
                      )}
                      <a href="tel:+16452191559" className="text-link">
                        +1 645 219 1559
                      </a>
                      <div className="veloras-desktop-cart-slot" style={{ gap: 8 }}>
                        <label
                          className="veloras-currency-pill"
                          title="Display currency across all estates"
                        >
                          <Globe size={13} aria-hidden="true" />
                          <select
                            aria-label="Display currency"
                            className="veloras-currency-select"
                            value={currency}
                            onChange={(e) =>
                              setCurrency(e.target.value as DisplayCurrency)
                            }
                          >
                            {CURRENCY_OPTIONS.map((opt) => (
                              <option key={opt.code} value={opt.code}>
                                {opt.shortLabel}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          className="veloras-nav-search-btn"
                          aria-label="Search private residences"
                          onClick={() => {
                            setDropdownOpen(false);
                            setProfileMenuOpen(false);
                            setSearchOpen(true);
                          }}
                        >
                          <Search
                            size={16}
                            strokeWidth={2.35}
                            color="#111111"
                            aria-hidden="true"
                          />
                          <span>Search</span>
                        </button>
                      </div>
                      <VelorasButton
                        label="Book a Private Inquiry"
                        variant="nav-button"
                        href="#contact"
                        onClick={(e) => handleNavClick(e, 'contact')}
                      />
                    </div>
                  </div>
                </div>
              </nav>
            </div>

            <div className="veloras-nav-right-controls">
              <div className="veloras-mobile-cart-slot">
                <button
                  type="button"
                  className="veloras-nav-search-icon-btn"
                  aria-label="Search private residences"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setProfileMenuOpen(false);
                    setSearchOpen(true);
                  }}
                >
                  <Search
                    size={19}
                    strokeWidth={2.4}
                    color="#111111"
                    aria-hidden="true"
                  />
                </button>
              </div>

              {user && <span className="veloras-nav-controls-divider" aria-hidden="true" />}

              {user && (
                <div ref={profileMenuRef} className="veloras-profile-anchor">
                  <button
                    type="button"
                    className={`veloras-avatar-trigger${
                      avatarUrl && !avatarImgError ? ' has-photo' : ''
                    }`}
                    aria-label="Account menu"
                    aria-haspopup="menu"
                    aria-expanded={profileMenuOpen}
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                  >
                    {avatarUrl && !avatarImgError ? (
                      <img
                        src={avatarUrl}
                        alt={profile?.displayName || user.displayName || 'Account'}
                        className="veloras-avatar-trigger-img"
                        onError={() => setAvatarImgError(true)}
                      />
                    ) : (
                      initials
                    )}
                  </button>

                  {profileMenuOpen && (
                    <div
                      className="veloras-profile-dropdown"
                      role="menu"
                      aria-label="Account menu"
                    >
                      <button
                        type="button"
                        className="veloras-profile-menu-header"
                        onClick={() =>
                          handleProfileSectionClick('account-settings')
                        }
                      >
                        <span className="veloras-profile-menu-avatar">
                          {avatarUrl && !avatarImgError ? (
                            <img
                              src={avatarUrl}
                              alt={profile?.displayName || 'Profile photo'}
                              onError={() => setAvatarImgError(true)}
                            />
                          ) : (
                            initials
                          )}
                        </span>
                        <span className="veloras-profile-menu-identity">
                          <strong>
                            {profile?.displayName ||
                              user.displayName ||
                              'Private Client'}
                          </strong>
                          <span>{user.email}</span>
                        </span>
                      </button>

                      <div className="veloras-profile-divider" />

                      <div className="veloras-profile-group">
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() => handleProfileSectionClick('your-home')}
                        >
                          Your home
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() => handleProfileSectionClick('inbox')}
                        >
                          Advisor Inbox &amp; E-Sign
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() => handleProfileSectionClick('your-team')}
                        >
                          Your team
                        </button>
                      </div>

                      <div className="veloras-profile-divider" />

                      <div className="veloras-profile-group">
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() =>
                            handleProfileSectionClick('recently-viewed')
                          }
                        >
                          Recently viewed
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() => handleProfileSectionClick('tours')}
                        >
                          Tours
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() => handleProfileSectionClick('receipts')}
                        >
                          Receipts &amp; Documents
                        </button>
                      </div>

                      <div className="veloras-profile-divider" />

                      <div className="veloras-profile-group">
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() =>
                            handleProfileSectionClick('account-settings')
                          }
                        >
                          Renter profile
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() => handleProfileSectionClick('favorites')}
                        >
                          Saved homes
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() => handleProfileSectionClick('updates')}
                        >
                          Off-market &amp; Updates
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            role="menuitem"
                            className="veloras-profile-item is-accent"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              onNavigateRoute('/admin');
                            }}
                          >
                            Admin Listing Studio
                          </button>
                        )}
                      </div>

                      <div className="veloras-profile-divider" />

                      <div className="veloras-profile-group">
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() =>
                            handleProfileSectionClick('account-settings')
                          }
                        >
                          Account settings
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="veloras-profile-item"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            void signOut();
                          }}
                        >
                          Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div
                className={`nav-trigger w-nav-button${
                  mobileMenuOpen ? ' w--open' : ''
                }`}
                aria-label="menu"
                role="button"
                tabIndex={0}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setMobileMenuOpen((prev) => !prev);
                  }
                }}
              >
                <img
                  src={VELORAS_ICONS.menuTrigger}
                  loading="lazy"
                  alt=""
                  className="menu-icon"
                />
              </div>
            </div>
          </div>

          <GlobalSearchModal
            open={searchOpen}
            properties={searchableProperties}
            onClose={() => setSearchOpen(false)}
            onSelectProperty={(prop) => onOpenProperty(prop)}
            onBrowseCategory={(route) => onNavigateRoute(route)}
          />
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="veloras-mobile-menu">
          <div className="veloras-mobile-menu-card">
            <div className="veloras-mobile-menu-list">
              <a
                href="/"
                className={`single-nav${
                  currentRoute === '/' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/')}
              >
                Homepage
              </a>
              <a
                href="/buy"
                className={`single-nav${
                  currentRoute === '/buy' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/buy')}
              >
                Buy
              </a>
              <a
                href="/rent"
                className={`single-nav${
                  currentRoute === '/rent' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/rent')}
              >
                Rent
              </a>
              <a
                href="/sell"
                className={`single-nav${
                  currentRoute === '/sell' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/sell')}
              >
                Sell
              </a>
              <a
                href="/new-development"
                className={`single-nav${
                  currentRoute === '/new-development' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/new-development')}
              >
                New Development
              </a>
              <a
                href="/about"
                className={`single-nav${
                  currentRoute === '/about' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/about')}
              >
                About Us
              </a>
              <a
                href="/agents"
                className={`single-nav${
                  currentRoute === '/agents' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/agents')}
              >
                Agents
              </a>
              <a
                href="/blogs"
                className={`single-nav${
                  currentRoute === '/blogs' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/blogs')}
              >
                Blogs
              </a>
              <a
                href="/careers"
                className={`single-nav${
                  currentRoute === '/careers' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/careers')}
              >
                Careers
              </a>
              <a
                href="/contact"
                className={`single-nav${
                  currentRoute === '/contact' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/contact')}
              >
                Contact Us
              </a>
              <a
                href="/license"
                className={`single-nav${
                  currentRoute === '/license' ? ' w--current' : ''
                }`}
                onClick={(e) => handleRouteClick(e, '/license')}
              >
                License
              </a>
              <div className="veloras-mobile-divider" />
              <a
                href={user ? '/dashboard' : '/login'}
                className={`single-nav${
                  currentRoute === '/dashboard' || currentRoute === '/login'
                    ? ' w--current'
                    : ''
                }`}
                onClick={(e) =>
                  handleRouteClick(e, user ? '/dashboard' : '/login')
                }
              >
                {user ? 'Private Client Portal' : 'Sign in'}
              </a>
              {isAdmin && (
                <a
                  href="/admin"
                  className={`single-nav${
                    currentRoute === '/admin' ? ' w--current' : ''
                  }`}
                  onClick={(e) => handleRouteClick(e, '/admin')}
                >
                  Admin Listing Studio
                </a>
              )}
              <div className="veloras-mobile-divider" />
              <div className="veloras-mobile-currency-row">
                <span className="veloras-mobile-currency-label">
                  <Globe size={14} /> Display Currency
                </span>
                <select
                  aria-label="Mobile display currency"
                  className="veloras-currency-select is-mobile"
                  value={currency}
                  onChange={(e) =>
                    setCurrency(e.target.value as DisplayCurrency)
                  }
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <a href="tel:+16452191559" className="text-link">
                +1 645 219 1559
              </a>
              <div style={{ marginTop: '4px', display: 'flex' }}>
                <VelorasButton
                  label="Book a Private Inquiry"
                  variant="nav-button"
                  href="#contact"
                  onClick={(e) => handleNavClick(e, 'contact')}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
