
import {
  UserProfileSchema,
  UpdateUserProfileSchema,
} from "../src/schemas/user.schema.js";

import {
  PlanSchema,
  CreatePlanSchema,
  UpdatePlanSchema,
} from "../src/schemas/plan.schema.js";

import {
  CourseSchema,
  CreateCourseSchema,
  UpdateCourseSchema,
} from "../src/schemas/course.schema.js";

import {
  LessonSchema,
  CreateLessonSchema,
  UpdateLessonSchema,
} from "../src/schemas/lesson.schema.js";

import {
  PlanCourseAccessSchema,
  CreatePlanCourseAccessSchema,
} from "../src/schemas/plan-course-access.schema.js";

import {
  OrderSchema,
  CreateOrderInputSchema,
} from "../src/schemas/order.schema.js";

import {
  EntitlementSchema,
  CreateEntitlementSchema,
  RevokeEntitlementSchema,
} from "../src/schemas/entitlement.schema.js";

import {
  ProgressSchema,
  ProgressHeartbeatInputSchema,
  UpdateProgressSchema,
} from "../src/schemas/progress.schema.js";

let passed = 0;
let failed = 0;

const test = (name, callback) => {
  try {
    callback();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(error.message);
  }
};

const expectValid = (schema, data) => {
  const result = schema.safeParse(data);

  if (!result.success) {
    throw new Error(JSON.stringify(result.error.flatten(), null, 2));
  }
};

const expectInvalid = (schema, data) => {
  const result = schema.safeParse(data);

  if (result.success) {
    throw new Error("Expected validation to fail, but it passed.");
  }
};

// 1. USERS

