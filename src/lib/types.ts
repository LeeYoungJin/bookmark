import { z } from "zod";

const normalizeUrlInput = (value: unknown): unknown => {
  if (typeof value !== "string") return value;

  const trimmed = value.trim();
  if (!trimmed) return trimmed;

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (/^[\w.-]+\.[a-z]{2,}(?:[/:?#]|$)/i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return trimmed;
};

const urlSchema = z.preprocess(
  normalizeUrlInput,
  z.string().url("유효한 URL을 입력해주세요."),
);

export const categorySchema = z.enum(["bookmark", "sns"]);
export type RootCategory = z.infer<typeof categorySchema>;

export const sourceSchema = z.enum(["twitter", "youtube", "instagram", "threads", "facebook", "etc"]);
export type SocialSource = z.infer<typeof sourceSchema>;

export const statusSchema = z.enum(["unread", "reading", "finished", "done"]);
export type ItemStatus = z.infer<typeof statusSchema>;

// General Bookmark Item
export const bookmarkSchema = z.object({
  id: z.string().uuid().optional(),
  category: z.literal("bookmark"),
  groupId: z.string(),
  title: z.string().min(1, "제목을 입력해주세요."),
  url: urlSchema,
  logoUrl: z.string().optional().default(""),
  memo: z.string().optional().default(""),
  createdAt: z.number().optional(),
});

// Social Link Item
export const socialSchema = z.object({
  id: z.string().uuid().optional(),
  category: z.literal("sns"),
  groupId: z.string(),
  title: z.string().min(1, "제목을 입력해주세요."),
  url: urlSchema,
  description: z.string().optional().default(""),
  imageUrl: z.string().optional().default(""),
  source: sourceSchema.default("etc"),
  status: statusSchema.default("unread"),
  tags: z.array(z.string()).default([]),
  rating: z.number().min(0).max(5).default(0),
  memo: z.string().optional().default(""),
  createdAt: z.number().optional(),
});

export type BookmarkItem = z.infer<typeof bookmarkSchema>;
export type SocialItem = z.infer<typeof socialSchema>;

// Unified type for handling in lists
export type AppItem = BookmarkItem | SocialItem;

export const groupSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "그룹 이름을 입력해주세요."),
  rootCategory: categorySchema,
});

export type Group = z.infer<typeof groupSchema>;
