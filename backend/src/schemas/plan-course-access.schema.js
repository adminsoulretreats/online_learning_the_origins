
import { z } from "zod";
import { PlanIdSchema } from "./plan.schema.js";

export const PlanCourseAccessSchema = z.object({
  planId: PlanIdSchema,

  courseId: z.string().trim().min(1).max(128),

  createdAt: z.unknown(),
  updatedAt: z.unknown(),
}).strict();

export const CreatePlanCourseAccessSchema = z.object({
  planId: PlanIdSchema,

  courseId: z.string().trim().min(1).max(128),
}).strict();
