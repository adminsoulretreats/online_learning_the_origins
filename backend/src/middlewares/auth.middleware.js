
import {
  adminAuth,
  adminDb,
} from "../config/firebase-admin.js";

/**
 * Verify Firebase ID Token and attach authenticated user to request.
 */
export const authenticateUser = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required",
      });
    }

    const idToken = authorization.split(" ")[1];

    if (!idToken) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
    }

    const decodedToken = await adminAuth.verifyIdToken(idToken, true);

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email ?? null,
      emailVerified: decodedToken.email_verified ?? false,
      name: decodedToken.name ?? null,
      photoURL: decodedToken.picture ?? null,
      admin: decodedToken.admin === true,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error.code || error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token",
    });
  }
};

/**
 * Require an existing, active user account in Firestore.
 * Must be used after authenticateUser.
 */
export const requireActiveAccount = async (req, res, next) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    const userRef = adminDb
      .collection("users")
      .doc(req.user.uid);

    const userSnapshot = await userRef.get();

    if (!userSnapshot.exists) {
      return res.status(403).json({
        success: false,
        message: "User profile does not exist",
        code: "USER_PROFILE_NOT_FOUND",
      });
    }

    const userData = userSnapshot.data();

    if (userData.accountStatus !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active",
        code: "ACCOUNT_NOT_ACTIVE",
      });
    }

    req.user.accountStatus = userData.accountStatus;

    next();
  } catch (error) {
    console.error(
      "Account status verification error:",
      error.code || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Unable to verify account status",
    });
  }
};

/**
 * Allow only users with admin: true Custom Claim.
 * Must be used after authenticateUser.
 */
export const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required",
    });
  }

  if (req.user.admin !== true) {
    return res.status(403).json({
      success: false,
      message: "Admin access is required",
    });
  }

  next();
};
