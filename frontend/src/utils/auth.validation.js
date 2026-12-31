import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address").trim(),

  password: z
    .string()
    .min(1, "Password is required"),
});

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(60, "Name is too long"),

  email: z.email("Please enter a valid email address").trim(),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters"),

  confirmPassword: z
    .string()
    .min(1, "Please confirm your password"),
}).refine(
  (data) => data.password === data.confirmPassword,
  {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  }
);