
import express from "express";

import {
  authenticateUser,
  requireActiveAccount,
} from "../../middlewares/auth.middleware.js";

import {
  createOrder,
  getMyOrders,
  getMyOrderById,
} from "./order.controller.js";

const router = express.Router();

// All Order APIs require an authenticated active account.
router.use(
  authenticateUser,
  requireActiveAccount
);

// POST /api/orders
router.post("/", createOrder);

// GET /api/orders
router.get("/", getMyOrders);

// GET /api/orders/:orderId
router.get("/:orderId", getMyOrderById);

export default router;