const validUser = {
  uid: "user_001",
  email: "student@example.com",
  displayName: "Nguyen Van A",
  photoURL: null,
  role: "student",
  accountStatus: "active",
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("UserProfileSchema accepts valid user", () => {
  expectValid(UserProfileSchema, validUser);
});

test("UpdateUserProfileSchema accepts valid profile update", () => {
  expectValid(UpdateUserProfileSchema, {
    displayName: "New Name",
  });
});

test("UpdateUserProfileSchema rejects role modification", () => {
  expectInvalid(UpdateUserProfileSchema, {
    role: "admin",
  });
});

// 2. PLANS

const validPlan = {
  name: "Basic",
  description: "Basic learning access",
  price: 500,
  currency: "USD",
  level: 1,
  status: "active",
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("PlanSchema accepts valid plan", () => {
  expectValid(PlanSchema, validPlan);
});

test("CreatePlanSchema accepts valid plan input", () => {
  expectValid(CreatePlanSchema, {
    name: "Basic",
    price: 500,
    currency: "USD",
    level: 1,
  });
});

test("CreatePlanSchema rejects decimal price", () => {
  expectInvalid(CreatePlanSchema, {
    name: "Basic",
    price: 5.5,
    currency: "USD",
    level: 1,
  });
});

// 3. COURSES

const validCourse = {
  title: "Personal Development",
  slug: "personal-development",
  description: "Personal growth course",
  thumbnail: null,
  status: "published",
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("CourseSchema accepts valid course", () => {
  expectValid(CourseSchema, validCourse);
});

test("CreateCourseSchema accepts valid course input", () => {
  expectValid(CreateCourseSchema, {
    title: "Personal Development",
    slug: "personal-development",
  });
});

test("CreateCourseSchema rejects invalid slug", () => {
  expectInvalid(CreateCourseSchema, {
    title: "Personal Development",
    slug: "Personal Development",
  });
});

// 4. LESSONS

const validLesson = {
  courseId: "course_001",
  title: "Introduction",
  description: "Introduction lesson",
  order: 1,
  duration: 600,
  videoId: "BUNNY_VIDEO_ID",
  status: "published",
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("LessonSchema accepts valid lesson", () => {
  expectValid(LessonSchema, validLesson);
});

test("CreateLessonSchema accepts valid lesson input", () => {
  expectValid(CreateLessonSchema, {
    courseId: "course_001",
    title: "Introduction",
    order: 1,
  });
});

test("UpdateLessonSchema rejects courseId modification", () => {
  expectInvalid(UpdateLessonSchema, {
    courseId: "course_002",
  });
});

// 5. PLAN COURSE ACCESS

const validAccess = {
  planId: "basic_5",
  courseId: "course_001",
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("PlanCourseAccessSchema accepts valid access", () => {
  expectValid(PlanCourseAccessSchema, validAccess);
});

test("CreatePlanCourseAccessSchema accepts valid input", () => {
  expectValid(CreatePlanCourseAccessSchema, {
    planId: "premium_10",
    courseId: "course_001",
  });
});

test("CreatePlanCourseAccessSchema rejects unknown plan", () => {
  expectInvalid(CreatePlanCourseAccessSchema, {
    planId: "gold_20",
    courseId: "course_001",
  });
});

// 6. ORDERS

const validOrder = {
  userId: "user_001",
  orderType: "purchase",
  previousPlanId: null,
  targetPlanId: "basic_5",

  planSnapshot: {
    name: "Basic",
    level: 1,
    price: 500,
    currency: "USD",
  },

  amount: 500,
  currency: "USD",
  status: "pending",
  paymentProvider: "paypal",
  paymentReference: null,
  idempotencyKey: "order_key_001",
  paymentMetadata: {},
  paidAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("OrderSchema accepts valid order", () => {
  expectValid(OrderSchema, validOrder);
});

test("CreateOrderInputSchema accepts valid purchase", () => {
  expectValid(CreateOrderInputSchema, {
    orderType: "purchase",
    targetPlanId: "basic_5",
    paymentProvider: "paypal",
  });
});

test("CreateOrderInputSchema rejects client amount", () => {
  expectInvalid(CreateOrderInputSchema, {
    orderType: "purchase",
    targetPlanId: "basic_5",
    paymentProvider: "paypal",
    amount: 500,
  });
});

// 7. ENTITLEMENTS

const validEntitlement = {
  userId: "user_001",
  courseId: "course_001",
  source: "plan_purchase",
  sourceId: "order_001",
  status: "active",
  grantedAt: new Date(),
  expiresAt: null,
  revokedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("EntitlementSchema accepts valid entitlement", () => {
  expectValid(EntitlementSchema, validEntitlement);
});

test("CreateEntitlementSchema accepts valid input", () => {
  expectValid(CreateEntitlementSchema, {
    userId: "user_001",
    courseId: "course_001",
    source: "admin_grant",
    sourceId: "admin_action_001",
  });
});

test("RevokeEntitlementSchema accepts valid input", () => {
  expectValid(RevokeEntitlementSchema, {
    entitlementId: "entitlement_001",
    reason: "Administrative action",
  });
});

// 8. PROGRESS

const validProgress = {
  userId: "user_001",
  courseId: "course_001",
  lessonId: "lesson_001",
  watchedSeconds: 540,
  lastPositionSeconds: 540,
  completionPercentage: 90,
  isCompleted: true,
  completedAt: new Date(),
  lastWatchedAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("ProgressSchema accepts valid progress", () => {
  expectValid(ProgressSchema, validProgress);
});

test("ProgressHeartbeatInputSchema accepts valid heartbeat", () => {
  expectValid(ProgressHeartbeatInputSchema, {
    sessionId: "session_001",
    lessonId: "lesson_001",
    positionSeconds: 120,
  });
});

test("ProgressHeartbeatInputSchema rejects client watchedSeconds", () => {
  expectInvalid(ProgressHeartbeatInputSchema, {
    sessionId: "session_001",
    lessonId: "lesson_001",
    positionSeconds: 120,
    watchedSeconds: 600,
  });
});

test("UpdateProgressSchema accepts valid internal update", () => {
  expectValid(UpdateProgressSchema, {
    watchedSeconds: 540,
    completionPercentage: 90,
    isCompleted: true,
  });
});

// SUMMARY

console.log("\n==============================");
console.log("SCHEMA TEST SUMMARY");
console.log("==============================");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total:  ${passed + failed}`);
console.log("==============================");

if (failed > 0) {
  process.exitCode = 1;
} else {
  console.log("All schema tests passed.");
}
