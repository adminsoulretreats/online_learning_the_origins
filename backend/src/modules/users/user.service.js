
import { z } from "zod";

import {
  AdminListUsersQuerySchema,
  UpdateAdminUserStatusSchema,
} from "../../schemas/user.schema.js";

import {
  getAdminUsers as getAdminUsersRepository,
  getAdminUserById as getAdminUserByIdRepository,
  updateAdminUserStatus as updateAdminUserStatusRepository,
} from "./user.repository.js";

const createError = (message, statusCode = 400, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;

  if (code) {
    error.code = code;
  }

  return error;
};

const UserIdSchema = z.string().trim().min(1).max(128);

const validateUserId = (userId) => {
  const result = UserIdSchema.safeParse(userId);

  if (!result.success) {
    throw createError("Invalid user ID");
  }

  return result.data;
};

export const getAdminUsers = async (query) => {
  const validation = AdminListUsersQuerySchema.safeParse(query);

  if (!validation.success) {
    const error = createError("Invalid user query");
    error.details = validation.error.flatten();
    throw error;
  }

  return getAdminUsersRepository(validation.data);
};

export const getAdminUserById = async (userId) => {
  const validUserId = validateUserId(userId);

  const user = await getAdminUserByIdRepository(validUserId);

  if (!user) {
    throw createError(
      "Student not found",
      404,
      "STUDENT_NOT_FOUND"
    );
  }

  return user;
};

export const updateAdminUserStatus = async (userId, input) => {
  const validUserId = validateUserId(userId);

  const validation = UpdateAdminUserStatusSchema.safeParse(input);

  if (!validation.success) {
    const error = createError("Invalid account status");
    error.details = validation.error.flatten();
    throw error;
  }

  const result = await updateAdminUserStatusRepository({
    userId: validUserId,
    accountStatus: validation.data.accountStatus,
  });

  if (!result) {
    throw createError(
      "Student not found",
      404,
      "STUDENT_NOT_FOUND"
    );
  }

  return result;
};
