
import {
  CreateCourseSchema,
  UpdateCourseSchema,
} from "../../schemas/course.schema.js";

import {
  getAllCourses,
  getCourseById,
  getCourseBySlug,
  createCourse,
  updateCourse,
  archiveCourse,
} from "./course.repository.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const listCourses = async () => {
  return getAllCourses();
};

export const findCourseById = async (courseId) => {
  const course = await getCourseById(courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  return course;
};

export const addCourse = async (input) => {
  const courseData = CreateCourseSchema.parse(input);

  const existingCourse = await getCourseBySlug(courseData.slug);

  if (existingCourse) {
    throw createError("Course slug already exists", 409);
  }

  const result = await createCourse(courseData);

  return findCourseById(result.id);
};

export const editCourse = async (courseId, input) => {
  const existingCourse = await getCourseById(courseId);

  if (!existingCourse) {
    throw createError("Course not found", 404);
  }

  const courseData = UpdateCourseSchema.parse(input);

  if (courseData.slug && courseData.slug !== existingCourse.slug) {
    const duplicateCourse = await getCourseBySlug(courseData.slug);

    if (duplicateCourse) {
      throw createError("Course slug already exists", 409);
    }
  }

  await updateCourse(courseId, courseData);

  return findCourseById(courseId);
};

export const removeCourse = async (courseId) => {
  const existingCourse = await getCourseById(courseId);

  if (!existingCourse) {
    throw createError("Course not found", 404);
  }

  if (existingCourse.status === "archived") {
    throw createError("Course is already archived", 409);
  }

  return archiveCourse(courseId);
};
