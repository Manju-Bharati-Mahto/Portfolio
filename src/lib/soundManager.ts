/**
 * One audio player for the whole desktop. Sound is decoration, so nothing here may
 * throw: missing files, blocked autoplay and unsupported browsers all end in silence.
 * The startup recording is credited in README.md. Other sounds are synthesized.
 */
export const SOUNDS = ["startup", "shutdown", "click", "open", "minimize", "maximize", "close", "ding", "recycle", "card", "hit", "wood", "dice", "ivory", "sweep", "bubble", "conveyor", "frost", "clovers", "win", "lose"] as const;
export type SoundName = (typeof SOUNDS)[number];

// The first audible attack in windows-7-startup.mp3 is at 350 ms.
const startTime = (name: SoundName) => name === "startup" ? 0.34 : 0;

class SoundManager {
  private players = new Map<SoundName, HTMLAudioElement>();
  private volume = 0.6;
  private muted = false;
  private cued: SoundName | null = null;

  private player(name: SoundName): HTMLAudioElement | null {
    if (typeof Audio === "undefined") return null;
    let el = this.players.get(name);
    if (!el) {
      el = new Audio(name === "startup" ? "/sounds/windows-7-startup.mp3" : `/sounds/${name}.wav`);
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
      el.muted = muted || el === (this.cued && this.players.get(this.cued));
    }
  }

  /**
   * Browsers only let sound start inside a click, but the Windows chime belongs to the
   * logo reveal, seconds later. So the click starts it silently, and release() rewinds
   * it and turns it up when its moment comes.
   */
  cue(name: SoundName) {
    try {
      const el = this.player(name);
      if (!el) return;
      this.cued = name;
      el.muted = true;
      el.loop = true;
      el.currentTime = startTime(name);
      void el.play()?.catch(() => {});
    } catch {
      /* Blocked or unsupported: release() will try once more. */
    }
  }

  release() {
    const name = this.cued;
    if (!name) return;
    this.cued = null;
    try {
      const el = this.player(name);
      if (!el) return;
      el.loop = false;
      if (this.muted || this.volume === 0) {
        el.pause();
        return;
      }
      el.currentTime = startTime(name);
      el.volume = this.volume;
      el.muted = false;
      if (el.paused) void el.play()?.catch(() => {});
    } catch {
      /* Stay silent. */
    }
  }

  stop(name: SoundName) {
    this.players.get(name)?.pause();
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
      el.currentTime = startTime(name);
      // play() returns a promise in every current browser, but not in very old ones.
      void el.play()?.catch(() => {});
    } catch {
      /* Blocked or unsupported: stay silent. */
    }
  }
}

export const soundManager = new SoundManager();
