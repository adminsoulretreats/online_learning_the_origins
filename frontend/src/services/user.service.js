
import { apiRequest } from "./api";

/**
 * Lấy danh sách học viên từ Admin API.
 *
 * Supported params:
 * - userId
 * - email
 * - accountStatus
 * - limit
 */
export const getAdminUsers = async (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();

  const response = await apiRequest(
    `/admin/users${query ? `?${query}` : ""}`
  );

  return response.data;
};

/**
 * Lấy thông tin chi tiết học viên,
 * bao gồm orders và entitlements.
 */
export const getAdminUserById = async (userId) => {
  const response = await apiRequest(
    `/admin/users/${encodeURIComponent(userId)}`
  );

  return response.data;
};

/**
 * Cập nhật trạng thái tài khoản học viên.
 *
 * accountStatus:
 * - active
 * - suspended
 * - disabled
 */
export const updateAdminUserStatus = async (
  userId,
  accountStatus
) => {
  const response = await apiRequest(
    `/admin/users/${encodeURIComponent(userId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ accountStatus }),
    }
  );

  return response.data;
};
