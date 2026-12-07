import { z } from "zod";
import { isValidId } from "@/lib/ids";

export const externalId = z.string().max(64).refine(isValidId, "must be a valid catalog id (e.g. dz-123)");
const url = z
  .string()
  .max(512)
  .refine((u) => /^https:\/\//.test(u), "must be an https URL")
  .nullable()
  .optional();

/** Minimal snapshot of a normalized track sent by the client when saving it. */
export const trackInput = z.object({
  id: externalId,
  title: z.string().min(1).max(255),
  artist: z.object({ id: externalId.nullable().optional(), name: z.string().min(1).max(255) }),
  album: z
    .object({ id: externalId.nullable().optional(), title: z.string().max(255).nullable().optional(), cover: url, coverSmall: url })
    .nullable()
    .optional(),
  duration: z.number().int().min(0).max(36000).optional().default(0),
  previewUrl: z.string().max(2048).nullable().optional(),
  hasPreview: z.boolean().optional(),
});

export const albumInput = z.object({
  id: externalId,
  title: z.string().min(1).max(255),
  artist: z.object({ id: externalId.nullable().optional(), name: z.string().min(1).max(255) }).nullable().optional(),
  cover: url,
  coverSmall: url,
});

export const artistInput = z.object({
  id: externalId,
  name: z.string().min(1).max(255),
  picture: url,
  pictureSmall: url,
});

/** Data-URL images (client-resized). ~150 KB cap keeps rows small. */
export const imageDataUrl = z
  .string()
  .max(200_000, "image is too large (max ~150 KB after resizing)")
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "must be a JPEG, PNG or WebP image");

export const email = z.string().trim().toLowerCase().email("enter a valid email").max(191);
export const password = z
  .string()
  .min(8, "must be at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "must include a letter")
  .regex(/\d/, "must include a number");
export const displayName = z.string().trim().min(1, "is required").max(80);
