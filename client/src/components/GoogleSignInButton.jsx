import { useEffect, useRef, useState } from 'react';

/**
 * Official Google Identity Services (OAuth 2.0 / OpenID Connect) button integration.
 * Loads https://accounts.google.com/gsi/client dynamically when VITE_GOOGLE_CLIENT_ID is set.
 */
export function GoogleSignInButton({ onCredential, onError }) {
  const containerRef = useRef(null);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const [gsiReady, setGsiReady] = useState(false);

  useEffect(() => {
    if (!clientId) return;

    function initButton() {
      if (!window.google?.accounts?.id || !containerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) {
            onCredential(response.credential);
          } else {
            onError?.('Google Sign-In did not return an ID token.');
          }
        }
      });
      containerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'filled_blue',
        size: 'large',
        shape: 'pill',
        width: 320,
        text: 'continue_with'
      });
      setGsiReady(true);
    }

    if (window.google?.accounts?.id) {
      initButton();
      return;
    }

    const existing = document.querySelector('script[data-gsi="true"]');
    if (existing) {
      existing.addEventListener('load', initButton);
      return () => existing.removeEventListener('load', initButton);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.gsi = 'true';
    script.onload = initButton;
    script.onerror = () => onError?.('Could not load Google Identity Services SDK.');
    document.head.appendChild(script);
    return undefined;
  }, [clientId, onCredential, onError]);

  if (!clientId) {
    return (
      <div
        style={{
          padding: '10px 12px',
          borderRadius: 12,
          background: 'rgba(56, 189, 248, 0.08)',
          border: '1px dashed rgba(56, 189, 248, 0.35)',
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
          textAlign: 'center'
        }}
      >
        Google OAuth 2.0 / OIDC ready — set <code>VITE_GOOGLE_CLIENT_ID</code> &amp;{' '}
        <code>GOOGLE_CLIENT_ID</code> in <code>.env</code> to enable one-tap Google Sign-In.
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: 44 }}>
      <div ref={containerRef} />
      {!gsiReady && (
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Connecting Google Identity Services…
        </span>
      )}
    </div>
  );
}
