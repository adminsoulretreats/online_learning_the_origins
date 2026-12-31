import { z } from "zod";

import {
  CreateEntitlementSchema,
  RevokeEntitlementSchema,
  AdminListEntitlementsQuerySchema,
  AdminGrantEntitlementSchema,
} from "../../schemas/entitlement.schema.js";

import {
  getUserEntitlements as getUserEntitlementsRepository,
  getActiveUserCourseEntitlements as getActiveUserCourseEntitlementsRepository,
  grantEntitlement as grantEntitlementRepository,
  revokeEntitlement as revokeEntitlementRepository,
  getAdminEntitlements as getAdminEntitlementsRepository,
  grantAdminEntitlement as grantAdminEntitlementRepository,
  revokeAdminEntitlement as revokeAdminEntitlementRepository,
} from "./entitlement.repository.js";

const IdSchema = z.string().trim().min(1).max(200);

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateId = (value, fieldName = "ID") => {
  const result = IdSchema.safeParse(value);

  if (!result.success) {
    throw createError(`Invalid ${fieldName}`);
  }

  return result.data;
};

/**
 * Convert Date or Firestore Timestamp to Date.
 */
const toDate = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    return value;
  }

  if (typeof value.toDate === "function") {
    return value.toDate();
  }

  return null;
};

/**
 * Check whether an entitlement has not expired.
 */
const isEntitlementValid = (entitlement, now = new Date()) => {
  if (entitlement.status !== "active") {
    return false;
  }

  // Only an explicit null means permanent access.
  if (entitlement.expiresAt === null) {
    return true;
  }

  const expiresAt = toDate(entitlement.expiresAt);

  if (!expiresAt) {
    return false;
  }

  return expiresAt.getTime() > now.getTime();
};

/**
 * Get all entitlements belonging to a user.
 */
export const getUserEntitlements = async (userId) => {
  const validUserId = validateId(userId, "user ID");

  return getUserEntitlementsRepository(validUserId);
};

/**
 * Get the currently valid entitlement for a user and course.
 *
 * A user may have multiple entitlements for the same course.
 * Any active, non-expired entitlement grants access.
 */
export const getUserCourseEntitlement = async ({ userId, courseId }) => {
  const validUserId = validateId(userId, "user ID");
  const validCourseId = validateId(courseId, "course ID");

  const entitlements = await getActiveUserCourseEntitlementsRepository({
    userId: validUserId,
    courseId: validCourseId,
  });

  const now = new Date();

  const validEntitlements = entitlements.filter((entitlement) =>
    isEntitlementValid(entitlement, now),
  );

  if (validEntitlements.length === 0) {
    return null;
  }

  // Prefer permanent access. Otherwise, prefer the latest expiry.
  validEntitlements.sort((a, b) => {
    const dateA = toDate(a.expiresAt);
    const dateB = toDate(b.expiresAt);

    if (dateA === null && dateB === null) return 0;
    if (dateA === null) return -1;
    if (dateB === null) return 1;

    return dateB.getTime() - dateA.getTime();
  });

  return validEntitlements[0];
};

/**
 * Check whether a user can access a course.
 */
export const hasCourseAccess = async ({ userId, courseId }) => {
  const entitlement = await getUserCourseEntitlement({
    userId,
    courseId,
  });

  return {
    hasAccess: Boolean(entitlement),
    entitlement,
  };
};

/**
 * Grant a new entitlement.
 *
 * Used by internal services such as Admin Grant and Gift.
 * Order confirmation will use the transaction-aware repository
 * functions instead.
 */
export const grantEntitlement = async (input) => {
  const validation = CreateEntitlementSchema.safeParse(input);

  if (!validation.success) {
    throw createError("Invalid entitlement information");
  }

  return grantEntitlementRepository(validation.data);
};

/**
 * Revoke an existing entitlement.
 */
export const revokeEntitlement = async (input) => {
  const validation = RevokeEntitlementSchema.safeParse(input);

  if (!validation.success) {
    const error = createError("Invalid entitlement revocation information");
    error.details = validation.error.flatten();
    throw error;
  }

  const result = await revokeEntitlementRepository(validation.data);

  if (!result) {
    throw createError("Entitlement not found", 404);
  }

  return result;
};

export const getAdminEntitlements = async (query) => {
  const validation = AdminListEntitlementsQuerySchema.safeParse(query);

  if (!validation.success) {
    const error = createError("Invalid entitlement query");
    error.details = validation.error.flatten();
    throw error;
  }

  return getAdminEntitlementsRepository(validation.data);
};

export const grantAdminEntitlement = async (input, adminId) => {
  const validation = AdminGrantEntitlementSchema.safeParse(input);

  if (!validation.success) {
    const error = createError("Invalid entitlement information");
    error.details = validation.error.flatten();
    throw error;
  }

  validateId(adminId, "admin ID");

  return grantAdminEntitlementRepository({
    ...validation.data,
    adminId,
  });
};

export const revokeAdminEntitlement = async (
  entitlementId,
  reason,
  adminId
) => {
  const validation = RevokeEntitlementSchema.safeParse({
    entitlementId,
    reason,
  });

  if (!validation.success) {
    const error = createError("Invalid entitlement revocation information");
    error.details = validation.error.flatten();
    throw error;
  }

  validateId(adminId, "admin ID");

  const result = await revokeAdminEntitlementRepository({
    ...validation.data,
    adminId,
  });

  if (!result) {
    throw createError("Entitlement not found", 404);
  }

  return result;
};