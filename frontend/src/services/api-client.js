import { auth } from "../firebase/firebase";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "/api";

export const apiRequest = async (endpoint, options = {}) => {
  const currentUser = auth.currentUser;

  const token = currentUser
    ? await currentUser.getIdToken()
    : null;

  const headers = {
    Accept: "application/json",
    ...options.headers,
  };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers,
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || "An unexpected error occurred"
    );
  }

  return data;
};