
import { getAdminDashboardData } from "./admin.service.js";

export const getAdminDashboard = async (req, res) => {
  try {
    const dashboard = await getAdminDashboardData();

    return res.status(200).json({
      success: true,
      message: "Admin dashboard data retrieved successfully",
      data: {
        user: {
          uid: req.user.uid,
          email: req.user.email,
          admin: req.user.admin,
        },
        dashboard,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve admin dashboard data",
    });
  }
};
