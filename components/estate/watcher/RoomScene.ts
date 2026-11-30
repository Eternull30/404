// components/estate/watcher/RoomScene.ts
// Builds the enclosed 8m x 10m x 3.2m haunted Victorian room with retro low-poly geometry
// and procedural muted Fears-to-Fathom-inspired canvas textures.

import * as THREE from 'three';
import { NOTICE_TEXT, ROOM_BOUNDS } from './watcher-types';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export class RoomScene {
  public readonly group = new THREE.Group();
  public readonly noticeMesh: THREE.Mesh;
  public readonly ceilingLight: THREE.PointLight;
  public readonly bulbMesh: THREE.Mesh;
  public readonly colliders: BoxCollider[] = [];
  private readonly disposables: Array<{ dispose: () => void }> = [];
  private baseLightIntensity = 14;
  private dimTimer = 0;

  constructor(scene: THREE.Scene, lightweightMode: boolean) {
    scene.background = new THREE.Color(0x050406);
    scene.fog = new THREE.FogExp2(0x070508, lightweightMode ? 0.085 : 0.105);

    const { halfWidth, halfLength, height } = ROOM_BOUNDS;
    const width = halfWidth * 2; // 8m
    const length = halfLength * 2; // 10m

    // Ambient & hemisphere dim fill (never pitch unplayable, keeps dark corners)
    const ambient = new THREE.AmbientLight(0x2a2220, 0.52);
    this.group.add(ambient);

    const hemi = new THREE.HemisphereLight(0x3a2e28, 0x0b0809, 0.38);
    this.group.add(hemi);

    // Dim tungsten ceiling light
    this.ceilingLight = new THREE.PointLight(0xffb86c, this.baseLightIntensity, 14, 1.7);
    this.ceilingLight.position.set(0, height - 0.55, -0.4);
    this.group.add(this.ceilingLight);

    // Procedural retro textures
    const floorTex = this.createFloorTexture();
    const wallTex = this.createWallpaperTexture();
    const ceilingTex = this.createPlasterTexture();
    const carpetTex = this.createCarpetTexture();
    const woodTex = this.createDarkWoodTexture();
    const noticeTex = this.createNoticeTexture();

    const floorMat = new THREE.MeshLambertMaterial({ map: floorTex });
    const wallMat = new THREE.MeshLambertMaterial({ map: wallTex });
    const ceilingMat = new THREE.MeshLambertMaterial({ map: ceilingTex });
    const carpetMat = new THREE.MeshLambertMaterial({ map: carpetTex });
    const woodMat = new THREE.MeshLambertMaterial({ map: woodTex });
    const noticeMat = new THREE.MeshLambertMaterial({ map: noticeTex });
    this.disposables.push(floorMat, wallMat, ceilingMat, carpetMat, woodMat, noticeMat);

    // Floor (8m x 10m)
    const floorGeo = new THREE.PlaneGeometry(width, length);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    this.group.add(floor);
    this.disposables.push(floorGeo);

    // Ceiling
    const ceiling = new THREE.Mesh(floorGeo, ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = height;
    this.group.add(ceiling);

    // 4 Enclosed Walls
    const frontBackGeo = new THREE.PlaneGeometry(width, height);
    const leftRightGeo = new THREE.PlaneGeometry(length, height);
    this.disposables.push(frontBackGeo, leftRightGeo);

    // Front wall (-Z)
    const frontWall = new THREE.Mesh(frontBackGeo, wallMat);
    frontWall.position.set(0, height / 2, -halfLength);
    this.group.add(frontWall);

    // Rear wall (+Z)
    const rearWall = new THREE.Mesh(frontBackGeo, wallMat);
    rearWall.position.set(0, height / 2, halfLength);
    rearWall.rotation.y = Math.PI;
    this.group.add(rearWall);

    // Left wall (-X)
    const leftWall = new THREE.Mesh(leftRightGeo, wallMat);
    leftWall.position.set(-halfWidth, height / 2, 0);
    leftWall.rotation.y = Math.PI / 2;
    this.group.add(leftWall);

    // Right wall (+X)
    const rightWall = new THREE.Mesh(leftRightGeo, wallMat);
    rightWall.position.set(halfWidth, height / 2, 0);
    rightWall.rotation.y = -Math.PI / 2;
    this.group.add(rightWall);

    // Old wooden skirting boards along all 4 walls
    const skirtFBGeo = new THREE.BoxGeometry(width, 0.18, 0.05);
    const skirtLRGeo = new THREE.BoxGeometry(0.05, 0.18, length);
    this.disposables.push(skirtFBGeo, skirtLRGeo);

    const skirtFront = new THREE.Mesh(skirtFBGeo, woodMat);
    skirtFront.position.set(0, 0.09, -halfLength + 0.025);
    const skirtRear = new THREE.Mesh(skirtFBGeo, woodMat);
    skirtRear.position.set(0, 0.09, halfLength - 0.025);
    const skirtLeft = new THREE.Mesh(skirtLRGeo, woodMat);
    skirtLeft.position.set(-halfWidth + 0.025, 0.09, 0);
    const skirtRight = new THREE.Mesh(skirtLRGeo, woodMat);
    skirtRight.position.set(halfWidth - 0.025, 0.09, 0);
    this.group.add(skirtFront, skirtRear, skirtLeft, skirtRight);

    // Worn center carpet
    const carpetGeo = new THREE.PlaneGeometry(4.4, 5.4);
    const carpet = new THREE.Mesh(carpetGeo, carpetMat);
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.008, -0.4);
    this.group.add(carpet);
    this.disposables.push(carpetGeo);

    // Hanging ceiling cord + dim bulb fixture
    const cordGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.55, 6);
    const cord = new THREE.Mesh(cordGeo, woodMat);
    cord.position.set(0, height - 0.275, -0.4);
    const bulbGeo = new THREE.SphereGeometry(0.085, 8, 6);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd59c });
    this.bulbMesh = new THREE.Mesh(bulbGeo, bulbMat);
    this.bulbMesh.position.set(0, height - 0.58, -0.4);
    this.group.add(cord, this.bulbMesh);
    this.disposables.push(cordGeo, bulbGeo, bulbMat);

    // Small antique table in rear-left corner (-2.9, 0, 3.35)
    this.buildAntiqueTable(woodMat);

    // Abandoned corner crates/debris (out of main path)
    this.buildCornerDebris(woodMat);

    // Worn, slightly tilted paper notice centered on the sealed rear wall (+Z)
    const noticeGeo = new THREE.PlaneGeometry(1.06, 1.32);
    this.noticeMesh = new THREE.Mesh(noticeGeo, noticeMat);
    this.noticeMesh.position.set(0, 1.64, halfLength - 0.025);
    this.noticeMesh.rotation.y = Math.PI;
    this.noticeMesh.rotation.z = 0.038;
    this.noticeMesh.name = 'notice';
    this.noticeMesh.userData = { interactKind: 'notice' };
    this.group.add(this.noticeMesh);
    this.disposables.push(noticeGeo);

    scene.add(this.group);
  }

  private buildAntiqueTable(woodMat: THREE.Material): void {
    const tableGroup = new THREE.Group();
    tableGroup.position.set(-3.1, 0, 3.6);

    const topGeo = new THREE.BoxGeometry(1.05, 0.07, 0.72);
    const top = new THREE.Mesh(topGeo, woodMat);
    top.position.y = 0.76;
    tableGroup.add(top);

    const legGeo = new THREE.BoxGeometry(0.07, 0.75, 0.07);
    const offsets: Array<[number, number]> = [
      [-0.44, -0.28],
      [0.44, -0.28],
      [-0.44, 0.28],
      [0.44, 0.28],
    ];
    for (const [lx, lz] of offsets) {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lx, 0.375, lz);
      tableGroup.add(leg);
    }

    // Dusty lamp / candle stub on table
    const candleGeo = new THREE.CylinderGeometry(0.035, 0.04, 0.16, 7);
    const candleMat = new THREE.MeshLambertMaterial({ color: 0xbcae96 });
    const candle = new THREE.Mesh(candleGeo, candleMat);
    candle.position.set(0.15, 0.87, -0.05);
    tableGroup.add(candle);

    const bookGeo = new THREE.BoxGeometry(0.28, 0.05, 0.2);
    const bookMat = new THREE.MeshLambertMaterial({ color: 0x3b1f1b });
    const book = new THREE.Mesh(bookGeo, bookMat);
    book.position.set(-0.2, 0.82, 0.08);
    book.rotation.y = 0.28;
    tableGroup.add(book);

    this.group.add(tableGroup);
    this.disposables.push(topGeo, legGeo, candleGeo, candleMat, bookGeo, bookMat);

    // Table collision box
    this.colliders.push({
      minX: -3.65,
      maxX: -2.55,
      minZ: 3.22,
      maxZ: 3.98,
    });
  }

  private buildCornerDebris(woodMat: THREE.Material): void {
    // Old crate in front-left corner
    const crateGeo = new THREE.BoxGeometry(0.75, 0.65, 0.75);
    const crate = new THREE.Mesh(crateGeo, woodMat);
    crate.position.set(-3.45, 0.325, -4.45);
    crate.rotation.y = 0.18;
    this.group.add(crate);

    // Leaning dusty board in front-right corner
    const boardGeo = new THREE.BoxGeometry(0.55, 1.3, 0.06);
    const board = new THREE.Mesh(boardGeo, woodMat);
    board.position.set(3.55, 0.62, -4.5);
    board.rotation.set(0.16, -0.45, -0.14);
    this.group.add(board);

    this.disposables.push(crateGeo, boardGeo);

    this.colliders.push(
      { minX: -3.9, maxX: -2.95, minZ: -4.9, maxZ: -3.95 },
      { minX: 3.1, maxX: 3.95, minZ: -4.95, maxZ: -4.05 },
    );
  }

  private stillnessDim = false;

  public triggerBriefDim(): void {
    this.dimTimer = 0.85;
  }

  public setStillnessDim(active: boolean): void {
    this.stillnessDim = active;
  }

  public update(elapsedTime: number, dt: number, isApproach: boolean): void {
    if (this.stillnessDim) {
      // Unnatural still, subtly dimmed room during False Victory
      this.ceilingLight.intensity = THREE.MathUtils.lerp(this.ceilingLight.intensity, 7.2, dt * 3);
      this.ceilingLight.color.setHex(0xdfb088);
      return;
    }

    if (this.dimTimer > 0) {
      this.dimTimer = Math.max(0, this.dimTimer - dt);
      const dip = 1 - Math.sin((this.dimTimer / 0.85) * Math.PI) * 0.75;
      this.ceilingLight.intensity = this.baseLightIntensity * dip;
      return;
    }

    // Subtle organic electrical tungsten flicker (no rapid flashing/strobe)
    const subtleWave =
      Math.sin(elapsedTime * 2.1) * 0.45 +
      Math.sin(elapsedTime * 5.7) * 0.25;
    const targetBase = isApproach ? 8.2 : this.baseLightIntensity;
    this.ceilingLight.intensity = targetBase + subtleWave;
    this.ceilingLight.color.setHex(isApproach ? 0xc77d66 : 0xffb86c);
  }

  private createFloorTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1f140f';
    ctx.fillRect(0, 0, 256, 256);

    // Wooden planks
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      ctx.fillStyle = i % 2 === 0 ? '#241711' : '#1b110d';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = '#0e0806';
      ctx.fillRect(0, y + 30, 256, 2);
      // Plank joint
      const jointX = (i * 73 + 40) % 240;
      ctx.fillRect(jointX, y, 2, 30);
    }
    this.addRetroNoise(ctx, 256, 256, 16);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 5);
    tex.magFilter = THREE.NearestFilter;
    this.disposables.push(tex);
    return tex;
  }

  private createWallpaperTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#251a18';
    ctx.fillRect(0, 0, 256, 256);

    // Vertical stripes + aged stains
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = 'rgba(20, 12, 12, 0.35)';
      ctx.fillRect(x, 0, 12, 256);
      // Muted damask diamond motif
      ctx.fillStyle = 'rgba(72, 46, 40, 0.25)';
      for (let y = 16; y < 256; y += 64) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y - 10);
        ctx.lineTo(x + 24, y);
        ctx.lineTo(x + 16, y + 10);
        ctx.lineTo(x + 8, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Grime near floor/ceiling
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(0,0,0,0.55)');
    grad.addColorStop(0.25, 'rgba(0,0,0,0)');
    grad.addColorStop(0.75, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    this.addRetroNoise(ctx, 256, 256, 20);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    tex.magFilter = THREE.NearestFilter;
    this.disposables.push(tex);
    return tex;
  }

  private createPlasterTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#181414';
    ctx.fillRect(0, 0, 128, 128);
    this.addRetroNoise(ctx, 128, 128, 18);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.magFilter = THREE.NearestFilter;
    this.disposables.push(tex);
    return tex;
  }

  private createCarpetTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#361418';
    ctx.fillRect(0, 0, 256, 256);

    // Worn antique rug border
    ctx.strokeStyle = '#5e3d28';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.strokeStyle = '#240c0f';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 200, 200);

    // Worn patches
    ctx.fillStyle = 'rgba(20, 10, 10, 0.25)';
    ctx.beginPath();
    ctx.arc(128, 130, 58, 0, Math.PI * 2);
    ctx.fill();

    this.addRetroNoise(ctx, 256, 256, 22);
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    this.disposables.push(tex);
    return tex;
  }

  private createDarkWoodTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#2b1b13';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(0,0,0,0.2)' : 'rgba(90,60,40,0.08)';
      ctx.fillRect(0, y, 128, 3);
    }
    this.addRetroNoise(ctx, 128, 128, 14);
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    this.disposables.push(tex);
    return tex;
  }

  private createNoticeTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 672;
    const ctx = canvas.getContext('2d')!;
    // Aged yellowed paper
    ctx.fillStyle = '#c8baa0';
    ctx.fillRect(0, 0, 512, 672);

    // Aged vignette / coffee stain
    const grad = ctx.createRadialGradient(256, 336, 90, 256, 336, 360);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(55,38,24,0.52)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 672);

    // Rusty pin at top
    ctx.fillStyle = '#2d1c16';
    ctx.beginPath();
    ctx.arc(256, 26, 9, 0, Math.PI * 2);
    ctx.fill();

    // Notice lettering with clean wrapping so all warning lines fit crisply
    ctx.textAlign = 'center';
    const maxW = 436;
    const paragraphs = NOTICE_TEXT.split('\n');
    let y = 78;

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) {
        y += 14;
        continue;
      }

      const isWarning = trimmed.includes('It cannot hurt you');
      const isHeading = trimmed.includes('SOMETHING');

      ctx.fillStyle = isWarning ? '#3d1514' : '#1b1412';
      ctx.font = isHeading
        ? 'bold 22px Georgia, serif'
        : isWarning
          ? 'italic bold 23px Georgia, serif'
          : '22px Georgia, serif';

      const words = trimmed.split(' ');
      let currentLine = '';
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width > maxW && currentLine) {
          ctx.fillText(currentLine, 256, y);
          y += 28;
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) {
        ctx.fillText(currentLine, 256, y);
        y += 30;
      }
    }

    this.addRetroNoise(ctx, 512, 672, 12);
    const tex = new THREE.CanvasTexture(canvas);
    this.disposables.push(tex);
    return tex;
  }

  private addRetroNoise(ctx: CanvasRenderingContext2D, w: number, h: number, strength: number): void {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * strength;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);
  }

  public dispose(): void {
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
