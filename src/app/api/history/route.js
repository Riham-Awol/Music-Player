import { z } from "zod";
import { handler, json, readJson, requireUser, pageParams } from "@/lib/api";
import { listHistory, recordPlay } from "@/services/library.service";
import { prisma } from "@/lib/prisma";
import { trackInput } from "@/lib/validation";

/** GET /api/history?page=&limit= */
export const GET = handler(async (request) => {
  const userId = await requireUser();
  const { page, limit, skip } = pageParams(new URL(request.url).searchParams, { defaultLimit: 50, maxLimit: 500 });
  const { items, total } = await listHistory(userId, { skip, take: limit });
  return json({ items, total, page, limit, hasMore: skip + items.length < total });
});

/** POST /api/history { track } — record a play */
export const POST = handler(async (request) => {
  const userId = await requireUser();
  const { track } = z.object({ track: trackInput }).parse(await readJson(request));
  await recordPlay(userId, track);
  return json({ ok: true }, { status: 201 });
});

/** DELETE /api/history — clear listening history */
export const DELETE = handler(async () => {
  const userId = await requireUser();
  await prisma.recentlyPlayed.deleteMany({ where: { userId } });
  return json({ ok: true });
});
