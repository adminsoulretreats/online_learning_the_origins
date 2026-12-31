
import { z } from "zod";
import { PlanIdSchema } from "./plan.schema.js";

export const OrderTypeSchema = z.enum([
  "purchase",
  "upgrade",
]);

export const OrderStatusSchema = z.enum([
  "pending_confirmation",
  "paid",
  "rejected",
  "cancelled",
  "refunded",
]);

export const PaymentProviderSchema = z.enum([
  "manual",
  "paypal",
  "vnpay",
  "payos",
]);

export const ConfirmationMethodSchema = z.enum([
  "manual",
  "automatic",
]);

export const CurrencySchema = z.string().regex(/^[A-Z]{3}$/);

export const OrderPlanSnapshotSchema = z.object({
  name: z.string().trim().min(1).max(100),
  level: z.number().int().positive(),
  price: z.number().int().nonnegative(),
  currency: CurrencySchema,
}).strict();

export const OrderSchema = z.object({
  userId: z.string().min(1).max(128),

  orderType: OrderTypeSchema,

  previousPlanId: PlanIdSchema.nullable(),
  targetPlanId: PlanIdSchema,

  // Snapshot gói tại thời điểm đặt hàng.
  planSnapshot: OrderPlanSnapshotSchema,

  // Số tiền Backend tính toán.
  amount: z.number().int().nonnegative(),
  currency: CurrencySchema,

  status: OrderStatusSchema,

  // Giai đoạn hiện tại luôn là manual.
  // Sau này có thể là paypal, vnpay hoặc payos.
  paymentProvider: PaymentProviderSchema,

  paymentReference: z.string().max(500).nullable(),

  // Chống tạo trùng Order khi Client gửi lại request.
  idempotencyKey: z.string().min(1).max(200),

  paymentMetadata: z.record(z.string(), z.unknown()).default({}),

  // Thông tin xác nhận thanh toán.
  confirmationMethod: ConfirmationMethodSchema.nullable(),
  confirmedBy: z.string().max(128).nullable(),
  confirmedAt: z.unknown().nullable(),

  // Thông tin từ chối đơn hàng.
  rejectionReason: z.string().max(1000).nullable(),

  paidAt: z.unknown().nullable(),

  createdAt: z.unknown(),
  updatedAt: z.unknown(),
}).strict();

/**
 * Request tạo Order từ Frontend.
 *
 * Client chỉ được gửi:
 * - orderType
 * - targetPlanId
 * - idempotencyKey
 *
 * Backend tự xác định:
 * - userId
 * - previousPlanId
 * - amount
 * - currency
 * - status
 * - paymentProvider
 * - planSnapshot
 */
export const CreateOrderInputSchema = z.object({
  orderType: OrderTypeSchema,
  targetPlanId: PlanIdSchema,
  idempotencyKey: z.string().trim().min(1).max(200),
}).strict();
