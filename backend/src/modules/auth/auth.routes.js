import express from "express";

import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { syncUserProfile } from "./auth.service.js";

const router = express.Router();

// GET /api/auth/me
router.get("/me", authenticateUser, async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "User authenticated successfully",
    user: req.user,
  });
});

// POST /api/auth/profile
router.post("/profile", authenticateUser, async (req, res) => {
  try {
    const result = await syncUserProfile(req.user);

    return res.status(200).json({
      success: true,
      message: result.created
        ? "User profile created successfully"
        : "User profile synchronized successfully",
      created: result.created,
    });
  } catch (error) {
    console.error("Sync user profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to synchronize user profile",
    });
  }
});

export default router;