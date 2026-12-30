import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { VELORAS_ICONS } from '../data/velorasData';

interface LoginPageProps {
  mode?: 'client' | 'admin';
  initialView?: 'signin' | 'signup';
  onBackHome: () => void;
  onOpenTerms?: () => void;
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
  initialView = 'signin',
  onBackHome,
  onOpenTerms,
}: LoginPageProps) {
  const { signIn, signInWithRedirect, authRedirectError } = useFirebase();
  const isAdminMode = mode === 'admin';
  const [view, setView] = useState<'signin' | 'signup'>(
    isAdminMode ? 'signin' : initialView
  );
  const [email, setEmail] = useState('');
  const [isProfessional, setIsProfessional] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [authError, setAuthError] = useState('');
  const [showRedirectOption, setShowRedirectOption] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Admin portal is strictly sign-in only (no account creation toggle)
  const isSignUp = !isAdminMode && view === 'signup';
  const hasEmail = email.trim().length > 0;
  const activeError = authError || authRedirectError;

  function formatAuthError(error: unknown): {
    message: string;
    offerRedirect: boolean;
  } {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code || '')
        : '';

    if (code === 'auth/cancelled-popup-request') {
      return { message: '', offerRedirect: false };
    }
    if (code === 'auth/unauthorized-domain') {
      return {
        message: `This domain (${window.location.hostname}) is not authorized for Google Sign-In yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
        offerRedirect: false,
      };
    }
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/popup-blocked'
    ) {
      return {
        message:
          'Google sign-in popup was closed or blocked by your browser. You can try again or use full-page sign-in below.',
        offerRedirect: true,
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        message:
          'Network error while connecting to Google Sign-In. Please check your connection and try again.',
        offerRedirect: false,
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        message:
          'Google Sign-In is not enabled on this Firebase project. Enable Google under Firebase Console → Authentication → Sign-in method.',
        offerRedirect: false,
      };
    }
    return {
      message:
        'Could not complete Google Sign-In with a popup. Try full-page sign-in below or refresh and try again.',
      offerRedirect: true,
    };
  }

  function triggerGoogleSignIn(hint?: string) {
    setAuthError('');
    setShowRedirectOption(false);
    setSubmitting(true);
    try {
      if (!isAdminMode && isProfessional) {
        window.sessionStorage.setItem('veloras_professional_signup', '1');
      } else {
        window.sessionStorage.removeItem('veloras_professional_signup');
      }
    } catch {
      // Ignore storage restriction in private/embedded contexts
    }

    // Invoke signIn synchronously from user click to avoid iOS/Safari popup blocking
    void signIn(hint)
      .catch((error: unknown) => {
        const parsed = formatAuthError(error);
        if (parsed.message) {
          setAuthError(parsed.message);
        }
        setShowRedirectOption(parsed.offerRedirect);
      })
      .finally(() => {
        setSubmitting(false);
      });
  }

  async function triggerRedirectSignIn() {
    setAuthError('');
    setSubmitting(true);
    try {
      await signInWithRedirect(email.trim() || undefined);
    } catch (error: unknown) {
      const parsed = formatAuthError(error);
      setAuthError(
        parsed.message || 'Unable to start redirect sign-in. Please try again.'
      );
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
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
    triggerGoogleSignIn(cleaned);
  }

  return (
    <main className="veloras-zauth-page">
      <div className="veloras-zauth-container">
        <div className="veloras-zauth-header">
          <a
            href="/"
            className="veloras-zauth-logo-link"
            aria-label="Velora's Homepage"
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
          >
            <img
              src={VELORAS_ICONS.siteLogo}
              alt="Veloras"
              className="veloras-zauth-logo"
            />
          </a>

          <button
            type="button"
            className="veloras-zauth-back"
            onClick={onBackHome}
            aria-label="Back to Velora's"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        </div>

        <h1 className="veloras-zauth-title">
          {isAdminMode
            ? 'Admin sign in'
            : isSignUp
              ? 'Create account'
              : 'Sign in'}
        </h1>

        {isAdminMode && (
          <p className="veloras-zauth-admin-note">
            Sign in with your authorized Velora&apos;s administrator account.
            New accounts cannot be registered here.
          </p>
        )}

        <form className="veloras-zauth-form" onSubmit={handleSubmit} noValidate>
          <div className="veloras-zauth-field">
            <label htmlFor="veloras-auth-email" className="veloras-zauth-label">
              Email Address <span className="veloras-zauth-req">*</span>
            </label>
            <input
              id="veloras-auth-email"
              name="email"
              type="email"
              autoComplete="email"
              className={`veloras-zauth-input${emailError ? ' has-error' : ''}`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError('');
              }}
            />
            {emailError && (
              <p className="veloras-zauth-field-error" role="alert">
                {emailError}
              </p>
            )}
          </div>

          {isSignUp && (
            <label className="veloras-zauth-checkbox">
              <input
                type="checkbox"
                checked={isProfessional}
                onChange={(e) => setIsProfessional(e.target.checked)}
              />
              <span>I am a professional</span>
            </label>
          )}

          <button
            type="submit"
            className={`veloras-zauth-continue-btn${
              hasEmail ? ' is-ready' : ''
            }`}
            disabled={submitting}
          >
            {submitting ? 'Continuing...' : 'Continue'}
          </button>
        </form>

        {!isAdminMode && (
          <p className="veloras-zauth-switch">
            {isSignUp ? (
              <>
                Have a Velora&apos;s account?{' '}
                <button
                  type="button"
                  className="veloras-zauth-switch-btn"
                  onClick={() => {
                    setView('signin');
                    setEmailError('');
                    setAuthError('');
                  }}
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to Velora&apos;s?{' '}
                <button
                  type="button"
                  className="veloras-zauth-switch-btn"
                  onClick={() => {
                    setView('signup');
                    setEmailError('');
                    setAuthError('');
                  }}
                >
                  Create account
                </button>
              </>
            )}
          </p>
        )}

        <div className="veloras-zauth-divider" role="separator">
          <span>OR</span>
        </div>

        {activeError && (
          <div className="veloras-zauth-error" role="alert">
            <p style={{ margin: 0 }}>{activeError}</p>
            {showRedirectOption && (
              <button
                type="button"
                className="veloras-zauth-switch-btn"
                style={{
                  marginTop: 8,
                  display: 'inline-block',
                  fontWeight: 600,
                }}
                disabled={submitting}
                onClick={() => void triggerRedirectSignIn()}
              >
                Use full-page Google sign-in instead
              </button>
            )}
          </div>
        )}

        <div className="veloras-zauth-providers">
          <button
            type="button"
            className="veloras-zauth-provider-btn"
            disabled={submitting}
            onClick={() => triggerGoogleSignIn(email.trim() || undefined)}
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>
        </div>

        <p className="veloras-zauth-legal">
          By submitting, I accept Velora&apos;s{' '}
          <a
            href="/license"
            onClick={(e) => {
              e.preventDefault();
              if (onOpenTerms) {
                onOpenTerms();
              } else {
                onBackHome();
              }
            }}
          >
            terms of use
          </a>
        </p>
      </div>
    </main>
  );
}
