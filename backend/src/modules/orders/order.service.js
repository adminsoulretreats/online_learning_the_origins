
import { CreateOrderInputSchema } from "../../schemas/order.schema.js";

import {
  createOrder as createOrderRepository,
  getOrdersByUser,
  getOrderById,
} from "./order.repository.js";

const validateOrderId = (orderId) => {
  if (
    typeof orderId !== "string" ||
    !orderId.trim() ||
    orderId.trim().length > 128
  ) {
    const error = new Error("Invalid order ID");
    error.statusCode = 400;
    throw error;
  }

  return orderId.trim();
};

export const createUserOrder = async (userId, input) => {
  const validation = CreateOrderInputSchema.safeParse(input);

  if (!validation.success) {
    const error = new Error("Invalid order information");
    error.statusCode = 400;
    error.details = validation.error.flatten();
    throw error;
  }

  return createOrderRepository({
    userId,
    ...validation.data,
  });
};

export const getUserOrders = async (userId) => {
  return getOrdersByUser(userId);
};

export const getUserOrderById = async (userId, orderId) => {
  const validOrderId = validateOrderId(orderId);

  const order = await getOrderById(validOrderId);

  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  if (order.userId !== userId) {
    const error = new Error("You do not have permission to access this order");
    error.statusCode = 403;
    throw error;
  }

  return order;
};
