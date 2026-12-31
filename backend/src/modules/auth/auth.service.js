
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../../config/firebase-admin.js";

export const syncUserProfile = async (authenticatedUser) => {
  const userRef = adminDb
    .collection("users")
    .doc(authenticatedUser.uid);

  return adminDb.runTransaction(async (transaction) => {
    const userSnapshot = await transaction.get(userRef);

    const profileData = {
      uid: authenticatedUser.uid,
      email: authenticatedUser.email ?? null,
      displayName: authenticatedUser.name ?? null,
      photoURL: authenticatedUser.photoURL ?? null,
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (!userSnapshot.exists) {
      transaction.set(userRef, {
        ...profileData,
        role: "student",
        accountStatus: "active",
        createdAt: FieldValue.serverTimestamp(),
      });

      return {
        created: true,
      };
    }

    // Only synchronize profile information.
    // Never overwrite role or accountStatus here.
    transaction.update(userRef, profileData);

    return {
      created: false,
    };
  });
};
