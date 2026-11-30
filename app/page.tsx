export default function HomePage() {
  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '2rem',
        textAlign: 'center',
        fontFamily: 'var(--font-display)',
      }}
    >
      <h1
        style={{
          fontSize: 'clamp(2rem, 5vw, 3.5rem)',
          fontWeight: 'normal',
          color: 'var(--parchment)',
          marginBottom: '1.5rem',
        }}
      >
        The Unclaimed Estate
      </h1>
      <p
        style={{
          fontSize: '1.1rem',
          color: 'var(--text-secondary)',
          maxWidth: '500px',
          lineHeight: 1.8,
          marginBottom: '2rem',
        }}
      >
        You have found your way home.
        <br />
        The doors are closed. The lights are on.
        <br />
        You are safe — for now.
      </p>
      <p
        style={{
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
          opacity: 0.75,
          fontFamily: 'var(--font-body)',
          marginBottom: '1.5rem',
        }}
      >
        Wander to any path that does not exist, and the Estate will find you.
      </p>
      <div
        style={{
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          justifyContent: 'center',
          fontFamily: 'var(--font-body)',
        }}
      >
        <a
          href="/sealed-study"
          style={{
            color: 'var(--amber)',
            border: '1px solid rgba(255, 195, 107, 0.35)',
            padding: '0.6rem 1.25rem',
            borderRadius: '4px',
            textDecoration: 'none',
            fontSize: '0.9rem',
          }}
        >
          Enter a missing room (/sealed-study)
        </a>
        <a
          href="/wing/west/attic"
          style={{
            color: 'var(--parchment)',
            border: '1px solid rgba(241, 230, 214, 0.25)',
            padding: '0.6rem 1.25rem',
            borderRadius: '4px',
            textDecoration: 'none',
            fontSize: '0.9rem',
          }}
        >
          Try nested path (/wing/west/attic)
        </a>
      </div>
    </main>
  );
}
