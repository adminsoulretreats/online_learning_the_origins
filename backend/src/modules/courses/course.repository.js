
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../../config/firebase-admin.js";

const coursesCollection = adminDb.collection("courses");

export const getAllCourses = async () => {
  const snapshot = await coursesCollection
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const getCourseById = async (courseId) => {
  const snapshot = await coursesCollection.doc(courseId).get();

  if (!snapshot.exists) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
};

export const getCourseBySlug = async (slug) => {
  const snapshot = await coursesCollection
    .where("slug", "==", slug)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const doc = snapshot.docs[0];

  return {
    id: doc.id,
    ...doc.data(),
  };
};

export const createCourse = async (courseData) => {
  const courseRef = coursesCollection.doc();

  const now = FieldValue.serverTimestamp();

  await courseRef.create({
    ...courseData,
    createdAt: now,
    updatedAt: now,
  });

  return {
    id: courseRef.id,
  };
};

export const updateCourse = async (courseId, courseData) => {
  await coursesCollection.doc(courseId).update({
    ...courseData,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return getCourseById(courseId);
};

export const archiveCourse = async (courseId) => {
  await coursesCollection.doc(courseId).update({
    status: "archived",
    updatedAt: FieldValue.serverTimestamp(),
  });

  return getCourseById(courseId);
};

export const getPublishedCourses = async () => {
  const snapshot = await coursesCollection
    .where("status", "==", "published")
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};