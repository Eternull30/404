// components/estate/watcher/GameHUD.tsx
'use client';

import React, { useState } from 'react';
import {
  FINAL_DIALOGUE_LINES,
  InteractTarget,
  NOTICE_TEXT,
  WatcherGamePhase,
} from './watcher-types';

interface GameHUDProps {
  phase: WatcherGamePhase;
  paused: boolean;
  isTouchDevice: boolean;
  soundEnabled: boolean;
  calmMode: boolean;
  headBob: boolean;
  lightweightMode: boolean;
  attempts: number;
  interactTarget: InteractTarget | null;
  ownerMessage: string;
  showNoticeModal: boolean;
  dialogueIndex: number;
  onEnterRoom: () => void;
  onResume: () => void;
  onPause: () => void;
  onCloseNotice: () => void;
  onToggleSound: () => void;
  onToggleHeadBob: () => void;
  onToggleLightweight: () => void;
  onSwitchTo2D: () => void;
  onLeaveHouse: () => void;
}

export function GameHUD({
  phase,
  paused,
  isTouchDevice,
  soundEnabled,
  calmMode,
  headBob,
  lightweightMode,
  attempts,
  interactTarget,
  ownerMessage,
  showNoticeModal,
  dialogueIndex,
  onEnterRoom,
  onResume,
  onPause,
  onCloseNotice,
  onToggleSound,
  onToggleHeadBob,
  onToggleLightweight,
  onSwitchTo2D,
  onLeaveHouse,
}: GameHUDProps) {
  const [faceSrc, setFaceSrc] = useState('/estate/watcher/ghost-face.webp');

  const isInFinalScare =
    phase === 'PLAYER_CAUGHT' ||
    phase === 'JUMPSCARE' ||
    phase === 'FINAL_DIALOGUE' ||
    phase === 'LEAVE_HOUSE' ||
    phase === 'HOMEPAGE';

  const isJumpscarePeak = phase === 'PLAYER_CAUGHT' || phase === 'JUMPSCARE';
  const showCrosshair =
    !paused &&
    !showNoticeModal &&
    (phase === 'EXPLORING' ||
      phase === 'PORTRAIT_SELECTED' ||
      phase === 'FALSE_VICTORY' ||
      phase === 'PORTRAIT_ANOMALY' ||
      phase === 'GHOST_EMERGENCE' ||
      phase === 'GHOST_APPROACH');

  const objectiveText =
    phase === 'READY'
      ? 'Enter the room'
      : phase === 'FALSE_VICTORY'
        ? 'Challenge complete'
        : phase === 'PORTRAIT_ANOMALY' ||
            phase === 'GHOST_EMERGENCE' ||
            phase === 'GHOST_APPROACH'
          ? '...'
          : isInFinalScare
            ? ''
            : 'Find the portrait watching you';

  return (
    <div className="watcher-hud-layer">
      {/* Subtle VHS scanline + retro vignette overlay */}
      <div className={`watcher-vhs-overlay ${calmMode ? 'watcher-vhs-overlay--calm' : ''}`} />

      {/* Subtle red vignette when ghost approaches or catches player */}
      {(phase === 'GHOST_APPROACH' || isInFinalScare) && !paused && (
        <div
          className={`watcher-chase-vignette ${
            calmMode ? 'watcher-chase-vignette--calm' : ''
          }`}
          aria-hidden="true"
        />
      )}

      {/* Fullscreen Ghost Face Jumpscare & Final Confrontation Overlay */}
      {isInFinalScare && (
        <div
          className={`watcher-jumpscare-stage ${
            isJumpscarePeak ? 'watcher-jumpscare-stage--scream' : 'watcher-jumpscare-stage--stare'
          } ${calmMode ? 'watcher-jumpscare-stage--calm' : ''}`}
          role="dialog"
          aria-label="The Watcher confronts you"
        >
          {isJumpscarePeak && !calmMode && (
            <div className="watcher-jumpscare-interference" aria-hidden="true" />
          )}

          <div className="watcher-jumpscare-face-wrap">
            {isJumpscarePeak && !calmMode && (
              <>
                <img
                  src={faceSrc}
                  alt=""
                  aria-hidden="true"
                  className="watcher-jumpscare-face watcher-jumpscare-face--chroma-r"
                  onError={() => setFaceSrc('/estate/watcher/ghost-face.png')}
                />
                <img
                  src={faceSrc}
                  alt=""
                  aria-hidden="true"
                  className="watcher-jumpscare-face watcher-jumpscare-face--chroma-c"
                />
              </>
            )}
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
                  onClick={onLeaveHouse}
                >
                  LEAVE THE HOUSE
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Top HUD Bar — Mute/Unmute & Return Home remain accessible at every stage */}
      <div className="watcher-topbar">
        {objectiveText ? (
          <div className="watcher-trial-badge">
            <span className="watcher-trial-kicker">THE WATCHER</span>
            <span className="watcher-trial-objective">{objectiveText}</span>
          </div>
        ) : (
          <div />
        )}

        <div className="watcher-topbar-actions">
          <button
            type="button"
            className="watcher-hud-chip"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? 'Mute' : 'Unmute'}
          </button>

          {phase !== 'READY' && !isInFinalScare && (
            <button
              type="button"
              className="watcher-hud-chip"
              onClick={paused ? onResume : onPause}
            >
              {paused ? 'Resume' : 'Pause [Esc]'}
            </button>
          )}

          <a
            href="/"
            className="watcher-hud-chip watcher-hud-chip--home"
            onClick={onLeaveHouse}
          >
            Return Home
          </a>
        </div>
      </div>

      {/* Minimal center crosshair */}
      {showCrosshair && (
        <div
          className={`watcher-crosshair ${interactTarget ? 'watcher-crosshair--active' : ''}`}
          aria-hidden="true"
        />
      )}

      {/* False victory or wrong selection caption */}
      {ownerMessage && !paused && phase !== 'READY' && !isInFinalScare && (
        <div
          className={`watcher-message-banner ${
            phase === 'FALSE_VICTORY' ? 'watcher-message-banner--victory' : ''
          }`}
          role="status"
          aria-live="polite"
        >
          <p>{ownerMessage}</p>
        </div>
      )}

      {/* Bottom context prompt */}
      {interactTarget && !paused && !showNoticeModal && phase === 'EXPLORING' && (
        <div className="watcher-context-prompt">
          <span>{interactTarget.label}</span>
        </div>
      )}

      {/* Hint after 2+ wrong selections */}
      {attempts >= 2 && phase === 'EXPLORING' && !paused && !ownerMessage && (
        <div className="watcher-hint-pill">
          Hint: Watch closely, look away at another wall, then turn back. One portrait moves when unobserved.
        </div>
      )}

      {/* Paper Notice Reader Modal */}
      {showNoticeModal && (
        <div className="watcher-modal-backdrop" role="dialog" aria-label="Wall notice">
          <div className="watcher-paper-modal">
            <pre className="watcher-paper-text">{NOTICE_TEXT}</pre>
            <button type="button" className="watcher-btn-primary" onClick={onCloseNotice}>
              Put down [E / Esc]
            </button>
          </div>
        </div>
      )}

      {/* Pre-entry Content Warning & Controls */}
      {phase === 'READY' && (
        <div className="watcher-modal-backdrop" role="dialog" aria-label="Enter The Watcher">
          <div className="watcher-entry-card">
            <p className="watcher-entry-kicker">THE UNCLAIMED ESTATE</p>
            <h1 className="watcher-entry-title">THE WATCHER</h1>
            <p className="watcher-entry-desc">
              Four Victorian portraits hang inside a locked parlor. One of them follows your movements.
              Look closely, read the notice behind you, and select the portrait that watches.
            </p>

            <div className="watcher-entry-warning">
              <strong>Content Warning:</strong> Features frightening imagery, sudden visual effects,
              and optional startling audio.
              {calmMode ? ' Reduced-motion mode is active.' : ''}
            </div>

            <div className="watcher-controls-grid">
              {!isTouchDevice ? (
                <>
                  <span><b>W A S D</b> Move</span>
                  <span><b>Mouse</b> Look around</span>
                  <span><b>LMB</b> Select portrait</span>
                  <span><b>Shift</b> Sprint</span>
                  <span><b>E</b> Read notice</span>
                  <span><b>Esc</b> Pause &amp; unlock</span>
                </>
              ) : (
                <>
                  <span><b>Left Pad</b> Move</span>
                  <span><b>Right Drag</b> Look around</span>
                  <span><b>Inspect Btn</b> Select / Read</span>
                  <span><b>Sprint Btn</b> Move faster</span>
                </>
              )}
            </div>

            <div className="watcher-entry-actions">
              <button type="button" className="watcher-btn-primary" onClick={onEnterRoom}>
                Enter Room
              </button>
              <button type="button" className="watcher-btn-ghost" onClick={onToggleSound}>
                Audio: {soundEnabled ? 'Unmuted' : 'Muted'}
              </button>
            </div>

            <div className="watcher-entry-secondary">
              <button type="button" className="watcher-link-btn" onClick={onToggleLightweight}>
                {lightweightMode ? 'Lightweight 3D: On' : 'Lightweight 3D: Off'}
              </button>
              <span>•</span>
              <button type="button" className="watcher-link-btn" onClick={onSwitchTo2D}>
                2D Fallback Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {paused && phase !== 'READY' && !isInFinalScare && (
        <div className="watcher-modal-backdrop" role="dialog" aria-label="Game paused">
          <div className="watcher-pause-card">
            <p className="watcher-entry-kicker">PAUSED</p>
            <h2 className="watcher-pause-title">The room waits in silence.</h2>

            <div className="watcher-pause-buttons">
              <button type="button" className="watcher-btn-primary" onClick={onResume}>
                Resume Room
              </button>
              <button type="button" className="watcher-btn-ghost" onClick={onToggleSound}>
                Audio: {soundEnabled ? 'Unmuted' : 'Muted'}
              </button>
              <button type="button" className="watcher-btn-ghost" onClick={onToggleHeadBob}>
                Head Bob: {headBob ? 'On' : 'Off'}
              </button>
              <button type="button" className="watcher-btn-ghost" onClick={onToggleLightweight}>
                Lightweight Mode: {lightweightMode ? 'On' : 'Off'}
              </button>
              <button type="button" className="watcher-btn-ghost" onClick={onSwitchTo2D}>
                Switch to 2D Fallback
              </button>
              <a href="/" className="watcher-link-btn watcher-home-inline" onClick={onLeaveHouse}>
                Return Home
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
