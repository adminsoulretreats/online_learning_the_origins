
import { z } from "zod";

const nullableString = z.string().trim().max(500).nullable();

export const UserRoleSchema = z.enum([
  "student",
  "admin",
]);

export const AccountStatusSchema = z.enum([
  "active",
  "suspended",
  "disabled",
]);

export const UserProfileSchema = z.object({
  uid: z.string().min(1).max(128),

  email: z.string().email().nullable(),
  displayName: nullableString,
  photoURL: z.string().url().nullable(),

  role: UserRoleSchema,
  accountStatus: AccountStatusSchema,

  createdAt: z.unknown(),
  updatedAt: z.unknown(),
}).strict();

/**
 * Dữ liệu người dùng được phép cập nhật từ Frontend.
 * Không cho phép tự cập nhật role, accountStatus hoặc email.
 */
export const UpdateUserProfileSchema = z.object({
  displayName: nullableString.optional(),
  photoURL: z.string().url().nullable().optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one profile field is required" }
);

export const AdminListUsersQuerySchema = z
  .object({
    userId: z.string().trim().min(1).max(128).optional(),
    email: z.string().trim().email().optional(),
    accountStatus: AccountStatusSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const UpdateAdminUserStatusSchema = z
  .object({
    accountStatus: AccountStatusSchema,
  })
  .strict();
