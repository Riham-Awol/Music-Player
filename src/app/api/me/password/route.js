import bcrypt from "bcryptjs";
import { z } from "zod";
import { handler, json, readJson, requireUser, HttpError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { password } from "@/lib/validation";

/** PUT /api/me/password { currentPassword, newPassword } */
export const PUT = handler(async (request) => {
  const userId = await requireUser();
  if (!rateLimit(`pwchange:${userId}`, { limit: 5, windowMs: 15 * 60_000 }).ok) throw new HttpError(429, "Too many attempts. Try again later.");
  const data = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password }).parse(await readJson(request));
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(data.currentPassword, user.passwordHash))) throw new HttpError(400, "Current password is incorrect.");
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(data.newPassword, 12) } });
  return json({ ok: true });
});
