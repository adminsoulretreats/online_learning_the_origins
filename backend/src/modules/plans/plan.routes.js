
import express from "express";

import {
  authenticateUser,
  requireActiveAccount,
  requireAdmin,
} from "../../middlewares/auth.middleware.js";

import {
  getPlansController,
  getPlanCoursesController,
  assignCourseController,
  unassignCourseController,
} from "./plan.controller.js";

const router = express.Router();

// Protect all Plan Management endpoints.
router.use(
  authenticateUser,
  requireActiveAccount,
  requireAdmin
);

// GET /api/admin/plans
router.get("/", getPlansController);

// GET /api/admin/plans/:planId/courses
router.get(
  "/:planId/courses",
  getPlanCoursesController
);

// POST /api/admin/plans/:planId/courses
router.post(
  "/:planId/courses",
  assignCourseController
);

// DELETE /api/admin/plans/:planId/courses/:courseId
router.delete(
  "/:planId/courses/:courseId",
  unassignCourseController
);

export default router;
