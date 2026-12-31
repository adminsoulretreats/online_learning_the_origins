
import express from "express";

import {
  authenticateUser,
  requireActiveAccount,
} from "../../../middlewares/auth.middleware.js";

import {
  getCourses,
  getCourse,
  getLessons,
  getLesson,
  postLessonPlayback,
} from "./student-course.controller.js";

const router = express.Router();

router.use(
  authenticateUser,
  requireActiveAccount
);

// Course catalogue
router.get("/", getCourses);

// Course details
router.get("/:courseId", getCourse);

// Course lessons
router.get("/:courseId/lessons", getLessons);

// Individual lesson
router.get(
  "/:courseId/lessons/:lessonId",
  getLesson
);

router.post(
  "/:courseId/lessons/:lessonId/playback",
  postLessonPlayback
);

export default router;
