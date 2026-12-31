
import { z } from "zod";

export const CourseStatusSchema = z.enum([
  "draft",
  "published",
  "archived",
]);

export const CourseSchema = z.object({
  title: z.string().trim().min(1).max(200),

  slug: z.string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),

  description: z.string().trim().max(5000),

  thumbnail: z.string().trim().max(2048).nullable(),

  status: CourseStatusSchema,

  createdAt: z.unknown(),
  updatedAt: z.unknown(),
}).strict();

export const CreateCourseSchema = z.object({
  title: z.string().trim().min(1).max(200),

  slug: z.string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),

  description: z.string().trim().max(5000).default(""),

  thumbnail: z.string().trim().max(2048).nullable().default(null),

  status: CourseStatusSchema.default("draft"),
}).strict();

export const UpdateCourseSchema = CreateCourseSchema.partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one course field is required" }
  );
