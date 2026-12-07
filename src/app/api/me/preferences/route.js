import { z } from "zod";
import { handler, json, readJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  favoriteGenres: z.array(z.object({ id: z.number().int().min(1), name: z.string().min(1).max(60) })).max(10).optional(),
  allowExplicit: z.boolean().optional(),
});

/** GET /api/me/preferences */
export const GET = handler(async () => {
  const userId = await requireUser();
  const p = await prisma.listeningPreference.findUnique({ where: { userId } });
  return json({ favoriteGenres: p?.favoriteGenres || [], allowExplicit: p?.allowExplicit ?? true });
});

/** PUT /api/me/preferences { favoriteGenres?, allowExplicit? } */
export const PUT = handler(async (request) => {
  const userId = await requireUser();
  const data = schema.parse(await readJson(request));
  const p = await prisma.listeningPreference.upsert({
    where: { userId },
    create: { userId, favoriteGenres: data.favoriteGenres || [], allowExplicit: data.allowExplicit ?? true },
    update: data,
  });
  return json({ favoriteGenres: p.favoriteGenres, allowExplicit: p.allowExplicit });
});
