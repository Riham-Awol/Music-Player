import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handler, json, readJson, HttpError } from "@/lib/api";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { email, password, displayName } from "@/lib/validation";

const schema = z.object({ name: displayName, email, password });

export const POST = handler(async (request) => {
  if (!rateLimit(`register:${clientIp(request)}`, { limit: 5, windowMs: 60 * 60_000 }).ok) {
    throw new HttpError(429, "Too many sign-up attempts. Please try again later.");
  }
  const data = schema.parse(await readJson(request));
  const existing = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) throw new HttpError(409, "An account with this email already exists.");

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 12),
      profile: { create: {} },
      preferences: { create: { favoriteGenres: [] } },
    },
    select: { id: true, name: true, email: true },
  });
  return json({ user }, { status: 201 });
});
