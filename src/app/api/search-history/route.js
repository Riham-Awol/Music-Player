import { z } from "zod";
import { handler, json, readJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";

/** GET /api/search-history — the user's 15 most recent searches */
export const GET = handler(async () => {
  const userId = await requireUser();
  const items = await prisma.searchHistory.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 15 });
  return json({ items: items.map((i) => ({ id: i.id, query: i.query, createdAt: i.createdAt })) });
});

/** DELETE /api/search-history[?id=] — remove one entry or clear all */
export const DELETE = handler(async (request) => {
  const userId = await requireUser();
  const id = new URL(request.url).searchParams.get("id");
  if (id) await prisma.searchHistory.deleteMany({ where: { userId, id: z.string().max(40).parse(id) } });
  else await prisma.searchHistory.deleteMany({ where: { userId } });
  return json({ ok: true });
});

/** POST /api/search-history { query } — remember a search */
export const POST = handler(async (request) => {
  const userId = await requireUser();
  const { query } = z.object({ query: z.string().trim().min(1).max(200) }).parse(await readJson(request));
  await prisma.searchHistory.upsert({
    where: { userId_query: { userId, query } },
    create: { userId, query },
    update: { createdAt: new Date() },
  });
  // Keep the 50 most recent.
  const old = await prisma.searchHistory.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, skip: 50, select: { id: true } });
  if (old.length) await prisma.searchHistory.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
  return json({ ok: true }, { status: 201 });
});
