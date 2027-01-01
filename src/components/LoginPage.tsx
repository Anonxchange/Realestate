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
  const {
    supabaseConfigured,
    signIn,
    signInWithPassword,
    signUpWithPassword,
    authRedirectError,
  } = useFirebase();
  const isAdminMode = mode === 'admin';
  const [view, setView] = useState<'signin' | 'signup'>(
    isAdminMode ? 'signin' : initialView
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isProfessional, setIsProfessional] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Admin portal is strictly sign-in only (no account creation toggle)
  const isSignUp = !isAdminMode && view === 'signup';
  const hasCredentials = email.trim().length > 0 && password.length >= 6;
  const activeError = authError || authRedirectError;

  function formatSupabaseAuthError(error: unknown): string {
    const raw =
      error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message?: unknown }).message || '')
          : '';
    const lower = raw.toLowerCase();

    if (lower.includes('invalid login credentials')) {
      return 'Incorrect email or password. Please check your credentials and try again.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Please check your inbox and confirm your email address before signing in.';
    }
    if (lower.includes('user already registered')) {
      return 'An account with this email already exists. Switch to Sign in instead.';
    }
    if (lower.includes('provider is not enabled')) {
      return 'Google Sign-In is not enabled in Supabase yet. Sign in with email and password above, or enable Google under Supabase → Authentication → Providers.';
    }
    if (raw) return raw;
    return 'Unable to complete authentication. Please try again.';
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');

    const cleanedEmail = email.trim();
    if (!cleanedEmail) {
      setEmailError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError('');

    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    setPasswordError('');

    setSubmitting(true);
    try {
      if (isSignUp) {
        const result = await signUpWithPassword({
          email: cleanedEmail,
          password,
          fullName: fullName.trim() || undefined,
          isProfessional,
        });
        if (result.needsEmailConfirmation) {
          setAuthNotice(
            'Account created! Please check your email inbox to confirm your address, then sign in.'
          );
          setView('signin');
        }
      } else {
        await signInWithPassword(cleanedEmail, password);
      }
    } catch (error: unknown) {
      setAuthError(formatSupabaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function triggerGoogleSignIn() {
    setAuthError('');
    setAuthNotice('');
    setSubmitting(true);
    try {
      await signIn(email.trim() || undefined);
    } catch (error: unknown) {
      setAuthError(formatSupabaseAuthError(error));
      setSubmitting(false);
    }
  }

  return (
    <main className="veloras-zauth-page">
      <div className="veloras-zauth-container">
        <div className="veloras-zauth-header">
          <a
            href="/"
            className="veloras-zauth-logo-link"
            aria-label="Aurelian Private Estates Homepage"
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
          >
            <img
              src={VELORAS_ICONS.siteLogo}
              alt="Aurelian Private Estates"
              className="veloras-zauth-logo"
            />
          </a>

          <button
            type="button"
            className="veloras-zauth-back"
            onClick={onBackHome}
            aria-label="Back to Aurelian Private Estates"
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
            Sign in with your authorized Aurelian Private Estates administrator
            account. New accounts cannot be registered here.
          </p>
        )}

        {!supabaseConfigured && (
          <div className="veloras-zauth-error" role="alert">
            <p style={{ margin: 0 }}>
              Supabase credentials are not configured yet. Add{' '}
              <strong>VITE_SUPABASE_URL</strong> and{' '}
              <strong>VITE_SUPABASE_ANON_KEY</strong> in your environment
              variables to enable sign-in.
            </p>
          </div>
        )}

        {authNotice && (
          <div
            role="status"
            style={{
              background: '#eef2ff',
              border: '1px solid #c7d2fe',
              color: '#161b4c',
              borderRadius: '12px',
              padding: '12px 14px',
              fontSize: '14px',
              lineHeight: 1.5,
              marginBottom: '16px',
            }}
          >
            {authNotice}
          </div>
        )}

        {activeError && (
          <div className="veloras-zauth-error" role="alert">
            <p style={{ margin: 0 }}>{activeError}</p>
          </div>
        )}

        <form className="veloras-zauth-form" onSubmit={handleSubmit} noValidate>
          {isSignUp && (
            <div className="veloras-zauth-field">
              <label htmlFor="veloras-auth-name" className="veloras-zauth-label">
                Full Name
              </label>
              <input
                id="veloras-auth-name"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                className="veloras-zauth-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}

          <div className="veloras-zauth-field">
            <label htmlFor="veloras-auth-email" className="veloras-zauth-label">
              Email Address <span className="veloras-zauth-req">*</span>
            </label>
            <input
              id="veloras-auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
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

          <div className="veloras-zauth-field">
            <label
              htmlFor="veloras-auth-password"
              className="veloras-zauth-label"
            >
              Password <span className="veloras-zauth-req">*</span>
            </label>
            <input
              id="veloras-auth-password"
              name="password"
              type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              placeholder={
                isSignUp ? 'At least 6 characters' : 'Enter your password'
              }
              className={`veloras-zauth-input${passwordError ? ' has-error' : ''}`}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError('');
              }}
            />
            {passwordError && (
              <p className="veloras-zauth-field-error" role="alert">
                {passwordError}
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
              <span>I am a real estate professional</span>
            </label>
          )}

          <button
            type="submit"
            className={`veloras-zauth-continue-btn${
              hasCredentials ? ' is-ready' : ''
            }`}
            disabled={submitting || !supabaseConfigured}
          >
            {submitting
              ? isSignUp
                ? 'Creating account...'
                : 'Signing in...'
              : isSignUp
                ? 'Create account'
                : 'Sign in'}
          </button>
        </form>

        {!isAdminMode && (
          <p className="veloras-zauth-switch">
            {isSignUp ? (
              <>
                Have an Aurelian account?{' '}
                <button
                  type="button"
                  className="veloras-zauth-switch-btn"
                  onClick={() => {
                    setView('signin');
                    setEmailError('');
                    setPasswordError('');
                    setAuthError('');
                    setAuthNotice('');
                  }}
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to Aurelian?{' '}
                <button
                  type="button"
                  className="veloras-zauth-switch-btn"
                  onClick={() => {
                    setView('signup');
                    setEmailError('');
                    setPasswordError('');
                    setAuthError('');
                    setAuthNotice('');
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

        <div className="veloras-zauth-providers">
          <button
            type="button"
            className="veloras-zauth-provider-btn"
            disabled={submitting || !supabaseConfigured}
            onClick={() => void triggerGoogleSignIn()}
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>
        </div>

        <p className="veloras-zauth-legal">
          By submitting, I accept Aurelian Private Estates&apos;{' '}
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              if (onOpenTerms) {
                onOpenTerms();
              } else {
                onBackHome();
              }
            }}
          >
            terms of service
          </a>
        </p>
      </div>
    </main>
  );
}
