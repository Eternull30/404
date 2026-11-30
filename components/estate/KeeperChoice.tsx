'use client';

import { useEffect, useState } from 'react';
import { getAudioController } from '@/lib/audio';
import { saveMemory, type VisitMemory } from '@/lib/visit-memory';

interface KeeperChoiceProps {
  visitCount: number;
  memory: VisitMemory | null;
  soundEnabled: boolean;
  onDefiance: () => void;
}

export function KeeperChoice({ visitCount, soundEnabled, onDefiance }: KeeperChoiceProps) {
  const [mercyLeaving, setMercyLeaving] = useState(false);

  useEffect(() => {
    if (soundEnabled) {
      getAudioController().play('keeper-appear');
    }
  }, [soundEnabled]);

  useEffect(() => {
    if (!mercyLeaving) return;
    saveMemory({ lastChoice: 'MERCY' });
    if (soundEnabled) {
      getAudioController().play('door-ignore');
    }
    const timer = setTimeout(() => {
      window.location.assign('/');
    }, 2200);
    return () => clearTimeout(timer);
  }, [mercyLeaving, soundEnabled]);

  if (mercyLeaving) {
    return (
      <div className="mercy-escape-overlay" role="status" aria-live="polite">
        <img
          src="/estate/mercy-escape.jpg"
          alt="Returning to the world you know"
          className="mercy-escape-img"
        />
        <div className="mercy-escape-vignette" aria-hidden="true" />
        <p className="mercy-escape-caption">
          You took the blue pill. Returning home...
        </p>
      </div>
    );
  }

  const greeting =
    visitCount >= 3
      ? '"You came back to play again. I knew you could not resist."'
      : visitCount === 2
      ? '"Back again? You know which pill the fun is hiding behind."'
      : '"You made it this far... why leave now?"';

  return (
    <div className="keeper-scene" role="main">
      <h2 className="keeper-dialogue" data-scene-heading tabIndex={-1}>
        {greeting}
      </h2>

      <p className="keeper-dialogue" style={{ fontSize: 'clamp(0.95rem, 2vw, 1.1rem)' }}>
        &ldquo;Anyone can take the blue pill and go home.
        <br />
        Take the <em>red pill</em>—play with me.&rdquo;
      </p>

      {/* Keeper image with interactive pill assets in his palms (no boxes or buttons) */}
      <div className="keeper-stage">
        <img
          src="/estate/keeper-hands.png"
          alt="The Estate Keeper offering a blue pill in his left palm and a red pill in his right palm"
          className="keeper-image"
          width={380}
          height={380}
        />

        {/* Blue Pill — Mercy (real link to /, shows mercy image briefly then redirects) */}
        <a
          href="/"
          className="pill-hotspot pill-blue"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            setMercyLeaving(true);
          }}
          aria-label="Blue pill: Mercy — Return home safely"
          title="Mercy — Return home"
        >
          <svg
            className="pill-asset"
            viewBox="0 0 64 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="bluePillBody" x1="8" y1="4" x2="56" y2="32" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#85c1ff" />
                <stop offset="45%" stopColor="#2575fc" />
                <stop offset="100%" stopColor="#0a2e7a" />
              </linearGradient>
              <linearGradient id="bluePillCap" x1="32" y1="4" x2="56" y2="32" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#5aa7ff" />
                <stop offset="100%" stopColor="#071f56" />
              </linearGradient>
            </defs>
            <g transform="rotate(14 32 18)">
              <rect x="6" y="7" width="52" height="22" rx="11" fill="url(#bluePillBody)" stroke="rgba(180,220,255,0.75)" strokeWidth="1.4" />
              <path d="M32 7H47C53.075 7 58 11.925 58 18C58 24.075 53.075 29 47 29H32V7Z" fill="url(#bluePillCap)" />
              <ellipse cx="22" cy="12.5" rx="10" ry="2.2" fill="rgba(255,255,255,0.65)" />
              <ellipse cx="45" cy="12.5" rx="6" ry="1.8" fill="rgba(255,255,255,0.35)" />
            </g>
          </svg>
          <span className="pill-hint pill-hint-blue">Mercy · Home</span>
        </a>

        {/* Red Pill — Defiance (button to start trials) */}
        <button
          type="button"
          className="pill-hotspot pill-red"
          onClick={() => {
            if (soundEnabled) {
              getAudioController().play('defiance-pick');
            }
            onDefiance();
          }}
          aria-label="Red pill: Defiance — Challenge the house"
          title="Defiance — Challenge the house"
        >
          <svg
            className="pill-asset"
            viewBox="0 0 64 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="redPillBody" x1="8" y1="4" x2="56" y2="32" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ff9498" />
                <stop offset="45%" stopColor="#e6252c" />
                <stop offset="100%" stopColor="#610509" />
              </linearGradient>
              <linearGradient id="redPillCap" x1="32" y1="4" x2="56" y2="32" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ff5c61" />
                <stop offset="100%" stopColor="#420205" />
              </linearGradient>
            </defs>
            <g transform="rotate(14 32 18)">
              <rect x="6" y="7" width="52" height="22" rx="11" fill="url(#redPillBody)" stroke="rgba(255,190,192,0.75)" strokeWidth="1.4" />
              <path d="M32 7H47C53.075 7 58 11.925 58 18C58 24.075 53.075 29 47 29H32V7Z" fill="url(#redPillCap)" />
              <ellipse cx="22" cy="12.5" rx="10" ry="2.2" fill="rgba(255,255,255,0.65)" />
              <ellipse cx="45" cy="12.5" rx="6" ry="1.8" fill="rgba(255,255,255,0.35)" />
            </g>
          </svg>
          <span className="pill-hint pill-hint-red">Defiance · Enter</span>
        </button>
      </div>

      {/* Caption for audio dialogue */}
      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', opacity: 0.55 }}>
        [Select a pill in the Keeper&apos;s hands]
      </p>
    </div>
  );
}
