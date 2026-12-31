import { z } from "zod";

import { OrderStatusSchema } from "../../schemas/order.schema.js";

import {
  getAdminOrders as getAdminOrdersRepository,
  getAdminOrderById as getAdminOrderByIdRepository,
  getAdminOrderEvents as getAdminOrderEventsRepository,
  confirmOrder as confirmOrderRepository,
  rejectOrder as rejectOrderRepository,
} from "./order.admin.repository.js";

const OrderIdSchema = z.string().trim().min(1).max(128);

const RejectOrderInputSchema = z
  .object({
    rejectionReason: z.string().trim().min(1).max(1000),
  })
  .strict();

const validateOrderId = (orderId) => {
  const result = OrderIdSchema.safeParse(orderId);

  if (!result.success) {
    const error = new Error("Invalid order ID");
    error.statusCode = 400;
    throw error;
  }

  return result.data;
};

export const getAdminOrders = async (input = {}) => {
  const status = input.status || undefined;

  if (status) {
    const validation = OrderStatusSchema.safeParse(status);

    if (!validation.success) {
      const error = new Error("Invalid order status");
      error.statusCode = 400;
      throw error;
    }
  }

  return getAdminOrdersRepository({
    status,
    limit: 50,
  });
};

export const getAdminOrderById = async (orderId) => {
  const validOrderId = validateOrderId(orderId);

  const order = await getAdminOrderByIdRepository(validOrderId);

  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  return order;
};

export const confirmAdminOrder = async (orderId, adminId) => {
  const validOrderId = validateOrderId(orderId);

  return confirmOrderRepository({
    orderId: validOrderId,
    adminId,
  });
};

export const rejectAdminOrder = async (orderId, adminId, input) => {
  const validOrderId = validateOrderId(orderId);

  const validation = RejectOrderInputSchema.safeParse(input);

  if (!validation.success) {
    const error = new Error("Invalid rejection information");
    error.statusCode = 400;
    error.details = validation.error.flatten();
    throw error;
  }

  return rejectOrderRepository({
    orderId: validOrderId,
    adminId,
    ...validation.data,
  });
};

export const getAdminOrderEvents = async (orderId) => {
  const validOrderId = validateOrderId(orderId);

  // Ensure the order exists before retrieving its history.
  const order = await getAdminOrderByIdRepository(validOrderId);

  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  return getAdminOrderEventsRepository({
    orderId: validOrderId,
    limit: 100,
  });
};