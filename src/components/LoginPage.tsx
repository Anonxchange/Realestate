import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { VELORAS_ICONS } from '../data/velorasData';

interface LoginPageProps {
  mode?: 'client' | 'admin';
  onBackHome: () => void;
  onSwitchMode?: (nextMode: 'client' | 'admin') => void;
}

function GoogleMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="veloras-zlogin-google-svg"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LoginPage({
  mode = 'client',
  onBackHome,
  onSwitchMode,
}: LoginPageProps) {
  const { signIn } = useFirebase();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdminMode = mode === 'admin';
  const heroImage = isAdminMode
    ? '/assets/veloras/images/img-016-237d8be391.webp'
    : '/assets/veloras/images/img-014-6493545349.webp';

  async function triggerGoogleSignIn(hint?: string) {
    setAuthError('');
    setSubmitting(true);
    try {
      await signIn(hint);
    } catch {
      setAuthError(
        'Sign-in window was closed or blocked. Please allow popups and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) {
      setEmailError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError('');
    await triggerGoogleSignIn(cleaned);
  }

  return (
    <main className="veloras-zlogin-shell">
      <div className="veloras-zlogin-left">
        <div className="veloras-zlogin-topbar">
          <a
            href="/"
            className="veloras-zlogin-logo-link"
            aria-label="Velora's Homepage"
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
          >
            <img
              src={VELORAS_ICONS.siteLogo}
              alt="Veloras"
              className="veloras-zlogin-logo"
            />
          </a>

          <button
            type="button"
            className="veloras-zlogin-back-btn"
            onClick={onBackHome}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>

        <div className="veloras-zlogin-body">
          <div className="veloras-zlogin-form-wrap">
            <h1 className="veloras-zlogin-heading">
              {isAdminMode ? 'Brokerage Sign in' : 'Sign in'}
            </h1>
            <p className="veloras-zlogin-subtitle">
              {isAdminMode
                ? 'Sign in with your authorized Velora’s advisor account to publish residences and manage client tours.'
                : 'Sign in or create your Velora’s account to save luxury homes, view off-market estates, and track private tours.'}
            </p>

            <form
              className="veloras-zlogin-form"
              onSubmit={handleEmailSubmit}
              noValidate
            >
              <div className="veloras-zlogin-field">
                <label htmlFor="zlogin-email" className="veloras-zlogin-label">
                  Email Address <span className="veloras-zlogin-req">*</span>
                </label>
                <input
                  id="zlogin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter email"
                  className={`veloras-zlogin-input${
                    emailError ? ' has-error' : ''
                  }`}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                />
                {emailError && (
                  <p className="veloras-zlogin-field-error" role="alert">
                    {emailError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="veloras-zlogin-primary-btn"
                disabled={submitting}
              >
                {submitting ? 'Continuing...' : 'Continue'}
              </button>
            </form>

            <div className="veloras-zlogin-divider" role="separator">
              <span>or</span>
            </div>

            {authError && (
              <p className="veloras-zlogin-auth-error" role="alert">
                {authError}
              </p>
            )}

            <button
              type="button"
              className="veloras-zlogin-social-btn"
              disabled={submitting}
              onClick={() => void triggerGoogleSignIn()}
            >
              <GoogleMark />
              <span>Continue with Google</span>
            </button>

            {onSwitchMode && (
              <div className="veloras-zlogin-switch-row">
                {isAdminMode ? (
                  <button
                    type="button"
                    className="veloras-zlogin-text-link"
                    onClick={() => onSwitchMode('client')}
                  >
                    Private Client? Sign in to your Client Portal
                  </button>
                ) : (
                  <button
                    type="button"
                    className="veloras-zlogin-text-link"
                    onClick={() => onSwitchMode('admin')}
                  >
                    Velora&apos;s Advisor? Sign in to Admin Listing Studio
                  </button>
                )}
              </div>
            )}

            <p className="veloras-zlogin-legal">
              By signing in, you agree to Velora&apos;s{' '}
              <a
                href="/license"
                onClick={(e) => {
                  e.preventDefault();
                  onBackHome();
                }}
              >
                Terms of Use
              </a>{' '}
              and{' '}
              <a
                href="/license"
                onClick={(e) => {
                  e.preventDefault();
                  onBackHome();
                }}
              >
                Privacy Policy
              </a>
              .
            </p>
          </div>
        </div>
      </div>

      <aside className="veloras-zlogin-right" aria-label="Featured residence">
        <img
          src={heroImage}
          alt={
            isAdminMode
              ? 'Manhattan architectural penthouse overlooking the skyline'
              : 'Sunset Boulevard oceanfront luxury estate in Malibu'
          }
          referrerPolicy="no-referrer"
          className="veloras-zlogin-hero-img"
        />
        <div className="veloras-zlogin-scrim" />
        <div className="veloras-zlogin-caption">
          <p className="veloras-zlogin-caption-title">
            {isAdminMode
              ? 'Velora’s Listing Studio'
              : 'Sunset Blvd Oceanfront Estate'}
          </p>
          <p className="veloras-zlogin-caption-meta">
            {isAdminMode
              ? 'Curated Inventory · Off-Market Access · Private Advisory'
              : 'Malibu, California · Private Client Collection'}
          </p>
        </div>
      </aside>
    </main>
  );
}
