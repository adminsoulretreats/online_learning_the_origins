
import {
  createUserOrder,
  getUserOrders,
  getUserOrderById,
} from "./order.service.js";

const handleControllerError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : fallbackMessage,
    ...(error.code && { code: error.code }),
    ...(error.details && { details: error.details }),
  });
};

/**
 * POST /api/orders
 * Create an order for the authenticated user.
 */
export const createOrder = async (req, res) => {
  try {
    const result = await createUserOrder(
      req.user.uid,
      req.body
    );

    return res.status(result.reused ? 200 : 201).json({
      success: true,
      message: result.reused
        ? "Existing order returned successfully"
        : "Order created successfully",
      data: {
        order: result.order,
        reused: result.reused,
      },
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to create order"
    );
  }
};

/**
 * GET /api/orders
 * Get orders belonging to the authenticated user.
 */
export const getMyOrders = async (req, res) => {
  try {
    const orders = await getUserOrders(req.user.uid);

    return res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      data: {
        orders,
        total: orders.length,
      },
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to retrieve orders"
    );
  }
};

/**
 * GET /api/orders/:orderId
 * Get one order belonging to the authenticated user.
 */
export const getMyOrderById = async (req, res) => {
  try {
    const order = await getUserOrderById(
      req.user.uid,
      req.params.orderId
    );

    return res.status(200).json({
      success: true,
      message: "Order retrieved successfully",
      data: {
        order,
      },
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to retrieve order"
    );
  }
};
