import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handler, json, readJson, HttpError } from "@/lib/api";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { sendMail } from "@/lib/mailer";
import { email } from "@/lib/validation";

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export const POST = handler(async (request) => {
  if (!rateLimit(`forgot:${clientIp(request)}`, { limit: 5, windowMs: 15 * 60_000 }).ok) {
    throw new HttpError(429, "Too many requests. Please try again later.");
  }
  const { email: addr } = z.object({ email }).parse(await readJson(request));
  const user = await prisma.user.findUnique({ where: { email: addr }, select: { id: true, name: true, email: true } });

  if (user) {
    const token = crypto.randomBytes(32).toString("base64url");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + TOKEN_TTL_MS) } }),
    ]);
    const base = process.env.APP_URL || new URL(request.url).origin;
    const link = `${base}/reset-password?token=${token}`;
    await sendMail({
      to: user.email,
      subject: "Reset your Melody password",
      text: `Hi ${user.name},\n\nUse this link to choose a new password (valid for 1 hour):\n${link}\n\nIf you didn't ask for this, you can ignore this email.`,
    });
  }
  // Same response whether or not the account exists (prevents email enumeration).
  return json({ ok: true, message: "If an account exists for that email, a reset link has been sent." });
});
