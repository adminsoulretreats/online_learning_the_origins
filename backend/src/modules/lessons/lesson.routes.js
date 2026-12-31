
import express from "express";

import {
  getLessons,
  postLesson,
  getLesson,
  patchLesson,
  deleteLesson,
} from "./lesson.controller.js";

import {
  postLessonVideo,
  postLessonVideoUploadAuthorization,
  postLessonVideoStatusSync,
  postAttachExistingLessonVideo,
} from "./lesson.video.controller.js";

const router = express.Router({ mergeParams: true });

router.get("/", getLessons);
router.post("/", postLesson);

// Bunny Stream Video Management
router.post(
  "/:lessonId/video",
  postLessonVideo
);

router.post(
  "/:lessonId/video/upload-authorization",
  postLessonVideoUploadAuthorization
);

router.post(
  "/:lessonId/video/status/sync",
  postLessonVideoStatusSync
);

router.post(
  "/:lessonId/video/attach",
  postAttachExistingLessonVideo
);

router.get("/:lessonId", getLesson);
router.patch("/:lessonId", patchLesson);
router.delete("/:lessonId", deleteLesson);

export default router;
