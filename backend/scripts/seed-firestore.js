
import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "../src/config/firebase-admin.js";

import { PlanSchema } from "../src/schemas/plan.schema.js";
import { CourseSchema } from "../src/schemas/course.schema.js";
import { LessonSchema } from "../src/schemas/lesson.schema.js";
import {
  PlanCourseAccessSchema,
} from "../src/schemas/plan-course-access.schema.js";

// --------------------------------------------------
// 1. SEED DATA
// --------------------------------------------------

const plans = [
  {
    id: "basic_5",
    data: {
      name: "Basic",
      description: "Basic learning access",
      price: 500,
      currency: "USD",
      level: 1,
      status: "active",
    },
  },
  {
    id: "premium_10",
    data: {
      name: "Premium",
      description: "Full learning access",
      price: 1000,
      currency: "USD",
      level: 2,
      status: "active",
    },
  },
];

const courses = [
  {
    id: "course_001",
    data: {
      title: "Personal Development",
      slug: "personal-development",
      description: "A sample course about personal growth.",
      thumbnail: null,
      status: "draft",
    },
  },
  {
    id: "course_002",
    data: {
      title: "Mindfulness & Wellbeing",
      slug: "mindfulness-wellbeing",
      description: "A sample course about mindfulness and wellbeing.",
      thumbnail: null,
      status: "draft",
    },
  },
  {
    id: "course_003",
    data: {
      title: "Advanced Leadership",
      slug: "advanced-leadership",
      description: "A sample course about advanced leadership.",
      thumbnail: null,
      status: "draft",
    },
  },
];

const lessons = [
  {
    id: "lesson_001",
    data: {
      courseId: "course_001",
      title: "Introduction",
      description: "Introduction to personal development.",
      order: 1,
      duration: 600,
      videoId: null,
      status: "draft",
    },
  },
  {
    id: "lesson_002",
    data: {
      courseId: "course_001",
      title: "Personal Growth",
      description: "Understanding personal growth.",
      order: 2,
      duration: 900,
      videoId: null,
      status: "draft",
    },
  },
  {
    id: "lesson_003",
    data: {
      courseId: "course_002",
      title: "Introduction",
      description: "Introduction to mindfulness.",
      order: 1,
      duration: 600,
      videoId: null,
      status: "draft",
    },
  },
  {
    id: "lesson_004",
    data: {
      courseId: "course_002",
      title: "Mindfulness Basics",
      description: "Basic mindfulness concepts.",
      order: 2,
      duration: 900,
      videoId: null,
      status: "draft",
    },
  },
  {
    id: "lesson_005",
    data: {
      courseId: "course_003",
      title: "Leadership Introduction",
      description: "Introduction to leadership.",
      order: 1,
      duration: 600,
      videoId: null,
      status: "draft",
    },
  },
  {
    id: "lesson_006",
    data: {
      courseId: "course_003",
      title: "Advanced Leadership Skills",
      description: "Developing advanced leadership skills.",
      order: 2,
      duration: 1200,
      videoId: null,
      status: "draft",
    },
  },
];

const planCourseAccess = [
  {
    id: "basic_5_course_001",
    data: {
      planId: "basic_5",
      courseId: "course_001",
    },
  },
  {
    id: "basic_5_course_002",
    data: {
      planId: "basic_5",
      courseId: "course_002",
    },
  },
  {
    id: "premium_10_course_001",
    data: {
      planId: "premium_10",
      courseId: "course_001",
    },
  },
  {
    id: "premium_10_course_002",
    data: {
      planId: "premium_10",
      courseId: "course_002",
    },
  },
  {
    id: "premium_10_course_003",
    data: {
      planId: "premium_10",
      courseId: "course_003",
    },
  },
];

// --------------------------------------------------
// 2. COLLECTION REFERENCES
// --------------------------------------------------

const collections = [
  {
    name: "plans",
    items: plans,
    schema: PlanSchema,
  },
  {
    name: "courses",
    items: courses,
    schema: CourseSchema,
  },
  {
    name: "lessons",
    items: lessons,
    schema: LessonSchema,
  },
  {
    name: "planCourseAccess",
    items: planCourseAccess,
    schema: PlanCourseAccessSchema,
  },
];

// --------------------------------------------------
// 3. VALIDATE SEED DATA
// --------------------------------------------------


const validateSeedData = () => {
  for (const collection of collections) {
    for (const item of collection.items) {
      collection.schema.parse({
        ...item.data,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  }

  console.log("All seed data passed Zod validation.");
};


// --------------------------------------------------
// 4. SEED FIRESTORE
// --------------------------------------------------

const seedFirestore = async () => {
  const transactionItems = collections.flatMap((collection) =>
    collection.items.map((item) => ({
      collectionName: collection.name,
      collectionRef: adminDb.collection(collection.name),
      item,
    }))
  );

  await adminDb.runTransaction(async (transaction) => {
    const existingDocuments = [];

    // Read all documents before writing.
    for (const entry of transactionItems) {
      const documentRef = entry.collectionRef.doc(entry.item.id);

      const snapshot = await transaction.get(documentRef);

      existingDocuments.push({
        ...entry,
        documentRef,
        exists: snapshot.exists,
      });
    }

    let created = 0;
    let skipped = 0;

    // Create only missing documents.
    for (const entry of existingDocuments) {
      if (entry.exists) {
        skipped++;

        console.log(
          `SKIPPED: ${entry.collectionName}/${entry.item.id}`
        );

        continue;
      }

      const now = FieldValue.serverTimestamp();

      transaction.create(entry.documentRef, {
        ...entry.item.data,
        createdAt: now,
        updatedAt: now,
      });

      created++;

      console.log(
        `CREATED: ${entry.collectionName}/${entry.item.id}`
      );
    }

    console.log("\nFirestore transaction summary:");
    console.log(`Created: ${created}`);
    console.log(`Skipped: ${skipped}`);
  });
};

// --------------------------------------------------
// 5. MAIN
// --------------------------------------------------

const main = async () => {
  try {
    console.log("Starting Firestore seed...\n");

    validateSeedData();

    await seedFirestore();

    console.log("\nFirestore seed completed successfully.");
  } catch (error) {
    console.error("\nFirestore seed failed:");
    console.error(error);

    process.exitCode = 1;
  }
};

main();
