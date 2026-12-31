
import { z } from "zod";

const FirestoreTimestampSchema = z.custom(
  (value) =>
    value instanceof Date ||
    (value !== null &&
      typeof value === "object" &&
      typeof value.toDate === "function"),
  "Expected a Date or Firestore Timestamp"
);

export const EntitlementSourceSchema = z.enum([
  "plan_purchase",
  "admin_grant",
  "gift",
]);

export const EntitlementStatusSchema = z.enum([
  "active",
  "revoked",
  "expired",
]);

/**
 * Firestore Entitlement document.
 */
export const EntitlementSchema = z
  .object({
    userId: z.string().trim().min(1).max(128),

    courseId: z.string().trim().min(1).max(128),

    source: EntitlementSourceSchema,

    sourceId: z.string().trim().min(1).max(200),

    status: EntitlementStatusSchema,

    grantedAt: FirestoreTimestampSchema,

    expiresAt: FirestoreTimestampSchema.nullable(),

    revokedAt: FirestoreTimestampSchema.nullable(),

    revokedReason: z.string().trim().max(1000).nullable().optional(),

    createdAt: FirestoreTimestampSchema,
    updatedAt: FirestoreTimestampSchema,
  })
  .strict();

/**
 * Internal entitlement creation input.
 */
export const CreateEntitlementSchema = z
  .object({
    userId: z.string().trim().min(1).max(128),

    courseId: z.string().trim().min(1).max(128),

    source: EntitlementSourceSchema,

    sourceId: z.string().trim().min(1).max(200),

    expiresAt: z.date().nullable().default(null),
  })
  .strict();

/**
 * Internal entitlement revocation input.
 */
export const RevokeEntitlementSchema = z
  .object({
    entitlementId: z.string().trim().min(1).max(200),

    reason: z.string().trim().min(1).max(1000),
  })
  .strict();

export const AdminListEntitlementsQuerySchema = z
  .object({
    userId: z.string().trim().min(1).max(128).optional(),
    courseId: z.string().trim().min(1).max(128).optional(),
    status: EntitlementStatusSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const AdminGrantEntitlementSchema = z
  .object({
    userId: z.string().trim().min(1).max(128),
    courseId: z.string().trim().min(1).max(128),
    expiresAt: z.coerce.date().nullable().optional().default(null),
  })
  .strict();
