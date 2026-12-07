import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handler, json, readJson, HttpError } from "@/lib/api";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { password } from "@/lib/validation";

const schema = z.object({ token: z.string().min(20).max(200), password });

export const POST = handler(async (request) => {
  if (!rateLimit(`reset:${clientIp(request)}`, { limit: 10, windowMs: 15 * 60_000 }).ok) {
    throw new HttpError(429, "Too many attempts. Please try again later.");
  }
  const data = schema.parse(await readJson(request));
  const tokenHash = crypto.createHash("sha256").update(data.token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new HttpError(400, "This reset link is invalid or has expired. Request a new one.");
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await bcrypt.hash(data.password, 12) } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  return json({ ok: true });
});
