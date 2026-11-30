'use client';

interface PersistentControlsProps {
  soundEnabled: boolean;
  calmMode: boolean;
  onSoundToggle: () => void;
  onCalmToggle: () => void;
  onReset: () => void;
  showReset: boolean;
}

export function PersistentControls({
  soundEnabled,
  calmMode,
  onSoundToggle,
  onCalmToggle,
  onReset,
  showReset,
}: PersistentControlsProps) {
  return (
    <div className="utility-bar" role="navigation" aria-label="Page controls">
      <div className="spacer" />

      <button
        type="button"
        className="utility-icon-btn"
        onClick={onSoundToggle}
        aria-label={soundEnabled ? 'Disable sound' : 'Enable sound (includes brief horror effects)'}
        aria-pressed={soundEnabled}
        title={soundEnabled ? 'Sound on (click to mute)' : 'Sound off (click to enable)'}
      >
        {soundEnabled ? (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        )}
      </button>

      <button
        type="button"
        className="utility-icon-btn"
        onClick={onCalmToggle}
        aria-label={calmMode ? 'Disable calm mode' : 'Enable calm mode (reduce effects)'}
        aria-pressed={calmMode}
        title={calmMode ? 'Calm mode on' : 'Effects on (click for calm mode)'}
      >
        {calmMode ? (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2L12 3z" />
          </svg>
        )}
      </button>

      {showReset && (
        <button
          type="button"
          className="utility-icon-btn"
          onClick={onReset}
          aria-label="Reset story and return to start"
          title="Reset story"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>
      )}
    </div>
  );
}
