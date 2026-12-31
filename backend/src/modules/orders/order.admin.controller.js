
import {
  getAdminOrders as getAdminOrdersService,
  getAdminOrderById as getAdminOrderByIdService,
  getAdminOrderEvents as getAdminOrderEventsService,
  confirmAdminOrder,
  rejectAdminOrder,
} from "./order.admin.service.js";

const handleControllerError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : fallbackMessage,
    ...(error.code && { code: error.code }),
    ...(error.details && { details: error.details }),
  });
};

export const getOrders = async (req, res) => {
  try {
    const orders = await getAdminOrdersService({
      status: req.query.status,
    });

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

export const getOrder = async (req, res) => {
  try {
    const order = await getAdminOrderByIdService(
      req.params.orderId
    );

    return res.status(200).json({
      success: true,
      message: "Order retrieved successfully",
      data: { order },
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to retrieve order"
    );
  }
};

export const confirmOrder = async (req, res) => {
  try {
    const result = await confirmAdminOrder(
      req.params.orderId,
      req.user.uid
    );

    return res.status(200).json({
      success: true,
      message: "Order confirmed and entitlements processed successfully",
      data: { result },
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to confirm order"
    );
  }
};

export const rejectOrder = async (req, res) => {
  try {
    const result = await rejectAdminOrder(
      req.params.orderId,
      req.user.uid,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Order rejected successfully",
      data: { result },
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to reject order"
    );
  }
};

export const getOrderEvents = async (req, res) => {
  try {
    const events = await getAdminOrderEventsService(
      req.params.orderId
    );

    return res.status(200).json({
      success: true,
      message: "Order events retrieved successfully",
      data: {
        events,
        total: events.length,
      },
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Unable to retrieve order events"
    );
  }
};