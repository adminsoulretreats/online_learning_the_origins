
import { adminAuth } from "../src/config/firebase-admin.js";

const uid = process.argv[2];

async function revokeAdmin() {
  if (!uid) {
    throw new Error(
      "Missing UID. Usage: npm run admin:revoke -- <USER_UID>"
    );
  }

  const user = await adminAuth.getUser(uid);
  const existingClaims = user.customClaims || {};

  // Preserve all claims except admin.
  const remainingClaims = Object.fromEntries(
    Object.entries(existingClaims).filter(
      ([key]) => key !== "admin"
    )
  );

  await adminAuth.setCustomUserClaims(uid, remainingClaims);

  // Revoke existing refresh tokens so old Admin sessions cannot
  // continue using their previous Admin claim.
  await adminAuth.revokeRefreshTokens(uid);

  console.log("Admin permission revoked successfully.");
  console.log({
    uid: user.uid,
    email: user.email || null,
    admin: false,
  });
}

revokeAdmin().catch((error) => {
  console.error("Unable to revoke Admin permission:", error.message);
  process.exitCode = 1;
});
