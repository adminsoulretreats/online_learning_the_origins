import {
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  Toolbar,
  Typography,
  Paper,
  Stack,
} from "@mui/material";

import { useNavigate } from "react-router-dom";

import { useAuth } from "../../contexts/AuthContext";
import { logoutUser } from "../../services/auth.service";

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logoutUser();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#F6F7FB" }}>
      <AppBar position="static" elevation={0}>
        <Toolbar>
          <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1 }}>
            Online Learning
          </Typography>

          <Button color="inherit" onClick={handleLogout}>
            Sign out
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 5 }}>
        <Paper sx={{ p: 4, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Avatar
              src={user?.photoURL || ""}
              sx={{ width: 64, height: 64 }}
            >
              {user?.displayName?.charAt(0)?.toUpperCase() || "U"}
            </Avatar>

            <Typography variant="h4" fontWeight={700}>
              Welcome, {user?.displayName || "Student"}!
            </Typography>

            <Typography color="text.secondary">
              You have successfully signed in to your account.
            </Typography>

            <Box>
              <Typography variant="body2">
                **Email:** {user?.email}
              </Typography>

              <Typography variant="body2">
                **Firebase UID:** {user?.uid}
              </Typography>

              <Typography variant="body2">
                **Email verified:** {user?.emailVerified ? "Yes" : "No"}
              </Typography>
            </Box>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}