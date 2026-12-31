
import {
  getAdminUsers as getAdminUsersService,
  getAdminUserById as getAdminUserByIdService,
  updateAdminUserStatus as updateAdminUserStatusService,
} from "./user.service.js";

const handleError = (res, error) => {
  const statusCode = error.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error"
        : error.message,
    ...(error.code ? { code: error.code } : {}),
    ...(error.details ? { errors: error.details } : {}),
  });
};

export const getAdminUsers = async (req, res) => {
  try {
    const users = await getAdminUsersService(req.query);

    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getAdminUserById = async (req, res) => {
  try {
    const user = await getAdminUserByIdService(req.params.userId);

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const patchAdminUserStatus = async (req, res) => {
  try {
    const result = await updateAdminUserStatusService(
      req.params.userId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: result.updated
        ? "User account status updated successfully"
        : "User account status is unchanged",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
