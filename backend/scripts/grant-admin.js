
import { adminAuth } from "../src/config/firebase-admin.js";

const uid = process.argv[2];

async function grantAdmin() {
  if (!uid) {
    throw new Error(
      "Missing UID. Usage: npm run admin:grant -- <USER_UID>"
    );
  }

  // Verify that the Firebase user exists.
  const user = await adminAuth.getUser(uid);

  // Preserve existing Custom Claims.
  const existingClaims = user.customClaims || {};

  await adminAuth.setCustomUserClaims(uid, {
    ...existingClaims,
    admin: true,
  });

  console.log("Admin permission granted successfully.");
  console.log({
    uid: user.uid,
    email: user.email || null,
    admin: true,
  });
}

grantAdmin().catch((error) => {
  console.error("Unable to grant Admin permission:", error.message);
  process.exitCode = 1;
});
