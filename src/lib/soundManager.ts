/**
 * One audio player for the whole desktop. Sound is decoration, so nothing here may
 * throw: missing files, blocked autoplay and unsupported browsers all end in silence.
 * The files in public/sounds are originals, made by scripts/generate-sounds.mjs.
 */
export const SOUNDS = ["startup", "shutdown", "click", "open", "minimize", "maximize", "close", "ding", "recycle"] as const;
export type SoundName = (typeof SOUNDS)[number];

class SoundManager {
  private players = new Map<SoundName, HTMLAudioElement>();
  private volume = 0.6;
  private muted = false;

  private player(name: SoundName): HTMLAudioElement | null {
    if (typeof Audio === "undefined") return null;
    let el = this.players.get(name);
    if (!el) {
      el = new Audio(`/sounds/${name}.wav`);
      el.preload = "auto";
      this.players.set(name, el);
    }
    return el;
  }

  /** Starts downloading every sound. Never plays anything. */
  preload() {
    try {
      for (const name of SOUNDS) this.player(name);
    } catch {
      /* No audio support. */
    }
  }

  /** Also applies to a sound that is already playing. */
  setOutput(volume: number, muted: boolean) {
    this.volume = Math.min(1, Math.max(0, volume));
    this.muted = muted;
    for (const el of this.players.values()) {
      el.volume = this.volume;
      el.muted = muted;
    }
  }

  play(name: SoundName) {
    if (this.muted || this.volume === 0 || typeof window === "undefined") return;
    // Until the visitor clicks or types, the browser would refuse. Don't even ask.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
      const el = this.player(name);
      if (!el) return;
      el.volume = this.volume;
      el.muted = this.muted;
      el.currentTime = 0;
      // play() returns a promise in every current browser, but not in very old ones.
      void el.play()?.catch(() => {});
    } catch {
      /* Blocked or unsupported: stay silent. */
    }
  }
}

export const soundManager = new SoundManager();
