// components/estate/watcher/GhostController.ts
// Lightweight sculpted low-poly humanoid ghost featuring the exact isolated reference face
// mapped onto a curved 3D facial contour mesh, with hunched unnatural skeletal movement.

import * as THREE from 'three';
import { BoxCollider } from './RoomScene';
import { GhostAIState, ROOM_BOUNDS } from './watcher-types';

function createWornGarmentTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#121014';
  ctx.fillRect(0, 0, 128, 128);

  for (let x = 0; x < 128; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(38, 32, 34, 0.34)' : 'rgba(5, 4, 6, 0.46)';
    ctx.fillRect(x, 0, 3, 128);
  }

  const grad = ctx.createLinearGradient(0, 72, 0, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(5, 4, 5, 0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 72, 128, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function loadIsolatedFaceTexture(): THREE.Texture {
  // Lightweight texture loader with WebP primary -> PNG fallback so face renders fast and reliably
  const loader = new THREE.TextureLoader();
  const placeholderCanvas = document.createElement('canvas');
  placeholderCanvas.width = 64;
  placeholderCanvas.height = 80;
  const tex = new THREE.Texture();
  tex.image = placeholderCanvas;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  const applyImage = (img: HTMLImageElement) => {
    tex.image = img;
    tex.needsUpdate = true;
  };

  const webpImg = new Image();
  webpImg.crossOrigin = 'anonymous';
  webpImg.onload = () => applyImage(webpImg);
  webpImg.onerror = () => {
    const pngImg = new Image();
    pngImg.crossOrigin = 'anonymous';
    pngImg.onload = () => applyImage(pngImg);
    pngImg.onerror = () => {
      // Fallback via Three loader if needed
      loader.load('/estate/watcher/ghost-face.png', (loaded) => {
        if (loaded.image) applyImage(loaded.image as HTMLImageElement);
      });
    };
    pngImg.src = '/estate/watcher/ghost-face.png';
  };
  webpImg.src = '/estate/watcher/ghost-face.webp';

  return tex;
}

export class GhostController {
  public readonly group = new THREE.Group();
  public state: GhostAIState = 'Dormant';
  public readonly position = new THREE.Vector3(0, 0, 0);

  private readonly pelvisGroup = new THREE.Group();
  private readonly torsoGroup = new THREE.Group();
  private readonly neckGroup = new THREE.Group();
  public readonly headGroup = new THREE.Group();

  private readonly leftShoulder = new THREE.Group();
  private readonly leftElbow = new THREE.Group();
  private readonly rightShoulder = new THREE.Group();
  private readonly rightElbow = new THREE.Group();

  private readonly leftHip = new THREE.Group();
  private readonly leftKnee = new THREE.Group();
  private readonly rightHip = new THREE.Group();
  private readonly rightKnee = new THREE.Group();

  private readonly cloakHemGroup = new THREE.Group();
  private readonly ghostLight: THREE.PointLight;
  private readonly faceMesh: THREE.Mesh;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private emergeStartPos = new THREE.Vector3();
  private emergeEndPos = new THREE.Vector3();
  private lungeStartPos = new THREE.Vector3();
  private stateElapsed = 0;
  private emergeDuration = 1.45;
  private stareDuration = 0.72;
  private approachElapsed = 0;

  constructor(scene: THREE.Scene, lightweightMode: boolean) {
    this.group.visible = false;
    this.group.add(this.pelvisGroup);

    const clothTex = createWornGarmentTexture();
    const faceTex = loadIsolatedFaceTexture();
    this.disposables.push(clothTex, faceTex);

    const clothMat = new THREE.MeshStandardMaterial({
      map: clothTex,
      roughness: 0.94,
      metalness: 0.03,
    });
    const darkShroudMat = new THREE.MeshStandardMaterial({
      color: 0x09080a,
      roughness: 0.95,
      metalness: 0.02,
    });
    const paleLimbMat = new THREE.MeshStandardMaterial({
      color: 0x8e8680,
      roughness: 0.88,
      metalness: 0.02,
    });
    // Reference face material preserves eerie pallor & staring eyes clearly under dim lighting
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.08,
      emissive: new THREE.Color(0x888480),
      emissiveMap: faceTex,
      emissiveIntensity: 0.56,
      roughness: 0.82,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    this.disposables.push(clothMat, darkShroudMat, paleLimbMat, faceMat);

    // Sculpted torn Victorian long coat via LatheGeometry
    const coatProfile = [
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.24, 0.28),
      new THREE.Vector2(0.165, 0.62),
      new THREE.Vector2(0.145, 0.84),
      new THREE.Vector2(0.20, 1.18),
      new THREE.Vector2(0.215, 1.38),
      new THREE.Vector2(0.075, 1.48),
    ];
    const coatGeo = new THREE.LatheGeometry(coatProfile, 12);
    this.disposables.push(coatGeo);

    this.pelvisGroup.position.set(0, 0.9, 0);

    // Hunched forward upper torso
    this.torsoGroup.position.set(0, 0.08, 0);
    this.torsoGroup.rotation.x = 0.26;
    this.pelvisGroup.add(this.torsoGroup);

    const coatMesh = new THREE.Mesh(coatGeo, clothMat);
    coatMesh.position.set(0, -0.84, 0);
    coatMesh.scale.set(1.0, 1.0, 0.72);
    this.torsoGroup.add(coatMesh);

    const shawlGeo = new THREE.ConeGeometry(0.3, 0.44, 10, 1, true);
    const shawl = new THREE.Mesh(shawlGeo, darkShroudMat);
    shawl.position.set(0, 0.48, -0.02);
    shawl.scale.set(1.1, 1, 0.78);
    this.torsoGroup.add(shawl);
    this.disposables.push(shawlGeo);

    // Slender tapered neck angled unsettlingly forward
    this.neckGroup.position.set(0, 0.65, 0.06);
    this.neckGroup.rotation.x = 0.24;
    const neckGeo = new THREE.CylinderGeometry(0.046, 0.066, 0.2, 8);
    const neckMesh = new THREE.Mesh(neckGeo, clothMat);
    neckMesh.position.y = 0.07;
    this.neckGroup.add(neckMesh);
    this.torsoGroup.add(this.neckGroup);
    this.disposables.push(neckGeo);

    // Head cranium volume behind the isolated face contour
    this.headGroup.position.set(0, 0.17, 0.02);
    const skullGeo = new THREE.SphereGeometry(0.135, 10, 8);
    const skullPos = skullGeo.attributes.position;
    for (let i = 0; i < skullPos.count; i++) {
      let vx = skullPos.getX(i);
      let vy = skullPos.getY(i);
      let vz = skullPos.getZ(i);
      vy *= 1.28;
      if (vy < 0) {
        vx *= Math.max(0.54, 1 + vy * 1.4);
        vz *= Math.max(0.64, 1 + vy * 1.4);
      }
      skullPos.setXYZ(i, vx, vy, vz);
    }
    skullGeo.computeVertexNormals();
    const craniumBack = new THREE.Mesh(skullGeo, darkShroudMat);
    craniumBack.position.set(0, 0.08, -0.015);
    this.headGroup.add(craniumBack);
    this.disposables.push(skullGeo);

    // Curved 3D facial contour mesh carrying the exact isolated reference face (zero boxy borders)
    const faceGeo = new THREE.PlaneGeometry(0.28, 0.36, 8, 10);
    const fPos = faceGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const fy = fPos.getY(i);
      // Wrap slightly backwards on cheeks & forehead for natural 3D depth
      const curveZ = -Math.pow(fx / 0.14, 2) * 0.055 - Math.pow(fy / 0.18, 2) * 0.025;
      fPos.setZ(i, curveZ);
    }
    faceGeo.computeVertexNormals();
    this.faceMesh = new THREE.Mesh(faceGeo, faceMat);
    this.faceMesh.position.set(0, 0.08, 0.138);
    this.headGroup.add(this.faceMesh);
    this.disposables.push(faceGeo);

    this.neckGroup.add(this.headGroup);

    // Long unnatural articulated arms (tapered cylinders + spherical joints + long fingers)
    const upperArmGeo = new THREE.CylinderGeometry(0.044, 0.034, 0.4, 7);
    const forearmGeo = new THREE.CylinderGeometry(0.032, 0.022, 0.44, 7);
    const jointGeo = new THREE.SphereGeometry(0.036, 6, 5);
    const palmGeo = new THREE.SphereGeometry(0.03, 6, 5);
    const fingerGeo = new THREE.ConeGeometry(0.0085, 0.14, 5);
    this.disposables.push(upperArmGeo, forearmGeo, jointGeo, palmGeo, fingerGeo);

    const buildArm = (shoulder: THREE.Group, elbow: THREE.Group, side: number) => {
      shoulder.position.set(side * 0.225, 0.56, 0.02);
      const shoulderBall = new THREE.Mesh(jointGeo, clothMat);
      const upper = new THREE.Mesh(upperArmGeo, clothMat);
      upper.position.set(0, -0.2, 0);

      elbow.position.set(0, -0.4, 0);
      const elbowBall = new THREE.Mesh(jointGeo, clothMat);
      elbowBall.scale.setScalar(0.8);
      const fore = new THREE.Mesh(forearmGeo, paleLimbMat);
      fore.position.set(0, -0.22, 0);

      const hand = new THREE.Group();
      hand.position.set(0, -0.44, 0);
      const palm = new THREE.Mesh(palmGeo, paleLimbMat);
      palm.scale.set(0.85, 1.35, 0.55);
      hand.add(palm);

      for (let f = -1; f <= 2; f++) {
        const finger = new THREE.Mesh(fingerGeo, paleLimbMat);
        finger.position.set(f * 0.012, -0.08, 0.01);
        finger.rotation.x = Math.PI + 0.25;
        finger.rotation.z = -f * 0.08;
        hand.add(finger);
      }

      elbow.add(elbowBall, fore, hand);
      shoulder.add(shoulderBall, upper, elbow);
      this.torsoGroup.add(shoulder);
    };
    buildArm(this.leftShoulder, this.leftElbow, -1);
    buildArm(this.rightShoulder, this.rightElbow, 1);

    // Tapered articulated legs beneath coat
    const thighGeo = new THREE.CylinderGeometry(0.066, 0.048, 0.45, 7);
    const shinGeo = new THREE.CylinderGeometry(0.046, 0.03, 0.45, 7);
    const footGeo = new THREE.SphereGeometry(0.046, 6, 5);
    this.disposables.push(thighGeo, shinGeo, footGeo);

    const buildLeg = (hip: THREE.Group, knee: THREE.Group, side: number) => {
      hip.position.set(side * 0.105, -0.02, 0);
      const thigh = new THREE.Mesh(thighGeo, clothMat);
      thigh.position.y = -0.22;
      knee.position.set(0, -0.45, 0);
      const shin = new THREE.Mesh(shinGeo, clothMat);
      shin.position.y = -0.22;
      const foot = new THREE.Mesh(footGeo, darkShroudMat);
      foot.position.set(0, -0.44, 0.04);
      foot.scale.set(0.85, 0.55, 1.65);
      knee.add(shin, foot);
      hip.add(thigh, knee);
      this.pelvisGroup.add(hip);
    };
    buildLeg(this.leftHip, this.leftKnee, -1);
    buildLeg(this.rightHip, this.rightKnee, 1);

    // Tattered cloak tail shreds
    const stripGeo = new THREE.ConeGeometry(0.085, 0.46, 5);
    this.disposables.push(stripGeo);
    for (let s = 0; s < 4; s++) {
      const strip = new THREE.Mesh(stripGeo, darkShroudMat);
      const ang = (s / 4) * Math.PI * 2 + 0.4;
      strip.position.set(Math.sin(ang) * 0.2, -0.64, Math.cos(ang) * 0.15);
      strip.rotation.x = Math.PI + 0.15;
      this.cloakHemGroup.add(strip);
    }
    this.pelvisGroup.add(this.cloakHemGroup);

    // Subtle cold directional highlight on the ghost's pale face
    this.ghostLight = new THREE.PointLight(0x9a9088, lightweightMode ? 0 : 1.65, 3.8, 1.7);
    this.ghostLight.position.set(0, 1.78, 0.55);
    this.group.add(this.ghostLight);

    scene.add(this.group);
  }

  public startEmergence(portraitWorldPos: THREE.Vector3, portraitForward: THREE.Vector3): void {
    this.state = 'Emerging';
    this.stateElapsed = 0;
    this.approachElapsed = 0;

    this.emergeStartPos.set(
      portraitWorldPos.x + portraitForward.x * 0.05,
      0.08,
      portraitWorldPos.z + portraitForward.z * 0.05
    );
    this.emergeEndPos.set(
      portraitWorldPos.x + portraitForward.x * 1.05,
      0,
      portraitWorldPos.z + portraitForward.z * 1.05
    );

    this.position.copy(this.emergeStartPos);
    this.group.position.copy(this.position);
    this.group.rotation.y = Math.atan2(portraitForward.x, portraitForward.z);
    this.group.scale.set(0.84, 0.9, 0.35);
    this.group.visible = true;
  }

  public startLunge(playerPos: THREE.Vector3): void {
    this.state = 'Lunging';
    this.stateElapsed = 0;
    this.lungeStartPos.copy(this.position);
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    this.group.rotation.y = Math.atan2(dx, dz);
  }

  public hide(): void {
    this.state = 'CaughtPlayer';
    this.group.visible = false;
  }

  private isPositionBlocked(x: number, z: number, colliders: BoxCollider[]): boolean {
    const r = 0.32;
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

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    colliders: BoxCollider[],
    callbacks: {
      onBeginStare?: () => void;
      onBeginApproach?: () => void;
      onReachPlayer?: () => void;
      onLungeComplete?: () => void;
    }
  ): void {
    if (this.state === 'Dormant' || this.state === 'CaughtPlayer') return;

    if (this.state === 'Emerging') {
      this.stateElapsed += dt;
      const t = THREE.MathUtils.clamp(this.stateElapsed / this.emergeDuration, 0, 1);
      const ease = 1 - Math.pow(1 - t, 2);

      this.position.lerpVectors(this.emergeStartPos, this.emergeEndPos, ease);
      this.group.position.copy(this.position);
      this.group.scale.set(
        THREE.MathUtils.lerp(0.84, 1, ease),
        THREE.MathUtils.lerp(0.9, 1, ease),
        THREE.MathUtils.lerp(0.35, 1, ease)
      );

      const dx = playerPos.x - this.position.x;
      const dz = playerPos.z - this.position.z;
      this.group.rotation.y = Math.atan2(dx, dz);

      this.torsoGroup.rotation.x = THREE.MathUtils.lerp(0.08, 0.28, ease);
      this.headGroup.rotation.z = Math.sin(elapsed * 5) * 0.04 + 0.14 * ease;
      this.leftShoulder.rotation.x = THREE.MathUtils.lerp(0.15, -0.58, ease);
      this.rightShoulder.rotation.x = THREE.MathUtils.lerp(0.15, -0.62, ease);

      if (t >= 1) {
        this.state = 'Staring';
        this.stateElapsed = 0;
        callbacks.onBeginStare?.();
      }
      return;
    }

    if (this.state === 'Staring') {
      this.stateElapsed += dt;
      const dx = playerPos.x - this.position.x;
      const dz = playerPos.z - this.position.z;
      this.group.rotation.y = Math.atan2(dx, dz);

      // Disturbing slow neck cocking tilt directly at player
      const tilt = Math.sin((this.stateElapsed / this.stareDuration) * Math.PI * 0.5) * 0.28;
      this.headGroup.rotation.z = tilt;
      this.headGroup.rotation.x = -0.18;
      this.torsoGroup.rotation.x = 0.28 + Math.sin(elapsed * 4) * 0.025;

      if (this.stateElapsed >= this.stareDuration) {
        this.state = 'Approaching';
        this.stateElapsed = 0;
        this.approachElapsed = 0;
        callbacks.onBeginApproach?.();
      }
      return;
    }

    if (this.state === 'Approaching') {
      this.approachElapsed += dt;
      const toX = playerPos.x - this.position.x;
      const toZ = playerPos.z - this.position.z;
      const dist = Math.hypot(toX, toZ);

      // Guaranteed dramatic catch without turning into an overly long chase
      if (dist < 1.05 || this.approachElapsed > 5.2) {
        this.startLunge(playerPos);
        callbacks.onReachPlayer?.();
        return;
      }

      // Aggressively closes distance (3.45 -> 4.35 m/s) while player has room to react briefly
      const speed = THREE.MathUtils.lerp(3.45, 4.45, Math.min(1, this.approachElapsed / 3.0));
      const baseAngle = Math.atan2(toX, toZ);
      const stepDist = speed * dt;
      const candidateAngles = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35];

      for (const offset of candidateAngles) {
        const angle = baseAngle + offset;
        const nx = this.position.x + Math.sin(angle) * stepDist;
        const nz = this.position.z + Math.cos(angle) * stepDist;
        if (!this.isPositionBlocked(nx, nz, colliders)) {
          this.position.x = nx;
          this.position.z = nz;
          break;
        }
      }

      const currentYaw = this.group.rotation.y;
      let diff = baseAngle - currentYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y = currentYaw + diff * Math.min(1, dt * 10);

      const stride = elapsed * 10.5;
      const sSin = Math.sin(stride);
      const sCos = Math.cos(stride);

      this.group.position.set(this.position.x, Math.abs(sSin) * 0.06, this.position.z);
      this.leftHip.rotation.x = sSin * 0.62;
      this.leftKnee.rotation.x = Math.max(0, -sCos * 0.68);
      this.rightHip.rotation.x = -sSin * 0.62;
      this.rightKnee.rotation.x = Math.max(0, sCos * 0.68);

      this.torsoGroup.rotation.x = 0.36 + Math.sin(stride * 2) * 0.04;
      this.torsoGroup.rotation.z = sSin * 0.065;
      this.headGroup.rotation.z = Math.sin(elapsed * 14) * 0.1 + 0.15;
      this.headGroup.rotation.x = -0.24;

      this.leftShoulder.rotation.x = -1.12 + sSin * 0.3;
      this.leftElbow.rotation.x = -0.52 + sCos * 0.2;
      this.rightShoulder.rotation.x = -1.18 - sSin * 0.3;
      this.rightElbow.rotation.x = -0.48 - sCos * 0.2;
      return;
    }

    if (this.state === 'Lunging') {
      this.stateElapsed += dt;
      const p = THREE.MathUtils.clamp(this.stateElapsed / 0.22, 0, 1);
      // Rapidly lunge face straight into the camera position
      const targetPos = new THREE.Vector3(playerPos.x, 0.02, playerPos.z);
      this.position.lerpVectors(this.lungeStartPos, targetPos, p);
      this.group.position.copy(this.position);

      const dx = playerPos.x - this.lungeStartPos.x;
      const dz = playerPos.z - this.lungeStartPos.z;
      this.group.rotation.y = Math.atan2(dx, dz);
      this.headGroup.rotation.z = 0.04;
      this.leftShoulder.rotation.x = -1.45;
      this.rightShoulder.rotation.x = -1.45;

      if (p >= 1) {
        this.state = 'CaughtPlayer';
        callbacks.onLungeComplete?.();
      }
    }
  }

  public dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
