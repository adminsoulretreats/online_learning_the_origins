
import { apiRequest } from "./api";

export const getCourses = async () => {
  const response = await apiRequest("/admin/courses");
  return response.data;
};

export const getCourseById = async (courseId) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}`
  );

  return response.data;
};

export const createCourse = async (courseData) => {
  const response = await apiRequest("/admin/courses", {
    method: "POST",
    body: JSON.stringify(courseData),
  });

  return response.data;
};

export const updateCourse = async (courseId, courseData) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}`,
    {
      method: "PATCH",
      body: JSON.stringify(courseData),
    }
  );

  return response.data;
};

export const archiveCourse = async (courseId) => {
  const response = await apiRequest(
    `/admin/courses/${courseId}`,
    {
      method: "DELETE",
    }
  );

  return response.data;
};
