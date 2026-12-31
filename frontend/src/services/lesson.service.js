
import { apiRequest } from "./api";

export const getLessons = async (courseId) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons`
  );

  if (Array.isArray(response.data)) {
    return response.data;
  }

  return response.data?.lessons || [];
};

export const getLessonById = async (courseId, lessonId) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons/${lessonId}`
  );

  return response.data?.lesson || response.data;
};

export const createLesson = async ({ courseId, lessonData }) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons`,
    {
      method: "POST",
      body: JSON.stringify(lessonData),
    }
  );

  return response.data;
};

export const updateLesson = async ({
  courseId,
  lessonId,
  lessonData,
}) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons/${lessonId}`,
    {
      method: "PATCH",
      body: JSON.stringify(lessonData),
    }
  );

  return response.data;
};

export const archiveLesson = async ({
  courseId,
  lessonId,
}) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons/${lessonId}`,
    {
      method: "DELETE",
    }
  );

  return response.data;
};


// Create a Bunny Stream video for a lesson.
export const createLessonVideo = async ({
  courseId,
  lessonId,
}) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons/${lessonId}/video`,
    {
      method: "POST",
    }
  );

  return response.data;
};

// Generate fresh TUS upload authorization for an existing video.
export const getLessonVideoUploadAuthorization = async ({
  courseId,
  lessonId,
}) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons/${lessonId}/video/upload-authorization`,
    {
      method: "POST",
    }
  );

  return response.data;
};


export const syncLessonVideoStatus = async ({
  courseId,
  lessonId,
}) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons/${lessonId}/video/status/sync`,
    {
      method: "POST",
    }
  );

  return response.data;
};


export const attachExistingLessonVideo = async ({
  courseId,
  lessonId,
  videoId,
}) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}/lessons/${lessonId}/video/attach`,
    {
      method: "POST",
      body: JSON.stringify({ videoId }),
    }
  );

  return response.data;
};


