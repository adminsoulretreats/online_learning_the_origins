
import { Navigate, Outlet } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";

import { useAuth } from "../../contexts/AuthContext";

export default function AdminGuard() {
  const {
    user,
    isAdmin,
    loading,
    claimsLoading,
  } = useAuth();

  if (loading || claimsLoading) {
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

  if (!isAdmin) {
    return <Navigate to="/learning" replace />;
  }

  return <Outlet />;
}
