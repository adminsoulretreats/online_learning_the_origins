
import express from "express";

import {
  authenticateUser,
  requireActiveAccount,
  requireAdmin,
} from "../../middlewares/auth.middleware.js";

import {
  getCourses,
  getCourse,
  postCourse,
  patchCourse,
  deleteCourse,
} from "./course.controller.js";

import lessonRoutes from "../lessons/lesson.routes.js";

const router = express.Router();

router.use(
  authenticateUser,
  requireActiveAccount,
  requireAdmin
);

router.get("/", getCourses);

router.post("/", postCourse);

router.get("/:courseId", getCourse);

router.patch("/:courseId", patchCourse);

router.delete("/:courseId", deleteCourse);

router.use("/:courseId/lessons", lessonRoutes);

export default router;
