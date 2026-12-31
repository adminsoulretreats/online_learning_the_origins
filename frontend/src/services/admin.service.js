
import { apiRequest } from "./api";

export const getAdminDashboard = async () => {
  const response = await apiRequest("/admin/dashboard");

  return response.data;
};
