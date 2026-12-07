import { describe, it, expect } from "vitest";
import { makeId, parseId, isValidId } from "@/lib/ids";

describe("catalog ids", () => {
  it("round-trips provider ids", () => {
    expect(makeId("deezer", 123)).toBe("dz-123");
    expect(parseId("it-456")).toEqual({ provider: "itunes", raw: "456" });
  });
  it("rejects malformed ids", () => {
    for (const bad of ["dz-abc", "xx-1", "dz-", "it-12a", "mb-123", "dz-1/../2", 42, null]) expect(isValidId(bad)).toBe(false);
  });
  it("accepts MusicBrainz UUIDs", () => {
    expect(isValidId("mb-cc2c9c3c-b7bc-4b8b-84d8-4fbd8779e493")).toBe(true);
  });
});
