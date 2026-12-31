
import express from "express";

import {
  authenticateUser,
  requireActiveAccount,
  requireAdmin,
} from "../../middlewares/auth.middleware.js";

import {
  getAdminUsers,
  getAdminUserById,
  patchAdminUserStatus,
} from "./user.controller.js";

const router = express.Router();

// All user management endpoints require an active Admin account.
router.use(
  authenticateUser,
  requireActiveAccount,
  requireAdmin
);

router.get("/", getAdminUsers);

router.get("/:userId", getAdminUserById);

router.patch("/:userId/status", patchAdminUserStatus);

export default router;
