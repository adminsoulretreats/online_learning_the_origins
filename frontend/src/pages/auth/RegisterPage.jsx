import { useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { Visibility, VisibilityOff } from "@mui/icons-material";

import AuthLayout from "../../layouts/AuthLayout";
import { registerUser } from "../../services/auth.service";
import { registerSchema } from "../../utils/auth.validation";

const getAuthErrorMessage = (error) => {
  const messages = {
    "auth/email-already-in-use": "This email is already registered.",

    "auth/invalid-email": "Please enter a valid email address.",

    "auth/weak-password": "Your password is too weak.",

    "auth/operation-not-allowed": "Email registration is currently disabled.",

    "auth/network-request-failed": "Network error. Please try again.",
  };

  return (
    messages[error.code] || error.message || "Unable to create your account."
  );
};

export default function RegisterPage() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await registerUser({
        displayName: values.displayName,
        email: values.email,
        password: values.password,
      });

      navigate("/learning", {
        replace: true,
        state: {
          registrationSuccess: true,
        },
      });
    } catch (error) {
      console.error("Registration error:", error);

      if (error.accountCreated) {
        setErrorMessage(
          "Your Firebase account was created, but profile synchronization failed. Please sign in again to retry.",
        );
      } else {
        setErrorMessage(getAuthErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start your learning journey with us"
    >
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2.5}>
          {errorMessage && <Alert severity="error">{errorMessage}</Alert>}

          {successMessage && <Alert severity="success">{successMessage}</Alert>}

          <TextField
            label="Full name"
            fullWidth
            autoComplete="name"
            {...register("displayName")}
            error={Boolean(errors.displayName)}
            helperText={errors.displayName?.message}
          />

          <TextField
            label="Email address"
            type="email"
            fullWidth
            autoComplete="email"
            {...register("email")}
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
          />

          <TextField
            label="Password"
            type={showPassword ? "text" : "password"}
            fullWidth
            autoComplete="new-password"
            {...register("password")}
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((value) => !value)}
                      edge="end"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <TextField
            label="Confirm password"
            type={showConfirmPassword ? "text" : "password"}
            fullWidth
            autoComplete="new-password"
            {...register("confirmPassword")}
            error={Boolean(errors.confirmPassword)}
            helperText={errors.confirmPassword?.message}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword((value) => !value)}
                      edge="end"
                      aria-label="Toggle confirm password visibility"
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={submitting}
          >
            {submitting ? "Creating account..." : "Create account"}
          </Button>

          <Typography variant="body2" textAlign="center">
            Already have an account?{" "}
            <Link
              component={RouterLink}
              to="/login"
              underline="hover"
              fontWeight={600}
            >
              Sign in
            </Link>
          </Typography>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
