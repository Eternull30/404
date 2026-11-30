// components/estate/watcher/PortraitManager.ts
import * as THREE from 'three';
import {
  AnomalyBehavior,
  PORTRAIT_DEFINITIONS,
  PortraitDefinition,
} from './watcher-types';

export interface PortraitInstance {
  def: PortraitDefinition;
  root: THREE.Group;
  frameGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  frameMat: THREE.MeshStandardMaterial;
  canvasMat: THREE.MeshStandardMaterial;
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  normalImg: HTMLImageElement | null;
  hauntedImg: HTMLImageElement | null;
  isPossessed: boolean;
  anomalyShift: number; // 0 = calm, 1 = shifted/haunted
  pupilOffsetX: number; // -1..+1 subtle lateral eye shift
  frameTilt: number; // radians
  voidFade: number; // 0..1 during reveal blackout
  dirty: boolean;
  worldForward: THREE.Vector3;
}

function drawProceduralFallbackPortrait(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  index: number,
  hauntedProgress: number,
  pupilX: number
) {
  const palettes = [
    { bg: '#15120f', coat: '#1e1b18', skin: '#8d7f70', hair: '#5d5955' },
    { bg: '#121413', coat: '#161619', skin: '#9d938b', hair: '#232020' },
    { bg: '#141112', coat: '#1b1618', skin: '#9b918a', hair: '#2a2220' },
    { bg: '#131310', coat: '#211d18', skin: '#8a7c6d', hair: '#757069' },
  ];
  const pal = palettes[index % palettes.length];
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.36, 12, w * 0.5, h * 0.45, w * 0.72);
  grad.addColorStop(0, 'rgba(95, 78, 56, 0.25)');
  grad.addColorStop(1, 'rgba(6, 5, 4, 0.85)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Shoulders / torso
  ctx.fillStyle = pal.coat;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.92, w * 0.36, h * 0.3, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Head
  const headTilt = hauntedProgress * 0.08;
  ctx.save();
  ctx.translate(w * 0.5, h * 0.38);
  ctx.rotate(headTilt);

  ctx.fillStyle = pal.hair;
  ctx.beginPath();
  ctx.ellipse(0, -4, w * 0.19, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.15, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye sockets
  const eyeY = -4;
  const eyeDX = w * 0.058;
  ctx.fillStyle = hauntedProgress > 0.4 ? '#080505' : '#241c17';
  ctx.beginPath();
  ctx.ellipse(-eyeDX, eyeY, 6, 4 + hauntedProgress * 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeDX, eyeY, 6, 4 + hauntedProgress * 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sclera & pupils
  ctx.fillStyle = hauntedProgress > 0.65 ? '#bcb2a4' : '#8a7f74';
  ctx.beginPath();
  ctx.ellipse(-eyeDX, eyeY, 4.2, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeDX, eyeY, 4.2, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const px = THREE.MathUtils.clamp(pupilX * 2.1, -2.1, 2.1);
  ctx.fillStyle = hauntedProgress > 0.5 ? '#120303' : '#14110f';
  ctx.beginPath();
  ctx.arc(-eyeDX + px, eyeY, 1.9, 0, Math.PI * 2);
  ctx.arc(eyeDX + px, eyeY, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = '#33241e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 22);
  ctx.quadraticCurveTo(0, 22 + hauntedProgress * 5, 10, 22);
  ctx.stroke();

  ctx.restore();
}

export class PortraitManager {
  public readonly group = new THREE.Group();
  public readonly portraits: PortraitInstance[] = [];
  public readonly hitMeshes: THREE.Mesh[] = [];
  public possessedIndex: number;
  public behavior: AnomalyBehavior;

  private frozen = false;
  private revealElapsed = 0;
  private revealingPhase: 'none' | 'false_victory' | 'separating' | 'emerged' = 'none';
  private wasPlayerLookingAtPossessed = false;
  private lookAwayAccum = 0;

  constructor(scene: THREE.Scene, possessedIndex: number) {
    this.possessedIndex = THREE.MathUtils.clamp(possessedIndex, 0, PORTRAIT_DEFINITIONS.length - 1);
    this.behavior = Math.random() < 0.5 ? 'EYES_SHIFT_AWAY' : 'HEAD_TILT_AND_STARE';

    for (const def of PORTRAIT_DEFINITIONS) {
      const instance = this.createPortrait(def, def.index === this.possessedIndex);
      this.portraits.push(instance);
      this.hitMeshes.push(instance.hitMesh);
      this.group.add(instance.root);
    }

    scene.add(this.group);
  }

  private createPortrait(def: PortraitDefinition, isPossessed: boolean): PortraitInstance {
    const root = new THREE.Group();
    root.position.set(def.position[0], def.position[1], def.position[2]);
    root.rotation.y = def.rotationY;

    const frameGroup = new THREE.Group();
    root.add(frameGroup);

    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.NearestFilter;

    // Antique dark wood frame (1.10m x 1.48m)
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x352518,
      roughness: 0.78,
      metalness: 0.14,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    });

    const outerW = 1.1;
    const outerH = 1.48;
    const bar = 0.085;
    const depth = 0.075;

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(outerW, bar, depth), frameMat);
    topBar.position.set(0, outerH / 2 - bar / 2, depth / 2);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(outerW, bar, depth), frameMat);
    botBar.position.set(0, -outerH / 2 + bar / 2, depth / 2);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(bar, outerH - bar * 2, depth), frameMat);
    leftBar.position.set(-outerW / 2 + bar / 2, 0, depth / 2);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(bar, outerH - bar * 2, depth), frameMat);
    rightBar.position.set(outerW / 2 - bar / 2, 0, depth / 2);

    // Subtle inner gilt trim
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x5c4727,
      roughness: 0.65,
      metalness: 0.28,
    });
    const trimBacking = new THREE.Mesh(
      new THREE.BoxGeometry(outerW - bar * 1.6, outerH - bar * 1.6, 0.025),
      trimMat
    );
    trimBacking.position.set(0, 0, 0.015);

    const canvasMat = new THREE.MeshStandardMaterial({
      map: texture,
      emissive: new THREE.Color(0x1b150e),
      emissiveMap: texture,
      emissiveIntensity: 0.42,
      roughness: 0.78,
      metalness: 0.02,
    });
    const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.28), canvasMat);
    canvasMesh.position.set(0, 0, 0.032);

    // Raycast hit target slightly padded around portrait
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(outerW, outerH, 0.16), hitMat);
    hitMesh.position.set(0, 0, 0.05);
    hitMesh.userData = {
      interactKind: 'portrait',
      portraitIndex: def.index,
      portraitId: def.id,
      portraitName: def.name,
    };

    frameGroup.add(topBar, botBar, leftBar, rightBar, trimBacking, canvasMesh, hitMesh);

    // Wall-mounted black void cavity revealed when portrait tilts forward
    const voidBacking = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 1.3),
      new THREE.MeshBasicMaterial({ color: 0x020202 })
    );
    voidBacking.position.set(0, 0, 0.004);
    root.add(voidBacking);

    const worldForward = new THREE.Vector3(0, 0, 1).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      def.rotationY
    );

    const inst: PortraitInstance = {
      def,
      root,
      frameGroup,
      hitMesh,
      frameMat,
      canvasMat,
      texture,
      canvas,
      ctx,
      normalImg: null,
      hauntedImg: null,
      isPossessed,
      anomalyShift: 0,
      pupilOffsetX: 0,
      frameTilt: 0,
      voidFade: 0,
      dirty: true,
      worldForward,
    };

    // Draw initial fallback right away
    this.redrawCanvas(inst);

    // Load normal portrait image
    const normImg = new Image();
    normImg.crossOrigin = 'anonymous';
    normImg.onload = () => {
      inst.normalImg = normImg;
      inst.dirty = true;
    };
    normImg.src = def.normalSrc;

    // Preload haunted portrait only for the possessed frame to preserve mystery and bandwidth
    if (isPossessed) {
      const hImg = new Image();
      hImg.crossOrigin = 'anonymous';
      hImg.onload = () => {
        inst.hauntedImg = hImg;
        inst.dirty = true;
      };
      hImg.src = def.hauntedSrc;
    }

    return inst;
  }

  private redrawCanvas(inst: PortraitInstance) {
    const { ctx, canvas, normalImg, hauntedImg, anomalyShift, pupilOffsetX, voidFade } = inst;
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    if (normalImg && normalImg.complete && normalImg.naturalWidth > 0) {
      ctx.save();
      // Subtle head tilt if anomaly is active and behavior includes tilt
      if (inst.isPossessed && anomalyShift > 0.05 && this.behavior === 'HEAD_TILT_AND_STARE') {
        ctx.translate(w * 0.5, h * 0.5);
        ctx.rotate(anomalyShift * 0.038);
        ctx.scale(1.04, 1.04);
        ctx.translate(-w * 0.5, -h * 0.5);
      }
      ctx.drawImage(normalImg, 0, 0, w, h);

      if (inst.isPossessed && hauntedImg && hauntedImg.complete && hauntedImg.naturalWidth > 0) {
        const blend = THREE.MathUtils.clamp(anomalyShift * 0.88, 0, 0.88);
        if (blend > 0.01) {
          ctx.globalAlpha = blend;
          ctx.drawImage(hauntedImg, 0, 0, w, h);
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();

      // Subtle supernatural pupil / eye shadow cue when player moves laterally
      if (inst.isPossessed && (anomalyShift > 0.15 || Math.abs(pupilOffsetX) > 0.15)) {
        const eyeAlpha = THREE.MathUtils.clamp(0.18 + anomalyShift * 0.42, 0.12, 0.62);
        const cx = w * 0.5 + pupilOffsetX * 3.2;
        const cy = h * 0.36;
        const eyeDist = w * 0.085;
        ctx.save();
        ctx.fillStyle = `rgba(10, 4, 4, ${eyeAlpha})`;
        ctx.beginPath();
        ctx.arc(cx - eyeDist, cy, 2.1, 0, Math.PI * 2);
        ctx.arc(cx + eyeDist, cy, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      drawProceduralFallbackPortrait(ctx, w, h, inst.def.index, anomalyShift, pupilOffsetX);
    }

    // Muted retro vignette & grime
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.18, w * 0.5, h * 0.5, w * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,4,3,0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Phase B/C blackout inside canvas as figure separates from painting
    if (voidFade > 0.01) {
      ctx.fillStyle = `rgba(3, 2, 2, ${THREE.MathUtils.clamp(voidFade, 0, 0.98)})`;
      ctx.fillRect(0, 0, w, h);
    }

    inst.texture.needsUpdate = true;
    inst.dirty = false;
  }

  public setTargetPortrait(hoveredIndex: number | null) {
    for (const inst of this.portraits) {
      const hovered = hoveredIndex === inst.def.index && this.revealingPhase === 'none';
      // Very subtle warm inspection tint on frame without giving away the answer
      inst.frameMat.emissive.setHex(hovered ? 0x261a0e : 0x000000);
      inst.frameMat.emissiveIntensity = hovered ? 0.55 : 0;
    }
  }

  public startFalseVictory() {
    this.frozen = true;
    this.revealingPhase = 'false_victory';
    this.revealElapsed = 0;
    const possessed = this.portraits[this.possessedIndex];
    possessed.pupilOffsetX = 0;
    possessed.dirty = true;
  }

  public startSeparateAndBlackout() {
    this.revealingPhase = 'separating';
    this.revealElapsed = 0;
  }

  public markEmerged() {
    this.revealingPhase = 'emerged';
  }

  public resetForRetry() {
    this.frozen = true;
    this.revealingPhase = 'emerged';
    const possessed = this.portraits[this.possessedIndex];
    possessed.frameGroup.position.set(0, 0, 0.22);
    possessed.frameGroup.rotation.x = 0.26;
    possessed.frameGroup.rotation.z = 0.09;
    possessed.voidFade = 1;
    possessed.dirty = true;
  }

  public getPossessedPortrait(): PortraitInstance {
    return this.portraits[this.possessedIndex];
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    cameraForward: THREE.Vector3
  ) {
    const possessed = this.portraits[this.possessedIndex];

    // Update anomaly behavior while exploring
    if (!this.frozen && this.revealingPhase === 'none') {
      const toPortrait = new THREE.Vector3()
        .subVectors(possessed.root.position, playerPos)
        .normalize();
      const playerLookingAtIt = cameraForward.dot(toPortrait) > 0.42;

      if (!playerLookingAtIt) {
        this.lookAwayAccum += dt;
        // Anomaly intensifies subtly when player looks away
        if (this.lookAwayAccum > 0.65) {
          const targetShift = 1.0;
          if (Math.abs(possessed.anomalyShift - targetShift) > 0.01) {
            possessed.anomalyShift = THREE.MathUtils.lerp(possessed.anomalyShift, targetShift, dt * 1.4);
            possessed.dirty = true;
          }
          if (this.behavior === 'HEAD_TILT_AND_STARE') {
            possessed.frameTilt = THREE.MathUtils.lerp(possessed.frameTilt, 0.048, dt * 1.6);
          } else {
            possessed.frameTilt = THREE.MathUtils.lerp(possessed.frameTilt, 0.022, dt * 1.2);
          }
        }
      } else {
        // When player looks right at it for several seconds, keep current eerie state or settle slowly
        if (this.wasPlayerLookingAtPossessed === false) {
          // Just looked back! Ensure eye shift settles visibly
          possessed.dirty = true;
        }
        this.lookAwayAccum = 0;
      }
      this.wasPlayerLookingAtPossessed = playerLookingAtIt;

      // Subtle lateral pupil tracking relative to frame normal
      const rightVec = new THREE.Vector3(1, 0, 0).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        possessed.def.rotationY
      );
      const fromPortrait = new THREE.Vector3()
        .subVectors(playerPos, possessed.root.position)
        .normalize();
      const targetPupilX = THREE.MathUtils.clamp(fromPortrait.dot(rightVec) * 1.35, -1, 1);
      if (Math.abs(possessed.pupilOffsetX - targetPupilX) > 0.03) {
        possessed.pupilOffsetX = THREE.MathUtils.lerp(possessed.pupilOffsetX, targetPupilX, dt * 3.5);
        possessed.dirty = true;
      }

      possessed.frameGroup.rotation.z = possessed.frameTilt;
    }

    // Reveal animation (frame tilting & detaching from wall, canvas fading to black)
    if (this.revealingPhase === 'separating' || this.revealingPhase === 'emerged') {
      this.revealElapsed += dt;
      const p = THREE.MathUtils.clamp(this.revealElapsed / 1.35, 0, 1);
      const ease = 1 - Math.pow(1 - p, 2);
      possessed.frameGroup.position.z = THREE.MathUtils.lerp(0, 0.22, ease);
      possessed.frameGroup.rotation.x = THREE.MathUtils.lerp(0, 0.26, ease);
      possessed.frameGroup.rotation.z = THREE.MathUtils.lerp(possessed.frameTilt, 0.09, ease);
      if (Math.abs(possessed.voidFade - ease) > 0.02) {
        possessed.voidFade = ease;
        possessed.dirty = true;
      }
    }

    // Flush dirty canvases (kept crisp and rare so frame rate stays locked)
    for (const inst of this.portraits) {
      if (inst.dirty) {
        this.redrawCanvas(inst);
      }
    }
  }

  public dispose() {
    for (const inst of this.portraits) {
      inst.texture.dispose();
      inst.canvasMat.dispose();
      inst.frameMat.dispose();
      inst.hitMesh.geometry.dispose();
      (inst.hitMesh.material as THREE.Material).dispose();
    }
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) {
          mat.forEach((mt) => mt.dispose());
        } else if (mat) {
          mat.dispose();
        }
      }
    });
  }
}
