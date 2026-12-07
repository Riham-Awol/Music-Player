/** Shared helpers for route handlers: JSON responses, errors, auth and parsing. */
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ProviderError } from "@/lib/http";

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/**
 * JSON response. `cache` = seconds a shared cache (CDN) may serve it;
 * personal data must use the default (private, no-store).
 */
export function json(data, { status = 200, cache = 0, headers = {} } = {}) {
  const cacheControl = cache > 0 ? `public, s-maxage=${cache}, stale-while-revalidate=${cache * 4}` : "private, no-store";
  return NextResponse.json(data, { status, headers: { "Cache-Control": cacheControl, ...headers } });
}

export function errorResponse(err) {
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    return json({ error: issue ? `${issue.path.join(".") || "input"}: ${issue.message}` : "Invalid input", issues: err.issues }, { status: 400 });
  }
  if (err instanceof HttpError) return json({ error: err.message, ...(err.details || {}) }, { status: err.status });
  if (err instanceof ProviderError) {
    console.warn(err.message);
    return json({ error: "The music provider is temporarily unavailable. Please try again." }, { status: err.status === 429 ? 429 : 503 });
  }
  if (err?.status && err.status >= 400 && err.status < 600) return json({ error: err.message }, { status: err.status });
  if (err?.code === "P2025") return json({ error: "Not found" }, { status: 404 });
  console.error(err);
  return json({ error: "Something went wrong" }, { status: 500 });
}

/** Wrap a route handler with uniform error handling. */
export function handler(fn) {
  return async (request, ctx) => {
    try {
      return await fn(request, ctx);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export async function getUserId() {
  const session = await auth();
  return session?.user?.id || null;
}

/** Returns the signed-in user's id or throws 401. Verifies the account still exists. */
export async function requireUser() {
  const id = await getUserId();
  if (!id) throw new HttpError(401, "Sign in to use your personal library.");
  const exists = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw new HttpError(401, "Your session has expired. Please sign in again.");
  return id;
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON");
  }
}

export function pageParams(searchParams, { defaultLimit = 20, maxLimit = 50 } = {}) {
  const page = Math.max(1, Math.min(500, parseInt(searchParams.get("page") || "1", 10) || 1));
  const limit = Math.max(1, Math.min(maxLimit, parseInt(searchParams.get("limit") || String(defaultLimit), 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}
