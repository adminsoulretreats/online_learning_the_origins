import { adminDb } from "../../config/firebase-admin.js";

const countDocuments = async (collectionName, filters = []) => {
  let query = adminDb.collection(collectionName);

  for (const filter of filters) {
    query = query.where(filter.field, filter.operator, filter.value);
  }

  const snapshot = await query.count().get();

  return snapshot.data().count;
};

const getRecentCourses = async () => {
  const snapshot = await adminDb
    .collection("courses")
    .orderBy("createdAt", "desc")
    .limit(5)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      id: doc.id,
      title: data.title,
      slug: data.slug,
      status: data.status,
      createdAt: data.createdAt?.toDate?.().toISOString() ?? null,
    };
  });
};

const getRecentOrders = async () => {
  const snapshot = await adminDb
    .collection("orders")
    .orderBy("createdAt", "desc")
    .limit(5)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      id: doc.id,
      userId: data.userId,
      orderType: data.orderType,
      targetPlanId: data.targetPlanId,
      amount: data.amount,
      currency: data.currency,
      status: data.status,
      createdAt: data.createdAt?.toDate?.().toISOString() ?? null,
    };
  });
};

export const getDashboardStatistics = async () => {
  const [
    totalUsers,
    activeUsers,

    totalCourses,
    draftCourses,
    publishedCourses,
    archivedCourses,

    totalLessons,
    draftLessons,
    publishedLessons,
    archivedLessons,

    totalOrders,
    pendingOrders,
    paidOrders,
    rejectedOrders,
    cancelledOrders,
    refundedOrders,

    activeEntitlements,

    recentCourses,
    recentOrders,
  ] = await Promise.all([
    countDocuments("users"),
    countDocuments("users", [
      { field: "accountStatus", operator: "==", value: "active" },
    ]),

    countDocuments("courses"),
    countDocuments("courses", [
      { field: "status", operator: "==", value: "draft" },
    ]),
    countDocuments("courses", [
      { field: "status", operator: "==", value: "published" },
    ]),
    countDocuments("courses", [
      { field: "status", operator: "==", value: "archived" },
    ]),

    countDocuments("lessons"),
    countDocuments("lessons", [
      { field: "status", operator: "==", value: "draft" },
    ]),
    countDocuments("lessons", [
      { field: "status", operator: "==", value: "published" },
    ]),
    countDocuments("lessons", [
      { field: "status", operator: "==", value: "archived" },
    ]),

    countDocuments("orders"),
    countDocuments("orders", [
      {
        field: "status",
        operator: "==",
        value: "pending_confirmation",
      },
    ]),
    countDocuments("orders", [
      { field: "status", operator: "==", value: "paid" },
    ]),
    countDocuments("orders", [
      { field: "status", operator: "==", value: "rejected" },
    ]),
    countDocuments("orders", [
      { field: "status", operator: "==", value: "cancelled" },
    ]),
    countDocuments("orders", [
      { field: "status", operator: "==", value: "refunded" },
    ]),

    countDocuments("entitlements", [
      { field: "status", operator: "==", value: "active" },
    ]),

    getRecentCourses(),
    getRecentOrders(),
  ]);

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
    },

    courses: {
      total: totalCourses,
      draft: draftCourses,
      published: publishedCourses,
      archived: archivedCourses,
    },

    lessons: {
      total: totalLessons,
      draft: draftLessons,
      published: publishedLessons,
      archived: archivedLessons,
    },

    orders: {
      total: totalOrders,
      pending: pendingOrders,
      paid: paidOrders,
      rejected: rejectedOrders,
      cancelled: cancelledOrders,
      refunded: refundedOrders,
    },

    entitlements: {
      active: activeEntitlements,
    },

    recentCourses,
    recentOrders,
  };
};
