
import { apiRequest } from "../api";

export const getStudentCourses = async () => {
  const response = await apiRequest("/student/courses");

  return response.data || [];
};

export const getStudentCourse = async (courseId) => {
  const response = await apiRequest(
    `/student/courses/${encodeURIComponent(courseId)}`
  );

  return response.data;
};

export const getStudentLessons = async (courseId) => {
  const response = await apiRequest(
    `/student/courses/${encodeURIComponent(courseId)}/lessons`
  );

  return response.data || [];
};

export const getStudentLesson = async (courseId, lessonId) => {
  const response = await apiRequest(
    `/student/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`
  );

  return response.data;
};

export const getStudentLessonPlayback = async (courseId, lessonId) => {
  const response = await apiRequest(
    `/student/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/playback`,
    {
      method: "POST",
    }
  );

  return response.data;
};
