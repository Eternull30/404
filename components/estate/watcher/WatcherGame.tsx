// components/estate/watcher/WatcherGame.tsx
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { WatcherAudioManager } from './AudioManager';
import { FirstPersonController } from './FirstPersonController';
import { GameHUD } from './GameHUD';
import { GhostController } from './GhostController';
import { MobileControls } from './MobileControls';
import {
  PerformanceMonitor,
  isLikelyLowEndDevice,
  isWebGLAvailable,
} from './PerformanceManager';
import { PortraitManager } from './PortraitManager';
import { RoomScene } from './RoomScene';
import { WatcherFallback } from './WatcherFallback';
import {
  FINAL_DIALOGUE_LINES,
  InteractTarget,
  WRONG_SELECTION_MESSAGES,
  WatcherGamePhase,
} from './watcher-types';

interface WatcherGameProps {
  anomalyIndex: number;
  soundEnabled: boolean;
  calmMode: boolean;
  onToggleSound: () => void;
}

export function WatcherGame({
  anomalyIndex,
  soundEnabled,
  calmMode,
  onToggleSound,
}: WatcherGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [use2DFallback, setUse2DFallback] = useState(false);
  const [lightweightMode, setLightweightMode] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [phase, setPhase] = useState<WatcherGamePhase>('READY');
  const [paused, setPaused] = useState(false);
  const [headBob, setHeadBob] = useState(!calmMode);
  const [attempts, setAttempts] = useState(0);
  const [interactTarget, setInteractTarget] = useState<InteractTarget | null>(null);
  const [ownerMessage, setOwnerMessage] = useState('');
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [dialogueIndex, setDialogueIndex] = useState(-1);

  const phaseRef = useRef<WatcherGamePhase>('READY');
  const pausedRef = useRef(false);
  const showNoticeRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  const calmModeRef = useRef(calmMode);
  const headBobRef = useRef(!calmMode);
  const interactTargetRef = useRef<InteractTarget | null>(null);
  const revealTriggeredRef = useRef(false);
  const revealElapsedRef = useRef(0);
  const msgTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sequenceTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    room: RoomScene;
    portraits: PortraitManager;
    ghost: GhostController;
    player: FirstPersonController;
    audio: WatcherAudioManager;
    perf: PerformanceMonitor;
    rayTargets: THREE.Object3D[];
    lastSize: { w: number; h: number; scale: number };
  } | null>(null);

  useEffect(() => {
    calmModeRef.current = calmMode;
    setHeadBob(!calmMode);
    headBobRef.current = !calmMode;
  }, [calmMode]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    engineRef.current?.audio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (!isWebGLAvailable()) {
      setUse2DFallback(true);
      return;
    }
    setLightweightMode(isLikelyLowEndDevice());
    const touch =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches;
    setIsTouchDevice(touch);
  }, []);

  const clearSequenceTimers = useCallback(() => {
    for (const t of sequenceTimersRef.current) {
      clearTimeout(t);
    }
    sequenceTimersRef.current = [];
  }, []);

  const showTimedMessage = useCallback((text: string, durationMs = 2800) => {
    if (msgTimeoutRef.current) clearTimeout(msgTimeoutRef.current);
    setOwnerMessage(text);
    if (durationMs > 0) {
      msgTimeoutRef.current = setTimeout(() => {
        setOwnerMessage('');
      }, durationMs);
    }
  }, []);

  const setPhaseSync = useCallback((next: WatcherGamePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const setPausedSync = useCallback((next: boolean) => {
    pausedRef.current = next;
    setPaused(next);
    const engine = engineRef.current;
    if (!engine) return;
    if (next) {
      engine.player.exitPointerLock();
      engine.audio.pauseActive();
    } else {
      engine.audio.resumeExploring(phaseRef.current === 'EXPLORING');
    }
  }, []);

  const startFinalDialogueSequence = useCallback(() => {
    clearSequenceTimers();
    setPhaseSync('JUMPSCARE');
    engineRef.current?.audio.playCaughtScream();

    // Settle scream peak into direct stare + sequential captions
    sequenceTimersRef.current.push(
      setTimeout(() => {
        setPhaseSync('FINAL_DIALOGUE');
        setDialogueIndex(0);
      }, 1900)
    );

    // Remaining lines: "I WAS WATCHING YOU." -> "NOW..." -> "GET OUT OF MY HOUSE."
    const timings = [3900, 5800, 7200];
    timings.forEach((delay, idx) => {
      sequenceTimersRef.current.push(
        setTimeout(() => {
          setDialogueIndex(Math.min(idx + 1, FINAL_DIALOGUE_LINES.length - 1));
        }, delay)
      );
    });

    sequenceTimersRef.current.push(
      setTimeout(() => {
        setPhaseSync('LEAVE_HOUSE');
      }, 8800)
    );
  }, [clearSequenceTimers, setPhaseSync]);

  const triggerInteraction = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const currentPhase = phaseRef.current;
    if (pausedRef.current) return;

    if (showNoticeRef.current) {
      showNoticeRef.current = false;
      setShowNoticeModal(false);
      return;
    }

    const target = interactTargetRef.current;
    if (!target || currentPhase !== 'EXPLORING') return;

    if (target.kind === 'notice') {
      showNoticeRef.current = true;
      setShowNoticeModal(true);
      engine.player.exitPointerLock();
      return;
    }

    if (target.kind === 'portrait' && target.portraitIndex !== undefined) {
      const picked = target.portraitIndex;
      if (picked === engine.portraits.possessedIndex) {
        if (revealTriggeredRef.current) return;
        revealTriggeredRef.current = true;

        // PORTRAIT_SELECTED -> FALSE_VICTORY (Phase A) + play whysoserious ("we found who the watcher is")
        setPhaseSync('PORTRAIT_SELECTED');
        revealElapsedRef.current = 0;
        engine.player.movementLocked = true;
        engine.portraits.startFalseVictory();
        engine.room.setStillnessDim(true);
        engine.audio.playWatcherFound();

        setPhaseSync('FALSE_VICTORY');
        showTimedMessage('YOU FOUND THE WATCHER.', 0);
      } else {
        setAttempts((a) => a + 1);
        engine.room.triggerBriefDim();
        setPhaseSync('PORTRAIT_SELECTED');
        const msg =
          WRONG_SELECTION_MESSAGES[
            Math.floor(Math.random() * WRONG_SELECTION_MESSAGES.length)
          ];
        showTimedMessage(msg, 2600);
        sequenceTimersRef.current.push(
          setTimeout(() => {
            if (phaseRef.current === 'PORTRAIT_SELECTED') {
              setPhaseSync('EXPLORING');
            }
          }, 700)
        );
      }
    }
  }, [setPhaseSync, showTimedMessage]);

  useEffect(() => {
    if (use2DFallback) return;
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'watcher-webgl-canvas';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) {
        setUse2DFallback(true);
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      68,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      40
    );

    const room = new RoomScene(scene, lightweightMode);
    const portraits = new PortraitManager(scene, anomalyIndex);
    const ghost = new GhostController(scene, lightweightMode);
    const audio = new WatcherAudioManager();
    audio.setEnabled(soundEnabledRef.current);

    const player = new FirstPersonController(camera, renderer.domElement, {
      onPointerLockChange: (locked) => {
        if (
          !locked &&
          !showNoticeRef.current &&
          phaseRef.current === 'EXPLORING'
        ) {
          setPausedSync(true);
        }
      },
      onFootstep: () => {
        // Sound remains purely driven by explicit user consent & supplied horror recordings
      },
    });
    player.headBobEnabled = headBobRef.current;

    const rayTargets: THREE.Object3D[] = [...portraits.hitMeshes, room.noticeMesh];

    const perf = new PerformanceMonitor(lightweightMode ? 0.5 : 0.68);
    const lastSize = { w: 0, h: 0, scale: 0 };

    const applyResolution = () => {
      const cw = Math.max(320, container.clientWidth);
      const ch = Math.max(240, container.clientHeight);
      const scale = perf.getScale();
      if (cw !== lastSize.w || ch !== lastSize.h || Math.abs(scale - lastSize.scale) > 0.02) {
        lastSize.w = cw;
        lastSize.h = ch;
        lastSize.scale = scale;
        renderer.setPixelRatio(1);
        renderer.setSize(Math.floor(cw * scale), Math.floor(ch * scale), false);
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
      }
    };
    applyResolution();

    engineRef.current = {
      renderer,
      scene,
      camera,
      room,
      portraits,
      ghost,
      player,
      audio,
      perf,
      rayTargets,
      lastSize,
    };

    const onCanvasMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      if (pausedRef.current || showNoticeRef.current) return;
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
      if (player.isPointerLocked && phaseRef.current === 'EXPLORING') {
        triggerInteraction();
      }
    };

    const onCanvasMouseUp = (e: MouseEvent) => {
      if (e.button !== 0 || player.isPointerLocked) return;
      if (pausedRef.current || showNoticeRef.current) return;
      const dragDist = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      );
      if (dragDist < 6 && phaseRef.current === 'EXPLORING') {
        triggerInteraction();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE') {
        if (showNoticeRef.current) {
          showNoticeRef.current = false;
          setShowNoticeModal(false);
          return;
        }
        triggerInteraction();
      } else if (e.code === 'Escape') {
        if (showNoticeRef.current) {
          showNoticeRef.current = false;
          setShowNoticeModal(false);
          return;
        }
        if (phaseRef.current === 'EXPLORING') {
          setPausedSync(!pausedRef.current);
        }
      }
    };

    const onVisibility = () => {
      if (document.hidden && phaseRef.current !== 'READY') {
        audio.pauseActive();
        if (phaseRef.current === 'EXPLORING') {
          setPausedSync(true);
        }
      }
    };

    renderer.domElement.addEventListener('mousedown', onCanvasMouseDown);
    renderer.domElement.addEventListener('mouseup', onCanvasMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', applyResolution);
    document.addEventListener('visibilitychange', onVisibility);

    let prevTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);

      const rawDt = (now - prevTime) / 1000;
      prevTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (pausedRef.current || phaseRef.current === 'READY') {
        renderer.render(scene, camera);
        return;
      }

      elapsed += dt;
      perf.recordFrame(rawDt);
      applyResolution();

      player.headBobEnabled = headBobRef.current;
      player.update(dt, room.colliders);

      const forward = player.getForwardVector();
      room.update(
        elapsed,
        dt,
        phaseRef.current === 'GHOST_EMERGENCE' || phaseRef.current === 'GHOST_APPROACH'
      );
      portraits.update(dt, player.position, forward);

      // Phase A: False Victory (~2.0s unnatural stillness & ambience fade) -> Phase B: Portrait Anomaly
      if (phaseRef.current === 'FALSE_VICTORY') {
        revealElapsedRef.current += dt;
        const possessed = portraits.getPossessedPortrait();
        player.lookGentlyToward(
          new THREE.Vector3(
            possessed.def.position[0],
            possessed.def.position[1] + 0.08,
            possessed.def.position[2]
          ),
          dt,
          3.4
        );
        if (revealElapsedRef.current >= 2.05) {
          revealElapsedRef.current = 0;
          setOwnerMessage('');
          portraits.startSeparateAndBlackout();
          room.setStillnessDim(false);
          setPhaseSync('PORTRAIT_ANOMALY');
        }
      } else if (phaseRef.current === 'PORTRAIT_ANOMALY') {
        revealElapsedRef.current += dt;
        const possessed = portraits.getPossessedPortrait();
        player.lookGentlyToward(
          new THREE.Vector3(
            possessed.def.position[0],
            possessed.def.position[1] + 0.08,
            possessed.def.position[2]
          ),
          dt,
          3.8
        );
        // Frame separates & goes empty -> Ghost physically emerges (whysoserious continues until caught)
        if (revealElapsedRef.current >= 1.15) {
          revealElapsedRef.current = 0;
          portraits.markEmerged();
          setPhaseSync('GHOST_EMERGENCE');
          ghost.startEmergence(possessed.root.position, possessed.worldForward);
        }
      } else if (phaseRef.current === 'GHOST_EMERGENCE') {
        // Keep eye focus on the emerging figure before releasing brief player movement
        const headLook = new THREE.Vector3(ghost.position.x, 1.66, ghost.position.z);
        player.lookGentlyToward(headLook, dt, 4.2);
      } else if (phaseRef.current === 'PLAYER_CAUGHT') {
        // Camera locks on ghost lunging straight into personal space
        const headLook = new THREE.Vector3(ghost.position.x, 1.68, ghost.position.z);
        player.lookGentlyToward(headLook, dt, 18.0);
        if (!calmModeRef.current) {
          camera.position.x += (Math.random() - 0.5) * 0.03;
          camera.position.y += (Math.random() - 0.5) * 0.03;
        }
      }

      ghost.update(dt, elapsed, player.position, room.colliders, {
        onBeginStare: () => {
          // Brief tension moment where player can try backing away while ghost tilts its head
          player.movementLocked = false;
        },
        onBeginApproach: () => {
          setPhaseSync('GHOST_APPROACH');
          player.movementLocked = false;
        },
        onReachPlayer: () => {
          player.movementLocked = true;
          player.exitPointerLock();
          setPhaseSync('PLAYER_CAUGHT');
        },
        onLungeComplete: () => {
          ghost.hide();
          startFinalDialogueSequence();
        },
      });

      const nextTarget =
        phaseRef.current === 'EXPLORING' ? player.raycastTarget(rayTargets) : null;

      portraits.setTargetPortrait(
        nextTarget?.kind === 'portrait' && nextTarget.portraitIndex !== undefined
          ? nextTarget.portraitIndex
          : null
      );

      if (
        nextTarget?.kind !== interactTargetRef.current?.kind ||
        nextTarget?.portraitIndex !== interactTargetRef.current?.portraitIndex ||
        nextTarget?.label !== interactTargetRef.current?.label
      ) {
        interactTargetRef.current = nextTarget;
        setInteractTarget(nextTarget);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearSequenceTimers();
      if (msgTimeoutRef.current) clearTimeout(msgTimeoutRef.current);

      renderer.domElement.removeEventListener('mousedown', onCanvasMouseDown);
      renderer.domElement.removeEventListener('mouseup', onCanvasMouseUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', applyResolution);
      document.removeEventListener('visibilitychange', onVisibility);

      player.dispose();
      ghost.dispose();
      portraits.dispose();
      room.dispose();
      audio.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      engineRef.current = null;
    };
  }, [
    anomalyIndex,
    clearSequenceTimers,
    lightweightMode,
    setPausedSync,
    setPhaseSync,
    showTimedMessage,
    startFinalDialogueSequence,
    triggerInteraction,
    use2DFallback,
  ]);

  const handleEnterRoom = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.player.enabled = true;
    engine.player.movementLocked = false;
    setPausedSync(false);
    setPhaseSync('EXPLORING');
    engine.audio.startAmbience();
    if (!isTouchDevice) {
      engine.player.requestPointerLock();
    }
    showTimedMessage('Find the portrait that watches you.', 3200);
  };

  const handleResume = () => {
    const engine = engineRef.current;
    setPausedSync(false);
    if (engine && !isTouchDevice) {
      engine.player.requestPointerLock();
    }
  };

  const handleLeaveHouse = () => {
    setPhaseSync('HOMEPAGE');
    engineRef.current?.audio.stopAll();
    engineRef.current?.player.exitPointerLock();
  };

  if (use2DFallback) {
    return (
      <WatcherFallback
        anomalyIndex={anomalyIndex}
        soundEnabled={soundEnabled}
        calmMode={calmMode}
        onToggleSound={onToggleSound}
        onTry3D={isWebGLAvailable() ? () => setUse2DFallback(false) : undefined}
      />
    );
  }

  return (
    <div className="watcher-viewport">
      <div ref={mountRef} className="watcher-canvas-mount" />

      <MobileControls
        visible={
          isTouchDevice &&
          !paused &&
          !showNoticeModal &&
          (phase === 'EXPLORING' || phase === 'GHOST_EMERGENCE' || phase === 'GHOST_APPROACH')
        }
        isUrgent={phase === 'GHOST_EMERGENCE' || phase === 'GHOST_APPROACH'}
        interactTarget={phase === 'EXPLORING' ? interactTarget : null}
        onMove={(x, y) => engineRef.current?.player.setMobileMove(x, y)}
        onLookDelta={(dx, dy) => engineRef.current?.player.addLookDelta(dx, dy)}
        onSprintChange={(s) => engineRef.current?.player.setMobileSprint(s)}
        onInteract={triggerInteraction}
      />

      <GameHUD
        phase={phase}
        paused={paused}
        isTouchDevice={isTouchDevice}
        soundEnabled={soundEnabled}
        calmMode={calmMode}
        headBob={headBob}
        lightweightMode={lightweightMode}
        attempts={attempts}
        interactTarget={interactTarget}
        ownerMessage={ownerMessage}
        showNoticeModal={showNoticeModal}
        dialogueIndex={dialogueIndex}
        onEnterRoom={handleEnterRoom}
        onResume={handleResume}
        onPause={() => setPausedSync(true)}
        onCloseNotice={() => {
          showNoticeRef.current = false;
          setShowNoticeModal(false);
          if (!isTouchDevice) engineRef.current?.player.requestPointerLock();
        }}
        onToggleSound={onToggleSound}
        onToggleHeadBob={() => {
          const next = !headBob;
          setHeadBob(next);
          headBobRef.current = next;
        }}
        onToggleLightweight={() => setLightweightMode((v) => !v)}
        onSwitchTo2D={() => {
          engineRef.current?.player.exitPointerLock();
          setUse2DFallback(true);
        }}
        onLeaveHouse={handleLeaveHouse}
      />
    </div>
  );
}
