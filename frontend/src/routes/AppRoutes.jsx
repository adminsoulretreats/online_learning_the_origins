
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { Box, CircularProgress } from "@mui/material";

import { useAuth } from "../contexts/AuthContext";

import AuthGuard from "../components/auth/AuthGuard";
import AdminGuard from "../components/auth/AdminGuard";
import GuestGuard from "../components/auth/GuestGuard";

import AdminLayout from "../layouts/AdminLayout";
import StudentLayout from "../layouts/StudentLayout";

import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";

import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import CourseManagementPage from "../pages/admin/CourseManagementPage";
import LessonManagementPage from "../pages/admin/LessonManagementPage";
import PlanManagementPage from "../pages/admin/PlanManagementPage";
import OrderManagementPage from "../pages/admin/OrderManagementPage";
import EntitlementManagementPage from "../pages/admin/EntitlementManagementPage";
import UserManagementPage from "../pages/admin/UserManagementPage";

import MyLearningPage from "../pages/student/MyLearningPage";
import CourseOverviewPage from "../pages/student/CourseOverviewPage";
import CourseLearningPage from "../pages/student/CourseLearningPage";

function HomeRedirect() {
  const {
    user,
    isAdmin,
    loading,
    claimsLoading,
  } = useAuth();

  if (loading || (user && claimsLoading)) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={isAdmin ? "/admin" : "/learning"}
      replace
    />
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Guest routes */}
        <Route element={<GuestGuard />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Authenticated routes */}
        <Route element={<AuthGuard />}>
          {/* Student routes */}
          <Route path="/learning" element={<StudentLayout />}>
            <Route index element={<MyLearningPage />} />

            <Route
              path="courses/:courseId"
              element={<CourseOverviewPage />}
            />

            <Route
              path="courses/:courseId/learn/:lessonId?"
              element={<CourseLearningPage />}
            />
          </Route>

          {/* Admin routes */}
          <Route element={<AdminGuard />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route
                index
                element={<AdminDashboardPage />}
              />

              <Route
                path="courses"
                element={<CourseManagementPage />}
              />

              <Route
                path="courses/:courseId/lessons"
                element={<LessonManagementPage />}
              />

              <Route
                path="plans"
                element={<PlanManagementPage />}
              />

              <Route
                path="orders"
                element={<OrderManagementPage />}
              />

              <Route
                path="entitlements"
                element={<EntitlementManagementPage />}
              />

              <Route
                path="users"
                element={<UserManagementPage />}
              />
            </Route>
          </Route>
        </Route>

        {/* Legacy dashboard URL */}
        <Route
          path="/dashboard"
          element={<HomeRedirect />}
        />

        {/* Home */}
        <Route path="/" element={<HomeRedirect />} />

        {/* Unknown routes */}
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}
