// components/estate/watcher/PerformanceManager.ts
// WebGL detection, retro low-res scaling, dynamic FPS throttling, and lightweight mode

export interface PerformanceSettings {
  lightweightMode: boolean;
  pixelScale: number; // retro low-res multiplier (e.g. 0.55 - 0.85)
  maxDpr: number;
  enableHeadBob: boolean;
  enableFilmGrain: boolean;
}

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function isLikelyLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 4;
  // @ts-expect-error deviceMemory is experimental
  const mem = navigator.deviceMemory || 4;
  return cores <= 2 || mem <= 2;
}

export class PerformanceMonitor {
  private frameTimes: number[] = [];
  private lowFpsStrikes = 0;
  private currentScale: number;
  private minScale = 0.42;

  constructor(initialScale = 0.68) {
    this.currentScale = initialScale;
  }

  public recordFrame(deltaSec: number): { scaleChanged: boolean; newScale: number; avgFps: number } {
    if (deltaSec <= 0 || deltaSec > 0.5) {
      return { scaleChanged: false, newScale: this.currentScale, avgFps: 60 };
    }
    this.frameTimes.push(deltaSec);
    if (this.frameTimes.length > 45) {
      this.frameTimes.shift();
    }
    if (this.frameTimes.length < 30) {
      return { scaleChanged: false, newScale: this.currentScale, avgFps: 60 };
    }

    const avgDelta = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    const avgFps = 1 / avgDelta;

    if (avgFps < 24 && this.currentScale > this.minScale) {
      this.lowFpsStrikes++;
      if (this.lowFpsStrikes >= 15) {
        this.currentScale = Math.max(this.minScale, this.currentScale - 0.1);
        this.lowFpsStrikes = 0;
        this.frameTimes = [];
        return { scaleChanged: true, newScale: this.currentScale, avgFps };
      }
    } else {
      this.lowFpsStrikes = 0;
    }

    return { scaleChanged: false, newScale: this.currentScale, avgFps };
  }

  public getScale(): number {
    return this.currentScale;
  }
}
