
import {
  getPlans,
  getPlanCourses,
  assignCourseToPlan,
  unassignCourseFromPlan,
} from "./plan.service.js";

export const getPlansController = async (req, res) => {
  try {
    const plans = await getPlans();

    return res.status(200).json({
      success: true,
      message: "Plans retrieved successfully",
      data: {
        plans,
      },
    });
  } catch (error) {
    console.error("Get plans error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve plans",
    });
  }
};

export const getPlanCoursesController = async (
  req,
  res
) => {
  try {
    const courses = await getPlanCourses(
      req.params.planId
    );

    return res.status(200).json({
      success: true,
      message: "Plan courses retrieved successfully",
      data: {
        planId: req.params.planId,
        courses,
      },
    });
  } catch (error) {
    console.error("Get plan courses error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to retrieve plan courses",
    });
  }
};

export const assignCourseController = async (
  req,
  res
) => {
  try {
    const result = await assignCourseToPlan(
      req.params.planId,
      req.body?.courseId
    );

    return res.status(200).json({
      success: true,
      message: "Course assigned to plan successfully",
      data: result,
    });
  } catch (error) {
    console.error("Assign course error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to assign course",
    });
  }
};

export const unassignCourseController = async (
  req,
  res
) => {
  try {
    const result = await unassignCourseFromPlan(
      req.params.planId,
      req.params.courseId
    );

    return res.status(200).json({
      success: true,
      message: result.removed
        ? "Course removed from plan successfully"
        : "Course was not assigned to this plan",
      data: result,
    });
  } catch (error) {
    console.error("Remove course error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to remove course",
    });
  }
};
