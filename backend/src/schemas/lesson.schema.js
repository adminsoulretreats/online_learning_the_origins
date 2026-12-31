
import { z } from "zod";

export const LessonStatusSchema = z.enum([
  "draft",
  "published",
  "archived",
]);

export const LessonSchema = z.object({
  courseId: z.string().min(1).max(128),

  title: z.string().trim().min(1).max(200),

  description: z.string().trim().max(3000),

  order: z.number().int().positive(),

  // Thời lượng video tính bằng giây.
  duration: z.number().int().nonnegative(),

  // Bunny Stream Video ID do Backend quản lý.
  videoId: z.string().trim().min(1).max(200).nullable(),

  status: LessonStatusSchema,

  createdAt: z.unknown(),
  updatedAt: z.unknown(),
}).strict();

export const CreateLessonSchema = z.object({
  courseId: z.string().min(1).max(128),

  title: z.string().trim().min(1).max(200),

  description: z.string().trim().max(3000).default(""),

  order: z.number().int().positive(),

  duration: z.number().int().nonnegative().default(0),

  status: LessonStatusSchema.default("draft"),
}).strict();

export const UpdateLessonSchema = CreateLessonSchema
  .omit({ courseId: true })
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one lesson field is required" }
  );
