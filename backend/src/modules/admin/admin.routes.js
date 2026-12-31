
import express from "express";

import {
  authenticateUser,
  requireActiveAccount,
  requireAdmin,
} from "../../middlewares/auth.middleware.js";

import {
  getAdminDashboard,
} from "./admin.controller.js";

import courseRoutes from "../courses/course.routes.js";
import planRoutes from "../plans/plan.routes.js";
import orderAdminRoutes from "../orders/order.admin.routes.js";
import entitlementAdminRoutes from "../entitlements/entitlement.admin.routes.js";
import userRoutes from "../users/user.routes.js";
const router = express.Router();

// GET /api/admin/dashboard
router.get(
  "/dashboard",
  authenticateUser,
  requireActiveAccount,
  requireAdmin,
  getAdminDashboard
);

router.use("/courses", courseRoutes);
router.use("/plans", planRoutes);
router.use("/orders", orderAdminRoutes);
router.use("/entitlements", entitlementAdminRoutes);
router.use("/users", userRoutes);
export default router;
