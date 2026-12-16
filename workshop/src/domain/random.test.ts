import { describe, expect, it, vi } from "vitest";
import { secureRandom } from "./random";

describe("secureRandom", () => {
  it("stays within the limit and reaches every number", () => {
    const seen = new Set(Array.from({ length: 500 }, () => secureRandom(5)));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it("draws again instead of favouring small numbers", () => {
    const values = [2 ** 32 - 1, 7];
    vi.spyOn(crypto, "getRandomValues").mockImplementation((buffer) => {
      (buffer as Uint32Array)[0] = values.shift() ?? 0;
      return buffer;
    });
    // 2^32 is not a multiple of 3, so the last number has to be skipped.
    expect(secureRandom(3)).toBe(1);
    expect(values).toEqual([]);
  });
});
