import { z } from "zod";

import {
  getAdminEntitlements as getAdminEntitlementsService,
  grantAdminEntitlement as grantAdminEntitlementService,
  revokeAdminEntitlement as revokeAdminEntitlementService,
} from "./entitlement.service.js";

const handleError = (res, error) => {
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      success: false,
      message: "Invalid request data",
      errors: error.flatten(),
    });
  }

  const statusCode = error.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error"
        : error.message,
    ...(error.details ? { errors: error.details } : {}),
  });
};

export const getAdminEntitlements = async (req, res) => {
  try {
    const entitlements = await getAdminEntitlementsService(req.query);

    return res.status(200).json({
      success: true,
      data: entitlements,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const postAdminEntitlement = async (req, res) => {
  try {
    const result = await grantAdminEntitlementService(
      req.body,
      req.user.uid
    );

    return res.status(result.created ? 201 : 200).json({
      success: true,
      message: result.created
        ? "Entitlement granted successfully"
        : "Student already has active access to this course",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const patchRevokeAdminEntitlement = async (req, res) => {
  try {
    const { reason } = req.body;

    const result = await revokeAdminEntitlementService(
      req.params.entitlementId,
      reason,
      req.user.uid
    );

    return res.status(200).json({
      success: true,
      message: result.revoked
        ? "Entitlement revoked successfully"
        : "Entitlement has already been revoked",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};