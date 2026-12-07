import { describe, it, expect } from "vitest";
import { parseLrc } from "@/services/lyrics.service";

describe("parseLrc", () => {
  it("parses timestamps with 2- and 3-digit fractions and sorts lines", () => {
    const lines = parseLrc("[00:12.50] Second\n[00:01.123] First\n[01:02] Third");
    expect(lines).toEqual([
      { time: 1.123, text: "First" },
      { time: 12.5, text: "Second" },
      { time: 62, text: "Third" },
    ]);
  });
  it("expands lines with multiple timestamps and ignores metadata tags", () => {
    const lines = parseLrc("[ar:Someone]\n[00:05.00][00:10.00] Chorus\n");
    expect(lines.map((l) => l.time)).toEqual([5, 10]);
    expect(lines.every((l) => l.text === "Chorus")).toBe(true);
  });
  it("returns [] for empty input", () => {
    expect(parseLrc(null)).toEqual([]);
  });
});
