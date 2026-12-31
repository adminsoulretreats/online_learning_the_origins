
import { apiRequest } from "./api";

export const getAdminOrders = async (status = "all") => {
  const query = status !== "all"
    ? `?status=${encodeURIComponent(status)}`
    : "";

  const response = await apiRequest(`/admin/orders${query}`);

  return response.data?.orders || [];
};

export const getAdminOrderById = async (orderId) => {
  const response = await apiRequest(`/admin/orders/${orderId}`);

  return response.data?.order;
};

export const confirmAdminOrder = async (orderId) => {
  const response = await apiRequest(
    `/admin/orders/${orderId}/confirm`,
    {
      method: "PATCH",
    }
  );

  return response.data?.result;
};

export const rejectAdminOrder = async ({
  orderId,
  rejectionReason,
}) => {
  const response = await apiRequest(
    `/admin/orders/${orderId}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify({ rejectionReason }),
    }
  );

  return response.data?.result;
};

export const getAdminOrderEvents = async (orderId) => {
  const response = await apiRequest(
    `/admin/orders/${orderId}/events`
  );

  return response.data?.events || [];
};