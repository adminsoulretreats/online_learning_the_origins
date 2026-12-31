import express from "express";

import {
  authenticateUser,
  requireActiveAccount,
  requireAdmin,
} from "../../middlewares/auth.middleware.js";

import {
  getOrders,
  getOrder,
  getOrderEvents,
  confirmOrder,
  rejectOrder,
} from "./order.admin.controller.js";

const router = express.Router();

router.use(authenticateUser, requireActiveAccount, requireAdmin);

router.get("/", getOrders);
router.get("/:orderId", getOrder);
router.get("/:orderId/events", getOrderEvents);
router.patch("/:orderId/confirm", confirmOrder);
router.patch("/:orderId/reject", rejectOrder);

export default router;
