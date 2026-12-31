
import { Navigate, Outlet } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";

import { useAuth } from "../../contexts/AuthContext";

export default function GuestGuard() {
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

  if (user) {
    return (
      <Navigate
        to={isAdmin ? "/admin" : "/learning"}
        replace
      />
    );
  }

  return <Outlet />;
}
