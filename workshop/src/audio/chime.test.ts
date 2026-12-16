import { describe, expect, it, vi } from "vitest";
import { createChime } from "./chime";

/** Records the tones instead of playing them. */
function fakeAudio(state: AudioContextState) {
  const tones: { frequency: number; start: number }[] = [];
  const created = vi.fn();
  const resume = vi.fn(() => Promise.resolve());
  class FakeContext {
    currentTime = 10;
    state = state;
    destination = {};
    resume = resume;
    constructor() {
      created();
    }
    createGain() {
      const gain = {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      };
      return { gain, connect: vi.fn() };
    }
    createOscillator() {
      const frequency = { value: 0 };
      return {
        frequency,
        connect: (next: unknown) => next,
        start: (start: number) =>
          tones.push({ frequency: frequency.value, start }),
        stop: vi.fn(),
      };
    }
  }
  vi.stubGlobal("AudioContext", FakeContext);
  return { tones, created, resume };
}

describe("createChime", () => {
  it("waits with the audio context until the first strike", () => {
    const { created } = fakeAudio("running");
    const chime = createChime();
    expect(created).not.toHaveBeenCalled();
    chime.strike({ midi: 69 });
    chime.strike({ midi: 69 });
    expect(created).toHaveBeenCalledOnce();
  });

  it("plays the tone with its overtones at the right time", () => {
    const { tones } = fakeAudio("running");
    createChime().strike({ midi: 81, delay: 0.5 });
    expect(tones).toHaveLength(3);
    expect(tones[0]).toEqual({ frequency: 880, start: 10.5 });
  });

  it("wakes up a suspended context", () => {
    const { resume } = fakeAudio("suspended");
    createChime().strike({ midi: 69 });
    expect(resume).toHaveBeenCalled();
  });

  it("stays silent in browsers without Web Audio", () => {
    expect(() => createChime().strike({ midi: 69 })).not.toThrow();
  });
});
