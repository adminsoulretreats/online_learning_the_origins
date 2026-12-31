
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../../config/firebase-admin.js";

const plansCollection = adminDb.collection("plans");
const coursesCollection = adminDb.collection("courses");
const accessCollection = adminDb.collection("planCourseAccess");

const BASIC_PLAN_ID = "basic_5";
const PREMIUM_PLAN_ID = "premium_10";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Get all plans.
export const getAllPlans = async () => {
  const snapshot = await plansCollection
    .orderBy("level", "asc")
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

// Get courses assigned to a plan.
export const getCoursesByPlan = async (planId) => {
  const snapshot = await accessCollection
    .where("planId", "==", planId)
    .get();

  const results = await Promise.all(
    snapshot.docs.map(async (accessDoc) => {
      const accessData = accessDoc.data();

      const courseSnapshot = await coursesCollection
        .doc(accessData.courseId)
        .get();

      return {
        id: accessDoc.id,
        ...accessData,
        course: courseSnapshot.exists
          ? {
              id: courseSnapshot.id,
              ...courseSnapshot.data(),
            }
          : null,
      };
    })
  );

  return results;
};

// Add a course to a plan.
export const addCourseToPlan = async (planId, courseId) => {
  const planRef = plansCollection.doc(planId);
  const courseRef = coursesCollection.doc(courseId);

  const accessRef = accessCollection.doc(
    `${planId}_${courseId}`
  );

  const isBasicPlan = planId === BASIC_PLAN_ID;

  const premiumPlanRef = plansCollection.doc(PREMIUM_PLAN_ID);

  const premiumAccessRef = accessCollection.doc(
    `${PREMIUM_PLAN_ID}_${courseId}`
  );

  return adminDb.runTransaction(async (transaction) => {
    // Read all documents before writing.
    const planSnapshot = await transaction.get(planRef);
    const courseSnapshot = await transaction.get(courseRef);

    if (!planSnapshot.exists) {
      throw createError("Plan not found", 404);
    }

    if (!courseSnapshot.exists) {
      throw createError("Course not found", 404);
    }

    const courseData = courseSnapshot.data();

    if (courseData.status === "archived") {
      throw createError(
        "Cannot assign an archived course to a plan",
        400
      );
    }

    let premiumPlanSnapshot = null;
    let premiumAccessSnapshot = null;

    if (isBasicPlan) {
      premiumPlanSnapshot = await transaction.get(
        premiumPlanRef
      );

      premiumAccessSnapshot = await transaction.get(
        premiumAccessRef
      );

      if (!premiumPlanSnapshot.exists) {
        throw createError(
          "Premium plan not found",
          404
        );
      }
    }

    const accessSnapshot = await transaction.get(accessRef);

    const now = FieldValue.serverTimestamp();

    transaction.set(
      accessRef,
      {
        planId,
        courseId,
        createdAt: accessSnapshot.exists
          ? accessSnapshot.data().createdAt
          : now,
        updatedAt: now,
      }
    );

    // Basic courses must also be available to Premium.
    if (isBasicPlan) {
      transaction.set(
        premiumAccessRef,
        {
          planId: PREMIUM_PLAN_ID,
          courseId,
          createdAt: premiumAccessSnapshot.exists
            ? premiumAccessSnapshot.data().createdAt
            : now,
          updatedAt: now,
        }
      );
    }

    return {
      planId,
      courseId,
      addedToPremium: isBasicPlan,
    };
  });
};

// Remove a course from a plan.
export const removeCourseFromPlan = async (
  planId,
  courseId
) => {
  const planRef = plansCollection.doc(planId);

  const accessRef = accessCollection.doc(
    `${planId}_${courseId}`
  );

  const basicAccessRef = accessCollection.doc(
    `${BASIC_PLAN_ID}_${courseId}`
  );

  return adminDb.runTransaction(async (transaction) => {
    const planSnapshot = await transaction.get(planRef);

    if (!planSnapshot.exists) {
      throw createError("Plan not found", 404);
    }

    if (planId === PREMIUM_PLAN_ID) {
      const basicAccessSnapshot = await transaction.get(
        basicAccessRef
      );

      if (basicAccessSnapshot.exists) {
        throw createError(
          "Cannot remove this course from Premium while it is assigned to Basic",
          409
        );
      }
    }

    const accessSnapshot = await transaction.get(accessRef);

    if (!accessSnapshot.exists) {
      return {
        planId,
        courseId,
        removed: false,
      };
    }

    transaction.delete(accessRef);

    return {
      planId,
      courseId,
      removed: true,
    };
  });
};
