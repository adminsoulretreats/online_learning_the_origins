
import { PlanIdSchema } from "../../schemas/plan.schema.js";

import {
  getAllPlans,
  getCoursesByPlan,
  addCourseToPlan,
  removeCourseFromPlan,
} from "./plan.repository.js";

const validatePlanId = (planId) => {
  const result = PlanIdSchema.safeParse(planId);

  if (!result.success) {
    const error = new Error("Invalid plan ID");
    error.statusCode = 400;
    throw error;
  }

  return result.data;
};

const validateCourseId = (courseId) => {
  if (
    typeof courseId !== "string" ||
    !courseId.trim() ||
    courseId.trim().length > 128
  ) {
    const error = new Error("Invalid course ID");
    error.statusCode = 400;
    throw error;
  }

  return courseId.trim();
};

export const getPlans = async () => {
  return getAllPlans();
};

export const getPlanCourses = async (planId) => {
  const validPlanId = validatePlanId(planId);

  return getCoursesByPlan(validPlanId);
};

export const assignCourseToPlan = async (
  planId,
  courseId
) => {
  const validPlanId = validatePlanId(planId);
  const validCourseId = validateCourseId(courseId);

  return addCourseToPlan(
    validPlanId,
    validCourseId
  );
};

export const unassignCourseFromPlan = async (
  planId,
  courseId
) => {
  const validPlanId = validatePlanId(planId);
  const validCourseId = validateCourseId(courseId);

  return removeCourseFromPlan(
    validPlanId,
    validCourseId
  );
};
