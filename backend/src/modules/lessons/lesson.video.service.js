import { createHash } from "node:crypto";

import { getBunnyStreamConfig } from "../../config/bunny-stream.js";

import { getBunnyStreamVideo } from "../../services/bunny-stream.service.js";

import {
  getLessonById,
  getCourseForLesson,
  updateLesson,
} from "./lesson.repository.js";

const TUS_UPLOAD_ENDPOINT = "https://video.bunnycdn.com/tusupload";

const UPLOAD_AUTHORIZATION_TTL = 60 * 60;

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getUploadAuthorization = (videoId) => {
  const config = getBunnyStreamConfig();

  const expirationTime =
    Math.floor(Date.now() / 1000) + UPLOAD_AUTHORIZATION_TTL;

  const signature = createHash("sha256")
    .update(`${config.libraryId}${config.apiKey}${expirationTime}${videoId}`)
    .digest("hex");

  return {
    endpoint: TUS_UPLOAD_ENDPOINT,
    videoId,
    expiresAt: expirationTime,
    headers: {
      AuthorizationSignature: signature,
      AuthorizationExpire: String(expirationTime),
      LibraryId: String(config.libraryId),
      VideoId: videoId,
    },
  };
};

const requestBunnyStream = async (path, options = {}) => {
  const config = getBunnyStreamConfig();

  let response;

  try {
    response = await fetch(`${config.apiBaseUrl}${path}`, {
      ...options,
      headers: {
        AccessKey: config.apiKey,
        Accept: "application/json",
        ...options.headers,
      },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw createError("Unable to connect to Bunny Stream", 502);
  }

  const responseText = await response.text();

  let responseData = null;

  try {
    responseData = responseText ? JSON.parse(responseText) : null;
  } catch {
    responseData = null;
  }

  if (!response.ok) {
    throw createError("Bunny Stream request failed", 502);
  }

  return responseData;
};

const getValidatedLesson = async (courseId, lessonId) => {
  const lesson = await getLessonById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found", 404);
  }

  if (lesson.courseId !== courseId) {
    throw createError("Lesson does not belong to this course", 404);
  }

  if (lesson.status === "archived") {
    throw createError("Cannot manage video for an archived lesson", 409);
  }

  const course = await getCourseForLesson(courseId);

  if (!course) {
    throw createError("Course not found", 404);
  }

  if (course.status === "archived") {
    throw createError("Cannot manage video for an archived course", 409);
  }

  return lesson;
};

export const createLessonVideo = async (courseId, lessonId) => {
  const lesson = await getValidatedLesson(courseId, lessonId);

  if (lesson.videoId) {
    throw createError("This lesson already has a video", 409);
  }

  const config = getBunnyStreamConfig();

  const bunnyVideo = await requestBunnyStream(
    `/library/${encodeURIComponent(config.libraryId)}/videos`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: lesson.title,
      }),
    },
  );

  const videoId = bunnyVideo?.guid;

  if (typeof videoId !== "string" || !videoId.trim()) {
    throw createError("Bunny Stream did not return a valid video ID", 502);
  }

  // Backend là nơi duy nhất gắn Bunny Video ID vào Lesson.
  await updateLesson(lessonId, {
    videoId,
    videoStatus: "created",
    videoStatusCode: 0,
    videoEncodeProgress: 0,
    videoAvailableResolutions: null,
    videoDuration: null,
    videoWidth: null,
    videoHeight: null,
    videoThumbnailUrl: null,
    videoStatusUpdatedAt: new Date().toISOString(),
  });

  return {
    lessonId,
    title: lesson.title,
    ...getUploadAuthorization(videoId),
  };
};

export const refreshLessonVideoUploadAuthorization = async (
  courseId,
  lessonId,
) => {
  const lesson = await getValidatedLesson(courseId, lessonId);

  if (!lesson.videoId) {
    throw createError("This lesson does not have a video yet", 409);
  }

  return {
    lessonId,
    title: lesson.title,
    ...getUploadAuthorization(lesson.videoId),
  };
};

const mapBunnyVideoStatus = (status) => {
  switch (status) {
    case 0:
      return "created";

    case 1:
      return "uploaded";

    case 2:
    case 7:
      return "processing";

    case 3:
      return "encoding";

    case 4:
    case 8:
      return "ready";

    case 5:
    case 6:
      return "failed";

    default:
      return "unknown";
  }
};

export const syncLessonVideoStatus = async (courseId, lessonId) => {
  const lesson = await getValidatedLesson(courseId, lessonId);

  if (!lesson.videoId) {
    throw createError("This lesson does not have a video yet", 409);
  }

  const bunnyVideo = await getBunnyStreamVideo(lesson.videoId);

  if (!bunnyVideo || bunnyVideo.guid !== lesson.videoId) {
    throw createError("Bunny Stream returned an invalid video", 502);
  }

  const videoStatus = mapBunnyVideoStatus(bunnyVideo.status);

  const videoMetadata = {
    videoStatus,
    videoStatusCode: bunnyVideo.status ?? null,
    videoEncodeProgress: Number.isFinite(bunnyVideo.encodeProgress)
      ? bunnyVideo.encodeProgress
      : 0,
    videoAvailableResolutions: bunnyVideo.availableResolutions ?? null,
    videoDuration: Number.isFinite(bunnyVideo.length)
      ? bunnyVideo.length
      : null,
    videoWidth: Number.isFinite(bunnyVideo.width) ? bunnyVideo.width : null,
    videoHeight: Number.isFinite(bunnyVideo.height) ? bunnyVideo.height : null,
    videoThumbnailUrl: bunnyVideo.thumbnailUrl ?? null,
    videoStatusUpdatedAt: new Date().toISOString(),
  };

  await updateLesson(lessonId, videoMetadata);

  return {
    lessonId,
    videoId: lesson.videoId,
    title: lesson.title,
    ...videoMetadata,
  };
};


export const attachExistingLessonVideo = async (
  courseId,
  lessonId,
  videoId
) => {
  const lesson = await getValidatedLesson(
    courseId,
    lessonId
  );

  if (lesson.videoId) {
    throw createError(
      "This lesson already has a video. Remove the existing video association first.",
      409
    );
  }

  if (
    typeof videoId !== "string" ||
    !videoId.trim()
  ) {
    throw createError("A valid video ID is required", 400);
  }

  const normalizedVideoId = videoId.trim();

  const config = getBunnyStreamConfig();

  const bunnyVideo = await getBunnyStreamVideo(
    normalizedVideoId
  );

  if (
    !bunnyVideo ||
    bunnyVideo.guid !== normalizedVideoId ||
    Number(bunnyVideo.videoLibraryId) !==
      Number(config.libraryId)
  ) {
    throw createError(
      "Video does not belong to the configured Bunny Stream library",
      400
    );
  }

  await updateLesson(lessonId, {
    videoId: normalizedVideoId,
  });

  return syncLessonVideoStatus(courseId, lessonId);
};

