// components/estate/watcher/AudioManager.ts
// Thin Watcher-scoped wrapper around the centralized EstateAudioController
// so /estate/audio/ambience.mp3 plays seamlessly from entry through exploration,
// /estate/audio/emergence.mp3 ("whysoserious") plays when the Watcher is found,
// and /estate/audio/scream.mp3 cuts it immediately when caught.

import { getAudioController } from '@/lib/audio';

export class WatcherAudioManager {
  public setEnabled(enabled: boolean): void {
    const ctrl = getAudioController();
    if (!enabled) {
      ctrl.disable();
    } else if (!ctrl.isEnabled) {
      ctrl.enable();
    }
  }

  public startAmbience(): void {
    getAudioController().startAmbience();
  }

  public playWatcherFound(): void {
    getAudioController().playWhySoSerious();
  }

  public playCaughtScream(): void {
    getAudioController().cutWhySoSeriousAndScream();
  }

  public pauseActive(): void {
    getAudioController().pauseActive();
  }

  public resumeExploring(isExploring: boolean): void {
    if (isExploring) {
      getAudioController().resumeIfAmbienceActive();
    }
  }

  public stopAll(): void {
    getAudioController().stopAll();
  }

  public dispose(): void {
    // Pause Watcher-specific clips on unmount without killing global mute preference
    getAudioController().stopAll();
  }
}
