
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../../config/firebase-admin.js";

import {
  getActiveEntitlementsInTransaction,
  createEntitlementsInTransaction,
} from "../entitlements/entitlement.repository.js";

const ordersCollection = adminDb.collection("orders");
const plansCollection = adminDb.collection("plans");
const planCourseAccessCollection = adminDb.collection("planCourseAccess");
const orderEventsCollection = adminDb.collection("orderEvents");

const createError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;

  if (code) {
    error.code = code;
  }

  return error;
};

export const getAdminOrders = async ({ status, limit = 50 }) => {
  let query = ordersCollection.orderBy("createdAt", "desc");

  if (status) {
    query = ordersCollection
      .where("status", "==", status)
      .orderBy("createdAt", "desc");
  }

  const snapshot = await query.limit(limit).get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const getAdminOrderById = async (orderId) => {
  const snapshot = await ordersCollection.doc(orderId).get();

  if (!snapshot.exists) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
};

/**
 * Confirm an order and grant course entitlements atomically.
 *
 * All Firestore transaction reads must complete before writes begin.
 */
export const confirmOrder = async ({ orderId, adminId }) => {
  const orderRef = ordersCollection.doc(orderId);

  return adminDb.runTransaction(async (transaction) => {
    // 1. Read and validate order.
    const orderSnapshot = await transaction.get(orderRef);

    if (!orderSnapshot.exists) {
      throw createError("Order not found", 404, "ORDER_NOT_FOUND");
    }

    const order = orderSnapshot.data();

    if (order.status !== "pending_confirmation") {
      throw createError(
        "Only pending orders can be confirmed",
        409,
        "ORDER_NOT_PENDING"
      );
    }

    // 2. Read and validate target plan.
    const planRef = plansCollection.doc(order.targetPlanId);
    const planSnapshot = await transaction.get(planRef);

    if (!planSnapshot.exists) {
      throw createError("Target plan not found", 404, "PLAN_NOT_FOUND");
    }

    const plan = planSnapshot.data();

    if (plan.status !== "active") {
      throw createError(
        "The target plan is no longer active",
        409,
        "PLAN_NOT_ACTIVE"
      );
    }

    // 3. Get all courses assigned to the plan.
    const accessQuery = planCourseAccessCollection.where(
      "planId",
      "==",
      order.targetPlanId
    );

    const accessSnapshot = await transaction.get(accessQuery);

    const courseIds = [
      ...new Set(
        accessSnapshot.docs
          .map((doc) => doc.data().courseId)
          .filter(Boolean)
      ),
    ];

    if (courseIds.length === 0) {
      throw createError(
        "No courses are assigned to this plan",
        409,
        "PLAN_HAS_NO_COURSES"
      );
    }

    // 4. Read existing entitlements through Entitlement Repository.
    const existingEntitlements =
      await getActiveEntitlementsInTransaction({
        transaction,
        userId: order.userId,
        courseIds,
      });

    const alreadyEntitledCourseIds = new Set(
      existingEntitlements.map((entitlement) => entitlement.courseId)
    );

    // 5. Determine courses that still need entitlements.
    const coursesToGrant = courseIds.filter(
      (courseId) => !alreadyEntitledCourseIds.has(courseId)
    );

    // All transaction reads are complete from this point.
    // 6. Update order status.
    const now = FieldValue.serverTimestamp();

    transaction.update(orderRef, {
      status: "paid",
      confirmationMethod: "manual",
      confirmedBy: adminId,
      confirmedAt: now,
      paidAt: now,
      updatedAt: now,
    });

    // 7. Create missing entitlements through Entitlement Repository.
    const createdEntitlements =
      await createEntitlementsInTransaction({
        transaction,
        entitlements: coursesToGrant.map((courseId) => ({
          userId: order.userId,
          courseId,
          source: "plan_purchase",
          sourceId: orderId,
          expiresAt: null,
        })),
      });

    // 8. Record payment confirmation event.
    const confirmationEventRef = orderEventsCollection.doc();

    transaction.create(confirmationEventRef, {
      orderId,
      actorType: "admin",
      actorId: adminId,
      eventType: "payment_confirmed",
      metadata: {
        amount: order.amount,
        currency: order.currency,
        targetPlanId: order.targetPlanId,
        confirmationMethod: "manual",
      },
      createdAt: now,
    });

    // 9. Record entitlement event if new entitlements were created.
    const grantedCourseIds = createdEntitlements.map(
      (entitlement) => entitlement.courseId
    );

    if (grantedCourseIds.length > 0) {
      const entitlementEventRef = orderEventsCollection.doc();

      transaction.create(entitlementEventRef, {
        orderId,
        actorType: "system",
        actorId: null,
        eventType: "entitlement_granted",
        metadata: {
          userId: order.userId,
          courseIds: grantedCourseIds,
          source: "plan_purchase",
        },
        createdAt: now,
      });
    }

    return {
      id: orderId,
      status: "paid",
      grantedCourseIds,
      alreadyEntitledCourseIds: [...alreadyEntitledCourseIds],
    };
  });
};

export const rejectOrder = async ({
  orderId,
  adminId,
  rejectionReason,
}) => {
  const orderRef = ordersCollection.doc(orderId);

  return adminDb.runTransaction(async (transaction) => {
    const orderSnapshot = await transaction.get(orderRef);

    if (!orderSnapshot.exists) {
      throw createError("Order not found", 404, "ORDER_NOT_FOUND");
    }

    const order = orderSnapshot.data();

    if (order.status !== "pending_confirmation") {
      throw createError(
        "Only pending orders can be rejected",
        409,
        "ORDER_NOT_PENDING"
      );
    }

    const now = FieldValue.serverTimestamp();

    transaction.update(orderRef, {
      status: "rejected",
      rejectionReason,
      updatedAt: now,
    });

    const eventRef = orderEventsCollection.doc();

    transaction.create(eventRef, {
      orderId,
      actorType: "admin",
      actorId: adminId,
      eventType: "order_rejected",
      metadata: {
        rejectionReason,
      },
      createdAt: now,
    });

    return {
      id: orderId,
      status: "rejected",
      rejectionReason,
    };
  });
};

export const getAdminOrderEvents = async ({
  orderId,
  limit = 100,
}) => {
  const snapshot = await orderEventsCollection
    .where("orderId", "==", orderId)
    .orderBy("createdAt", "asc")
    .limit(limit)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      id: doc.id,
      ...data,
      createdAt: data.createdAt?.toDate?.().toISOString() ?? null,
    };
  });
};
