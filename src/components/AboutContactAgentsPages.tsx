import React, { useEffect, useState } from 'react';
import {
  VELORAS_AGENTS,
  VELORAS_PAGE_ASSETS,
  VELORAS_VALUES,
  type VelorasAgent,
} from '../data/velorasPagesData';
import { useFirebase } from '../context/FirebaseContext';
import { FaqSection } from './FaqSection';
import {
  TestimonialSection,
  VirtualTourSection,
} from './VirtualTourAndTestimonials';

export function AboutPage() {
  return (
    <>
      <section className="about-hero-section section-padding">
        <div className="w-layout-blockcontainer hero-container small w-container">
          <h1 className="hero-title style-02">About Us</h1>
        </div>
      </section>

      <section className="about-section-03 section-padding">
        <div className="w-layout-blockcontainer hero-container small w-container">
          <div className="section-content-wrapper">
            <div className="section-header">
              <div className="section-title-wrapper">
                <h2 className="section-title about">Serving Since 2005</h2>
              </div>
              <div className="about-header-right">
                <p className="about-subheading">
                  We move our agents, clients, partners, and staff forward with
                  novel media, technology, and education resources. We see
                  opportunity and promise where others do not and we wake up
                  each morning with a simple imperative: Be limitless.
                </p>
              </div>
            </div>

            <div className="about-03-content-wrapper">
              <div className="about-03-image-wrapper">
                <img
                  src={VELORAS_PAGE_ASSETS.ceoAbout}
                  loading="lazy"
                  alt="Victor Lane — CEO Aurelian Private Estates"
                  className="about-03-image"
                />
                <div className="about-03-image-overlay" />
                <div className="about-author-info">
                  <p className="about-author-info-name">Victor Lane</p>
                  <p className="about-author-info-designation">
                    CEO, Aurelian Private Estates
                  </p>
                </div>
              </div>

              <div className="about-03-content">
                <h2 className="section-title">Our Story</h2>
                <div className="about-03-inner-content">
                  <p className="about-03-content-subtitle">
                    Aurelian Private Estates was established as an independent
                    international brokerage built for principals, family offices,
                    and architectural collectors who demand absolute discretion,
                    verified market intelligence, and senior-partner execution
                    from first introduction to escrow closing.
                  </p>
                  <p className="about-03-content-subtitle">
                    Founded with a vision to elevate global luxury real estate
                    advisory, Aurelian Private Estates unites architectural
                    curation, discreet off-market access, and cinema-grade
                    storytelling for discerning homeowners and collectors
                    worldwide.
                  </p>
                  <p className="about-03-content-subtitle">
                    Over two decades, our regional directors have guided
                    landmark acquisitions across New York, California, Miami,
                    London, and the Côte d&apos;Azur—pairing local expertise
                    with institutional market intelligence.
                  </p>
                  <p className="about-03-content-subtitle">
                    Every representation begins with listening closely to your
                    lifestyle, legacy goals, and architectural vision so that
                    each property feels unmistakably like home.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="values-section section-padding">
        <div className="w-layout-blockcontainer container w-container">
          <div className="section-content-wrapper values">
            <div className="section-title-wrapper values">
              <p className="section-label style-02">Values</p>
              <h2 className="section-title">Our Values</h2>
              <p className="section-subtitle">
                Check out some of our most exclusive houses, apartments,
                townhomes
              </p>
            </div>

            <div className="values-card-wrapper">
              {VELORAS_VALUES.map((val) => (
                <div key={val.title} className="single-values-card">
                  <img
                    src={VELORAS_PAGE_ASSETS.valueIcon}
                    loading="lazy"
                    alt=""
                  />
                  <div className="values-title-wrapper">
                    <p className="values-title">{val.title}</p>
                    <p className="values-subtitle">{val.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <VirtualTourSection />
      <TestimonialSection />
      <FaqSection variant="style-02" />
    </>
  );
}

interface ContactPageProps {
  prefilledMessage?: string;
}

export function ContactPage({ prefilledMessage = '' }: ContactPageProps) {
  const { user, profile, createClientInquiry } = useFirebase();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState(prefilledMessage);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    if (user?.emailVerified) {
      setFullName((prev) => prev || profile?.displayName || user.displayName || '');
      setEmail((prev) => prev || profile?.email || user.email || '');
      setPhone((prev) => prev || profile?.phone || '');
    }
  }, [user, profile]);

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
          service: topic || 'General Inquiry',
          budget: '',
          location: phone ? `Phone: ${phone}` : '',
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
        try {
          await createClientInquiry({
            fullName: fullName.trim() || user.displayName || 'Private Client',
            email: email.trim() || user.email || '',
            service: topic || 'General Inquiry',
            location: phone ? `Phone: ${phone}` : '',
            message,
          });
        } catch {
          // Primary /api/inquiries submission already succeeded
        }
      }
      setStatus('success');
      setFullName('');
      setEmail('');
      setPhone('');
      setTopic('');
      setMessage('');
    } catch {
      setErrorText('Oops! Something went wrong while submitting the form.');
      setStatus('error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="contact-section section-padding">
        <div className="w-layout-blockcontainer hero-container small w-container">
          <div className="section-content-wrapper">
            <div className="contact-content-wrapper">
              <div className="contact-image-wrapper">
                <img
                  src={VELORAS_PAGE_ASSETS.ceoContact}
                  loading="lazy"
                  alt="Victor Lane — CEO Aurelian Private Estates"
                  className="contact-image"
                />
                <div className="contact-image-overlay" />
                <div className="contact-author-info">
                  <p className="contact-author-info-title">Victor Lane</p>
                  <p className="contact-author-designation">
                    CEO, Aurelian Private Estates
                  </p>
                </div>
              </div>

              <div className="contact-form-wrapper">
                <div className="contact-form-inner">
                  <h1 className="contact-title">Get in Touch</h1>
                  <div className="contact-form w-form">
                    {status !== 'success' && (
                      <form
                        id="wf-form-Contact-Form"
                        name="wf-form-Contact-Form"
                        aria-label="Contact Form"
                        onSubmit={handleSubmit}
                      >
                        <div className="field-wrapper">
                          <div className="single-field-wrapper">
                            <label htmlFor="Full-Name">Full Name</label>
                            <input
                              className="form-field w-input"
                              maxLength={256}
                              name="Full-Name"
                              placeholder="Henry Oliver"
                              type="text"
                              id="Full-Name"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                            />
                          </div>

                          <div className="single-field-wrapper">
                            <label htmlFor="Email">Email</label>
                            <input
                              className="form-field w-input"
                              maxLength={256}
                              name="Email"
                              placeholder="henry@gmail.com"
                              type="email"
                              id="Email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                            />
                          </div>

                          <div className="form-grid">
                            <div className="single-field-wrapper">
                              <label htmlFor="Phone">Phone</label>
                              <input
                                className="form-field w-input"
                                maxLength={256}
                                name="Phone"
                                placeholder="+1 645 219 1559"
                                type="tel"
                                id="Phone"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                              />
                            </div>

                            <div className="single-field-wrapper">
                              <label htmlFor="field">Required Services</label>
                              <select
                                id="field"
                                name="field"
                                className="form-field w-select"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                              >
                                <option value="">Select a Topic</option>
                                <option value="Buy a Luxury Property">
                                  Buy a Luxury Property
                                </option>
                                <option value="Sell a Property">
                                  Sell a Property
                                </option>
                                <option value="Private Rental & Advisory">
                                  Private Rental &amp; Advisory
                                </option>
                                <option value="Careers at Aurelian Private Estates">
                                  Careers at Aurelian Private Estates
                                </option>
                              </select>
                            </div>
                          </div>

                          <div className="single-field-wrapper">
                            <label htmlFor="Message">Message</label>
                            <textarea
                              placeholder="Write a message"
                              maxLength={5000}
                              id="Message"
                              name="Message"
                              className="form-field message w-input"
                              value={message}
                              onChange={(e) => setMessage(e.target.value)}
                            />
                          </div>

                          <input
                            type="submit"
                            disabled={submitting}
                            className="submit-button w-button"
                            value={submitting ? 'Please wait...' : 'Contact Us'}
                          />
                        </div>
                      </form>
                    )}

                    <div
                      className="w-form-done"
                      style={{
                        display: status === 'success' ? 'block' : 'none',
                      }}
                    >
                      <div>Thank you! Your submission has been received!</div>
                    </div>
                    <div
                      className="w-form-fail"
                      style={{ display: status === 'error' ? 'block' : 'none' }}
                    >
                      <div>
                        {errorText ||
                          'Oops! Something went wrong while submitting the form.'}
                      </div>
                    </div>
                  </div>

                  <div className="veloras-concierge-direct-box">
                    <div>
                      <strong>Direct Private Concierge Desk</strong>
                      <p>
                        Prefer immediate partner outreach for an off-market
                        mandate, proof-of-funds review, or urgent viewing?
                      </p>
                    </div>
                    <div className="veloras-concierge-direct-actions">
                      <a
                        href="https://wa.me/16452191559?text=Hello%20Aurelian%20Private%20Estates%2C%20I%20would%20like%20to%20arrange%20a%20private%20consultation."
                        target="_blank"
                        rel="noopener noreferrer"
                        className="veloras-concierge-direct-btn is-whatsapp"
                      >
                        WhatsApp Private Line
                      </a>
                      <a
                        href="tel:+16452191559"
                        className="veloras-concierge-direct-btn"
                      >
                        Call +1 645 219 1559
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FaqSection variant="base" />
    </>
  );
}

interface AgentsPageProps {
  onSelectAgent: (slug: string) => void;
}

export function AgentsPage({ onSelectAgent }: AgentsPageProps) {
  return (
    <>
      <section className="hero-section section-padding">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="hero-title-wrapper align-center">
            <h1 className="hero-title">Our Agents</h1>
            <p className="hero-subtitle agent">
              Our agents are not salespeople — they are trusted confidants with
              deep market knowledge, global networks,
            </p>
          </div>
        </div>
      </section>

      <section className="agent-section padding-bottom">
        <div className="w-layout-blockcontainer hero-container w-container">
          <div className="agent-collection w-dyn-list">
            <div role="list" className="agent-list w-dyn-items">
              {VELORAS_AGENTS.map((agent) => (
                <div
                  key={agent.slug}
                  role="listitem"
                  className="agent-item w-dyn-item"
                >
                  <a
                    href={`/agents/${agent.slug}`}
                    className="single-agent w-inline-block"
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectAgent(agent.slug);
                    }}
                  >
                    <div className="agent-image-wrapper">
                      <img
                        src={agent.image}
                        loading="lazy"
                        alt={agent.name}
                        className="agent-image"
                      />
                    </div>
                    <div className="agent-name-wrapper">
                      <p className="agent-name">{agent.name}</p>
                      <p className="agent-designation">{agent.designation}</p>
                    </div>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

interface AgentDetailPageProps {
  agent: VelorasAgent;
  onBackToAgents: () => void;
}

export function AgentDetailPage({
  agent,
  onBackToAgents,
}: AgentDetailPageProps) {
  return (
    <section className="agent-details-section section-padding">
      <div className="w-layout-blockcontainer hero-container small w-container">
        <div style={{ marginBottom: '24px' }}>
          <button
            type="button"
            className="veloras-detail-back"
            onClick={onBackToAgents}
          >
            ← Back to All Agents
          </button>
        </div>
        <div className="agent-details-content-wrapper">
          <img
            src={agent.image}
            loading="lazy"
            alt={agent.name}
            className="single-agent-image"
          />
          <div className="agent-content-wrapper">
            <div className="agent-top">
              <div className="agent-name-wrapper-02">
                <h1 className="agent-name-02">{agent.name}</h1>
                <p className="agent-designation-02">{agent.designation}</p>
              </div>
              <p className="agent-description">{agent.bio}</p>
              <div className="agent-contact-wrapper">
                <div className="single-agent-contact-link">
                  <div className="agent-contact-icon-box">
                    <img
                      src={VELORAS_PAGE_ASSETS.envelopeIcon}
                      loading="lazy"
                      alt=""
                    />
                  </div>
                  <a
                    href={`mailto:${agent.email}`}
                    className="agent-contact-link"
                  >
                    {agent.email}
                  </a>
                </div>
                <div className="single-agent-contact-link">
                  <div className="agent-contact-icon-box">
                    <img
                      src={VELORAS_PAGE_ASSETS.phoneIcon}
                      loading="lazy"
                      alt=""
                    />
                  </div>
                  <a
                    href={`tel:${agent.phone.replace(/\s+/g, '')}`}
                    className="agent-contact-link"
                  >
                    {agent.phone}
                  </a>
                </div>
              </div>
            </div>

            <div className="agent-info-cards">
              <div className="single-agent-info-card">
                <img
                  src={VELORAS_PAGE_ASSETS.briefcaseIcon}
                  loading="lazy"
                  alt=""
                />
                <div className="agent-info-bottom">
                  <p className="agent-info-title">Experience</p>
                  <p className="agent-info">{agent.experience}</p>
                </div>
              </div>
              <div className="single-agent-info-card">
                <img
                  src={VELORAS_PAGE_ASSETS.starIcon}
                  loading="lazy"
                  alt=""
                />
                <div className="agent-info-bottom">
                  <p className="agent-info-title">Service Rating</p>
                  <p className="agent-info">{agent.rating}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
