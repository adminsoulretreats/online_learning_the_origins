import express from "express";

import {
  getAdminEntitlements,
  postAdminEntitlement,
  patchRevokeAdminEntitlement,
} from "./entitlement.admin.controller.js";

const router = express.Router();

router.get("/", getAdminEntitlements);

router.post("/", postAdminEntitlement);

router.patch(
  "/:entitlementId/revoke",
  patchRevokeAdminEntitlement
);

export default router;