// app/not-found.tsx
// Root not-found page — renders with true HTTP 404 status.
// Server component: provides semantic error markup and a real Home anchor
// even before JS loads. Client component enhances with the interactive experience.

import { EstateExperience } from '@/components/estate/EstateExperience';

export default function NotFound() {
  return (
    <>
      {/* Static fallback visible even without JS */}
      <noscript>
        <div className="noscript-message" style={{ padding: '4rem 1rem', textAlign: 'center' }}>
          <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '2.5rem', marginBottom: '1rem' }}>
            404 — This page doesn&apos;t exist.
          </h1>
          <p style={{ marginBottom: '1rem', color: 'rgba(241,230,214,0.6)' }}>
            The room you seek has been sealed. The Estate Keeper has claimed it.
          </p>
          <a
            href="/"
            style={{
              color: '#4797ff',
              fontSize: '1.1rem',
              textDecoration: 'underline',
            }}
          >
            ← Return home
          </a>
        </div>
      </noscript>

      {/* Single real Home anchor available from first paint, before hydration, and across all scenes */}
      <nav aria-label="Error recovery" className="utility-home-nav">
        <a href="/" className="utility-home-btn" aria-label="Return home">
          ← Home
        </a>
      </nav>

      {/* Client-side interactive experience */}
      <EstateExperience />

      {/* Semantic error text for crawlers and assistive tech */}
      <div className="sr-only" role="status">
        <h1>404 — Page not found</h1>
        <p>This page does not exist. Use the Return home link to navigate to the homepage.</p>
      </div>
    </>
  );
}
