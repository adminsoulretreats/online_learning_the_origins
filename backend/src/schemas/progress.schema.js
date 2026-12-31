
import { z } from "zod";

export const ProgressSchema = z.object({
  userId: z.string().min(1).max(128),

  courseId: z.string().min(1).max(128),

  lessonId: z.string().min(1).max(128),

  watchedSeconds: z.number().int().nonnegative(),

  lastPositionSeconds: z.number().int().nonnegative(),

  completionPercentage: z.number().min(0).max(100),

  isCompleted: z.boolean(),

  completedAt: z.unknown().nullable(),

  lastWatchedAt: z.unknown(),

  createdAt: z.unknown(),
  updatedAt: z.unknown(),
}).strict();

/**
 * Frontend gửi thông tin heartbeat.
 * Không được tự gửi watchedSeconds,
 * completionPercentage hoặc isCompleted.
 */
export const ProgressHeartbeatInputSchema = z.object({
  sessionId: z.string().min(1).max(200),

  lessonId: z.string().min(1).max(128),

  positionSeconds: z.number().int().nonnegative(),
}).strict();

/**
 * Dữ liệu nội bộ dùng để cập nhật tiến độ.
 */
export const UpdateProgressSchema = z.object({
  watchedSeconds: z.number().int().nonnegative().optional(),

  lastPositionSeconds: z.number().int().nonnegative().optional(),

  completionPercentage: z.number().min(0).max(100).optional(),

  isCompleted: z.boolean().optional(),

  completedAt: z.date().nullable().optional(),
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  { message: "At least one progress field is required" }
);
