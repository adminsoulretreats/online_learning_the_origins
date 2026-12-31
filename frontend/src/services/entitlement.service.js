
import { apiRequest } from "./api";

export const getAdminEntitlements = async (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();

  const response = await apiRequest(
    `/admin/entitlements${query ? `?${query}` : ""}`
  );

  return response.data;
};

export const grantAdminEntitlement = async (payload) => {
  const response = await apiRequest("/admin/entitlements", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return response.data;
};

export const revokeAdminEntitlement = async (
  entitlementId,
  reason
) => {
  const response = await apiRequest(
    `/admin/entitlements/${entitlementId}/revoke`,
    {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    }
  );

  return response.data;
};
