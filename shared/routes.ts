import { z } from "zod";

export const itemTypeValues = [
  "certificate",
  "degree",
  "project",
  "resume",
  "other",
] as const;

export const itemTypeSchema = z.enum(itemTypeValues);

export const itemSchema = z.object({
  id: z.number(),
  userId: z.string(),
  type: itemTypeSchema,
  title: z.string(),
  description: z.string().nullable().optional(),
  tags: z.array(z.string()),
  date: z.string().nullable().optional(),
  fileUrl: z.string().nullable().optional(),
  linkUrl: z.string().nullable().optional(),
  isPublic: z.boolean(),
  createdAt: z.string().or(z.date()),
});

export const upsertItemSchema = z.object({
  type: itemTypeSchema,
  title: z.string().trim().min(1, "Title is required."),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  tags: z.array(z.string().trim().min(1)).default([]),
  date: z.string().trim().max(120).optional().or(z.literal("")),
  fileUrl: z.string().trim().optional().or(z.literal("")),
  linkUrl: z
    .string()
    .trim()
    .url("External link must be a valid URL.")
    .optional()
    .or(z.literal("")),
  isPublic: z.boolean().default(true),
});

export const uploadRequestSchema = z.object({
  name: z.string().trim().min(1),
  size: z.number().positive().max(20 * 1024 * 1024),
  contentType: z.string().trim().min(1),
});

export const uploadResponseSchema = z.object({
  uploadURL: z.string().url(),
  objectPath: z.string(),
});

export const authUserSchema = z.object({
  isAuthenticated: z.boolean(),
  user: z
    .object({
      id: z.string(),
      email: z.string().nullable().optional(),
      firstName: z.string().nullable().optional(),
      lastName: z.string().nullable().optional(),
      profileImageUrl: z.string().nullable().optional(),
    })
    .nullable(),
});

export type ItemDto = z.infer<typeof itemSchema>;
export type UpsertItemInput = z.infer<typeof upsertItemSchema>;
export type UploadRequestInput = z.infer<typeof uploadRequestSchema>;
export type UploadResponse = z.infer<typeof uploadResponseSchema>;
export type AuthUserResponse = z.infer<typeof authUserSchema>;
