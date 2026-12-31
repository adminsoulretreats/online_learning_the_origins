
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../../config/firebase-admin.js";

const usersCollection = adminDb.collection("users");
const ordersCollection = adminDb.collection("orders");
const entitlementsCollection = adminDb.collection("entitlements");

const mapDocument = (doc) => ({
  id: doc.id,
  ...doc.data(),
});

export const getAdminUsers = async ({
  userId,
  email,
  accountStatus,
  limit = 50,
}) => {
  let query = usersCollection
    .where("role", "==", "student");

  if (userId) {
    query = query.where("uid", "==", userId);
  }

  if (email) {
    query = query.where("email", "==", email);
  }

  if (accountStatus) {
    query = query.where("accountStatus", "==", accountStatus);
  }

  query = query.orderBy("createdAt", "desc").limit(limit);

  const snapshot = await query.get();

  return snapshot.docs.map(mapDocument);
};

export const getAdminUserById = async (userId) => {
  const userRef = usersCollection.doc(userId);
  const userSnapshot = await userRef.get();

  if (!userSnapshot.exists) {
    return null;
  }

  const user = mapDocument(userSnapshot);

  // Admin module only manages student accounts.
  if (user.role !== "student") {
    return null;
  }

  const [ordersSnapshot, entitlementsSnapshot] = await Promise.all([
    ordersCollection
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .limit(100)
      .get(),

    entitlementsCollection
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .limit(100)
      .get(),
  ]);

  return {
    ...user,
    orders: ordersSnapshot.docs.map(mapDocument),
    entitlements: entitlementsSnapshot.docs.map(mapDocument),
  };
};

export const updateAdminUserStatus = async ({
  userId,
  accountStatus,
}) => {
  const userRef = usersCollection.doc(userId);

  return adminDb.runTransaction(async (transaction) => {
    const userSnapshot = await transaction.get(userRef);

    if (!userSnapshot.exists) {
      return null;
    }

    const user = userSnapshot.data();

    if (user.role !== "student") {
      const error = new Error(
        "Only student accounts can be managed here"
      );
      error.statusCode = 403;
      error.code = "USER_NOT_MANAGEABLE";
      throw error;
    }

    if (user.accountStatus === accountStatus) {
      return {
        updated: false,
        user: {
          uid: userId,
          accountStatus: user.accountStatus,
        },
      };
    }

    const now = FieldValue.serverTimestamp();

    transaction.update(userRef, {
      accountStatus,
      updatedAt: now,
    });

    return {
      updated: true,
      user: {
        uid: userId,
        accountStatus,
      },
    };
  });
};
