
import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "../../config/firebase-admin.js";

const entitlementsCollection = adminDb.collection("entitlements");
const usersCollection = adminDb.collection("users");
const coursesCollection = adminDb.collection("courses");
const entitlementEventsCollection = adminDb.collection("entitlementEvents");
/**
 * Convert Firestore document into a plain object.
 */
const mapEntitlementDocument = (doc) => ({
  id: doc.id,
  ...doc.data(),
});

/**
 * Check whether an active entitlement has not expired.
 *
 * A null expiresAt means permanent access.
 * Missing or invalid expiresAt is treated as invalid.
 */
const isEntitlementUnexpired = (entitlement, now = new Date()) => {
  if (entitlement.expiresAt === null) {
    return true;
  }

  const expiresAt =
    entitlement.expiresAt instanceof Date
      ? entitlement.expiresAt
      : entitlement.expiresAt?.toDate?.();

  if (
    !(expiresAt instanceof Date) ||
    Number.isNaN(expiresAt.getTime())
  ) {
    return false;
  }

  return expiresAt.getTime() > now.getTime();
};

/**
 * Get all entitlements belonging to a user.
 */
export const getUserEntitlements = async (userId) => {
  const snapshot = await entitlementsCollection
    .where("userId", "==", userId)
    .orderBy("createdAt", "desc")
    .get();

  return snapshot.docs.map(mapEntitlementDocument);
};

/**
 * Get all active entitlements for a specific user and course.
 *
 * Expiration validation is handled by the Service layer.
 */
export const getActiveUserCourseEntitlements = async ({
  userId,
  courseId,
}) => {
  const snapshot = await entitlementsCollection
    .where("userId", "==", userId)
    .where("courseId", "==", courseId)
    .where("status", "==", "active")
    .orderBy("createdAt", "desc")
    .get();

  return snapshot.docs.map(mapEntitlementDocument);
};

/**
 * Get the most recently created entitlement for a user and course,
 * regardless of its status.
 */
export const getUserCourseEntitlement = async ({
  userId,
  courseId,
}) => {
  const snapshot = await entitlementsCollection
    .where("userId", "==", userId)
    .where("courseId", "==", courseId)
    .orderBy("createdAt", "desc")
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  return mapEntitlementDocument(snapshot.docs[0]);
};

/**
 * Get valid active entitlements for multiple courses
 * inside an existing Firestore transaction.
 *
 * Firestore "in" queries support a maximum of 30 values.
 * Split larger course lists into chunks.
 *
 * IMPORTANT:
 * Call this before performing any transaction writes.
 * Queries are executed sequentially.
 */
export const getActiveEntitlementsInTransaction = async ({
  transaction,
  userId,
  courseIds,
}) => {
  const uniqueCourseIds = [...new Set(courseIds)].filter(Boolean);

  if (uniqueCourseIds.length === 0) {
    return [];
  }

  const chunks = [];

  for (let index = 0; index < uniqueCourseIds.length; index += 30) {
    chunks.push(uniqueCourseIds.slice(index, index + 30));
  }

  const entitlements = [];

  for (const chunk of chunks) {
    const query = entitlementsCollection
      .where("userId", "==", userId)
      .where("courseId", "in", chunk)
      .where("status", "==", "active");

    const snapshot = await transaction.get(query);

    entitlements.push(
      ...snapshot.docs.map(mapEntitlementDocument)
    );
  }

  const now = new Date();

  return entitlements.filter((entitlement) =>
    isEntitlementUnexpired(entitlement, now)
  );
};

/**
 * Create multiple entitlements inside an existing
 * Firestore transaction.
 *
 * The caller must complete all transaction reads first.
 */
export const createEntitlementsInTransaction = ({
  transaction,
  entitlements,
}) => {
  const createdEntitlements = [];

  for (const entitlement of entitlements) {
    const entitlementRef = entitlementsCollection.doc();

    transaction.create(entitlementRef, {
      ...entitlement,
      status: "active",
      grantedAt: FieldValue.serverTimestamp(),
      revokedAt: null,
      revokedReason: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    createdEntitlements.push({
      id: entitlementRef.id,
      ...entitlement,
      status: "active",
    });
  }

  return createdEntitlements;
};

/**
 * Grant an entitlement using its own Firestore transaction.
 *
 * Prevent duplicate grants for the same source.
 */
export const grantEntitlement = async (entitlementData) => {
  const {
    userId,
    courseId,
    source,
    sourceId,
    expiresAt = null,
  } = entitlementData;

  return adminDb.runTransaction(async (transaction) => {
    const existingQuery = entitlementsCollection
      .where("userId", "==", userId)
      .where("courseId", "==", courseId)
      .where("source", "==", source)
      .where("sourceId", "==", sourceId)
      .limit(1);

    const existingSnapshot = await transaction.get(existingQuery);

    if (!existingSnapshot.empty) {
      return {
        created: false,
        entitlement: mapEntitlementDocument(
          existingSnapshot.docs[0]
        ),
      };
    }

    const entitlementRef = entitlementsCollection.doc();
    const now = FieldValue.serverTimestamp();

    transaction.create(entitlementRef, {
      userId,
      courseId,
      source,
      sourceId,
      status: "active",
      grantedAt: now,
      expiresAt,
      revokedAt: null,
      revokedReason: null,
      createdAt: now,
      updatedAt: now,
    });

    return {
      created: true,
      entitlement: {
        id: entitlementRef.id,
        userId,
        courseId,
        source,
        sourceId,
        status: "active",
        expiresAt,
        revokedAt: null,
        revokedReason: null,
      },
    };
  });
};

/**
 * Get an entitlement by document ID.
 */
export const getEntitlementById = async (entitlementId) => {
  const snapshot = await entitlementsCollection
    .doc(entitlementId)
    .get();

  if (!snapshot.exists) {
    return null;
  }

  return mapEntitlementDocument(snapshot);
};

/**
 * Revoke an entitlement inside an existing transaction.
 *
 * The caller must read the entitlement before calling this
 * function and must complete all transaction reads first.
 */
export const revokeEntitlementInTransaction = ({
  transaction,
  entitlementId,
  reason,
}) => {
  const entitlementRef = entitlementsCollection.doc(entitlementId);

  transaction.update(entitlementRef, {
    status: "revoked",
    revokedAt: FieldValue.serverTimestamp(),
    revokedReason: reason,
    updatedAt: FieldValue.serverTimestamp(),
  });
};

/**
 * Revoke an entitlement using its own Firestore transaction.
 */
export const revokeEntitlement = async ({
  entitlementId,
  reason,
}) => {
  const entitlementRef = entitlementsCollection.doc(entitlementId);

  return adminDb.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(entitlementRef);

    if (!snapshot.exists) {
      return null;
    }

    const entitlement = mapEntitlementDocument(snapshot);

    if (entitlement.status === "revoked") {
      return entitlement;
    }

    const now = FieldValue.serverTimestamp();

    transaction.update(entitlementRef, {
      status: "revoked",
      revokedAt: now,
      revokedReason: reason,
      updatedAt: now,
    });

    return {
      ...entitlement,
      status: "revoked",
      revokedReason: reason,
    };
  });
};

