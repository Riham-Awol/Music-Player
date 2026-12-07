import { z } from "zod";
import { handler, json, readJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { displayName, imageDataUrl } from "@/lib/validation";

async function load(userId) {
  const u = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      profile: { select: { bio: true, avatar: true, country: true } },
      _count: { select: { playlists: true, favoriteTracks: true, favoriteArtists: true, favoriteAlbums: true, recentlyPlayed: true } },
    },
  });
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    createdAt: u.createdAt,
    bio: u.profile?.bio || "",
    avatar: u.profile?.avatar || null,
    country: u.profile?.country || null,
    stats: u._count,
  };
}

/** GET /api/me — current user's profile */
export const GET = handler(async () => {
  const userId = await requireUser();
  return json({ user: await load(userId) });
});

const schema = z.object({
  name: displayName.optional(),
  bio: z.string().trim().max(500).optional(),
  avatar: imageDataUrl.nullable().optional(),
  country: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, "must be a 2-letter country code")
    .transform((s) => s.toUpperCase())
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
});

/** PUT /api/me { name?, bio?, avatar?, country? } */
export const PUT = handler(async (request) => {
  const userId = await requireUser();
  const data = schema.parse(await readJson(request));
  const profile = {
    ...(data.bio !== undefined && { bio: data.bio || null }),
    ...(data.avatar !== undefined && { avatar: data.avatar }),
    ...(data.country !== undefined && { country: data.country }),
  };
  await prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.name && { name: data.name }),
      profile: { upsert: { create: profile, update: profile } },
    },
  });
  return json({ user: await load(userId) });
});
