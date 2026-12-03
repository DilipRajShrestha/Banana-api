import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected render error.' };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: 24,
            background: '#061024',
            color: '#f1f5f9'
          }}
        >
          <div className="dora-card" style={{ padding: 28, maxWidth: 480, textAlign: 'center' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>
              🔔 4D Pocket Diagnostics
            </h2>
            <p style={{ color: '#fecaca' }}>{this.state.message}</p>
            <button
              type="button"
              className="dora-btn dora-btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload Gadget Lab
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
