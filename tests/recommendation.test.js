import { describe, it, expect } from "vitest";
import { scoreArtists } from "@/services/recommendation.service";

describe("scoreArtists", () => {
  const now = Date.parse("2026-01-31T00:00:00Z");
  it("weights favorites above plays and decays old plays", () => {
    const ranked = scoreArtists(
      {
        favoriteArtists: [{ artistId: "dz-1", name: "A" }],
        favoriteTracks: [{ artistId: "dz-2", artistName: "B" }],
        recentTracks: [
          { artistId: "dz-3", artistName: "C", playedAt: "2026-01-30T00:00:00Z" },
          { artistId: "dz-3", artistName: "C", playedAt: "2026-01-30T00:00:00Z" },
          { artistId: "dz-4", artistName: "D", playedAt: "2025-10-01T00:00:00Z" },
        ],
      },
      now
    );
    expect(ranked.map((a) => a.name)).toEqual(["A", "B", "C", "D"]);
    expect(ranked[3].score).toBeLessThan(0.05);
  });
  it("merges signals for the same artist", () => {
    const ranked = scoreArtists({ favoriteArtists: [{ artistId: "dz-1", name: "A" }], recentTracks: [{ artistId: "dz-1", artistName: "A", playedAt: new Date(now).toISOString() }] }, now);
    expect(ranked).toHaveLength(1);
    expect(ranked[0].score).toBeCloseTo(6);
  });
});
