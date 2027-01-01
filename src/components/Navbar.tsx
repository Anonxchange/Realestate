import React, { useEffect, useRef, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import {
  VELORAS_ICONS,
  VELORAS_IMAGES,
  type VelorasProperty,
} from '../data/velorasData';
import type { DashboardSectionKey } from './ClientDashboardPage';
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
  | '/login'
  | '/dashboard'
  | '/admin';

interface NavbarProps {
  currentRoute: VelorasRoute;
  cartItems: CartItem[];
  onRemoveCartItem: (propertyId: string) => void;
  onClearCart: () => void;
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
  return mail ? mail.slice(0, 2).toUpperCase() : 'VC';
}

export function Navbar({
  currentRoute,
  cartItems,
  onRemoveCartItem,
  onClearCart,
  onNavigateRoute,
  onNavigateSection,
  onOpenDashboardSection,
  onOpenProperty,
  firstProperty,
}: NavbarProps) {
  const { user, isAdmin, profile, signOut } = useFirebase();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  const initials = getUserInitials(
    profile?.displayName || user?.displayName,
    user?.email
  );

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.property.numericPrice * item.quantity,
    0
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
        setCartOpen(false);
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
      if (window.innerWidth > 1160) {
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
              <img
                loading="lazy"
                src={VELORAS_ICONS.siteLogo}
                alt="Aurelian Private Estates"
                className="primary-site-logo"
              />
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
                                      href="#properties"
                                      className="single-nav"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setDropdownOpen(false);
                                        setCartOpen(true);
                                      }}
                                    >
                                      Saved Inquiries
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
                                      href="#footer"
                                      className="single-nav"
                                      onClick={(e) =>
                                        handleNavClick(e, 'footer')
                                      }
                                    >
                                      Privacy Policy
                                    </a>
                                    <a
                                      href="#footer"
                                      className="single-nav"
                                      onClick={(e) =>
                                        handleNavClick(e, 'footer')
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
                      <div className="veloras-desktop-cart-slot">
                        <a
                          className="w-commerce-commercecartopenlink cart-button w-inline-block"
                          role="button"
                          aria-haspopup="dialog"
                          aria-label="Open saved portfolio cart"
                          href="#cart"
                          onClick={(e) => {
                            e.preventDefault();
                            setCheckoutNotice(false);
                            setCartOpen(true);
                          }}
                        >
                          <div className="w-commerce-commercecartopenlinkcount cart-quantity">
                            {totalCount}
                          </div>
                          <img
                            src={VELORAS_ICONS.cart}
                            loading="lazy"
                            alt=""
                            className="cart-icon"
                          />
                        </a>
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
                <a
                  className="w-commerce-commercecartopenlink cart-button w-inline-block"
                  role="button"
                  aria-haspopup="dialog"
                  aria-label="Open saved portfolio cart"
                  href="#cart"
                  onClick={(e) => {
                    e.preventDefault();
                    setCheckoutNotice(false);
                    setCartOpen(true);
                  }}
                >
                  <div className="w-commerce-commercecartopenlinkcount cart-quantity">
                    {totalCount}
                  </div>
                  <img
                    src={VELORAS_ICONS.cart}
                    loading="lazy"
                    alt=""
                    className="cart-icon"
                  />
                </a>
              </div>

              {user && <span className="veloras-nav-controls-divider" aria-hidden="true" />}

              {user && (
                <div ref={profileMenuRef} className="veloras-profile-anchor">
                  <button
                    type="button"
                    className="veloras-avatar-trigger"
                    aria-label="Account menu"
                    aria-haspopup="menu"
                    aria-expanded={profileMenuOpen}
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                  >
                    {initials}
                  </button>

                  {profileMenuOpen && (
                    <div
                      className="veloras-profile-dropdown"
                      role="menu"
                      aria-label="Account menu"
                    >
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

          {cartOpen && (
            <div
              className="w-commerce-commercecartcontainerwrapper w-commerce-commercecartcontainerwrapper--cartType-rightSidebar"
              onClick={() => setCartOpen(false)}
            >
              <div
                role="dialog"
                aria-label="Your Cart"
                className="w-commerce-commercecartcontainer"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="w-commerce-commercecartheader">
                  <h4 className="w-commerce-commercecartheading cart-heading">
                    Your Cart
                  </h4>
                  <a
                    className="w-commerce-commercecartcloselink w-inline-block"
                    role="button"
                    aria-label="Close cart"
                    href="#close-cart"
                    onClick={(e) => {
                      e.preventDefault();
                      setCartOpen(false);
                    }}
                  >
                    <svg
                      className="cart-close-icon"
                      width="16px"
                      height="16px"
                      viewBox="0 0 16 16"
                    >
                      <g
                        stroke="none"
                        strokeWidth="1"
                        fill="none"
                        fillRule="evenodd"
                      >
                        <g fillRule="nonzero" fill="#333333">
                          <polygon points="6.23223305 8 0.616116524 13.6161165 2.38388348 15.3838835 8 9.76776695 13.6161165 15.3838835 15.3838835 13.6161165 9.76776695 8 15.3838835 2.38388348 13.6161165 0.616116524 8 6.23223305 2.38388348 0.616116524 0.616116524 2.38388348 6.23223305 8" />
                        </g>
                      </g>
                    </svg>
                  </a>
                </div>

                <div className="w-commerce-commercecartformwrapper">
                  {cartItems.length > 0 ? (
                    <div className="w-commerce-commercecartform">
                      <div className="w-commerce-commercecartlist">
                        {cartItems.map(({ property }) => (
                          <div
                            key={property.id}
                            className="w-commerce-commercecartitem"
                          >
                            <img
                              src={property.image}
                              alt={property.title}
                              style={{
                                width: '68px',
                                height: '56px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                              }}
                            />
                            <div className="w-commerce-commercecartiteminfo">
                              <div className="w-commerce-commercecartproductname">
                                {property.title}
                              </div>
                              <div
                                style={{
                                  fontSize: '13px',
                                  color: '#626a6e',
                                  marginTop: '4px',
                                }}
                              >
                                {property.price} · {property.category}
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemoveCartItem(property.id)}
                                style={{
                                  marginTop: '6px',
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  textAlign: 'left',
                                  color: '#111eb2',
                                  fontSize: '12px',
                                  cursor: 'pointer',
                                  textDecoration: 'underline',
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="w-commerce-commercecartfooter">
                        <div className="w-commerce-commercecartlineitem">
                          <div className="subtotal-title">Portfolio Total</div>
                          <div className="w-commerce-commercecartordervalue subtotal">
                            ${subtotal.toLocaleString()}
                          </div>
                        </div>

                        {checkoutNotice && (
                          <div
                            style={{
                              marginBottom: '12px',
                              padding: '10px 12px',
                              borderRadius: '8px',
                              backgroundColor: '#f6f6f0',
                              color: '#161b4c',
                              fontSize: '13px',
                            }}
                          >
                            Saved properties attached. Complete the inquiry form
                            below to schedule a private viewing.
                          </div>
                        )}

                        <a
                          href="#contact"
                          className="w-commerce-commercecartcheckoutbutton checkout-button"
                          onClick={(e) => {
                            e.preventDefault();
                            setCheckoutNotice(true);
                            setCartOpen(false);
                            onNavigateSection('contact');
                          }}
                        >
                          Request Private Dossier
                        </a>

                        <button
                          type="button"
                          onClick={onClearCart}
                          style={{
                            marginTop: '10px',
                            background: 'transparent',
                            color: '#626a6e',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          Clear Saved List
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="w-commerce-commercecartemptystate">
                      <div aria-label="This cart is empty" aria-live="polite">
                        No items found.
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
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
