
import { z } from "zod";

export const PlanIdSchema = z.enum([
  "basic_5",
  "premium_10",
]);

export const PlanStatusSchema = z.enum([
  "active",
  "inactive",
]);

export const PlanSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1000),

  // Giá tiền theo minor unit.
  // USD 5 = 500 cents.
  price: z.number().int().nonnegative(),

  currency: z.string().regex(/^[A-Z]{3}$/),

  level: z.number().int().positive(),

  status: PlanStatusSchema,

  createdAt: z.unknown(),
  updatedAt: z.unknown(),
}).strict();

export const CreatePlanSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(1000).optional().default(""),
  price: z.number().int().nonnegative(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  level: z.number().int().positive(),
  status: PlanStatusSchema.default("active"),
}).strict();

export const UpdatePlanSchema = CreatePlanSchema.partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one plan field is required" }
  );
