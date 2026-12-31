
import {
  listStudentCourses,
  getStudentCourse,
  listStudentLessons,
  getStudentLesson,
  createStudentLessonPlayback,
} from "./student-course.service.js";

const handleError = (res, error) => {
  console.error("Student Course API Error:", error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message:
      error.statusCode && error.statusCode < 500
        ? error.message
        : "An unexpected error occurred",
  });
};

/**
 * GET /
 */
export const getCourses = async (req, res) => {
  try {
    const courses = await listStudentCourses(req.user.uid);

    return res.status(200).json({
      success: true,
      data: courses,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/**
 * GET /:courseId
 */
export const getCourse = async (req, res) => {
  try {
    const course = await getStudentCourse(
      req.user.uid,
      req.params.courseId
    );

    return res.status(200).json({
      success: true,
      data: course,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/**
 * GET /:courseId/lessons
 */
export const getLessons = async (req, res) => {
  try {
    const lessons = await listStudentLessons(
      req.user.uid,
      req.params.courseId
    );

    return res.status(200).json({
      success: true,
      data: lessons,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/**
 * GET /:courseId/lessons/:lessonId
 */
export const getLesson = async (req, res) => {
  try {
    const lesson = await getStudentLesson(
      req.user.uid,
      req.params.courseId,
      req.params.lessonId
    );

    return res.status(200).json({
      success: true,
      data: lesson,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

/**
 * POST /:courseId/lessons/:lessonId/playback
 */
export const postLessonPlayback = async (req, res) => {
  try {
    const playback = await createStudentLessonPlayback(
      req.user.uid,
      req.params.courseId,
      req.params.lessonId
    );

    return res.status(200).json({
      success: true,
      data: playback,
    });
  } catch (error) {
    return handleError(res, error);
  }
};