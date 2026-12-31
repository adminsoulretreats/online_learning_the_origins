import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../../config/firebase-admin.js";

const ordersCollection = adminDb.collection("orders");
const plansCollection = adminDb.collection("plans");

const createError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
};

const getTimestampValue = (value) => {
  if (!value) return 0;

  if (typeof value.toMillis === "function") {
    return value.toMillis();
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  return 0;
};

const getLatestPaidOrder = (orders) => {
  const paidOrders = orders.filter((order) => order.status === "paid");

  paidOrders.sort(
    (a, b) => getTimestampValue(b.paidAt) - getTimestampValue(a.paidAt),
  );

  return paidOrders[0] || null;
};

export const createOrder = async ({
  userId,
  orderType,
  targetPlanId,
  idempotencyKey,
}) => {
  const targetPlanRef = plansCollection.doc(targetPlanId);

  const userOrdersQuery = ordersCollection.where("userId", "==", userId);

  const orderRef = ordersCollection.doc();

  return adminDb.runTransaction(async (transaction) => {
    // Read all required documents before writing.
    const [targetPlanSnapshot, userOrdersSnapshot] = await Promise.all([
      transaction.get(targetPlanRef),
      transaction.get(userOrdersQuery),
    ]);

    if (!targetPlanSnapshot.exists) {
      throw createError("Target plan not found", 404);
    }

    const targetPlan = targetPlanSnapshot.data();

    if (targetPlan.status !== "active") {
      throw createError("This plan is currently unavailable", 400);
    }

    const existingOrders = userOrdersSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    // Idempotency check.
    const existingIdempotentOrder = existingOrders.find(
      (order) => order.idempotencyKey === idempotencyKey,
    );

    if (existingIdempotentOrder) {
      const isSameRequest =
        existingIdempotentOrder.orderType === orderType &&
        existingIdempotentOrder.targetPlanId === targetPlanId;

      if (!isSameRequest) {
        throw createError(
          "Idempotency key has already been used for another request",
          409,
          "IDEMPOTENCY_KEY_CONFLICT",
        );
      }

      return {
        id: existingIdempotentOrder.id,
        order: existingIdempotentOrder,
        reused: true,
      };
    }

    // Prevent multiple unprocessed orders for one user.
    const pendingOrder = existingOrders.find(
      (order) => order.status === "pending_confirmation",
    );

    if (pendingOrder) {
      throw createError(
        "You already have an order waiting for confirmation",
        409,
        "PENDING_ORDER_EXISTS",
      );
    }

    const latestPaidOrder = getLatestPaidOrder(existingOrders);

    let previousPlanId = null;
    let amount = targetPlan.price;

    if (orderType === "purchase") {
      if (latestPaidOrder) {
        throw createError(
          "You already own a plan. Please use the upgrade option.",
          409,
          "PLAN_ALREADY_OWNED",
        );
      }
    }

    if (orderType === "upgrade") {
      if (!latestPaidOrder) {
        throw createError(
          "You need to purchase a plan before upgrading",
          400,
          "NO_EXISTING_PLAN",
        );
      }

      previousPlanId = latestPaidOrder.targetPlanId;

      if (previousPlanId !== "basic_5" || targetPlanId !== "premium_10") {
        throw createError(
          "Only Basic to Premium upgrade is supported",
          400,
          "INVALID_UPGRADE",
        );
      }

      const previousPrice = latestPaidOrder.planSnapshot.price;

      amount = targetPlan.price - previousPrice;

      if (amount <= 0) {
        throw createError(
          "Invalid upgrade amount",
          400,
          "INVALID_UPGRADE_AMOUNT",
        );
      }
    }

    const now = FieldValue.serverTimestamp();

    const orderData = {
      userId,

      orderType,

      previousPlanId,
      targetPlanId,

      planSnapshot: {
        name: targetPlan.name,
        level: targetPlan.level,
        price: targetPlan.price,
        currency: targetPlan.currency,
      },

      amount,
      currency: targetPlan.currency,

      status: "pending_confirmation",

      paymentProvider: "manual",
      paymentReference: null,

      idempotencyKey,

      paymentMetadata: {},

      confirmationMethod: null,
      confirmedBy: null,
      confirmedAt: null,

      rejectionReason: null,

      paidAt: null,

      createdAt: now,
      updatedAt: now,
    };

    transaction.create(orderRef, orderData);

    const eventRef = adminDb.collection("orderEvents").doc();

    transaction.create(eventRef, {
      orderId: orderRef.id,
      actorType: "user",
      actorId: userId,
      eventType: "order_created",
      metadata: {
        orderType,
        targetPlanId,
        amount,
        currency: targetPlan.currency,
        paymentProvider: "manual",
      },
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      id: orderRef.id,
      order: {
        ...orderData,
        createdAt: null,
        updatedAt: null,
      },
      reused: false,
    };
  });
};

export const getOrdersByUser = async (userId) => {
  const snapshot = await ordersCollection.where("userId", "==", userId).get();

  const orders = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  orders.sort(
    (a, b) => getTimestampValue(b.createdAt) - getTimestampValue(a.createdAt),
  );

  return orders;
};

export const getOrderById = async (orderId) => {
  const snapshot = await ordersCollection.doc(orderId).get();

  if (!snapshot.exists) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
};
