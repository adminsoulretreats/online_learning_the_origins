import {
  CreateLessonSchema,
  UpdateLessonSchema,
} from "../../schemas/lesson.schema.js";

import {
  getLessonsByCourseId,
  getLessonById,
  getCourseForLesson,
  getLessonByOrder,
  createLesson,
  updateLesson,
  archiveLesson,
} from "./lesson.repository.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const listLessons = async (courseId) => {
  const course = await getCourseForLesson(courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  return getLessonsByCourseId(courseId);
};

export const findLessonById = async (lessonId) => {
  const lesson = await getLessonById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found", 404);
  }

  return lesson;
};

export const addLesson = async (courseId, input) => {
  const course = await getCourseForLesson(courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  if (course.status === "archived") {
    throw createError("Cannot add lessons to an archived course", 409);
  }

  const lessonData = CreateLessonSchema.parse({
    ...input,
    courseId,
  });

  const existingLesson = await getLessonByOrder(courseId, lessonData.order);

  if (existingLesson) {
    throw createError("Lesson order already exists in this course", 409);
  }

  const result = await createLesson({
    ...lessonData,
    videoId: null,
  });

  return findLessonById(result.id);
};

export const editLesson = async (lessonId, input) => {
  const existingLesson = await getLessonById(lessonId);

  if (!existingLesson) {
    throw createError("Lesson not found", 404);
  }

  if (existingLesson.status === "archived") {
    throw createError("Cannot update an archived lesson", 409);
  }

  const lessonData = UpdateLessonSchema.parse(input);

  if (lessonData.order !== undefined) {
    const duplicateLesson = await getLessonByOrder(
      existingLesson.courseId,
      lessonData.order,
    );

    if (duplicateLesson && duplicateLesson.id !== lessonId) {
      throw createError("Lesson order already exists in this course", 409);
    }
  }

  await updateLesson(lessonId, lessonData);

  return findLessonById(lessonId);
};

export const removeLesson = async (lessonId) => {
  const existingLesson = await getLessonById(lessonId);

  if (!existingLesson) {
    throw createError("Lesson not found", 404);
  }

  if (existingLesson.status === "archived") {
    throw createError("Lesson is already archived", 409);
  }

  return archiveLesson(lessonId);
};
