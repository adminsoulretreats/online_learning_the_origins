import {
  createLessonVideo,
  refreshLessonVideoUploadAuthorization,
  syncLessonVideoStatus,
  attachExistingLessonVideo,
} from "./lesson.video.service.js";

const handleError = (res, error) => {
  const statusCode = error.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? "Internal server error" : error.message,
  });
};

export const postLessonVideo = async (req, res) => {
  try {
    const result = await createLessonVideo(
      req.params.courseId,
      req.params.lessonId,
    );

    return res.status(201).json({
      success: true,
      message: "Video created successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const postLessonVideoUploadAuthorization = async (req, res) => {
  try {
    const result = await refreshLessonVideoUploadAuthorization(
      req.params.courseId,
      req.params.lessonId,
    );

    return res.status(200).json({
      success: true,
      message: "Upload authorization generated successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const postLessonVideoStatusSync = async (req, res) => {
  try {
    const result = await syncLessonVideoStatus(
      req.params.courseId,
      req.params.lessonId,
    );

    return res.status(200).json({
      success: true,
      message: "Video status synchronized successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};


export const postAttachExistingLessonVideo = async (
  req,
  res
) => {
  try {
    const result = await attachExistingLessonVideo(
      req.params.courseId,
      req.params.lessonId,
      req.body?.videoId
    );

    return res.status(200).json({
      success: true,
      message: "Existing Bunny video attached successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

