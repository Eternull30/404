'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getAudioController } from '@/lib/audio';
import type { VisitMemory } from '@/lib/visit-memory';

interface StaticEye {
  id: number;
  x: number;
  y: number;
  size: number;
  rotate: number;
  variant: number;
}

// Fixed static positions across the dark background (varied big & small sizes like the reference)
const STATIC_EYES: StaticEye[] = [
  { id: 1, x: 10, y: 15, size: 195, rotate: -6, variant: 0 },
  { id: 2, x: 24, y: 11, size: 58, rotate: 5, variant: 1 },
  { id: 3, x: 37, y: 18, size: 115, rotate: -4, variant: 2 },
  { id: 4, x: 64, y: 14, size: 175, rotate: 7, variant: 3 },
  { id: 5, x: 79, y: 16, size: 62, rotate: -8, variant: 0 },
  { id: 6, x: 91, y: 13, size: 135, rotate: 4, variant: 1 },
  { id: 7, x: 7, y: 36, size: 68, rotate: 6, variant: 2 },
  { id: 8, x: 19, y: 31, size: 165, rotate: -5, variant: 3 },
  { id: 9, x: 83, y: 32, size: 185, rotate: 8, variant: 2 },
  { id: 10, x: 93, y: 39, size: 54, rotate: -7, variant: 0 },
  { id: 11, x: 11, y: 55, size: 145, rotate: -4, variant: 1 },
  { id: 12, x: 25, y: 62, size: 52, rotate: 9, variant: 0 },
  { id: 13, x: 75, y: 59, size: 96, rotate: -6, variant: 3 },
  { id: 14, x: 89, y: 54, size: 170, rotate: 5, variant: 1 },
  { id: 15, x: 8, y: 74, size: 66, rotate: 7, variant: 3 },
  { id: 16, x: 21, y: 81, size: 205, rotate: -6, variant: 2 },
  { id: 17, x: 35, y: 76, size: 58, rotate: 4, variant: 0 },
  { id: 18, x: 47, y: 84, size: 120, rotate: -5, variant: 1 },
  { id: 19, x: 61, y: 79, size: 64, rotate: 6, variant: 2 },
  { id: 20, x: 73, y: 86, size: 190, rotate: -7, variant: 0 },
  { id: 21, x: 87, y: 75, size: 88, rotate: 5, variant: 3 },
  { id: 22, x: 94, y: 88, size: 56, rotate: -4, variant: 2 },
  { id: 23, x: 14, y: 91, size: 105, rotate: 3, variant: 1 },
  { id: 24, x: 31, y: 91, size: 48, rotate: -8, variant: 3 },
];

interface BulbRoomProps {
  charge: number;
  pathname: string;
  visitCount: number;
  memory: VisitMemory | null;
  calmMode: boolean;
  onTapBulb: () => void;
  onResetBulb: () => void;
  onRestoreLight: () => void;
  soundEnabled: boolean;
}

export function BulbRoom({
  charge,
  calmMode,
  onTapBulb,
  soundEnabled,
}: BulbRoomProps) {
  const [tapCount, setTapCount] = useState(0);
  const swayRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(0);
  const velocityRef = useRef(0);

  // Continuous damped pendulum physics loop — never resets on tap
  useEffect(() => {
    if (calmMode) return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Spring-damper pendulum equation
      const stiffness = 14; // restoring force
      const damping = 1.1; // gradual decay
      const accel = -stiffness * angleRef.current - damping * velocityRef.current;
      velocityRef.current += accel * dt;
      angleRef.current += velocityRef.current * dt;

      if (swayRef.current) {
        swayRef.current.style.transform = `rotate(${angleRef.current.toFixed(3)}deg)`;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [calmMode]);

  const handleTap = useCallback(() => {
    setTapCount((c) => {
      const next = c + 1;
      // Add smooth angular impulse without resetting current angle
      if (!calmMode) {
        const dir = velocityRef.current >= 0 ? 1 : -1;
        velocityRef.current += dir * 24;
      }
      return next;
    });
    if (soundEnabled) {
      getAudioController().play('bulb-tap');
    }
    onTapBulb();
  }, [calmMode, onTapBulb, soundEnabled]);

  const chargeRatio = Math.min(1, charge / 80);
  const bulbScale = 1 + tapCount * 0.042;
  // Smoothly animated scale (0.28 -> 1.1) and opacity (0.22 -> 0.95) for the glow moving with the bulb
  const glowScale = 0.28 + chargeRatio * 0.82;
  const glowOpacity = 0.22 + chargeRatio * 0.73;

  return (
    <div className="dark-room-minimal" role="main">
      <h1 className="sr-only" data-scene-heading tabIndex={-1}>
        404 — This page doesn&apos;t exist.
      </h1>

      {/* Static blended reference eyes across the background (30% opacity) */}
      <div className="eyes-layer" aria-hidden="true">
        {STATIC_EYES.map((eye) => (
          <div
            key={eye.id}
            className={`eye-node eye-variant-${eye.variant}`}
            style={{
              left: `${eye.x}%`,
              top: `${eye.y}%`,
              width: `${eye.size}px`,
              height: `${Math.round(eye.size * 0.62)}px`,
              transform: `translate(-50%, -50%) rotate(${eye.rotate}deg)`,
            }}
          />
        ))}
      </div>

      {/* Pale white 4 [bulb] 4 in the middle of the screen */}
      <div className="hero-404-text-row" aria-hidden="true">
        <span className="digit-4 digit-4-left">4</span>
        <span className="digit-0-spacer" />
        <span className="digit-4 digit-4-right">4</span>
      </div>

      {/* Hanging warm incandescent bulb + attached progressive glow moving with it */}
      <div className="bulb-drop-rig">
        <div ref={swayRef} className="bulb-sway-rig">
          <div className="bulb-ceiling-wire" aria-hidden="true" />
          <div className="bulb-anchor-wrap">
            {/* Progressive vignette glow attached to the bulb so it swings with it and animates smoothly */}
            <div
              className="bulb-moving-glow"
              aria-hidden="true"
              style={{
                opacity: glowOpacity,
                transform: `translate(-50%, -50%) scale(${glowScale})`,
              }}
            />
            <button
              type="button"
              className="bulb-creepy-btn"
              onClick={handleTap}
              aria-label={`Tap the bulb to restore power. Current charge: ${charge}%`}
              style={{
                transform: `scale(${bulbScale})`,
                filter: `brightness(${0.92 + chargeRatio * 0.65}) contrast(1.08) drop-shadow(0 0 ${12 + chargeRatio * 36}px rgba(255, 175, 70, ${0.32 + chargeRatio * 0.65}))`,
              }}
            >
              <img
                src="/estate/warm-bulb.jpg"
                alt=""
                className="bulb-warm-img"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
