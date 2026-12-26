import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

// Static asset requires so Metro bundles all 12 offline WAV files cleanly for iOS, Android, and Web.
export const SOUND_ASSETS: Record<string, number> = {
  gentle_sunrise: require('../../assets/sounds/gentle_sunrise.wav'),
  forest_birds: require('../../assets/sounds/forest_birds.wav'),
  ocean_waves: require('../../assets/sounds/ocean_waves.wav'),
  soft_rain: require('../../assets/sounds/soft_rain.wav'),
  morning_piano: require('../../assets/sounds/morning_piano.wav'),
  classic_bell: require('../../assets/sounds/classic_bell.wav'),
  energetic_pulse: require('../../assets/sounds/energetic_pulse.wav'),
  motivational_chime: require('../../assets/sounds/motivational_chime.wav'),
  white_noise: require('../../assets/sounds/white_noise.wav'),
  pink_noise: require('../../assets/sounds/pink_noise.wav'),
  brown_noise: require('../../assets/sounds/brown_noise.wav'),
  meditation_drone: require('../../assets/sounds/meditation_drone.wav'),
};

let audioModeConfigured = false;

async function ensureAudioMode() {
  if (audioModeConfigured) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'duckOthers',
    });
    audioModeConfigured = true;
  } catch {
    // Safe ignore in browser autoplay-restricted mode
  }
}

function getSource(assetKey?: string, customUri?: string) {
  if (customUri) return { uri: customUri };
  if (assetKey && SOUND_ASSETS[assetKey]) return SOUND_ASSETS[assetKey];
  return SOUND_ASSETS.gentle_sunrise;
}

class WakeUpAudioEngine {
  private previewPlayer: AudioPlayer | null = null;
  private alarmPlayer: AudioPlayer | null = null;
  private rampTimer: ReturnType<typeof setInterval> | null = null;
  private mixerPlayers = new Map<string, AudioPlayer>();

  async playPreview(assetKey?: string, customUri?: string, volume = 0.8): Promise<void> {
    this.stopPreview();
    await ensureAudioMode();
    try {
      const player = createAudioPlayer(getSource(assetKey, customUri));
      player.loop = false;
      player.volume = Math.max(0, Math.min(1, volume));
      player.play();
      this.previewPlayer = player;
    } catch {
      // Autoplay blocked or missing runtime audio device
    }
  }

  stopPreview(): void {
    if (this.previewPlayer) {
      try {
        this.previewPlayer.pause();
        this.previewPlayer.remove();
      } catch {
        // ignore
      }
      this.previewPlayer = null;
    }
  }

  async startAlarmLoop(
    assetKey: string | undefined,
    customUri: string | undefined,
    targetVolume = 0.9,
    gradual = true,
    rampSec = 25
  ): Promise<void> {
    this.stopAlarmLoop();
    await ensureAudioMode();
    try {
      const player = createAudioPlayer(getSource(assetKey, customUri));
      player.loop = true;
      const startVol = gradual ? 0.12 : Math.max(0.1, Math.min(1, targetVolume));
      player.volume = startVol;
      player.play();
      this.alarmPlayer = player;

      if (gradual) {
        const steps = Math.max(10, rampSec * 2);
        let currentStep = 0;
        this.rampTimer = setInterval(() => {
          currentStep += 1;
          const progress = Math.min(1, currentStep / steps);
          if (this.alarmPlayer) {
            try {
              this.alarmPlayer.volume = startVol + (targetVolume - startVol) * progress;
            } catch {
              // ignore
            }
          }
          if (progress >= 1 && this.rampTimer) {
            clearInterval(this.rampTimer);
            this.rampTimer = null;
          }
        }, 500);
      }
    } catch {
      // Continue silently if browser blocks audio before gesture
    }
  }

  stopAlarmLoop(): void {
    if (this.rampTimer) {
      clearInterval(this.rampTimer);
      this.rampTimer = null;
    }
    if (this.alarmPlayer) {
      try {
        this.alarmPlayer.pause();
        this.alarmPlayer.remove();
      } catch {
        // ignore
      }
      this.alarmPlayer = null;
    }
  }

  async setMixerTrack(soundId: string, active: boolean, volume: number, assetKey?: string, customUri?: string): Promise<void> {
    await ensureAudioMode();
    const existing = this.mixerPlayers.get(soundId);
    if (!active || volume <= 0.01) {
      if (existing) {
        try {
          existing.pause();
          existing.remove();
        } catch {
          // ignore
        }
        this.mixerPlayers.delete(soundId);
      }
      return;
    }
    try {
      if (existing) {
        existing.volume = Math.max(0, Math.min(1, volume));
        return;
      }
      const player = createAudioPlayer(getSource(assetKey, customUri));
      player.loop = true;
      player.volume = Math.max(0, Math.min(1, volume));
      player.play();
      this.mixerPlayers.set(soundId, player);
    } catch {
      // Safe fallback
    }
  }

  stopAllMixer(): void {
    this.mixerPlayers.forEach((p) => {
      try {
        p.pause();
        p.remove();
      } catch {
        // ignore
      }
    });
    this.mixerPlayers.clear();
  }

  speak(text: string): void {
    if (!text.trim()) return;
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 0.96;
        utter.pitch = 1.02;
        window.speechSynthesis.speak(utter);
        return;
      }
      Speech.stop();
      Speech.speak(text, { rate: 0.95, pitch: 1.0 });
    } catch {
      // ignore if speech engine unavailable
    }
  }

  stopSpeech(): void {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        return;
      }
      Speech.stop();
    } catch {
      // ignore
    }
  }
}

export const audioEngine = new WakeUpAudioEngine();
