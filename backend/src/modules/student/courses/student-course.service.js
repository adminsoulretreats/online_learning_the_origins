import { createHash } from "node:crypto";

import { getBunnyStreamConfig } from "../../../config/bunny-stream.js";

import {
  getPublishedCourses,
  getCourseById,
} from "../../courses/course.repository.js";

import {
  getLessonsByCourseId,
  getLessonById,
} from "../../lessons/lesson.repository.js";

import { getUserEntitlements } from "../../entitlements/entitlement.repository.js";

/**
 * Create an error with HTTP status code.
 */

const PLAYBACK_TOKEN_TTL = 5 * 60;

const createError = (message, statusCode = 500) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Check whether an entitlement has not expired.
 *
 * Rules:
 * - expiresAt === null: permanent access.
 * - Date / Firestore Timestamp: valid if greater than now.
 * - Missing or invalid expiry: invalid.
 */
const isEntitlementUnexpired = (expiresAt) => {
  if (expiresAt === null) {
    return true;
  }

  if (!expiresAt) {
    return false;
  }

  let expiryDate;

  if (expiresAt instanceof Date) {
    expiryDate = expiresAt;
  } else if (typeof expiresAt.toDate === "function") {
    expiryDate = expiresAt.toDate();
  } else {
    return false;
  }

  if (!(expiryDate instanceof Date) || Number.isNaN(expiryDate.getTime())) {
    return false;
  }

  return expiryDate.getTime() > Date.now();
};

/**
 * Get all course IDs that the user can access.
 */
const getAccessibleCourseIds = async (userId) => {
  const entitlements = await getUserEntitlements(userId);

  const accessibleCourseIds = new Set();

  for (const entitlement of entitlements) {
    if (entitlement.status !== "active") {
      continue;
    }

    if (!entitlement.courseId) {
      continue;
    }

    if (!isEntitlementUnexpired(entitlement.expiresAt)) {
      continue;
    }

    accessibleCourseIds.add(entitlement.courseId);
  }

  return accessibleCourseIds;
};

/**
 * Return only public course information.
 */
const toStudentCourse = (course, hasAccess) => ({
  id: course.id,
  title: course.title,
  slug: course.slug,
  description: course.description ?? "",
  thumbnail: course.thumbnail ?? null,
  status: course.status,
  hasAccess,
});

/**
 * Return only safe lesson information.
 *
 * Do not expose videoId or Bunny credentials.
 */
const toStudentLesson = (lesson) => ({
  id: lesson.id,
  courseId: lesson.courseId,
  title: lesson.title,
  description: lesson.description ?? "",
  order: lesson.order,
  duration: lesson.duration ?? 0,
  status: lesson.status,
  videoThumbnailUrl: lesson.videoThumbnailUrl ?? null,
});

/**
 * Ensure the course exists and is published.
 */
const getPublishedCourseOrThrow = async (courseId) => {
  const course = await getCourseById(courseId);

  if (!course || course.status !== "published") {
    throw createError("Course not found", 404);
  }

  return course;
};

/**
 * Ensure the user has access to the course.
 */
const ensureCourseAccess = async (userId, courseId) => {
  const accessibleCourseIds = await getAccessibleCourseIds(userId);

  if (!accessibleCourseIds.has(courseId)) {
    throw createError("You do not have access to this course", 403);
  }
};

/**
 * GET /api/student/courses
 *
 * List published courses with access information.
 */
export const listStudentCourses = async (userId) => {
  const [courses, accessibleCourseIds] = await Promise.all([
    getPublishedCourses(),
    getAccessibleCourseIds(userId),
  ]);

  return courses.map((course) =>
    toStudentCourse(course, accessibleCourseIds.has(course.id)),
  );
};

/**
 * GET /api/student/courses/:courseId
 *
 * Get public course details and access information.
 */
export const getStudentCourse = async (userId, courseId) => {
  const course = await getPublishedCourseOrThrow(courseId);

  const accessibleCourseIds = await getAccessibleCourseIds(userId);

  return toStudentCourse(course, accessibleCourseIds.has(courseId));
};

/**
 * GET /api/student/courses/:courseId/lessons
 *
 * List published lessons.
 * Requires a valid course entitlement.
 */
export const listStudentLessons = async (userId, courseId) => {
  await getPublishedCourseOrThrow(courseId);

  await ensureCourseAccess(userId, courseId);

  const lessons = await getLessonsByCourseId(courseId);

  return lessons
    .filter((lesson) => lesson.status === "published")
    .map(toStudentLesson);
};

/**
 * GET /api/student/courses/:courseId/lessons/:lessonId
 *
 * Get a published lesson.
 * Requires a valid course entitlement.
 */
export const getStudentLesson = async (userId, courseId, lessonId) => {
  await getPublishedCourseOrThrow(courseId);

  await ensureCourseAccess(userId, courseId);

  const lesson = await getLessonById(lessonId);

  if (
    !lesson ||
    lesson.courseId !== courseId ||
    lesson.status !== "published"
  ) {
    throw createError("Lesson not found", 404);
  }

  return toStudentLesson(lesson);
};

/**
 * POST /api/student/courses/:courseId/lessons/:lessonId/playback
 *
 * Generate a short-lived Bunny Stream embed URL.
 * Requires:
 * - Active user account (middleware)
 * - Published course
 * - Published lesson
 * - Valid course entitlement
 * - Ready Bunny video
 */
export const createStudentLessonPlayback = async (
  userId,
  courseId,
  lessonId,
) => {
  // 1. Verify the course is published.
  await getPublishedCourseOrThrow(courseId);

  // 2. Verify the user has valid access to the course.
  await ensureCourseAccess(userId, courseId);

  // 3. Verify the lesson exists and belongs to this course.
  const lesson = await getLessonById(lessonId);

  if (
    !lesson ||
    lesson.courseId !== courseId ||
    lesson.status !== "published"
  ) {
    throw createError("Lesson not found", 404);
  }

  // 4. Verify the lesson has an associated Bunny video.
  if (typeof lesson.videoId !== "string" || !lesson.videoId.trim()) {
    throw createError("This lesson does not have a video", 409);
  }

  // 5. Only allow playback when Bunny has finished processing.
  if (lesson.videoStatus !== "ready") {
    throw createError("This video is not ready for playback", 409);
  }

  // 6. Generate the short-lived Bunny embed token.
  const config = getBunnyStreamConfig();

  const videoId = lesson.videoId.trim();

  const expires = Math.floor(Date.now() / 1000) + PLAYBACK_TOKEN_TTL;

  const token = createHash("sha256")
    .update(`${config.tokenAuthKey}${videoId}${expires}`)
    .digest("hex");

  const embedUrl =
    `https://player.mediadelivery.net/embed/` +
    `${config.libraryId}/${encodeURIComponent(videoId)}` +
    `?token=${token}&expires=${expires}`;

  // 7. Return only the information needed by the player.
  return {
    lessonId: lesson.id,
    courseId,
    title: lesson.title,
    embedUrl,
    expires,
    expiresAt: new Date(expires * 1000).toISOString(),
    tokenExpiresIn: PLAYBACK_TOKEN_TTL,
  };
};
