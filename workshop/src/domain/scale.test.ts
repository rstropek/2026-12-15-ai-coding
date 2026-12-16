import { describe, expect, it } from "vitest";
import { CAROL, scaleStep } from "./scale";

describe("scaleStep", () => {
  it("repeats the colours after seven people, one octave higher", () => {
    expect(scaleStep(7).color).toBe(scaleStep(0).color);
    expect(scaleStep(7).tone).toBe("C");
    expect(scaleStep(7).midi).toBe(scaleStep(0).midi + 12);
  });

  it("keeps rising, so that later people never sound lower", () => {
    const tones = Array.from({ length: 21 }, (_, i) => scaleStep(i).midi);
    expect(tones).toEqual([...new Set(tones)].sort((a, b) => a - b));
  });

  it("has all tones of the carol within one octave", () => {
    expect(Math.max(...CAROL.map(([position]) => position))).toBeLessThan(7);
  });
});
