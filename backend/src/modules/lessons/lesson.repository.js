
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../../config/firebase-admin.js";

const lessonsCollection = adminDb.collection("lessons");
const coursesCollection = adminDb.collection("courses");

export const getLessonsByCourseId = async (courseId) => {
  const snapshot = await lessonsCollection
    .where("courseId", "==", courseId)
    .orderBy("order", "asc")
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const getLessonById = async (lessonId) => {
  const snapshot = await lessonsCollection.doc(lessonId).get();

  if (!snapshot.exists) return null;

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
};

export const getCourseForLesson = async (courseId) => {
  const snapshot = await coursesCollection.doc(courseId).get();

  if (!snapshot.exists) return null;

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
};

export const getLessonByOrder = async (courseId, order) => {
  const snapshot = await lessonsCollection
    .where("courseId", "==", courseId)
    .where("order", "==", order)
    .limit(1)
    .get();

  if (snapshot.empty) return null;

  const doc = snapshot.docs[0];

  return {
    id: doc.id,
    ...doc.data(),
  };
};

export const createLesson = async (lessonData) => {
  const lessonRef = lessonsCollection.doc();
  const now = FieldValue.serverTimestamp();

  await lessonRef.create({
    ...lessonData,
    createdAt: now,
    updatedAt: now,
  });

  return { id: lessonRef.id };
};

export const updateLesson = async (lessonId, lessonData) => {
  await lessonsCollection.doc(lessonId).update({
    ...lessonData,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return getLessonById(lessonId);
};

export const archiveLesson = async (lessonId) => {
  await lessonsCollection.doc(lessonId).update({
    status: "archived",
    updatedAt: FieldValue.serverTimestamp(),
  });

  return getLessonById(lessonId);
};
