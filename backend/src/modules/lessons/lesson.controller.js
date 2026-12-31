
import { ZodError } from "zod";

import {
  listLessons,
  findLessonById,
  addLesson,
  editLesson,
  removeLesson,
} from "./lesson.service.js";

const handleError = (res, error) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: error.issues,
    });
  }

  const statusCode = error.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error"
        : error.message,
  });
};

export const getLessons = async (req, res) => {
  try {
    const lessons = await listLessons(req.params.courseId);

    return res.status(200).json({
      success: true,
      data: lessons,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const postLesson = async (req, res) => {
  try {
    const lesson = await addLesson(
      req.params.courseId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Lesson created successfully",
      data: lesson,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const getLesson = async (req, res) => {
  try {
    const lesson = await findLessonById(req.params.lessonId);

    return res.status(200).json({
      success: true,
      data: lesson,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const patchLesson = async (req, res) => {
  try {
    const lesson = await editLesson(
      req.params.lessonId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Lesson updated successfully",
      data: lesson,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const deleteLesson = async (req, res) => {
  try {
    const lesson = await removeLesson(req.params.lessonId);

    return res.status(200).json({
      success: true,
      message: "Lesson archived successfully",
      data: lesson,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
