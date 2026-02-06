import { z } from "zod";

export const bookmarkSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1, "제목을 입력해주세요."),
  url: z.string().url("유효한 URL을 입력해주세요."),
  logoUrl: z.string().url("유효한 이미지 URL을 입력해주세요.").or(z.literal("")).optional(),
  createdAt: z.number().optional(),
});

export type Bookmark = z.infer<typeof bookmarkSchema>;
