
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
//   sendEmailVerification,
} from "firebase/auth";

import { auth } from "../firebase/firebase";
import { apiRequest } from "./api";

// Register
export const registerUser = async ({
  email,
  password,
  displayName,
}) => {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  const user = credential.user;

  try {
    await updateProfile(user, {
      displayName: displayName.trim(),
    });

    await user.getIdToken(true);

    await apiRequest("/auth/profile", {
      method: "POST",
    });

    // let emailVerificationSent = true;

    // try {
    //   await sendEmailVerification(user);
    // } catch (error) {
    //   emailVerificationSent = false;
    //   console.error("Email verification error:", error);
    // }

    return {
      user,
    //   emailVerificationSent,
    };
  } catch (error) {
    // Tài khoản Firebase có thể đã được tạo thành công.
    // Không tự động xóa tài khoản khi đồng bộ profile lỗi.
    error.accountCreated = true;
    throw error;
  }
};

// Login
export const loginUser = async ({
  email,
  password,
}) => {
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  const user = credential.user;

  await apiRequest("/auth/profile", {
    method: "POST",
  });

  return user;
};

// Logout
export const logoutUser = async () => {
  await signOut(auth);
};
