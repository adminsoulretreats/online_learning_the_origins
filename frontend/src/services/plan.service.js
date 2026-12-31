
import { apiRequest } from "./api";

// Get all plans.
export const getPlans = async () => {
  const response = await apiRequest("/admin/plans");

  return response.data?.plans || [];
};

// Get courses assigned to a plan.
export const getPlanCourses = async (planId) => {
  const response = await apiRequest(
    `/admin/plans/${planId}/courses`
  );

  return response.data?.courses || [];
};

// Assign a course to a plan.
export const assignCourseToPlan = async ({
  planId,
  courseId,
}) => {
  const response = await apiRequest(
    `/admin/plans/${planId}/courses`,
    {
      method: "POST",
      body: JSON.stringify({ courseId }),
    }
  );

  return response.data;
};

// Remove a course from a plan.
export const unassignCourseFromPlan = async ({
  planId,
  courseId,
}) => {
  const response = await apiRequest(
    `/admin/plans/${planId}/courses/${courseId}`,
    {
      method: "DELETE",
    }
  );

  return response.data;
};
