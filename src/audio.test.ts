import { describe, expect, test, vi } from "vite-plus/test";

import { SoundEffects } from "./audio.ts";

// Count AudioContext constructions while still building real ones.
const trackContexts = () => vi.spyOn(globalThis, "AudioContext");

const playAll = (sound: SoundEffects) => {
  sound.play("correct");
  sound.play("wrong");
  sound.play("won");
  sound.play("lost");
};

// Give the browser Safari's Audio Session API for the length of one test.
const stubAudioSession = () => {
  const audioSession = { type: "auto" };
  vi.stubGlobal("navigator", { audioSession });
  return audioSession;
};

describe(SoundEffects, () => {
  test("stays silent and creates no audio context while muted", () => {
    const created = trackContexts();
    const sound = new SoundEffects(true);

    playAll(sound);

    expect(sound.muted).toBe(true);
    expect(created).not.toHaveBeenCalled();
  });

  test("creates one audio context on the first effect and reuses it", () => {
    const created = trackContexts();
    const sound = new SoundEffects(false);

    expect(created).not.toHaveBeenCalled();

    playAll(sound);

    expect(created).toHaveBeenCalledOnce();
  });

  test("resumes a context the browser suspended or interrupted", () => {
    vi.spyOn(BaseAudioContext.prototype, "state", "get").mockReturnValue(
      "suspended",
    );
    const resume = vi.spyOn(AudioContext.prototype, "resume");
    const sound = new SoundEffects(false);

    sound.play("correct");

    expect(resume).toHaveBeenCalledOnce();
  });

  test("leaves a running context alone", () => {
    vi.spyOn(BaseAudioContext.prototype, "state", "get").mockReturnValue(
      "running",
    );
    const resume = vi.spyOn(AudioContext.prototype, "resume");
    const sound = new SoundEffects(false);

    sound.play("correct");

    expect(resume).not.toHaveBeenCalled();
  });

  test("builds the temple reverb once and shares it across effects", () => {
    const reverbs = vi.spyOn(globalThis, "ConvolverNode");
    const sound = new SoundEffects(false);

    playAll(sound);
    playAll(sound);

    expect(reverbs).toHaveBeenCalledOnce();
  });

  test("plays through the iPhone silent switch once sound starts", () => {
    const audioSession = stubAudioSession();
    const sound = new SoundEffects(false);

    expect(audioSession.type).toBe("auto");

    sound.play("correct");

    expect(audioSession.type).toBe("playback");
  });

  test("leaves the audio session alone while muted", () => {
    const audioSession = stubAudioSession();

    playAll(new SoundEffects(true));

    expect(audioSession.type).toBe("auto");
  });

  test("can be muted after playing", () => {
    const created = trackContexts();
    const sound = new SoundEffects(false);
    sound.play("correct");

    sound.muted = true;
    sound.play("wrong");

    expect(sound.muted).toBe(true);
    expect(created).toHaveBeenCalledOnce();
  });
});
