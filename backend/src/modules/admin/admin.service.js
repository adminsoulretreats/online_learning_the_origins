
import { getDashboardStatistics } from "./admin.repository.js";

export const getAdminDashboardData = async () => {
  const statistics = await getDashboardStatistics();

  return {
    statistics,
    generatedAt: new Date().toISOString(),
  };
};
