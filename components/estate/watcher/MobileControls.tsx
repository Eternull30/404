// components/estate/watcher/MobileControls.tsx
'use client';

import React, { useRef, useState } from 'react';
import { InteractTarget } from './watcher-types';

interface MobileControlsProps {
  visible: boolean;
  isUrgent: boolean;
  interactTarget: InteractTarget | null;
  onMove: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onSprintChange: (sprinting: boolean) => void;
  onInteract: () => void;
}

export function MobileControls({
  visible,
  isUrgent,
  interactTarget,
  onMove,
  onLookDelta,
  onSprintChange,
  onInteract,
}: MobileControlsProps) {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);

  const stickTouchId = useRef<number | null>(null);
  const stickOrigin = useRef({ x: 0, y: 0 });
  const lookTouchId = useRef<number | null>(null);
  const lastLookPos = useRef({ x: 0, y: 0 });

  if (!visible) return null;

  const maxRadius = 42;

  const handleStickStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (stickTouchId.current !== null) return;
    const t = e.changedTouches[0];
    stickTouchId.current = t.identifier;
    const rect = e.currentTarget.getBoundingClientRect();
    stickOrigin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const handleStickMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (stickTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === stickTouchId.current) {
        const rawX = t.clientX - stickOrigin.current.x;
        const rawY = t.clientY - stickOrigin.current.y;
        const dist = Math.hypot(rawX, rawY);
        const clamped = Math.min(dist, maxRadius);
        const angle = Math.atan2(rawY, rawX);
        const kx = Math.cos(angle) * clamped;
        const ky = Math.sin(angle) * clamped;
        setKnobOffset({ x: kx, y: ky });
        onMove(kx / maxRadius, -ky / maxRadius);
        break;
      }
    }
  };

  const handleStickEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === stickTouchId.current) {
        stickTouchId.current = null;
        setKnobOffset({ x: 0, y: 0 });
        onMove(0, 0);
        break;
      }
    }
  };

  const handleLookStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchId.current !== null) return;
    const t = e.changedTouches[0];
    lookTouchId.current = t.identifier;
    lastLookPos.current = { x: t.clientX, y: t.clientY };
  };

  const handleLookMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (lookTouchId.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchId.current) {
        const dx = t.clientX - lastLookPos.current.x;
        const dy = t.clientY - lastLookPos.current.y;
        lastLookPos.current = { x: t.clientX, y: t.clientY };
        onLookDelta(dx, dy);
        break;
      }
    }
  };

  const handleLookEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
        break;
      }
    }
  };

  const toggleSprint = (next: boolean) => {
    setSprinting(next);
    onSprintChange(next);
  };

  return (
    <div className="watcher-mobile-overlay" aria-hidden={!visible}>
      {/* Right-half touch look zone */}
      <div
        className="watcher-mobile-lookzone"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
      />

      {/* Bottom-left virtual thumbstick */}
      <div
        className="watcher-joystick"
        onTouchStart={handleStickStart}
        onTouchMove={handleStickMove}
        onTouchEnd={handleStickEnd}
        onTouchCancel={handleStickEnd}
        aria-label="Movement joystick"
      >
        <div
          className="watcher-joystick-knob"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Bottom-right actions */}
      <div className="watcher-mobile-actions">
        {interactTarget && (
          <button
            type="button"
            className="watcher-mobile-btn watcher-mobile-btn--interact"
            onClick={onInteract}
          >
            {interactTarget.kind === 'portrait'
              ? 'Inspect Portrait'
              : 'Read Notice'}
          </button>
        )}

        <button
          type="button"
          className={`watcher-mobile-btn ${isUrgent ? 'watcher-mobile-btn--chase' : ''} ${
            sprinting ? 'watcher-mobile-btn--active' : ''
          }`}
          onTouchStart={() => toggleSprint(true)}
          onTouchEnd={() => toggleSprint(false)}
          onTouchCancel={() => toggleSprint(false)}
          onClick={() => toggleSprint(!sprinting)}
        >
          {isUrgent ? 'Run' : 'Sprint'}
        </button>
      </div>
    </div>
  );
}
