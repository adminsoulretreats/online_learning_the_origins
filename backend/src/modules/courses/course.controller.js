
import {
  listCourses,
  findCourseById,
  addCourse,
  editCourse,
  removeCourse,
} from "./course.service.js";

const handleError = (res, error) => {
  if (error.name === "ZodError") {
    return res.status(400).json({
      success: false,
      message: "Invalid course data",
      errors: error.issues,
    });
  }

  const statusCode = error.statusCode || 500;

  if (statusCode === 500) {
    console.error("Course API error:", error);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error"
        : error.message,
  });
};

export const getCourses = async (req, res) => {
  try {
    const courses = await listCourses();

    return res.status(200).json({
      success: true,
      data: courses,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getCourse = async (req, res) => {
  try {
    const course = await findCourseById(req.params.courseId);

    return res.status(200).json({
      success: true,
      data: course,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const postCourse = async (req, res) => {
  try {
    const course = await addCourse(req.body);

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: course,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const patchCourse = async (req, res) => {
  try {
    const course = await editCourse(
      req.params.courseId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      data: course,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const deleteCourse = async (req, res) => {
  try {
    const course = await removeCourse(req.params.courseId);

    return res.status(200).json({
      success: true,
      message: "Course archived successfully",
      data: course,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
