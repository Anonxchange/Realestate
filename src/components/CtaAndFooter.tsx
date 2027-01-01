import React, { useEffect, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { FOOTER_SOCIALS, VELORAS_ICONS } from '../data/velorasData';

import type { VelorasRoute } from './Navbar';

interface CtaSectionProps {
  prefilledMessage?: string;
  defaultService?: string;
}

export function CtaSection({
  prefilledMessage,
  defaultService = '',
}: CtaSectionProps) {
  const { user, createClientInquiry } = useFirebase();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState(defaultService);
  const [budget, setBudget] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    if (user?.email && !email) {
      setEmail(user.email);
    }
    if (user?.displayName && !fullName) {
      setFullName(user.displayName);
    }
  }, [user?.email, user?.displayName, email, fullName]);

  useEffect(() => {
    setService(defaultService);
  }, [defaultService]);

  useEffect(() => {
    if (prefilledMessage) {
      setMessage(prefilledMessage);
      setStatus('idle');
    }
  }, [prefilledMessage]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setStatus('idle');
    setErrorText('');

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          service,
          budget,
          location,
          message,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setErrorText(
          data.error || 'Oops! Something went wrong while submitting the form.'
        );
        setStatus('error');
        return;
      }

      if (user?.emailVerified) {
        await createClientInquiry({
          fullName: fullName || user.displayName || 'Private Client',
          email,
          service: service || 'Private Consultation',
          budget,
          location,
          message:
            message ||
            'Private consultation requested via Aurelian Private Estates website.',
        });
      }

      setStatus('success');
      setFullName('');
      setEmail('');
      setService('');
      setBudget('');
      setLocation('');
      setMessage('');
    } catch {
      setErrorText('Oops! Something went wrong while submitting the form.');
      setStatus('error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="contact" className="cta-section section-padding">
      <div className="w-layout-blockcontainer container nav w-container">
        <div className="cta-content-wrapper">
          <div className="cta-left">
            <div className="cta-title-wrapper">
              <h2 className="cta-title">Get in Touch</h2>
              <p className="cta-subtitle">
                After years of rain and dirt, even the prettiest house can start
                to look a bit run down.
              </p>
            </div>

            <div className="cta-features">
              <p className="single-cta-feature">✦ No obligation to proceed</p>
              <p className="single-cta-feature">
                ✦ Off-market access included
              </p>
              <p className="single-cta-feature">
                ✦ Matched to your ideal advisor
              </p>
              <p className="single-cta-feature">✦ Response within 24 hours</p>
            </div>

            <div className="cta-contact-wrapper">
              <p className="cta-contact-title">Prefer to speak directly?</p>
              <a href="tel:+16452191559" className="cta-contact-link">
                Call: +1 645 219 1559
              </a>
            </div>
          </div>

          <div className="cta-form">
            <p className="cta-form-title">Free Private Inquiry</p>
            <div className="cta-contact-form w-form">
              {status !== 'success' && (
                <form
                  id="wf-form-CTA-Contact-Form"
                  name="wf-form-CTA-Contact-Form"
                  aria-label="CTA Contact Form"
                  onSubmit={handleSubmit}
                >
                  <div className="field-wrapper">
                    <div className="single-field-wrapper">
                      <label
                        htmlFor="CTA-Full-Name"
                        className="cta-form-field-label"
                      >
                        Full Name
                      </label>
                      <input
                        className="cta-form-field w-input"
                        maxLength={256}
                        name="CTA-Full-Name"
                        placeholder="Your name"
                        type="text"
                        id="CTA-Full-Name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>

                    <div className="single-field-wrapper">
                      <label
                        htmlFor="CTA-Email-Address"
                        className="cta-form-field-label"
                      >
                        Email address
                      </label>
                      <input
                        className="cta-form-field w-input"
                        maxLength={256}
                        name="CTA-Email-Address"
                        placeholder="Your email"
                        type="email"
                        id="CTA-Email-Address"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <div className="single-field-wrapper">
                      <label
                        htmlFor="Select-Services"
                        className="cta-form-field-label"
                      >
                        Service Needed
                      </label>
                      <select
                        id="Select-Services"
                        name="Select-Services"
                        className="cta-form-field w-select"
                        value={service}
                        onChange={(e) => setService(e.target.value)}
                      >
                        <option value="">Select required services</option>
                        <option value="Buy a Property">Buy a Property</option>
                        <option value="Sell a Property">Sell a Property</option>
                        <option value="Rent a Property">Rent a Property</option>
                      </select>
                    </div>

                    <div className="field-grid">
                      <div className="single-field-wrapper">
                        <label
                          htmlFor="Budget-range"
                          className="cta-form-field-label"
                        >
                          Budget range
                        </label>
                        <select
                          id="Budget-range"
                          name="Budget-range"
                          className="cta-form-field w-select"
                          value={budget}
                          onChange={(e) => setBudget(e.target.value)}
                        >
                          <option value="">Budget range</option>
                          <option value="$1M – $3M">$1M – $3M</option>
                          <option value="$3M – $5M">$3M – $5M</option>
                          <option value="$5M+">$5M+</option>
                        </select>
                      </div>

                      <div className="single-field-wrapper">
                        <label
                          htmlFor="Location"
                          className="cta-form-field-label"
                        >
                          Locations
                        </label>
                        <select
                          id="Location"
                          name="Location"
                          className="cta-form-field w-select"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                        >
                          <option value="">Location</option>
                          <option value="New York">New York</option>
                          <option value="California">California</option>
                          <option value="Houston">Houston</option>
                          <option value="Miami">Miami</option>
                          <option value="Austin">Austin</option>
                        </select>
                      </div>
                    </div>

                    <div className="single-field-wrapper">
                      <label
                        htmlFor="CTA-Message"
                        className="cta-form-field-label"
                      >
                        Message
                      </label>
                      <textarea
                        placeholder="Message"
                        maxLength={5000}
                        id="CTA-Message"
                        name="CTA-Message"
                        className="cta-form-field message w-input"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                      />
                    </div>

                    <input
                      type="submit"
                      disabled={submitting}
                      className="submit-button w-button"
                      value={
                        submitting
                          ? 'Please wait...'
                          : 'Request a Private Consultation'
                      }
                    />
                  </div>
                </form>
              )}

              <div
                className="w-form-done"
                tabIndex={-1}
                role="region"
                aria-label="CTA Contact Form success"
                style={{ display: status === 'success' ? 'block' : 'none' }}
              >
                <div>Thank you! Your submission has been received!</div>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  style={{
                    marginTop: '12px',
                    background: 'transparent',
                    border: '1px solid rgba(22,27,76,0.2)',
                    borderRadius: '100px',
                    padding: '6px 14px',
                    fontSize: '13px',
                    cursor: 'pointer',
                    color: '#161b4c',
                  }}
                >
                  Send Another Inquiry
                </button>
              </div>

              <div
                className="w-form-fail"
                tabIndex={-1}
                role="region"
                aria-label="CTA Contact Form failure"
                style={{ display: status === 'error' ? 'block' : 'none' }}
              >
                <div>
                  {errorText ||
                    'Oops! Something went wrong while submitting the form.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface FooterSectionProps {
  onNavigateRoute: (route: VelorasRoute) => void;
  onNavigateSection: (sectionId: string, categoryFilter?: string | null) => void;
}

export function FooterSection({
  onNavigateRoute,
  onNavigateSection,
}: FooterSectionProps) {
  function go(
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string,
    categoryFilter?: string | null
  ) {
    e.preventDefault();
    onNavigateSection(sectionId, categoryFilter);
  }

  function goRoute(
    e: React.MouseEvent<HTMLAnchorElement>,
    route: VelorasRoute
  ) {
    e.preventDefault();
    onNavigateRoute(route);
  }

  return (
    <section
      id="footer"
      data-wf--footer--variant="base"
      className="footer-section section-padding"
    >
      <div className="w-layout-blockcontainer container w-container">
        <div className="footer-content-wrapper">
          <div className="footer-top">
            <div className="footer-link-area">
              <div className="footer-link-wrapper">
                <p className="footer-link-title">Platform</p>
                <div className="single-footer-link-list">
                  <a
                    href="/about"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/about')}
                  >
                    About Aurelian
                  </a>
                  <a
                    href="/agents"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/agents')}
                  >
                    Agents
                  </a>
                  <a
                    href="/new-development"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/new-development')}
                  >
                    New Development
                  </a>
                  <a
                    href="#premium-properties"
                    className="footer-link"
                    onClick={(e) => go(e, 'premium-properties')}
                  >
                    Coming Soon
                  </a>
                </div>
              </div>

              <div className="footer-link-wrapper">
                <p className="footer-link-title">Solutions</p>
                <div className="single-footer-link-list">
                  <a
                    href="/buy"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/buy')}
                  >
                    Buy Properties
                  </a>
                  <a
                    href="/sell"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/sell')}
                  >
                    Sell Properties
                  </a>
                  <a
                    href="/rent"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/rent')}
                  >
                    Rent Properties
                  </a>
                  <a
                    href="/careers"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/careers')}
                  >
                    Careers
                  </a>
                </div>
              </div>

              <div className="footer-link-wrapper">
                <p className="footer-link-title">Company</p>
                <div className="single-footer-link-list">
                  <a
                    href="/buy"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/buy')}
                  >
                    Shop
                  </a>
                  <a
                    href="/contact"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/contact')}
                  >
                    Contact
                  </a>
                  <a
                    href="/blogs"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/blogs')}
                  >
                    Blogs
                  </a>
                  <a
                    href="/license"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/license')}
                  >
                    License
                  </a>
                </div>
              </div>

              <div className="footer-link-wrapper">
                <p className="footer-link-title">Resources</p>
                <div className="single-footer-link-list">
                  <a
                    href="/dashboard"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/dashboard')}
                  >
                    Private Client Portal
                  </a>
                  <a
                    href="/privacy"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/privacy')}
                  >
                    Privacy Policy
                  </a>
                  <a
                    href="/terms"
                    className="footer-link"
                    onClick={(e) => goRoute(e, '/terms')}
                  >
                    Terms of Service
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <a
              href="/"
              aria-current="page"
              className="w-inline-block w--current"
              onClick={(e) => goRoute(e, '/')}
            >
              <img
                src={VELORAS_ICONS.footerLogo}
                loading="lazy"
                alt="Aurelian Private Estates"
                className="footer-logo"
              />
            </a>

            <div className="footer-bottom-right">
              <div className="footer-socials">
                {FOOTER_SOCIALS.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
                    className="footer-social-link w-inline-block"
                  >
                    <img
                      src={social.icon}
                      loading="lazy"
                      alt=""
                      className={`footer-social-icon${
                        social.extraClass ? ` ${social.extraClass}` : ''
                      }`}
                    />
                    <img
                      src={social.hoverIcon}
                      loading="lazy"
                      alt=""
                      className={`footer-social-icon hover${
                        social.extraClass ? ` ${social.extraClass}` : ''
                      }`}
                    />
                  </a>
                ))}
              </div>
              <p className="copyright-text">
                © 2026 Aurelian Private Estates, Inc.
              </p>
            </div>
          </div>

          <div className="veloras-footer-legal">
            <p className="veloras-footer-legal-text">
              For listings in Canada, the trademarks REALTOR®, REALTORS®, and
              the REALTOR® logo are controlled by The Canadian Real Estate
              Association (CREA) and identify real estate professionals who are
              members of CREA. The trademarks MLS®, Multiple Listing Service®
              and the associated logos are owned by CREA and identify the
              quality of services provided by real estate professionals who are
              members of CREA. Used under license.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
