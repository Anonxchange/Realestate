import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'We encountered a temporary issue while loading your view.';
      if (this.state.message.includes('Quota exceeded')) {
        friendly =
          'Daily database quota reached. Quotas automatically reset at midnight Pacific time.';
      } else if (
        this.state.message.includes('Missing or insufficient permissions')
      ) {
        friendly =
          'You do not have permission to view or modify this record. Please sign in with an authorized account.';
      }

      return (
        <div className="veloras-error-boundary">
          <div className="veloras-error-boundary-card">
            <p className="section-label">Velora&apos;s Advisory</p>
            <h2 className="section-title" style={{ marginTop: '8px' }}>
              Something needs your attention
            </h2>
            <p
              className="section-subtitle"
              style={{ marginTop: '12px', marginBottom: '24px' }}
            >
              {friendly}
            </p>
            <button
              type="button"
              className="submit-button"
              style={{ width: 'auto', padding: '12px 28px' }}
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