/**
 * List entitlements for Admin.
 * Supports exact filters by userId, courseId and status.
 */
export const getAdminEntitlements = async ({
  userId,
  courseId,
  status,
  limit = 50,
}) => {
  let query = entitlementsCollection.orderBy("createdAt", "desc");

  if (userId) {
    query = query.where("userId", "==", userId);
  }

  if (courseId) {
    query = query.where("courseId", "==", courseId);
  }

  if (status) {
    query = query.where("status", "==", status);
  }

  const snapshot = await query.limit(limit).get();

  return snapshot.docs.map(mapEntitlementDocument);
};

/**
 * Admin manually grants course access.
 * The entitlement and audit event are created atomically.
 */
export const grantAdminEntitlement = async ({
  userId,
  courseId,
  expiresAt = null,
  adminId,
}) => {
  const userRef = usersCollection.doc(userId);
  const courseRef = coursesCollection.doc(courseId);

  return adminDb.runTransaction(async (transaction) => {
    // Complete all reads before writing.
    const userSnapshot = await transaction.get(userRef);
    const courseSnapshot = await transaction.get(courseRef);

    if (!userSnapshot.exists) {
      const error = new Error("Student not found");
      error.statusCode = 404;
      throw error;
    }

    if (!courseSnapshot.exists) {
      const error = new Error("Course not found");
      error.statusCode = 404;
      throw error;
    }

    const existingQuery = entitlementsCollection
      .where("userId", "==", userId)
      .where("courseId", "==", courseId)
      .where("status", "==", "active");

    const existingSnapshot = await transaction.get(existingQuery);
    const now = new Date();

    const existingValidEntitlement = existingSnapshot.docs
      .map(mapEntitlementDocument)
      .find((item) => isEntitlementUnexpired(item, now));

    if (existingValidEntitlement) {
      return {
        created: false,
        entitlement: existingValidEntitlement,
      };
    }

    const entitlementRef = entitlementsCollection.doc();
    const eventRef = entitlementEventsCollection.doc();

    const timestamp = FieldValue.serverTimestamp();

    const entitlementData = {
      userId,
      courseId,
      source: "admin_grant",
      sourceId: entitlementRef.id,
      status: "active",
      grantedAt: timestamp,
      expiresAt,
      revokedAt: null,
      revokedReason: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    transaction.create(entitlementRef, entitlementData);

    transaction.create(eventRef, {
      eventType: "entitlement_granted",
      actorType: "admin",
      actorId: adminId,
      entitlementId: entitlementRef.id,
      userId,
      courseId,
      source: "admin_grant",
      createdAt: timestamp,
    });

    return {
      created: true,
      entitlement: {
        id: entitlementRef.id,
        userId,
        courseId,
        source: "admin_grant",
        sourceId: entitlementRef.id,
        status: "active",
        expiresAt,
      },
    };
  });
};

/**
 * Admin revokes an entitlement and records an audit event.
 */
export const revokeAdminEntitlement = async ({
  entitlementId,
  reason,
  adminId,
}) => {
  const entitlementRef = entitlementsCollection.doc(entitlementId);

  return adminDb.runTransaction(async (transaction) => {
    const entitlementSnapshot = await transaction.get(entitlementRef);

    if (!entitlementSnapshot.exists) {
      return null;
    }

    const entitlement = mapEntitlementDocument(entitlementSnapshot);

    if (entitlement.status === "revoked") {
      return {
        revoked: false,
        entitlement,
      };
    }

    const timestamp = FieldValue.serverTimestamp();
    const eventRef = entitlementEventsCollection.doc();

    transaction.update(entitlementRef, {
      status: "revoked",
      revokedAt: timestamp,
      revokedReason: reason,
      updatedAt: timestamp,
    });

    transaction.create(eventRef, {
      eventType: "entitlement_revoked",
      actorType: "admin",
      actorId: adminId,
      entitlementId,
      userId: entitlement.userId,
      courseId: entitlement.courseId,
      reason,
      createdAt: timestamp,
    });

    return {
      revoked: true,
      entitlement: {
        ...entitlement,
        status: "revoked",
        revokedReason: reason,
      },
    };
  });
};