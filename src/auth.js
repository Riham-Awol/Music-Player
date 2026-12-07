/**
 * Auth.js (NextAuth v5) configuration: email + password credentials,
 * bcrypt-hashed passwords, JWT sessions in an HTTP-only cookie.
 */
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { email as emailSchema } from "@/lib/validation";

class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  trustHost: true,
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
      async authorize(credentials) {
        const parsed = emailSchema.safeParse(credentials?.email);
        const pwd = typeof credentials?.password === "string" ? credentials.password : "";
        if (!parsed.success || !pwd || pwd.length > 128) return null;
        const email = parsed.data;

        if (!rateLimit(`login:${email}`, { limit: 8, windowMs: 10 * 60_000 }).ok) throw new TooManyAttempts();

        const user = await prisma.user.findUnique({ where: { email } });
        // Compare against a dummy hash when the user doesn't exist to keep timing uniform.
        const hash = user?.passwordHash || "$2b$12$fiKknMnXnkOlUo1J3jI/TOROkyoNfCVJpvubhUE1NXlYDZ/N3SpL2";
        const valid = await bcrypt.compare(pwd, hash);
        if (!user || !valid) return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
      }
      if (trigger === "update" && session?.name) token.name = String(session.name).slice(0, 80);
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.name = token.name;
      }
      return session;
    },
  },
});
