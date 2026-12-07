/**
 * Seed data: a demo account with preferences and a starter playlist built
 * from the live Deezer chart (skipped gracefully if Deezer is unreachable).
 *
 *   npm run db:seed
 *
 * Demo login: demo@melody.app / melody123  (change or delete in production)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const EMAIL = process.env.SEED_EMAIL || "demo@melody.app";
const PASSWORD = process.env.SEED_PASSWORD || "melody123";

async function chartTracks() {
  try {
    const res = await fetch("https://api.deezer.com/chart/0/tracks?limit=12", { signal: AbortSignal.timeout(8000) });
    const data = await res.json();
    return (data.data || []).filter((t) => t.preview);
  } catch (e) {
    console.warn(`Deezer unreachable (${e.message}); starter playlist will be empty.`);
    return [];
  }
}

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: EMAIL } });
  if (existing) {
    console.log(`Demo user ${EMAIL} already exists — nothing to do.`);
    return;
  }
  const tracks = await chartTracks();
  const user = await prisma.user.create({
    data: {
      email: EMAIL,
      name: "Demo Listener",
      passwordHash: await bcrypt.hash(PASSWORD, 12),
      profile: { create: { bio: "Exploring new music on Melody.", country: "US" } },
      preferences: { create: { favoriteGenres: [{ id: 132, name: "Pop" }, { id: 106, name: "Electro" }], allowExplicit: true } },
      playlists: {
        create: {
          name: "Melody Starter",
          description: "A few of today's most-played songs to get you going.",
          tracks: {
            create: tracks.map((t, i) => ({
              trackId: `dz-${t.id}`,
              position: i,
              title: t.title,
              artistId: `dz-${t.artist.id}`,
              artistName: t.artist.name,
              albumId: `dz-${t.album.id}`,
              albumTitle: t.album.title,
              cover: t.album.cover_medium,
              duration: t.duration,
              hasPreview: true,
            })),
          },
        },
      },
    },
  });
  if (tracks[0]) {
    await prisma.favoriteArtist.create({
      data: { userId: user.id, artistId: `dz-${tracks[0].artist.id}`, name: tracks[0].artist.name, picture: tracks[0].artist.picture_medium || null },
    });
  }
  console.log(`Seeded demo user ${EMAIL} / ${PASSWORD} with ${tracks.length} starter tracks.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
