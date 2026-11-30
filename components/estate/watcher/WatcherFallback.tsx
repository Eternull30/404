// components/estate/watcher/WatcherFallback.tsx
// Lightweight 2D fallback implementing the 4-portrait trap, updated notice,
// custom audio tracks, ghost emergence, full-screen reference-face jumpscare,
// and final Leave the House dialogue ending.
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { WatcherAudioManager } from './AudioManager';
import {
  FINAL_DIALOGUE_LINES,
  NOTICE_TEXT,
  PORTRAIT_DEFINITIONS,
  WRONG_SELECTION_MESSAGES,
  WatcherGamePhase,
} from './watcher-types';

interface WatcherFallbackProps {
  anomalyIndex: number;
  soundEnabled: boolean;
  calmMode: boolean;
  onToggleSound: () => void;
  onTry3D?: () => void;
}

export function WatcherFallback({
  anomalyIndex,
  soundEnabled,
  calmMode,
  onToggleSound,
  onTry3D,
}: WatcherFallbackProps) {
  const [phase, setPhase] = useState<WatcherGamePhase>('EXPLORING');
  const [activeWall, setActiveWall] = useState<'front' | 'left' | 'right' | 'rear'>('front');
  const [anomalyRevealed, setAnomalyRevealed] = useState(false);
  const [ownerMsg, setOwnerMsg] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [showNotice, setShowNotice] = useState(false);
  const [dialogueIndex, setDialogueIndex] = useState(-1);
  const [faceSrc, setFaceSrc] = useState('/estate/watcher/ghost-face.webp');

  const lookAwayCountRef = useRef(0);
  const audioRef = useRef<WatcherAudioManager | null>(null);
  const revealTriggeredRef = useRef(false);

  useEffect(() => {
    const audio = new WatcherAudioManager();
    audioRef.current = audio;
    audio.setEnabled(soundEnabled);
    audio.startAmbience();

    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const t = setTimeout(() => setAnomalyRevealed(true), 2200);
    return () => clearTimeout(t);
  }, []);

  const handleSwitchWall = (wall: 'front' | 'left' | 'right' | 'rear') => {
    if (phase !== 'EXPLORING') return;
    setActiveWall(wall);
    const possessedWall = PORTRAIT_DEFINITIONS[anomalyIndex].wall;
    const isLookingAtPossessed =
      (wall === 'front' && (possessedWall === 'front-left' || possessedWall === 'front-right')) ||
      wall === possessedWall;

    if (!isLookingAtPossessed) {
      lookAwayCountRef.current += 1;
      if (lookAwayCountRef.current >= 1) {
        setAnomalyRevealed(true);
      }
    }
  };

  const handleSelectPortrait = (index: number) => {
    if (phase !== 'EXPLORING' || revealTriggeredRef.current) return;

    if (index === anomalyIndex) {
      revealTriggeredRef.current = true;
      setPhase('FALSE_VICTORY');
      setOwnerMsg('YOU FOUND THE WATCHER.');
      audioRef.current?.playWatcherFound();

      // Phase B: portrait goes empty & tilts -> ghost approaches -> scream jumpscare cuts whysoserious
      setTimeout(() => {
        setOwnerMsg('');
        setPhase('PORTRAIT_ANOMALY');
      }, 1900);

      setTimeout(() => {
        setPhase('GHOST_EMERGENCE');
      }, 2800);

      setTimeout(() => {
        setPhase('GHOST_APPROACH');
      }, 4200);

      setTimeout(() => {
        setPhase('JUMPSCARE');
        audioRef.current?.playCaughtScream();
      }, 5900);

      setTimeout(() => {
        setPhase('FINAL_DIALOGUE');
        setDialogueIndex(0);
      }, 7900);
      setTimeout(() => setDialogueIndex(1), 9800);
      setTimeout(() => setDialogueIndex(2), 11600);
      setTimeout(() => setDialogueIndex(3), 13000);
      setTimeout(() => setPhase('LEAVE_HOUSE'), 14500);
    } else {
      setAttempts((a) => a + 1);
      const msg =
        WRONG_SELECTION_MESSAGES[
          Math.floor(Math.random() * WRONG_SELECTION_MESSAGES.length)
        ];
      setOwnerMsg(msg);
    }
  };

  const visiblePortraits = PORTRAIT_DEFINITIONS.filter((p) => {
    if (activeWall === 'front') return p.wall === 'front-left' || p.wall === 'front-right';
    return p.wall === activeWall;
  });

  const isInFinalScare =
    phase === 'JUMPSCARE' || phase === 'FINAL_DIALOGUE' || phase === 'LEAVE_HOUSE';
  const isJumpscarePeak = phase === 'JUMPSCARE';

  return (
    <div className="watcher-fallback-root" data-sound={soundEnabled ? 'on' : 'off'}>
      <div className={`watcher-vhs-overlay ${calmMode ? 'watcher-vhs-overlay--calm' : ''}`} />

      <div className="watcher-fallback-header">
        <div>
          <p className="watcher-trial-kicker">THE WATCHER (2D MODE)</p>
          <p className="watcher-trial-objective">
            {phase === 'EXPLORING'
              ? 'Inspect the walls and select the portrait watching you.'
              : phase === 'FALSE_VICTORY'
                ? 'Challenge complete'
                : '...'}
          </p>
        </div>
        <div className="watcher-topbar-actions">
          <button type="button" className="watcher-hud-chip" onClick={onToggleSound}>
            {soundEnabled ? 'Mute' : 'Unmute'}
          </button>
          {onTry3D && phase === 'EXPLORING' && (
            <button type="button" className="watcher-hud-chip" onClick={onTry3D}>
              Try 3D Room
            </button>
          )}
          <a
            href="/"
            className="watcher-hud-chip watcher-hud-chip--home"
            onClick={() => audioRef.current?.stopAll()}
          >
            Return Home
          </a>
        </div>
      </div>

      {phase === 'EXPLORING' && (
        <div className="watcher-fallback-nav" role="tablist" aria-label="Room walls">
          {(['front', 'left', 'right', 'rear'] as const).map((w) => (
            <button
              key={w}
              type="button"
              role="tab"
              aria-selected={activeWall === w}
              className={`watcher-hud-chip ${activeWall === w ? 'watcher-hud-chip--active' : ''}`}
              onClick={() => handleSwitchWall(w)}
            >
              {w === 'front'
                ? 'Front Wall (2)'
                : w === 'left'
                  ? 'Left Wall'
                  : w === 'right'
                    ? 'Right Wall'
                    : 'Rear Wall (Notice)'}
            </button>
          ))}
        </div>
      )}

      {phase === 'EXPLORING' && activeWall !== 'rear' && (
        <div className="watcher-fallback-portraits">
          {visiblePortraits.map((p) => {
            const isPossessed = p.index === anomalyIndex && anomalyRevealed;
            return (
              <button
                key={p.id}
                type="button"
                className={`watcher-fallback-frame ${
                  isPossessed ? 'watcher-fallback-frame--shifted' : ''
                }`}
                onClick={() => handleSelectPortrait(p.index)}
              >
                <div className="watcher-fallback-art">
                  <img
                    src={isPossessed ? p.hauntedSrc : p.normalSrc}
                    alt={p.name}
                    className="watcher-fallback-img"
                  />
                </div>
                <span className="watcher-fallback-caption">{p.name}</span>
                <span className="watcher-fallback-prompt">Inspect portrait</span>
              </button>
            );
          })}
        </div>
      )}

      {phase === 'EXPLORING' && activeWall === 'rear' && (
        <div className="watcher-fallback-rear">
          <div className="watcher-fallback-notice-card" onClick={() => setShowNotice(true)}>
            <pre>{NOTICE_TEXT}</pre>
          </div>
        </div>
      )}

      {showNotice && (
        <div className="watcher-modal-backdrop" onClick={() => setShowNotice(false)}>
          <div className="watcher-paper-modal">
            <pre className="watcher-paper-text">{NOTICE_TEXT}</pre>
            <button type="button" className="watcher-btn-primary" onClick={() => setShowNotice(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      {(phase === 'FALSE_VICTORY' ||
        phase === 'PORTRAIT_ANOMALY' ||
        phase === 'GHOST_EMERGENCE' ||
        phase === 'GHOST_APPROACH') && (
        <div className="watcher-fallback-reveal">
          <div
            className={`watcher-fallback-void ${
              phase === 'PORTRAIT_ANOMALY' ? 'watcher-fallback-void--tilt' : ''
            }`}
          >
            {(phase === 'GHOST_EMERGENCE' || phase === 'GHOST_APPROACH') && (
              <img
                src={faceSrc}
                alt="Something emerging from the frame"
                className={`watcher-fallback-ghost-emerge ${
                  phase === 'GHOST_APPROACH' ? 'watcher-fallback-ghost-emerge--close' : ''
                }`}
                onError={() => setFaceSrc('/estate/watcher/ghost-face.png')}
              />
            )}
          </div>
        </div>
      )}

      {isInFinalScare && (
        <div
          className={`watcher-jumpscare-stage ${
            isJumpscarePeak ? 'watcher-jumpscare-stage--scream' : 'watcher-jumpscare-stage--stare'
          } ${calmMode ? 'watcher-jumpscare-stage--calm' : ''}`}
          role="dialog"
          aria-label="The Watcher confronts you"
        >
          <div className="watcher-jumpscare-face-wrap">
            <img
              src={faceSrc}
              alt="The Watcher staring directly at you"
              className="watcher-jumpscare-face watcher-jumpscare-face--main"
              onError={() => setFaceSrc('/estate/watcher/ghost-face.png')}
            />
          </div>

          {(phase === 'FINAL_DIALOGUE' || phase === 'LEAVE_HOUSE') && dialogueIndex >= 0 && (
            <div className="watcher-dialogue-box" role="status" aria-live="assertive">
              <p className="watcher-dialogue-line">
                {FINAL_DIALOGUE_LINES[Math.min(dialogueIndex, FINAL_DIALOGUE_LINES.length - 1)]}
              </p>

              {phase === 'LEAVE_HOUSE' && (
                <a
                  href="/"
                  className="watcher-leave-btn"
                  onClick={() => audioRef.current?.stopAll()}
                >
                  LEAVE THE HOUSE
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {ownerMsg && (
        <div
          className={`watcher-message-banner ${
            phase === 'FALSE_VICTORY' ? 'watcher-message-banner--victory' : ''
          }`}
          role="status"
        >
          <p>{ownerMsg}</p>
        </div>
      )}

      {attempts >= 2 && phase === 'EXPLORING' && (
        <div className="watcher-hint-pill">
          Hint: Switch between walls and look closely — one portrait shifts when unobserved.
        </div>
      )}
    </div>
  );
}
