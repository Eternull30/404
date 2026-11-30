// components/estate/watcher/FirstPersonController.ts
import * as THREE from 'three';
import { BoxCollider } from './RoomScene';
import { InteractTarget, ROOM_BOUNDS } from './watcher-types';

export interface FirstPersonCallbacks {
  onPointerLockChange: (locked: boolean) => void;
  onFootstep: (sprinting: boolean) => void;
}

export class FirstPersonController {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly position = new THREE.Vector3(0, ROOM_BOUNDS.eyeHeight, 1.85);
  public yaw = 0; // 0 = facing -Z (toward the front portraits)
  public pitch = 0;
  public isPointerLocked = false;
  public enabled = false;
  public movementLocked = false;
  public headBobEnabled = true;

  private readonly domElement: HTMLElement;
  private readonly callbacks: FirstPersonCallbacks;
  private readonly keys = new Set<string>();
  private readonly velocity = new THREE.Vector3();
  private readonly raycaster = new THREE.Raycaster();
  private readonly forwardVec = new THREE.Vector3();

  private mobileMoveX = 0;
  private mobileMoveY = 0;
  private mobileSprint = false;
  private headBobPhase = 0;
  private stepAccum = 0;
  private sensitivity = 0.0022;
  private dragLooking = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    callbacks: FirstPersonCallbacks
  ) {
    this.camera = camera;
    this.camera.rotation.order = 'YXZ';
    this.domElement = domElement;
    this.callbacks = callbacks;

    this.syncCamera();
    this.bindEvents();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onBlur = () => {
    this.keys.clear();
    this.dragLooking = false;
  };

  private onPointerLockChange = () => {
    const locked = document.pointerLockElement === this.domElement;
    this.isPointerLocked = locked;
    if (!locked) {
      this.keys.clear();
    }
    this.callbacks.onPointerLockChange(locked);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.enabled) return;
    if (this.isPointerLocked) {
      this.yaw -= e.movementX * this.sensitivity;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - e.movementY * this.sensitivity,
        -1.22,
        1.22
      );
    } else if (this.dragLooking) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.yaw -= dx * this.sensitivity * 1.45;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - dy * this.sensitivity * 1.45,
        -1.22,
        1.22
      );
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (!this.enabled || this.isPointerLocked) return;
    if (e.button === 0 && e.target === this.domElement) {
      this.dragLooking = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
  };

  private onMouseUp = () => {
    this.dragLooking = false;
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
    this.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
  }

  public requestPointerLock() {
    try {
      if (this.domElement.requestPointerLock) {
        const res = this.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Pointer lock may fail in automated/headless contexts; drag look still works
          });
        }
      }
    } catch {
      // Non-fatal fallback
    }
  }

  public exitPointerLock() {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  public setMobileMove(x: number, y: number) {
    this.mobileMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.mobileMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public addLookDelta(dx: number, dy: number) {
    if (!this.enabled) return;
    this.yaw -= dx * 0.0042;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0042, -1.22, 1.22);
  }

  public setMobileSprint(active: boolean) {
    this.mobileSprint = active;
  }

  public resetSpawn(x = 0, z = 1.85, yaw = 0, pitch = 0) {
    this.position.set(x, ROOM_BOUNDS.eyeHeight, z);
    this.yaw = yaw;
    this.pitch = pitch;
    this.velocity.set(0, 0, 0);
    this.headBobPhase = 0;
    this.stepAccum = 0;
    this.syncCamera();
  }

  public lookGentlyToward(target: THREE.Vector3, dt: number, speed = 3.2) {
    const dx = target.x - this.position.x;
    const dy = target.y - this.position.y;
    const dz = target.z - this.position.z;
    const horizDist = Math.hypot(dx, dz);
    const targetYaw = Math.atan2(-dx, -dz);
    const targetPitch = THREE.MathUtils.clamp(Math.atan2(dy, horizDist), -0.75, 0.75);

    let diffYaw = targetYaw - this.yaw;
    while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
    while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;

    this.yaw += diffYaw * Math.min(1, dt * speed);
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * speed);
    this.syncCamera();
  }

  public getForwardVector(out = this.forwardVec): THREE.Vector3 {
    this.camera.getWorldDirection(out);
    return out;
  }

  private collidesAt(x: number, z: number, colliders: BoxCollider[]): boolean {
    const r = ROOM_BOUNDS.playerRadius;

    if (
      x < -ROOM_BOUNDS.halfWidth + r ||
      x > ROOM_BOUNDS.halfWidth - r ||
      z < -ROOM_BOUNDS.halfLength + r ||
      z > ROOM_BOUNDS.halfLength - r
    ) {
      return true;
    }

    for (const c of colliders) {
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  public update(dt: number, colliders: BoxCollider[]) {
    if (!this.enabled) {
      this.syncCamera();
      return;
    }

    if (this.movementLocked) {
      this.velocity.multiplyScalar(0.8);
      this.syncCamera();
      return;
    }

    let forwardInput = this.mobileMoveY;
    let strafeInput = this.mobileMoveX;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeInput += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeInput -= 1;

    const inputLen = Math.hypot(forwardInput, strafeInput);
    if (inputLen > 1) {
      forwardInput /= inputLen;
      strafeInput /= inputLen;
    }

    const sprinting =
      this.mobileSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = sprinting ? 4.85 : 3.15;

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    // Camera forward in XZ plane is (-sinY, -cosY); right is (cosY, -sinY)
    const desiredX = (-sinY * forwardInput + cosY * strafeInput) * maxSpeed;
    const desiredZ = (-cosY * forwardInput - sinY * strafeInput) * maxSpeed;

    const accel = inputLen > 0.05 ? 12.0 : 10.5;
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, desiredX, Math.min(1, dt * accel));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, desiredZ, Math.min(1, dt * accel));

    const nextX = this.position.x + this.velocity.x * dt;
    if (!this.collidesAt(nextX, this.position.z, colliders)) {
      this.position.x = nextX;
    } else {
      this.velocity.x = 0;
    }

    const nextZ = this.position.z + this.velocity.z * dt;
    if (!this.collidesAt(this.position.x, nextZ, colliders)) {
      this.position.z = nextZ;
    } else {
      this.velocity.z = 0;
    }

    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    if (speed > 0.35) {
      const rate = sprinting ? 12.5 : 8.2;
      this.headBobPhase += dt * rate;
      this.stepAccum += speed * dt;
      const stepStride = sprinting ? 1.55 : 1.32;
      if (this.stepAccum >= stepStride) {
        this.stepAccum = 0;
        this.callbacks.onFootstep(sprinting);
      }
    } else {
      this.headBobPhase = 0;
      this.stepAccum = 0.6;
    }

    this.syncCamera(speed, sprinting);
  }

  private syncCamera(speed = 0, sprinting = false) {
    const bobAmp = this.headBobEnabled && speed > 0.35 ? (sprinting ? 0.042 : 0.022) : 0;
    const bobY = bobAmp > 0 ? Math.sin(this.headBobPhase) * bobAmp : 0;
    this.camera.position.set(this.position.x, this.position.y + bobY, this.position.z);
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  public raycastTarget(targets: THREE.Object3D[]): InteractTarget | null {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.raycaster.far = 4.6;

    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return null;

    const data = hits[0].object.userData;
    if (!data || !data.interactKind) return null;

    if (data.interactKind === 'portrait') {
      return {
        kind: 'portrait',
        portraitIndex: data.portraitIndex,
        label: `[LMB] Inspect portrait — ${data.portraitName}`,
      };
    }
    if (data.interactKind === 'notice') {
      return {
        kind: 'notice',
        label: '[E] Read paper notice',
      };
    }
    return null;
  }

  public dispose() {
    this.exitPointerLock();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
    this.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
  }
}
