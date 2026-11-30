// lib/audio.ts
// Centralized audio controller for THE UNCLAIMED ESTATE.
// Plays only the three supplied recordings cleanly:
// 1. /estate/audio/ambience.mp3 — low continuous background ambience across the site
// 2. /estate/audio/emergence.mp3 — "whysoserious" when the Watcher is identified
// 3. /estate/audio/scream.mp3 — jumpscare scream (cuts emergence/whysoserious immediately)

type SoundId = string;

interface AudioController {
  isEnabled: boolean;
  enable: () => void;
  disable: () => void;
  play: (id: SoundId) => void;
  startAmbience: () => void;
  stopAmbience: () => void;
  playWhySoSerious: () => void;
  cutWhySoSeriousAndScream: () => void;
  resetSequenceLatches: () => void;
  pauseActive: () => void;
  resumeIfAmbienceActive: () => void;
  stopAll: () => void;
}

class EstateAudioController implements AudioController {
  private ambience: HTMLAudioElement | null = null;
  private whySoSerious: HTMLAudioElement | null = null;
  private scream: HTMLAudioElement | null = null;

  public isEnabled = false;
  private preloaded = false;
  private ambienceWanted = false;
  private whySoSeriousPlayed = false;
  private screamPlayed = false;

  private ensureElements(): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;

    if (!this.ambience) {
      this.ambience = new Audio('/estate/audio/ambience.mp3');
      this.ambience.loop = true;
      this.ambience.volume = 0.18; // subtle low background ambience throughout the site
      this.ambience.preload = 'none';
    }
    if (!this.whySoSerious) {
      this.whySoSerious = new Audio('/estate/audio/emergence.mp3');
      this.whySoSerious.loop = false;
      this.whySoSerious.volume = 0.72;
      this.whySoSerious.preload = 'none';
    }
    if (!this.scream) {
      this.scream = new Audio('/estate/audio/scream.mp3');
      this.scream.loop = false;
      this.scream.volume = 0.85;
      this.scream.preload = 'none';
    }
  }

  private preloadAll(): void {
    this.ensureElements();
    if (this.preloaded) return;
    this.preloaded = true;
    for (const el of [this.ambience, this.whySoSerious, this.scream]) {
      if (!el) continue;
      try {
        el.preload = 'auto';
        el.load();
      } catch {
        // Ignore load issues so visual experience continues normally
      }
    }
  }

  enable(): void {
    this.isEnabled = true;
    this.preloadAll();
    this.startAmbience();
  }

  disable(): void {
    this.isEnabled = false;
    this.ambienceWanted = false;
    this.stopAll();
  }

  // Legacy scene SFX hooks remain intentional silent no-ops so only ambience plays across intro scenes
  play(_id: SoundId): void {
    // Only ambience plays continuously until the Watcher reveal & scream
  }

  startAmbience(): void {
    this.ambienceWanted = true;
    if (!this.isEnabled) return;
    this.ensureElements();
    if (this.ambience) {
      this.ambience.volume = 0.18;
      if (this.ambience.paused) {
        this.ambience.play().catch(() => {});
      }
    }
  }

  stopAmbience(): void {
    this.ambienceWanted = false;
    if (this.ambience) {
      try {
        this.ambience.pause();
        this.ambience.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }

  playWhySoSerious(): void {
    if (!this.isEnabled || this.whySoSeriousPlayed) return;
    this.whySoSeriousPlayed = true;
    this.stopAmbience();
    this.ensureElements();

    if (this.whySoSerious) {
      try {
        this.whySoSerious.volume = 0.72;
        this.whySoSerious.currentTime = 0;
        this.whySoSerious.play().catch(() => {});
      } catch {
        // Ignore
      }
    }
  }

  cutWhySoSeriousAndScream(): void {
    this.stopAmbience();
    if (this.whySoSerious) {
      try {
        this.whySoSerious.pause();
        this.whySoSerious.currentTime = 0;
      } catch {
        // Ignore
      }
    }

    if (!this.isEnabled || this.screamPlayed) return;
    this.screamPlayed = true;
    this.ensureElements();

    if (this.scream) {
      try {
        this.scream.volume = 0.85;
        this.scream.currentTime = 0;
        this.scream.play().catch(() => {});
      } catch {
        // Ignore
      }
    }
  }

  resetSequenceLatches(): void {
    this.whySoSeriousPlayed = false;
    this.screamPlayed = false;
  }

  pauseActive(): void {
    for (const el of [this.ambience, this.whySoSerious, this.scream]) {
      if (el && !el.paused) {
        try {
          el.pause();
        } catch {
          // Ignore
        }
      }
    }
  }

  resumeIfAmbienceActive(): void {
    if (!this.isEnabled || !this.ambienceWanted) return;
    if (this.ambience && this.ambience.paused) {
      this.ambience.play().catch(() => {});
    }
  }

  stopAll(): void {
    for (const el of [this.ambience, this.whySoSerious, this.scream]) {
      if (!el) continue;
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }
}

let _controller: AudioController | null = null;

export function getAudioController(): AudioController {
  if (!_controller) {
    if (typeof window !== 'undefined') {
      _controller = new EstateAudioController();
    } else {
      _controller = {
        isEnabled: false,
        enable: () => {},
        disable: () => {},
        play: () => {},
        startAmbience: () => {},
        stopAmbience: () => {},
        playWhySoSerious: () => {},
        cutWhySoSeriousAndScream: () => {},
        resetSequenceLatches: () => {},
        pauseActive: () => {},
        resumeIfAmbienceActive: () => {},
        stopAll: () => {},
      };
    }
  }
  return _controller;
}
