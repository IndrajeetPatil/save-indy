import { createMixer } from "./mixer.ts";
import type { Mixer } from "./mixer.ts";
import type { AnswerCue } from "./scene/scene.ts";
import { DIRGE, FANFARE, playCrack, playHiss, playPhrase } from "./sounds.ts";

/** Starts playing into the mixer at a context time. */
type Effect = (mixer: Mixer, start: number) => void;

/** The fanfare follows the crack of the winning whip. */
const FANFARE_DELAY_SECONDS = 0.22;
/** The dirge follows the hiss of the snake that won. */
const DIRGE_DELAY_SECONDS = 0.45;

const EFFECTS: Record<AnswerCue, Effect> = {
  correct: playCrack,
  wrong: playHiss,
  won: (mixer, start) => {
    playCrack(mixer, start);
    playPhrase(mixer, FANFARE, start + FANFARE_DELAY_SECONDS);
  },
  lost: (mixer, start) => {
    playHiss(mixer, start);
    playPhrase(mixer, DIRGE, start + DIRGE_DELAY_SECONDS);
  },
};

// Safari's Audio Session API, which TypeScript's DOM types do not cover yet.
declare global {
  interface AudioSession {
    type: string;
  }

  interface Navigator {
    readonly audioSession?: AudioSession;
  }
}

/**
 * IOS treats Web Audio as ambient sound by default, so the Ring/Silent switch
 * mutes it while video and music still play. Declaring the page a playback
 * session makes the in-game mute button the one control over the sound.
 * Browsers without the Audio Session API ignore this.
 */
function playThroughSilentSwitch(): void {
  const { audioSession } = navigator;
  if (audioSession !== undefined) {
    audioSession.type = "playback";
  }
}

/**
 * Sound effects synthesised with the Web Audio API, so the game ships no
 * audio files. The audio context is created on the first effect, which always
 * follows a click or key press, as browser autoplay policies require.
 */
export class SoundEffects {
  public muted: boolean;
  #mixer: Mixer | null = null;

  public constructor(muted: boolean) {
    this.muted = muted;
  }

  /**
   * Play the effect an answer deserves, unless sound is off.
   * @param cue - What the answer led to.
   */
  public play(cue: AnswerCue): void {
    if (!this.muted) {
      const mixer = this.#ready();
      EFFECTS[cue](mixer, mixer.context.currentTime);
    }
  }

  #ready(): Mixer {
    if (this.#mixer === null) {
      playThroughSilentSwitch();
      this.#mixer = createMixer(new AudioContext());
    }
    // IOS also reports "interrupted" after a call or a trip to another app.
    if (this.#mixer.context.state !== "running") {
      void this.#mixer.context.resume();
    }
    return this.#mixer;
  }
}
